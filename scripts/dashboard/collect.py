"""PUZZLTHINK 지표 대시보드 — collector.

Pulls DAILY AGGREGATES ONLY (counts and sums; never user ids, nicknames, emails or IPs) from
  * the live DB (docker `supabase-db`, read-only SELECTs through psql),
  * Google Analytics 4 (property 525486998) and
  * Search Console (sc-domain:puzzlthink.com),
and writes them to $PUZZLTHINK_DASH_DIR/raw.json (default ~/.local/share/puzzlthink-dashboard), outside the repo.

Run through scripts/dashboard/publish.sh (it sets up uvx + Google ADC), or by hand:
  GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/application_default_credentials.json \
  ~/.local/bin/uvx --python 3.12 --from analytics-mcp python -I scripts/dashboard/collect.py

A section that fails is recorded in raw["errors"] and the rest still runs.
Queries copy scripts/report/make_report.py and the admin_report() RPC (supabase/migrations/20261223000000_admin_report_day.sql).
"""
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse

OUT_DIR = os.path.expanduser(os.environ.get("PUZZLTHINK_DASH_DIR", "~/.local/share/puzzlthink-dashboard"))
GA_PROPERTY = "properties/525486998"
GSC_SITE = "sc-domain:puzzlthink.com"
KST = dt.timezone(dt.timedelta(hours=9))
DOCKER = shutil.which("docker") or "/usr/local/bin/docker"
GA_START = "2020-01-01"  # GA returns only days that have data, so "as far back as it exists"

# ---------------------------------------------------------------- DB (read-only)

# One SELECT that returns one JSON document. Every value is an aggregate.
# Days are KST. Tables and filters are the ones admin_report() and the piece functions use.
DB_SQL = r"""
begin transaction read only;
set local statement_timeout = '60s';
with
c as (select id, (created_at at time zone 'Asia/Seoul')::date d, nickname_set from public.profiles),
plays_by_user as (select user_id, count(*) n from public.game_results group by 1),
ret as (
  select c.d, a.day - c.d k, count(distinct c.id) n
    from c join public.activity_days a on a.user_id = c.id and a.day > c.d and a.day <= c.d + 30
   group by 1, 2),
hard as (  -- the 피스 rule in piece_period_pieces(): hard-AI wins without items, games that pay pieces
  select (r.played_at at time zone 'Asia/Seoul')::date d, count(*) n
    from public.game_results r
   where r.mode = 'ai' and r.result = 'win'
     and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
     and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker')
   group by 1),
-- Per game: every member who started or finished something in a game (results + the run tables of the
-- challenge maps, logic puzzles, 명제 바둑 and 퍼즐 크라임). Used for unique players and first plays only.
u as (
  select played_at at time zone 'Asia/Seoul' t, game, user_id from public.game_results
  union all select started_at at time zone 'Asia/Seoul', game, user_id from public.logic_runs
  union all select started_at at time zone 'Asia/Seoul', 'slitherlink', user_id from public.slither_runs
  union all select started_at at time zone 'Asia/Seoul', 'proposition_go', user_id from public.prop_runs
  union all select started_at at time zone 'Asia/Seoul', 'missing_study', user_id from public.ms_runs),
runs as (
  select started_at s, finished_at f, result = 'clear' cl, game from public.logic_runs
  union all select started_at, finished_at, result = 'clear', 'slitherlink' from public.slither_runs
  union all select started_at, finished_at, result = 'clear', 'proposition_go' from public.prop_runs
  union all select started_at, finished_at, finished_at is not null, 'missing_study' from public.ms_runs),
firsts as (select distinct on (user_id) user_id, t, game from u order by user_id, t)
select json_build_object(
  'now_kst', to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI'),
  'members_total', (select count(*) from public.profiles),
  'promo', (select coalesce(json_agg(json_build_array(day, event, n) order by day), '[]')
                from (select day, event, sum(count)::int n from public.promo_events_daily group by 1, 2) t),
  'shares', (select coalesce(json_agg(json_build_array(day, channel, kind, n) order by day), '[]')
                from (select day, channel, kind, sum(count)::int n from public.share_events_daily group by 1, 2, 3) t),
  'visits', (select coalesce(json_agg(json_build_array(day, count) order by day), '[]') from public.daily_visits),
  'signups', (select coalesce(json_agg(json_build_array(d, n, nick) order by d), '[]')
                from (select d, count(*) n, count(*) filter (where nickname_set) nick from c group by d) t),
  'signup_sources', (select coalesce(json_agg(json_build_array(d, s, n) order by d), '[]')
                from (select (created_at at time zone 'Asia/Seoul')::date d, signup_source s, count(*) n
                        from public.profiles where signup_source is not null group by 1, 2) t),
  'dau', (select coalesce(json_agg(json_build_array(day, n, secs) order by day), '[]')
                from (select day, count(distinct user_id) n, sum(seconds)::bigint secs from public.activity_days group by day) t),
  'players', (select coalesce(json_agg(json_build_array(d, users, n) order by d), '[]')
                from (select (played_at at time zone 'Asia/Seoul')::date d, count(distinct user_id) users, count(*) n
                        from public.game_results group by 1) t),
  'plays', (select coalesce(json_agg(json_build_array(day, game, mode, count) order by day), '[]') from public.game_plays_daily),
  'rooms', (select coalesce(json_agg(json_build_array(d, open_n, friend_n, open_users, friend_users) order by d), '[]')
                from (select (played_at at time zone 'Asia/Seoul')::date d,
                             count(*) filter (where detail ->> 'open' = 'true') open_n,
                             count(*) filter (where detail ->> 'open' is distinct from 'true') friend_n,
                             count(distinct user_id) filter (where detail ->> 'open' = 'true') open_users,
                             count(distinct user_id) filter (where detail ->> 'open' is distinct from 'true') friend_users
                        from public.game_results where mode = 'friend' group by 1) t),
  'cohorts', (select coalesce(json_agg(json_build_array(cs.d, cs.size, coalesce(rr.ret, '{}'::json)) order by cs.d), '[]')
                from (select d, count(*) size from c group by d) cs
                left join (select d, json_object_agg(k, n) ret from ret group by d) rr on rr.d = cs.d),
  'funnel', (select coalesce(json_agg(json_build_array(d, signups, nick, played1, back7, played10) order by d), '[]')
                -- nested steps: each one keeps only the members who passed every step before it
                from (select f.d, count(*) signups, count(*) filter (where f.nick) nick,
                             count(*) filter (where f.nick and f.p1) played1,
                             count(*) filter (where f.nick and f.p1 and f.back) back7,
                             count(*) filter (where f.nick and f.p1 and f.back and f.p10) played10
                        from (select c.d, c.nickname_set nick, coalesce(p.n, 0) >= 1 p1, coalesce(p.n, 0) >= 10 p10,
                                     exists (select 1 from public.activity_days a where a.user_id = c.id and a.day > c.d and a.day <= c.d + 7) back
                                from c left join plays_by_user p on p.user_id = c.id) f
                       group by f.d) t),
  'plays_hourly', (select coalesce(json_agg(json_build_array(dow, h, n)), '[]')
                from (select extract(isodow from played_at at time zone 'Asia/Seoul')::int dow,
                             extract(hour from played_at at time zone 'Asia/Seoul')::int h, count(*) n
                        from public.game_results where played_at > now() - interval '28 days' group by 1, 2) t),
  'online', (select coalesce(json_agg(json_build_array(d, peak, avg) order by d), '[]')
                from (select (at at time zone 'Asia/Seoul')::date d, max(online) peak, round(avg(online), 1) avg
                        from public.online_snapshots group by 1) t),
  'pieces_daily', (select coalesce(json_agg(json_build_array(d, hard_wins, granted, spent, spent_tokens, black_spent, items) order by d), '[]')
                from (select d.d,
                             coalesce((select n from hard where hard.d = d.d), 0) hard_wins,
                             coalesce((select sum(amount) from public.piece_grants g where (g.created_at at time zone 'Asia/Seoul')::date = d.d), 0) granted,
                             coalesce((select sum(amount) from public.piece_spends s where (s.spent_at at time zone 'Asia/Seoul')::date = d.d), 0) spent,
                             coalesce((select sum(from_tokens) from public.piece_spends s where (s.spent_at at time zone 'Asia/Seoul')::date = d.d), 0) spent_tokens,
                             coalesce((select sum(amount) from public.black_piece_spends b where (b.spent_at at time zone 'Asia/Seoul')::date = d.d), 0) black_spent,
                             coalesce((select count(*) from public.item_uses i where (i.used_at at time zone 'Asia/Seoul')::date = d.d), 0) items
                        from (select generate_series(min(day), (now() at time zone 'Asia/Seoul')::date, '1 day')::date d from public.daily_visits) d) t),
  'piece_weeks', (select coalesce(json_agg(json_build_array(p, starts_kst, ends_kst, players, net, earned) order by p), '[]')
                from (select p, to_char(b.starts at time zone 'Asia/Seoul', 'YYYY-MM-DD') starts_kst,
                             to_char(b.ends at time zone 'Asia/Seoul', 'YYYY-MM-DD') ends_kst,
                             (select count(*) from public.piece_race_rows(p)) players,
                             (select coalesce(sum(pieces), 0) from public.piece_race_rows(p)) net,
                             (select coalesce(sum(v::int), 0) from public.piece_race_rows(p) r, jsonb_each_text(r.per_game) e(k, v)) earned
                        from generate_series(1, public.piece_period_of(now())) p, public.piece_period_bounds(p) b) t),
  'tokens', (select coalesce(json_agg(json_build_array(period, holders, amount) order by period), '[]')
                from (select period, count(distinct user_id) holders, sum(amount) amount from public.piece_token_grants group by 1) t),
  'challenge', (select coalesce(json_agg(json_build_array(d, game, kind, runs, clears) order by d), '[]') from (
                  select (started_at at time zone 'Asia/Seoul')::date d, 'slitherlink' game, kind, count(*) runs, count(*) filter (where result = 'clear') clears
                    from public.slither_runs group by 1, 2, 3
                  union all
                  select (started_at at time zone 'Asia/Seoul')::date, game, kind, count(*), count(*) filter (where result = 'clear')
                    from public.logic_runs group by 1, 2, 3
                  union all
                  select day, 'proposition_go', 'daily', count(*), count(*) filter (where result = 'clear')
                    from public.prop_runs group by 1, 2, 3) t),
  'lounge_seq', (select last_value from public.lounge_messages_id_seq),
  'lounge_rows', (select coalesce(json_agg(json_build_array(d, n, max_id) order by d), '[]')
                from (select (created_at at time zone 'Asia/Seoul')::date d, count(*) n, max(id) max_id from public.lounge_messages group by 1) t),
  'supporters', json_build_object(
      'total', (select count(*) from public.supporter_covers),
      'daily', (select coalesce(json_agg(json_build_array(d, n) order by d), '[]')
                  from (select (granted_at at time zone 'Asia/Seoul')::date d, count(*) n from public.supporter_covers group by 1) t)),
  'game_results_daily', (select coalesce(json_agg(json_build_array(d, game, n) order by d), '[]')
                from (select (played_at at time zone 'Asia/Seoul')::date d, game, count(*) n from public.game_results group by 1, 2) t),
  'game_players_daily', (select coalesce(json_agg(json_build_array(d, game, n) order by d), '[]')
                from (select t::date d, game, count(distinct user_id) n from u group by 1, 2) t),
  'players_all_daily', (select coalesce(json_agg(json_build_array(d, n) order by d), '[]')
                from (select t::date d, count(distinct user_id) n from u group by 1) t),
  'runs_daily', (select coalesce(json_agg(json_build_array(d, game, started, finished, cleared) order by d), '[]')
                from (select d, game, sum(st) started, sum(fin) finished, sum(cl) cleared
                        from (select (s at time zone 'Asia/Seoul')::date d, game, 1 st, 0 fin, 0 cl from runs
                              union all
                              select (f at time zone 'Asia/Seoul')::date, game, 0, 1, cl::int from runs where f is not null) x
                       group by 1, 2) t),
  -- new members (joined that day or the day before) by the game of their first recorded play
  'first_game_daily', (select coalesce(json_agg(json_build_array(d, game, n) order by d), '[]')
                from (select f.t::date d, f.game, count(*) n
                        from firsts f join public.profiles p on p.id = f.user_id
                       where f.t::date <= (p.created_at at time zone 'Asia/Seoul')::date + 1 group by 1, 2) t),
  'hard_clears', (select coalesce(json_agg(json_build_array(d, n) order by d), '[]')
                from (select (cleared_at at time zone 'Asia/Seoul')::date d, count(*) n from public.hard_clears group by 1) t)
);
commit;
"""


def db_data():
    p = subprocess.run([DOCKER, "exec", "-i", "supabase-db", "psql", "-U", "postgres", "-d", "postgres", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                       input=DB_SQL, capture_output=True, text=True, timeout=180)
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip()[:300])
    line = next(l for l in p.stdout.splitlines() if l.startswith("{"))
    return json.loads(line)


# ---------------------------------------------------------------- GA4

ID_SEG = re.compile(r"^(?=.*\d)[A-Za-z0-9_-]{16,}$")  # uuids, tokens


def clean_path(p):
    """Landing page without query string; room codes and id-like segments folded to ':id'."""
    segs = ((p or "").split("?")[0].split("#")[0] or "/").split("/")
    out = [":id" if ID_SEG.match(s) or (i and segs[i - 1] == "room" and s) else s for i, s in enumerate(segs)]
    return "/".join(out)[:80] or "/"


def ga_data(slugs=None):
    from google.analytics.data_v1beta import BetaAnalyticsDataClient
    from google.analytics.data_v1beta.types import DateRange, Dimension, Metric, OrderBy, RunReportRequest
    c = BetaAnalyticsDataClient()

    def run(dims, mets, limit=100000):
        rows, offset = [], 0
        while True:
            r = c.run_report(RunReportRequest(property=GA_PROPERTY, date_ranges=[DateRange(start_date=GA_START, end_date="today")],
                                              dimensions=[Dimension(name=d) for d in dims], metrics=[Metric(name=m) for m in mets],
                                              order_bys=[OrderBy(dimension=OrderBy.DimensionOrderBy(dimension_name=dims[0]))], limit=limit, offset=offset))
            rows += [[v.value for v in row.dimension_values] + [float(v.value) for v in row.metric_values] for row in r.rows
                     if row.dimension_values[0].value.isdigit()]  # GA folds high-cardinality tails into "(other)"
            offset += len(r.rows)  # (rows dropped above still count toward the offset)
            if not r.rows or offset >= r.row_count:
                return rows

    iso = lambda d: f"{d[:4]}-{d[4:6]}-{d[6:]}"

    def per_day(rows, top, label_fn=lambda x: x):
        """[[date, label, value]] keeping each day's `top` labels by value."""
        by_day = {}
        for d, label, v in rows:
            by_day.setdefault(iso(d), {}).setdefault(label_fn(label), 0)
            by_day[iso(d)][label_fn(label)] += v
        out = []
        for d in sorted(by_day):
            items = sorted(by_day[d].items(), key=lambda t: -t[1])
            keep, rest = items[:top], sum(v for _, v in items[top:])
            out += [[d, k, int(v)] for k, v in keep] + ([[d, "(기타)", int(rest)]] if rest else [])
        return out

    daily = [[iso(r[0])] + [round(x, 1) for x in r[1:]] for r in
             run(["date"], ["activeUsers", "newUsers", "sessions", "screenPageViews", "engagedSessions", "userEngagementDuration"])]
    hours = {}
    for dh, s in run(["dateHour"], ["sessions"]):
        d = dt.date(int(dh[:4]), int(dh[4:6]), int(dh[6:8]))
        if d >= dt.datetime.now(KST).date() - dt.timedelta(days=28):
            k = (d.isoweekday(), int(dh[8:10]))
            hours[k] = hours.get(k, 0) + s
    # Views and users of each game's pages (/ko|/en/<slug> and everything under it: rooms, guides), by day.
    # Users are summed over the paths, so one person on two of a game's pages counts twice (an upper bound).
    pages = {}
    for d, path, views, users in run(["date", "pagePath"], ["screenPageViews", "activeUsers"]):
        segs = [x for x in path.split("?")[0].split("/") if x]
        if segs and segs[0] in ("ko", "en"):
            segs = segs[1:]
        game = (slugs or {}).get(segs[0]) if segs else None
        if game:
            k = (iso(d), game)
            a = pages.setdefault(k, [0, 0])
            a[0] += views
            a[1] += users
    out = {
        "game_pages": [[d, g, int(v[0]), int(v[1])] for (d, g), v in sorted(pages.items())],  # date, game, views, users (summed)
        "daily": daily,  # date, activeUsers, newUsers, sessions, views, engagedSessions, engagementSeconds
        "channels": per_day(run(["date", "sessionDefaultChannelGroup"], ["sessions"]), 8),
        "sources": per_day(run(["date", "sessionSourceMedium"], ["sessions"]), 25),
        "landing": per_day(run(["date", "landingPage"], ["sessions"]), 30, clean_path),
        "countries": per_day(run(["date", "country"], ["activeUsers"]), 12),
        "devices": per_day(run(["date", "deviceCategory"], ["activeUsers"]), 5),
        "hours": [[k[0], k[1], int(v)] for k, v in sorted(hours.items())],  # isodow, hour, sessions (last 28 days)
    }
    return out


# ---------------------------------------------------------------- Search Console

def gsc_data():
    import google.auth
    import google.auth.transport.requests as tr
    creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/webmasters.readonly"])
    s = tr.AuthorizedSession(creds)
    u = f"https://www.googleapis.com/webmasters/v3/sites/{urllib.parse.quote(GSC_SITE, safe='')}/searchAnalytics/query"

    def q(dims, start, end, limit):
        r = s.post(u, json={"startDate": str(start), "endDate": str(end), "dimensions": dims, "rowLimit": limit, "dataState": "all"}, timeout=60).json()
        if "error" in r:
            raise RuntimeError(r["error"].get("message", "GSC error"))
        return r.get("rows", [])

    today = dt.datetime.now(KST).date()
    daily = [[r["keys"][0], int(r["clicks"]), int(r["impressions"]), round(r["ctr"], 4), round(r["position"], 2)]
             for r in q(["date"], dt.date(2020, 1, 1), today, 25000)]
    daily = [r for r in daily if r[2] > 0 or r[1] > 0] or daily
    if not daily:
        return {"daily": [], "windows": {}}
    # The last two days are still filling in: windows end at the latest day at least two days old.
    first = dt.date.fromisoformat(daily[0][0])
    last = min(dt.date.fromisoformat(daily[-1][0]), today - dt.timedelta(days=2))
    wins = {"7": (last - dt.timedelta(days=6), last), "prev7": (last - dt.timedelta(days=13), last - dt.timedelta(days=7)),
            "30": (last - dt.timedelta(days=29), last), "90": (last - dt.timedelta(days=89), last), "all": (first, last)}
    row = lambda r: [r["keys"][0], int(r["clicks"]), int(r["impressions"]), round(r["ctr"], 4), round(r["position"], 1)]
    windows = {k: {"start": str(a), "end": str(b), "queries": [row(r) for r in q(["query"], a, b, 100)],
                   "pages": [[urllib.parse.urlparse(r["keys"][0]).path or "/"] + row(r)[1:] for r in q(["page"], a, b, 50)]}
               for k, (a, b) in wins.items()}
    return {"daily": daily, "windows": windows}  # daily: date, clicks, impressions, ctr, position


# ---------------------------------------------------------------- game update notes + catalog (from the repo)

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
GIT = shutil.which("git") or "/usr/bin/git"


def repo_text(rel):
    """The file as it is on origin/main (the job's worktree is pinned to one merge, while the update notes change
    every day), else the local copy. Returns (text, source)."""
    try:
        subprocess.run([GIT, "-C", REPO, "fetch", "-q", "origin", "main"], capture_output=True, timeout=90, check=True)
        p = subprocess.run([GIT, "-C", REPO, "show", f"origin/main:{rel}"], capture_output=True, text=True, timeout=30)
        if p.returncode == 0 and p.stdout:
            return p.stdout, "origin/main"
    except Exception:
        pass
    with open(os.path.join(REPO, rel), encoding="utf-8") as f:
        return f.read(), "local"


def snake(catalog_id):
    """Catalog ids are camelCase, records and update logs snake_case (same rule as updateLogKey in gameUpdates.ts)."""
    return {"blackWhite2": "black_white_2"}.get(catalog_id) or re.sub(r"[A-Z]", lambda m: "_" + m.group(0).lower(), catalog_id)


def catalog_slugs():
    """URL slug → game id, from src/lib/gameCatalog.ts ({ id: 'hitStay', href: '/hit-stay', … })."""
    text, _ = repo_text("src/lib/gameCatalog.ts")
    return {href.strip("/"): snake(cid) for cid, href in re.findall(r"\{\s*id:\s*'([A-Za-z0-9]+)',\s*href:\s*'(/[^']*)'", text)}


NOTE = re.compile(r"date:\s*'(\d{2})/(\d{2})'.*?ko:\s*\{\s*title:\s*'((?:[^'\\]|\\.)*)'", re.S)
# Shared note lists in gameUpdates.ts → the game list they are added to ('*' = every game with a log).
SHARED = [("ROOM_CHAT_NOTE", "친구·오픈 대전 (공통)", "ROOM_GAMES+hidden_word,hidden_word_plus"),
          ("ROOM_NOTES", "친구·오픈 대전 (공통)", "ROOM_GAMES"),
          ("STONE_ICON_NOTES", "아이콘 돌 게임 (공통)", "STONE_ICON_GAMES"),
          ("FLAG_APPEAL_NOTES", "퍼즐 게임 (공통)", "FLAG_APPEAL_GAMES"),
          ("FOCUS_NOTES", "모든 게임 (공통)", "*")]


def update_notes():
    """Every entry of src/lib/gameUpdates.ts: per game [MM/DD, title], and the shared lists with the games they reach."""
    text, src = repo_text("src/lib/gameUpdates.ts")
    unq = lambda t: re.sub(r"\\(.)", r"\1", t)
    m = re.search(r"export const GAME_UPDATES[^=]*= \{\n(.*?)^\};", text, re.S | re.M)
    games = []
    if m:
        parts = re.split(r"^  ([a-z0-9_]+): \{\n", m.group(1), flags=re.M)
        for key, body in zip(parts[1::2], parts[2::2]):
            name = re.search(r"name:\s*\{\s*ko:\s*'((?:[^'\\]|\\.)*)'", body)
            games.append({"game": key, "name": unq(name.group(1)) if name else key,
                          "items": [[f"{a}/{b}", unq(t)] for a, b, t in NOTE.findall(body)]})
    lists = {}
    for lname in ("STONE_ICON_GAMES", "FLAG_APPEAL_GAMES"):
        g = re.search(rf"const {lname}\s*=\s*\[(.*?)\]", text, re.S)
        lists[lname] = re.findall(r"'([a-z0-9_]+)'", g.group(1)) if g else []
    rg = re.search(r"const ROOM_GAMES[^=]*= \{\n(.*?)^\};", text, re.S | re.M)
    lists["ROOM_GAMES"] = re.findall(r"^\s*([a-z0-9_]+):\s*\{", rg.group(1), re.M) if rg else []
    shared = []
    for const, label, scope in SHARED:
        b = re.search(rf"const {const}: GameUpdate(?:\[\])? = (.*?)^[\]}}];", text, re.S | re.M)
        if not b:
            continue
        if scope == "*":
            reach = "*"
        else:
            base, _, extra = scope.partition("+")
            reach = lists.get(base, []) + [x for x in extra.split(",") if x]
        shared.append({"id": const, "label": label, "games": reach,
                       "items": [[f"{a}/{b2}", unq(t)] for a, b2, t in NOTE.findall(b.group(1))]})
    return {"source": src, "games": games, "shared": shared}


# ---------------------------------------------------------------- snapshots (point-in-time counters, aggregate only)

def update_history(db):
    """Counters that the DB does not keep per day (the lounge keeps only its last 50 messages):
    one value per collection day, in history.json next to raw.json."""
    path = os.path.join(OUT_DIR, "history.json")
    hist = json.load(open(path)) if os.path.exists(path) else {}
    today = dt.datetime.now(KST).date().isoformat()
    for key, val in (("lounge_seq", db.get("lounge_seq")), ("members_total", db.get("members_total")),
                     ("supporters_total", (db.get("supporters") or {}).get("total"))):
        if val is not None:
            hist.setdefault(key, {})[today] = val
    with open(path + ".tmp", "w") as f:
        json.dump(hist, f, ensure_ascii=False, indent=0)
    os.replace(path + ".tmp", path)
    return hist


def safe(name, fn, errors):
    try:
        return fn()
    except Exception as e:  # one source failing must not drop the others
        errors[name] = f"{type(e).__name__}: {str(e)[:240]}"
        print(f"[collect] {name} failed: {errors[name]}", file=sys.stderr)
        return None


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    errors = {}
    db = safe("db", db_data, errors)
    slugs = safe("catalog", catalog_slugs, errors) or {}
    notes = safe("updates", update_notes, errors)
    ga = safe("ga", lambda: ga_data(slugs), errors)
    gsc = safe("gsc", gsc_data, errors)
    hist = safe("history", lambda: update_history(db), errors) if db else None
    raw = {"generated_at": dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "today": dt.datetime.now(KST).date().isoformat(),
           "db": db, "ga": ga, "gsc": gsc, "updates": notes, "history": hist, "errors": errors}
    path = os.path.join(OUT_DIR, "raw.json")
    with open(path + ".tmp", "w") as f:
        json.dump(raw, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(path + ".tmp", path)
    print(path)
    sys.exit(1 if db is None and ga is None and gsc is None else 0)
