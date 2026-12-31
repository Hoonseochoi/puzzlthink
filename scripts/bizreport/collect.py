"""퍼즐띵크 사업보고서 — collector. Read-only on every source; aggregates only (no ids, nicknames, emails, IPs),
plus the texts of new game reviews without their authors.

  scripts/bizreport/run.sh collect [--day YYYY-MM-DD]      (default: yesterday, KST)

Updates series.json, writes days/<day>/facts.json once, and fills days/<older day>/final.json once Google's numbers
for that day have settled. Reuses the data functions of scripts/report/make_report.py (AdSense) and
scripts/dashboard/collect.py (update notes, page paths). A source that fails is recorded in facts["errors"].
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "report")]
import importlib.util  # noqa: E402

from common import ADS_FIRST_FULL_DAY, ARCHIVE_START, BIZ, KST, REPO, SERIES_START, day_path, days_between, load, now, parse_day, ratio, save, shift  # noqa: E402
import make_report as mr  # noqa: E402
import playapp  # noqa: E402
import reviews  # noqa: E402
import adwatch  # noqa: E402
import stock  # noqa: E402

# 퍼즐의 탑 100층: climbers whose tribute column is not out yet, and what they answered (tower_tributes; null = not answered)
TRIBUTE_SQL = """select coalesce(json_agg(json_build_object('name', public.member_nick(t.user_id), 'cleared', to_char(t.reached_at at time zone 'Asia/Seoul', 'MM/DD HH24:MI'), 'wants', r.wants) order by t.reached_at), '[]'::json)
  from public.tower_progress t left join public.tower_tributes r on r.user_id = t.user_id
 where t.best >= 100 and r.wants is distinct from false and not exists (select 1 from public.column_subjects c where c.user_id = t.user_id and c.slug like '%-tower-100')"""

_spec = importlib.util.spec_from_file_location("dash_collect", os.path.join(HERE, "..", "dashboard", "collect.py"))
dash = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dash)

GAME_KO = {**mr.GAME_KO, "missing_study": "퍼즐 크라임", "region_war": "지역대전"}
EN = {"US": "미국", "CA": "캐나다", "GB": "영국", "AU": "호주", "NZ": "뉴질랜드", "IE": "아일랜드"}
CONTENT_PAGES = {"region_war": "region-war", "puzzle_tower": "puzzle-tower", "puzzle_crime": "(puzzle-crime|missing-study|sleepless|puzzle-contest)", "ranking": "ranking"}


# ---------------------------------------------------------------- DB (read-only)

def sql(query):
    """One JSON value from the live DB, inside a read-only transaction."""
    text = f"begin transaction read only;\nset local statement_timeout = '90s';\n{query};\ncommit;"
    p = subprocess.run([dash.DOCKER, "exec", "-i", "supabase-db", "psql", "-U", "postgres", "-d", "postgres", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                       input=text, capture_output=True, text=True, timeout=180)
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip()[:300])
    return json.loads(p.stdout)


SERIES_SQL = r"""
with span as (select generate_series(date '{a}', date '{b}', '1 day')::date d),
act as (select distinct user_id, day from public.activity_days where day between date '{a}' - 8 and date '{b}' + 1),
gm as (select distinct user_id, game, (played_at at time zone 'Asia/Seoul')::date d from public.game_results
        where played_at >= (date '{a}')::timestamp at time zone 'Asia/Seoul'),
su as (select id, (created_at at time zone 'Asia/Seoul')::date d from public.profiles
        where created_at >= (date '{a}' - 1)::timestamp at time zone 'Asia/Seoul'),
rv as (select (c at time zone 'Asia/Seoul')::date d from (""" + reviews.ROWS + r""") x)
select json_object_agg(s.d, json_build_object(
  'visits', (select count from public.daily_visits v where v.day = s.d),
  'signups', (select count(*) from su where su.d = s.d),
  'reviews', (select count(*) from rv where rv.d = s.d),
  'signups_back1', (select count(*) from su where su.d = s.d and exists (select 1 from act a where a.user_id = su.id and a.day = s.d + 1)),
  'members', (select count(*) from act where day = s.d),
  'member_secs', (select sum(seconds) from public.activity_days a where a.day = s.d),
  -- return rate: members active on day d who came back the next day / within the next 7 days
  'back1', (select count(*) from act x where x.day = s.d and exists (select 1 from act y where y.user_id = x.user_id and y.day = s.d + 1)),
  'back7', (select count(*) from act x where x.day = s.d and exists (select 1 from public.activity_days y where y.user_id = x.user_id and y.day between s.d + 1 and s.d + 7)),
  'modes', (select json_object_agg(mode, n) from (select mode, sum(count) n from public.game_plays_daily p where p.day = s.d group by 1) t),
  'games', (select json_object_agg(game, n) from (select game, sum(count) n from public.game_plays_daily p where p.day = s.d group by 1) t),
  'game_members', (select json_object_agg(game, json_build_array(n, back)) from (
      select g.game, count(*) n, count(*) filter (where exists (select 1 from gm h where h.user_id = g.user_id and h.game = g.game and h.d = s.d + 1)) back
        from gm g where g.d = s.d group by 1) t)
)) from span s
"""

FUNNEL_SQL = r"""
with b as (select (date '{d}')::timestamp at time zone 'Asia/Seoul' s, (date '{d}' + 1)::timestamp at time zone 'Asia/Seoul' e),
p as (select n, x.starts, x.ends from generate_series(1, public.piece_period_of((select s from b))) n, public.piece_period_bounds(n) x
       where x.starts <= (select s from b) and x.ends > (select s from b)),
cur as (select * from public.piece_race_rows((select n from p), (select e from b))),
prv as (select * from public.piece_race_rows((select n from p), (select s from b))),
lastw as (select * from public.piece_race_rows((select n - 1 from p), (select e - interval '7 days' from b))),
rs as (select * from public.rw_seasons where starts_at < (select e from b) and ends_at > (select s from b) order by starts_at desc limit 1),
rtry as (
  select user_id from public.fog_runs, b where rw_season is not null and started_at >= b.s and started_at < b.e
  union all select user_id from public.td_runs, b where rw_season is not null and started_at >= b.s and started_at < b.e
  union all select user_id from public.slither_runs, b where kind = 'region' and started_at >= b.s and started_at < b.e),
ta as (select * from public.tower_attempts, b where started_at >= b.s and started_at < b.e)
select json_build_object(
  'piece', json_build_object(
     'week', (select n from p), 'day_no', (select (date '{d}' - (starts at time zone 'Asia/Seoul')::date) + 1 from p),
     'players', (select count(*) from cur where pieces > 0), 'players_prev', (select count(*) from prv where pieces > 0),
     'pieces', (select coalesce(sum(pieces), 0) from cur), 'pieces_prev', (select coalesce(sum(pieces), 0) from prv),
     'top10', (select coalesce(sum(pieces), 0) from (select pieces from cur order by pieces desc limit 10) t),
     'leader', (select max(pieces) from cur),
     'lastweek_players', (select count(*) from lastw where pieces > 0), 'lastweek_pieces', (select coalesce(sum(pieces), 0) from lastw),
     'spenders', (select count(distinct user_id) from public.piece_spends, b where spent_at >= b.s and spent_at < b.e),
     'spent', (select coalesce(sum(amount), 0) from public.piece_spends, b where spent_at >= b.s and spent_at < b.e)),
  'region', json_build_object(
     'season', (select id from rs), 'mode', (select mode from rs),
     'day_no', (select (date '{d}' - (starts_at at time zone 'Asia/Seoul')::date) + 1 from rs),
     'members', (select count(*) from public.rw_members m, b where m.season = (select id from rs) and m.joined_at < b.e),
     'joined', (select count(*) from public.rw_members m, b where m.season = (select id from rs) and m.joined_at >= b.s and m.joined_at < b.e),
     'challengers', (select count(distinct user_id) from rtry), 'tries', (select count(*) from rtry),
     'takers', (select count(distinct user_id) from public.rw_log l, b where l.at >= b.s and l.at < b.e and l.kind in ('claim', 'capture')),
     'captures', (select count(*) from public.rw_log l, b where l.at >= b.s and l.at < b.e and l.kind in ('claim', 'capture'))),
  'tower', json_build_object(
     'climbers', (select count(distinct user_id) from ta), 'attempts', (select count(*) from ta),
     'clears', (select count(*) from ta where result = 'clear'),
     'new_climbers', (select count(*) from (select user_id, min(started_at) f from public.tower_attempts group by 1) t, b where f >= b.s and f < b.e),
     'total_climbers', (select count(distinct user_id) from public.tower_attempts, b where started_at < b.e),
     'reach', (select json_build_object('f10', count(*) filter (where m >= 10), 'f30', count(*) filter (where m >= 30), 'f50', count(*) filter (where m >= 50), 'f100', count(*) filter (where m >= 100))
                 from (select user_id, max(floor) m from public.tower_attempts, b where result = 'clear' and finished_at < b.e group by 1) t),
     'wall', (select json_agg(t) from (select floor, max(game) game, count(*) tries, count(distinct user_id) people, count(*) filter (where result = 'clear') clears
                from ta group by floor having count(*) >= 15 order by (count(*) filter (where result = 'clear'))::float / count(*) limit 3) t)),
  'crime', (select json_object_agg(ep, json_build_object(
       'starts', (select count(*) from public.ms_runs r, b where r.episode = ep and r.redo_of is null and r.started_at >= b.s and r.started_at < b.e),
       'redo', (select count(*) from public.ms_runs r, b where r.episode = ep and r.redo_of is not null and r.started_at >= b.s and r.started_at < b.e),
       'finishes', (select count(*) from public.ms_runs r, b where r.episode = ep and r.finished_at >= b.s and r.finished_at < b.e))) from unnest(array['ep1', 'ep2']) ep),
  'share', json_build_object(
     'by', (select coalesce(json_object_agg(k, n), '{{}}') from (select channel || ' ' || kind k, sum(count) n from public.share_events_daily where day = date '{d}' group by 1) t),
     'popup_seen', (select count(*) from public.share_event_seen, b where seen_at >= b.s and seen_at < b.e),
     'claims', (select count(*) from public.share_event_claims, b where claimed_at >= b.s and claimed_at < b.e),
     'claims_total', (select count(*) from public.share_event_claims, b where claimed_at < b.e))
)
"""


# ---------------------------------------------------------------- GA4

class GA:
    def __init__(self):
        from google.analytics.data_v1beta import BetaAnalyticsDataClient
        self.c = BetaAnalyticsDataClient()

    def rows(self, dims, mets, a, b, limit=10000, contains=None):
        from google.analytics.data_v1beta.types import DateRange, Dimension, Filter, FilterExpression, Metric, RunReportRequest
        f = None
        if contains:
            f = FilterExpression(filter=Filter(field_name=contains[0], string_filter=Filter.StringFilter(match_type=Filter.StringFilter.MatchType.PARTIAL_REGEXP, value=contains[1])))
        r = self.c.run_report(RunReportRequest(property=mr.GA_PROPERTY, date_ranges=[DateRange(start_date=str(a), end_date=str(b))], dimension_filter=f,
                                               dimensions=[Dimension(name=d) for d in dims], metrics=[Metric(name=m) for m in mets], limit=limit))
        return [[v.value for v in w.dimension_values] + [float(v.value) for v in w.metric_values] for w in r.rows]


iso = lambda d: f"{d[:4]}-{d[4:6]}-{d[6:]}"


def ga_series(ga, a, b):
    out = {d: {} for d in days_between(a, b)}
    for d, au, nu, se, vi, en, es, dur in ga.rows(["date"], ["activeUsers", "newUsers", "sessions", "screenPageViews", "engagedSessions", "userEngagementDuration", "averageSessionDuration"], a, b):
        out[iso(d)].update(users=int(au), new=int(nu), sessions=int(se), views=int(vi), engaged=int(en), eng_secs=int(es), avg_session=round(dur, 1))
    for d, ch, s in ga.rows(["date", "sessionDefaultChannelGroup"], ["sessions"], a, b):
        out[iso(d)].setdefault("channels", {})[ch] = int(s)
    for d, cc, u in ga.rows(["date", "countryId"], ["activeUsers"], a, b):
        g = out[iso(d)].setdefault("regions", {"KR": 0, "EN": 0, "other": 0})
        g["KR" if cc == "KR" else "EN" if cc in EN else "other"] += int(u)
    for key, slug in CONTENT_PAGES.items():
        for d, u in ga.rows(["date"], ["activeUsers"], a, b, contains=("pagePath", f"^/(ko|en)/{slug}(/|$)")):
            out[iso(d)].setdefault("pages", {})[key] = int(u)
    return out


def ga_day(ga, day):
    d0, d1, d7 = str(day), shift(day, -1), shift(day, -7)
    prev = lambda dims: {tuple(r[:len(dims)]): r[len(dims)] for r in ga.rows(dims, ["sessions"], d1, d1)}
    ch_prev, sm_prev = prev(["sessionDefaultChannelGroup"]), prev(["sessionSourceMedium"])
    ch_week = {r[0]: r[1] / 7 for r in ga.rows(["sessionDefaultChannelGroup"], ["sessions"], d7, d1)}
    channels = {}
    for ch, s, en, dur in ga.rows(["sessionDefaultChannelGroup"], ["sessions", "engagedSessions", "averageSessionDuration"], d0, d0):
        channels[ch] = {"name": mr.CH_KO.get(ch, ch), "sessions": int(s), "prev": int(ch_prev.get((ch,), 0)), "avg7": round(ch_week.get(ch, 0), 1),
                        "engaged_rate": ratio(en, s), "avg_session": round(dur), "landing": []}
    land = {}
    for ch, path, s in ga.rows(["sessionDefaultChannelGroup", "landingPage"], ["sessions"], d0, d0):
        if path != "(not set)":
            k = (ch, dash.clean_path(path))
            land[k] = land.get(k, 0) + int(s)
    for (ch, path), s in sorted(land.items(), key=lambda t: -t[1]):
        if ch in channels and len(channels[ch]["landing"]) < 6:
            channels[ch]["landing"].append([path, s])
    sources = [{"name": r[0], "sessions": int(r[1]), "prev": int(sm_prev.get((r[0],), 0)), "engaged_rate": ratio(r[2], r[1])}
               for r in sorted(ga.rows(["sessionSourceMedium"], ["sessions", "engagedSessions"], d0, d0), key=lambda r: -r[1])[:20]]
    c_prev = {r[0]: r[1] for r in ga.rows(["countryId"], ["activeUsers"], d1, d1)}
    countries = {}
    for cc, name, u, s, en, es in sorted(ga.rows(["countryId", "country"], ["activeUsers", "sessions", "engagedSessions", "userEngagementDuration"], d0, d0), key=lambda r: -r[2])[:25]:
        countries[cc] = {"name": mr.COUNTRY_KO.get(cc, name), "users": int(u), "prev": int(c_prev.get(cc, 0)), "sessions": int(s), "engaged_rate": ratio(en, s), "secs_per_user": round(es / u) if u else None}
    hour = lambda a, b, n: {int(h): round(u / n, 1) for h, u in ga.rows(["hour"], ["activeUsers"], a, b)}
    fill = lambda m: [m.get(h, 0) for h in range(24)]
    # summed over seven single days: activeUsers per hour is counted within each day
    week = {}
    for _, h, u in ga.rows(["date", "hour"], ["activeUsers"], d7, d1):
        week[int(h)] = week.get(int(h), 0) + u / 7
    hours = {"today": fill(hour(d0, d0, 1)), "prev": fill(hour(d1, d1, 1)), "avg7": [round(x, 1) for x in fill(week)]}
    devices = {r[0]: int(r[1]) for r in ga.rows(["deviceCategory"], ["activeUsers"], d0, d0)}
    return {"channels": channels, "sources": sources, "countries": countries, "hours": hours, "devices": devices}


# ---------------------------------------------------------------- Search Console
# Its days are US Pacific days and take about two days to settle; `metadata.firstIncompleteDate` says where final ends.

class GSC:
    def __init__(self):
        import google.auth
        import google.auth.transport.requests as tr
        creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/webmasters.readonly"])
        self.s = tr.AuthorizedSession(creds)
        self.u = f"https://www.googleapis.com/webmasters/v3/sites/{urllib.parse.quote(mr.GSC_SITE, safe='')}/searchAnalytics/query"
        meta = self.raw(["date"], shift(now().date(), -6), now().date(), 20).get("metadata") or {}
        self.final_to = shift(meta["firstIncompleteDate"], -1) if meta.get("firstIncompleteDate") else shift(now().date(), -3)

    def raw(self, dims, a, b, limit):
        r = self.s.post(self.u, json={"startDate": str(a), "endDate": str(b), "dimensions": dims, "rowLimit": limit, "dataState": "all"}, timeout=60).json()
        if "error" in r:
            raise RuntimeError(r["error"].get("message", "Search Console error")[:200])
        return r

    def q(self, dims, a, b, limit=1000):
        return [(r["keys"], int(r["clicks"]), int(r["impressions"]), r["position"]) for r in self.raw(dims, a, b, limit).get("rows", [])]


page_path = lambda u: urllib.parse.unquote(urllib.parse.urlparse(u).path or "/")
COUNTRY3 = {"kor": "KR", "usa": "US", "can": "CA", "gbr": "GB", "aus": "AU", "nzl": "NZ", "irl": "IE", "jpn": "JP", "sgp": "SG", "deu": "DE", "fra": "FR", "twn": "TW", "hkg": "HK", "nld": "NL", "vnm": "VN", "idn": "ID", "ind": "IN", "phl": "PH", "mys": "MY", "tha": "TH", "bra": "BR", "esp": "ES", "ita": "IT", "chn": "CN", "pol": "PL", "aut": "AT", "bel": "BE", "are": "AE", "prt": "PT", "che": "CH", "swe": "SE", "nor": "NO", "dnk": "DK", "fin": "FI", "rus": "RU", "ukr": "UA", "sau": "SA", "zaf": "ZA", "arg": "AR", "chl": "CL", "col": "CO", "rou": "RO", "hun": "HU", "cze": "CZ", "grc": "GR", "isr": "IL", "egy": "EG", "bgd": "BD", "pak": "PK", "tur": "TR", "mex": "MX"}


def gsc_series(gsc, a, b):
    out = {}
    for (d,), c, i, pos in gsc.q(["date"], a, b):
        out[d] = {"clicks": c, "impressions": i, "position": round(pos, 2), "final": d <= gsc.final_to, "pages": {}}
    for (d, page), c, i, pos in gsc.q(["date", "page"], a, b, 25000):
        p = out.get(d, {}).get("pages")
        if p is not None and (c or i >= 5):
            e = p.setdefault(page_path(page), [0, 0])
            e[0] += c
            e[1] += i
    return out


BRAND = re.compile(r"퍼즐\s*띵|puzz?le?\s*th?ink|^site:", re.I)


def gsc_day(gsc, day):
    """The search section for one settled day (queries, pages, countries) plus two-week lists that end on it."""
    d0, d1, a14 = str(day), shift(day, -1), shift(day, -13)
    row = lambda c, i, p: {"clicks": c, "impressions": i, "ctr": ratio(c, i), "position": round(p, 1)}
    prev = {k[0]: (c, i) for k, c, i, _ in gsc.q(["query"], d1, d1, 1000)}
    queries = {}
    for (q,), c, i, p in sorted(gsc.q(["query"], d0, d0, 1000), key=lambda r: (-r[1], -r[2]))[:30]:
        queries[q] = {**row(c, i, p), "prev_clicks": prev.get(q, (0, 0))[0]}
    pages = {}
    for (u,), c, i, p in sorted(gsc.q(["page"], d0, d0, 200), key=lambda r: -r[1])[:15]:
        pages[page_path(u)] = row(c, i, p)
    countries = {}
    for (cc,), c, i, p in sorted(gsc.q(["country"], d0, d0, 250), key=lambda r: (-r[1], -r[2]))[:12]:
        countries[COUNTRY3.get(cc, cc.upper())] = row(c, i, p)
    # low CTR: against this site's own typical CTR at the same position, over two weeks
    # (our own name is left out: people searching for it nearly always click, which would lift "typical")
    pool = [r for r in gsc.q(["query"], a14, d0, 1000) if r[2] >= 60 and r[3] <= 12 and not BRAND.search(r[0][0])]
    bucket = lambda p: 1 if p < 1.5 else 2 if p < 2.5 else 3 if p < 4 else 5 if p < 7 else 9
    tot = {}
    for _, c, i, p in pool:
        t = tot.setdefault(bucket(p), [0, 0])
        t[0] += c
        t[1] += i
    low = []
    for (q,), c, i, p in pool:
        typical = tot[bucket(p)][0] / tot[bucket(p)][1]
        if c / i < typical * 0.5:
            low.append((typical * i - c, q, {**row(c, i, p), "typical_ctr": round(typical, 4), "missed_clicks": round(typical * i - c)}))
    low = {q: r for _, q, r in sorted(low, key=lambda t: -t[0])[:12]}
    overseas = {}
    for (q, cc), c, i, p in gsc.q(["query", "country"], a14, d0, 25000):
        if cc != "kor":
            o = overseas.setdefault(q, [0, 0, 0.0, {}])
            o[0] += c
            o[1] += i
            o[2] += p * i
            o[3][COUNTRY3.get(cc, cc.upper())] = o[3].get(COUNTRY3.get(cc, cc.upper()), 0) + i
    top = sorted(overseas.items(), key=lambda t: (-t[1][0], -t[1][1]))[:20]
    overseas = {q: {**row(o[0], o[1], o[2] / o[1]), "countries": sorted(o[3], key=lambda k: -o[3][k])[:3]} for q, o in top}
    return {"day": d0, "range14": [a14, d0], "queries": queries, "pages": pages, "countries": countries, "low_ctr": low, "overseas": overseas}


# ---------------------------------------------------------------- AdSense

def ads_series():
    """Everything saved in the private AdSense folder: {day: {total, units, countries}}."""
    out = {}
    if os.path.isdir(mr.ADS_DIR):
        for f in sorted(os.listdir(mr.ADS_DIR)):
            if re.fullmatch(r"\d{4}-\d\d-\d\d\.json", f):
                j = load(os.path.join(mr.ADS_DIR, f))
                out[f[:10]] = {k: j[k] for k in ("total", "units", "countries") if k in j}
    return out


def ads_day(series, day):
    a = (series.get(str(day)) or {}).get("ads")
    if not a:
        return None
    t = a["total"]
    plays = sum((series[str(day)].get("games") or {}).values())

    def derive(x, clicks_all=None):
        r = dict(x, ctr=ratio(x["clicks"], x["impressions"], 5), imp_rpm=ratio(x["earnings"] * 1000, x["impressions"], 3))
        if x.get("pageviews"):
            r["page_rpm"] = ratio(x["earnings"] * 1000, x["pageviews"], 3)
        if clicks_all is not None:
            r["click_share"] = ratio(x["clicks"], clicks_all)
        return r
    # (a unit's "page views" in AdSense are not views of the pages it sits on, so no page RPM per unit)
    units = {k: {**derive({x: y for x, y in v.items() if x != "pageviews"}, t["clicks"]), "name": mr.UNIT_KO.get(k, k), "earn_share": ratio(v["earnings"], t["earnings"])} for k, v in sorted((a.get("units") or {}).items(), key=lambda t: -t[1]["earnings"])}
    countries = {k: {**derive(v, t["clicks"]), "name": mr.COUNTRY_KO.get(k, k), "earn_share": ratio(v["earnings"], t["earnings"])} for k, v in sorted((a.get("countries") or {}).items(), key=lambda t: (-t[1]["earnings"], -t[1]["impressions"]))[:20]}
    en = [v for k, v in (a.get("countries") or {}).items() if k in EN]
    en_total = derive({f: round(sum(v[f] for v in en), 4) for f in ("earnings", "pageviews", "impressions", "clicks")}, t["clicks"]) if en else None
    return {"total": {**derive(t), "per_1000_plays": ratio(t["earnings"] * 1000, plays, 3)}, "units": units, "countries": countries, "english": en_total,
            "partial": str(day) < ADS_FIRST_FULL_DAY}


def ads_watch(series, day):
    saved = lambda d: load(os.path.join(mr.ADS_DIR, f"{d}.json"))
    week = [_dig(series, (shift(day, -i), "ads", "total", "clicks")) for i in range(1, 8) if shift(day, -i) >= ADS_FIRST_FULL_DAY]
    before = saved(shift(day, -1)) or {}
    known = next((j["limited"] for j in (saved(shift(day, -i)) or {} for i in range(1, 15)) if j.get("limited") is not None), None)  # a missed morning leaves a gap
    return adwatch.watch(saved(day), {**before, "limited": known}, [c for c in week if c is not None], mr.UNIT_KO)


# ---------------------------------------------------------------- what shipped

AD_FILE = re.compile(r"(^|/)(Ad[A-Z]\w*|ads?|adsense|PlayAreaAd|DockGameAd)", re.I)


def shipped(day):
    """Every first-parent commit on origin/main that day (KST), plus the player notes dated that day."""
    git = lambda *a: subprocess.run([dash.GIT, "-C", REPO, *a], capture_output=True, text=True, timeout=60, check=True).stdout
    a = dt.datetime.combine(dt.date.fromisoformat(str(day)), dt.time(), KST)
    merges = []
    for line in git("log", "--first-parent", f"--since={(a - dt.timedelta(days=2)).isoformat()}", f"--until={(a + dt.timedelta(days=2)).isoformat()}", "--format=%H%x1f%cI%x1f%P%x1f%s", "origin/main").splitlines():
        h, when, parents, subject = line.split("\x1f")
        t = dt.datetime.fromisoformat(when).astimezone(KST)
        if str(t.date()) != str(day):
            continue
        m = {"hash": h[:8], "time": t.strftime("%H:%M"), "subject": subject, "prs": [int(n) for n in re.findall(r"#(\d+)", subject)]}
        if " " in parents:
            p1 = parents.split()[0]
            m["commits"] = git("log", "--no-merges", "--format=%s", f"{p1}..{h}").splitlines()[:8]
            files = git("diff", "--name-only", p1, h).splitlines()
        else:
            files = git("show", "--name-only", "--format=", h).splitlines()
        m["files"] = len(files)
        m["areas"] = sorted({"/".join(f.split("/")[:4]) for f in files})[:12]
        m["touches_ads"] = any(AD_FILE.search(f) for f in files)
        merges.append(m)
    merges.reverse()
    key = f"{str(day)[5:7]}/{str(day)[8:10]}"
    notes = dash.update_notes()
    out = [{"game": g["game"], "name": g["name"], "titles": [t for d, t in g["items"] if d == key]} for g in notes["games"]]
    out += [{"game": s["id"], "name": s["label"], "titles": [t for d, t in s["items"] if d == key]} for s in notes["shared"]]
    return {"merges": merges, "notes": [n for n in out if n["titles"]]}


# ---------------------------------------------------------------- facts of one day

def change(series, day, get):
    val = lambda d: get(series[d]) if d in series else None
    week = [v for v in (val(shift(day, -i)) for i in range(1, 8)) if v is not None]
    return {"value": val(str(day)), "prev": val(shift(day, -1)), "avg7": round(sum(week) / len(week), 4) if week else None}


JOB_LOGIN_KO = {"job_print": "인쇄 버튼", "job_pdf": "PDF 버튼", "job_mock_start": "모의고사 시작 화면", "job_mock_result": "모의고사 결과 화면",
                "job_records": "기록실", "job_other": "머리줄·메뉴 등", "job_member": "이미 로그인한 회원"}


def job_login(d):
    """취업띵크 sign-ins of the day by button and step (job_login_daily, counts only). None before the table exists."""
    rows = sql(f"""select coalesce(json_agg(json_build_object('source', source, 'event', event, 'count', count)), '[]'::json)
                   from public.job_login_daily where day = date '{d}'""")
    out = {}
    for r in rows:
        out.setdefault(r["source"], {})[r["event"]] = r["count"]
    steps = ("shown", "tapped", "signed_in_new", "signed_in_returning", "printed", "downloaded")
    return [{"source": k, "name": JOB_LOGIN_KO.get(k, k), **{e: v.get(e, 0) for e in steps}} for k, v in sorted(out.items())]


def day_facts(series, day, ga, gsc, errors):
    d = str(day)
    s = series[d]
    dig = lambda *ks: (lambda r: _dig(r, ks))
    plays = lambda r: sum(r["games"].values()) if r.get("games") else None
    f = {"day": d, "collected_at": now().strftime("%Y-%m-%d %H:%M")}

    def attempt(name, fn):
        try:
            return fn()
        except Exception as e:  # one source failing must not drop the others
            errors[name] = f"{type(e).__name__}: {str(e)[:200]}"
            return None

    # search: the newest settled day (Search Console lags); the day itself is filled in later by final.json
    sday = None
    if gsc:
        sday = min(d, gsc.final_to)
        f["search"] = attempt("gsc", lambda: gsc_day(gsc, sday))
    if f.get("search"):
        f["search"]["is_report_day"] = sday == d
        f["search"]["total"] = change(series, sday, dig("gsc", "clicks"))
        f["search"]["impressions"] = change(series, sday, dig("gsc", "impressions"))
        f["search"]["position"] = change(series, sday, dig("gsc", "position"))
        f["search"]["ctr"] = change(series, sday, lambda r: ratio(_dig(r, ("gsc", "clicks")) or 0, _dig(r, ("gsc", "impressions")) or 0))
    f["headline"] = {
        "visits": change(series, d, dig("visits")), "ga_users": change(series, d, dig("ga", "users")),
        "signups": change(series, d, dig("signups")), "plays": change(series, d, plays),
        "revenue": change({k: v for k, v in series.items() if k >= ADS_FIRST_FULL_DAY or k == d}, d, dig("ads", "total", "earnings")),
        "search_clicks": {**(f["search"]["total"] if f.get("search") else {"value": None, "prev": None, "avg7": None}), "day": sday},
    }
    f["traffic"] = attempt("ga", lambda: ga_day(ga, day)) if ga else None
    if f["traffic"]:
        reg = lambda k: change(series, d, dig("ga", "regions", k))
        f["traffic"]["regions"] = {"KR": {"name": "한국", **reg("KR")}, "EN": {"name": "영어권", **reg("EN")}, "other": {"name": "그 외", **reg("other")}}

    games = {}
    for g in {g for i in range(0, 8) for g in (series.get(shift(day, -i), {}).get("games") or {})}:
        c = change(series, d, lambda r, g=g: r["games"].get(g, 0) if r.get("games") else None)
        if c["value"] or (c["avg7"] or 0) >= 1:
            mem = (s.get("game_members") or {}).get(g, [0, 0])
            games[g] = {"name": GAME_KO.get(g, g), **c, "members": mem[0]}
    games = dict(sorted(games.items(), key=lambda t: -(t[1]["value"] or 0)))
    back = lambda n, k: change({x: v for x, v in series.items() if x <= shift(day, -n)}, shift(day, -n), lambda r: ratio(r[k], r["members"]) if r.get("members") else None)
    f["engagement"] = {
        "games": games, "modes": s.get("modes"),
        "members": change(series, d, dig("members")),
        "member_minutes": change(series, d, lambda r: round(r["member_secs"] / r["members"] / 60, 1) if r.get("members") else None),
        "avg_session": change(series, d, dig("ga", "avg_session")),
        "engaged_rate": change(series, d, lambda r: ratio(r["ga"]["engaged"], r["ga"]["sessions"]) if _dig(r, ("ga", "sessions")) else None),
        "engage_minutes_per_user": change(series, d, lambda r: round(r["ga"]["eng_secs"] / r["ga"]["users"] / 60, 2) if _dig(r, ("ga", "users")) else None),
        # who came back: the cohorts whose window closed on this day
        "return1": {**back(1, "back1"), "cohort": shift(day, -1), "base": _dig(series.get(shift(day, -1), {}), ("members",))},
        "return7": {**back(7, "back7"), "cohort": shift(day, -7), "base": _dig(series.get(shift(day, -7), {}), ("members",))},
        "newbie_return1": {**change({x: v for x, v in series.items() if x <= shift(day, -1)}, shift(day, -1), lambda r: ratio(r["signups_back1"], r["signups"]) if r.get("signups") else None),
                           "cohort": shift(day, -1), "base": _dig(series.get(shift(day, -1), {}), ("signups",))},
    }
    f["content"] = attempt("funnel", lambda: sql(FUNNEL_SQL.format(d=d)))
    if f["content"]:
        f["content"]["pages"] = _dig(s, ("ga", "pages")) or {}
        p = f["content"]["piece"]
        p["top10_share"] = ratio(p["top10"], p["pieces"])
        t = f["content"]["tower"]
        t["clear_rate"] = ratio(t["clears"], t["attempts"])
        for w in t.get("wall") or []:
            w["name"], w["rate"] = GAME_KO.get(w["game"], w["game"]), ratio(w["clears"], w["tries"])
    f["app"] = playapp.facts(series, d, change)
    f["reviews"] = attempt("reviews", lambda: reviews.collect(sql, d, GAME_KO, change(series, d, dig("reviews"))))
    f["job_login"] = attempt("job_login", lambda: job_login(d))
    f["ads"] = ads_day(series, day)
    f["ads_watch"] = attempt("ads_watch", lambda: ads_watch(series, d))
    f["stock"] = attempt("stock", lambda: stock.collect(sql, d, GAME_KO, f["collected_at"]))
    f["tributes"] = attempt("tributes", lambda: sql(TRIBUTE_SQL))
    f["shipped"] = attempt("git", lambda: shipped(day))
    f["errors"] = errors
    return f


def _dig(r, ks):
    for k in ks:
        if not isinstance(r, dict) or r.get(k) is None:
            return None
        r = r[k]
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--day", default="yesterday")
    ap.add_argument("--redo", action="store_true", help="only while a day has no analysis yet: take its facts again")
    a = ap.parse_args()
    day = parse_day(a.day)
    if day >= now().date() or day < ARCHIVE_START:
        sys.exit(f"{day} is not a finished day in the archive range")
    errors = {}

    def attempt(name, fn):
        try:
            return fn()
        except Exception as e:
            errors[name] = f"{type(e).__name__}: {str(e)[:200]}"
            print(f"[collect] {name}: {errors[name]}", file=sys.stderr)
            return None

    try:
        mr.ads_api(day)  # saves <day>.json by itself when the login has the adsense.readonly scope
    except Exception as e:
        print(f"[collect] AdSense API not available ({type(e).__name__}); using the saved numbers")

    # ---- series: everything the first time, then the last 12 days (Google keeps revising recent ones)
    path = os.path.join(BIZ, "series.json")
    series = load(path, {})
    last = now().date() - dt.timedelta(days=1)
    start = SERIES_START if not series else max(SERIES_START, min(day, last) - dt.timedelta(days=12))
    ga, gsc = attempt("ga_login", GA), attempt("gsc_login", GSC)
    db = attempt("db", lambda: sql(SERIES_SQL.format(a=start, b=last))) or {}
    gs = (attempt("ga_series", lambda: ga_series(ga, start, last)) if ga else None) or {}
    sc = (attempt("gsc_series", lambda: gsc_series(gsc, start, last)) if gsc else None) or {}
    app_o = (attempt("app_opens", lambda: playapp.opens(ga, SERIES_START, last, iso)) if ga else None) or {}
    app_i = attempt("play_installs", lambda: playapp.installs(SERIES_START, last)) or {}
    ads = ads_series()
    for d in days_between(start, last):
        row = series.setdefault(d, {})
        row.update(db.get(d, {}))
        for k, src in (("ga", gs), ("gsc", sc)):
            if src.get(d):
                row[k] = src[d]
    for d, v in ads.items():
        if d in series:
            series[d]["ads"] = v
    for src in (app_o, app_i):  # the whole range every time: Play fills its days in late
        for d, v in src.items():
            if d in series:
                series[d]["app"] = {**(series[d].get("app") or {}), **v}
    save(path, dict(sorted(series.items())))

    # ---- the day's facts, once
    fpath = day_path(day, "facts.json")
    if os.path.exists(fpath) and not (a.redo and not os.path.exists(day_path(day, "analysis.json"))):
        print(f"[collect] {day}: facts already in the archive, kept")
    else:
        save(fpath, day_facts(series, day, ga, gsc, errors))
        print(f"[collect] {day}: facts saved" + (f" (errors: {errors})" if errors else ""))

    # ---- settle older reports: search numbers of the day itself, GA after two days, AdSense read late
    for d in days_between(ARCHIVE_START, last):
        old = load(day_path(d, "facts.json"))
        if not old:
            continue
        fin = load(day_path(d, "final.json"), {})
        before = len(fin)
        if "search" not in fin and gsc and d <= gsc.final_to and not (old.get("search") or {}).get("is_report_day"):
            r = attempt(f"final {d}", lambda: gsc_day(gsc, d))
            if r:
                g = lambda k: change(series, d, lambda x: _dig(x, ("gsc", k)))
                fin["search"] = {**r, "is_report_day": True, "settled_on": str(now().date()), "total": g("clicks"), "impressions": g("impressions"), "position": g("position"),
                                 "ctr": change(series, d, lambda r: ratio(_dig(r, ("gsc", "clicks")) or 0, _dig(r, ("gsc", "impressions")) or 0))}
        if "ads" not in fin and not old.get("ads") and ads_day(series, d):
            fin["ads"] = {**ads_day(series, d), "settled_on": str(now().date())}
        if "ga" not in fin and str(now().date()) >= shift(d, 3) and old["collected_at"][:10] < shift(d, 3) and _dig(series, (d, "ga", "users")):
            fin["ga"] = {"users": series[d]["ga"]["users"], "sessions": series[d]["ga"]["sessions"], "settled_on": str(now().date())}
        if "app" not in fin and (old.get("app") or {}).get("store") and old["app"]["store"]["day"] != d and _dig(series, (d, "app", "active")) is not None:
            fin["app"] = {**playapp.store(series, d, change), "settled_on": str(now().date())}
        if len(fin) > before:
            save(day_path(d, "final.json"), fin)
            print(f"[collect] {d}: settled {', '.join(fin)}")


if __name__ == "__main__":
    main()
