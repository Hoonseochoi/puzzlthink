"""PUZZLTHINK 지표 대시보드 — build.

Reads raw.json (scripts/dashboard/collect.py), lines every daily series up on one date axis, computes the KPI tiles
and the rule-based 인사이트, and writes a deployable folder: dashboard/ (the static page) + data.json.

  python3 scripts/dashboard/build.py [--raw PATH] [--out DIR]

Defaults: raw = $PUZZLTHINK_DASH_DIR/raw.json, out = $PUZZLTHINK_DASH_DIR/site (both outside the repo).
Python 3.9+, standard library only.
"""
import datetime as dt
import json
import math
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE_SRC = os.path.join(HERE, "..", "..", "dashboard")
DASH_DIR = os.path.expanduser(os.environ.get("PUZZLTHINK_DASH_DIR", "~/.local/share/puzzlthink-dashboard"))

GAME_KO = {
    "wallgo": "벽바둑", "wallgo2": "벽바둑 II", "heavy13": "무거운 13", "janggi": "십이장기", "russian_janggi": "러시아장기",
    "russian_roulette": "러시안 룰렛", "blind_gomoku": "블라인드 오목", "laser_janggi": "레이저 장기", "nemo_count": "네모 세기",
    "black_white": "흑과 백", "black_white_2": "흑과 백 II", "piggy_bank": "돼지 저금통", "hexagon": "헥사곤", "merge2048": "2048",
    "nine_mens_morris": "나인 멘스 모리스", "flip_omok": "뒤집기 오목", "four_three": "4인 3목", "point_omok": "포인트 오목",
    "hit_stay": "Hit,Stay", "sudoku": "스도쿠", "slitherlink": "슬리더링크", "gyulhap": "결합", "indian_poker": "인디언 포커",
    "two_sided_poker": "양면포커", "monorail": "모노레일", "masyu": "마슈", "nonogram": "노노그램", "starbattle": "스타배틀", "nurikabe": "누리카베", "hitori": "히토리", "kenken": "켄켄", "lightup": "라이트업", "kakuro": "카쿠로", "hexslither": "육각 슬리더링크",
    "binairo": "비나이로", "onestroke": "한붓길", "colorlink": "컬러 잇기", "color_link_duel": "컬러 잇기 대결", "magicswap": "마방진 스왑", "blockstack": "블록쌓기",
    "hidden_word": "히든 워드", "hidden_word_plus": "히든 워드+", "hidden_word_liar": "히든 워드 라이어", "proposition_go": "명제 바둑",
    "paint_it": "Paint it", "ice_delivery": "산타의 빙판 배달", "puzzle_stage": "퍼즐스테이지", "ox_quiz": "OX:실력과운", "puzzle_half": "퍼즐하프", "puzzle_cube": "퍼즐띵크 큐브", "mine_oblivion": "망각의 지뢰", "three_story_omok": "3층 오목", "gold_silver_bronze": "금은동", "equation_signal": "등식 시그널", "equation_tower": "등식 타워", "sniper_holdem": "스나이퍼 홀덤", "choice_holdem": "초이스 홀덤", "mystery_sign": "미스터리 사인", "fog_slither": "안개 슬리더", "parking": "오늘의 주차장", "puzzle_snug": "퍼즐 스너그", "three_doors": "3개의 문",
    "time_auction": "시간 경매", "card_janggi": "카드 장기", "gradation": "그라데이션",
}
SOURCE_KO = {"header": "상단 헤더", "header_menu": "모바일 메뉴", "result": "게임 결과 화면", "open_room": "오픈 대전 대기방",
             "game_open": "게임 페이지 오픈 대전", "home_open": "홈 오픈 대전 카드", "hard_clear": "어려움 클리어 팝업",
             "records": "기록실", "other": "기타"}
CHANNEL_KO = {"Direct": "직접", "Organic Search": "자연 검색", "Referral": "추천 사이트", "Organic Social": "소셜", "Paid Search": "검색 광고",
              "Display": "디스플레이 광고", "Paid Social": "유료 소셜", "Email": "이메일", "Unassigned": "미분류", "Organic Video": "동영상",
              "Cross-network": "크로스 네트워크", "Paid Other": "기타 광고", "Organic Shopping": "쇼핑", "(기타)": "기타"}
SOURCE_KO.update({"lounge": "라운지", "hell": "헬모드", "hell_clear": "헬모드 클리어"})
SOURCE_KO.update({"job_print": "취업띵크 인쇄", "job_pdf": "취업띵크 PDF", "job_mock_start": "취업띵크 모의고사 시작", "job_mock_result": "취업띵크 모의고사 결과",
                  "job_records": "취업띵크 기록실", "job_other": "취업띵크 다른 버튼"})


def source_ko(s):
    """Signup source label: the fixed names above, '<game>_challenge' / '<game>_beat' and bare game ids."""
    if s in SOURCE_KO:
        return SOURCE_KO[s]
    for suffix, word in (("_challenge", "도전 맵"), ("_beat", "기록 깨기")):
        if s.endswith(suffix):
            return f"{GAME_KO.get(s[:-len(suffix)], s[:-len(suffix)])} {word}"
    return GAME_KO.get(s, s)


DEVICE_KO = {"mobile": "모바일", "desktop": "데스크톱", "tablet": "태블릿", "smart tv": "TV"}

D = dt.date.fromisoformat


def fmt(n, digits=0):
    if n is None:
        return "—"
    if digits:
        return f"{n:,.{digits}f}"
    return f"{int(round(n)):,}"


def pct(a, b):
    return None if not b else (a - b) / b


def josa(word, pair):
    """은/는, 이/가 … after a Korean word (falls back to the first form for non-Hangul endings)."""
    ch = word.rstrip()[-1:] if word else ""
    if "가" <= ch <= "힣":
        return pair[0] if (ord(ch) - 0xAC00) % 28 else pair[1]
    return pair[0] if ch.isdigit() and ch in "013678" else pair[1] if ch.isdigit() else pair[0]


# ---------------------------------------------------------------- align

def build_data(raw):
    today = D(raw["today"])
    ref = today - dt.timedelta(days=1)  # the last finished day (KST); today is still running at 07:00
    db, ga, gsc = raw.get("db") or {}, raw.get("ga") or {}, raw.get("gsc") or {}

    # Axis start: the first day the site had real traffic (the earliest GA/GSC days are a near-empty test period).
    starts = [D(x[0]) for x in db.get("visits", [])[:1]]
    starts += [D(r[0]) for r in ga.get("daily", []) if r[1] >= 20][:1]
    starts += [D(r[0]) for r in gsc.get("daily", []) if r[2] >= 50][:1]
    start = min(starts) if starts else ref - dt.timedelta(days=29)
    days = [start + dt.timedelta(days=i) for i in range((ref - start).days + 1)]
    idx = {d.isoformat(): i for i, d in enumerate(days)}
    n = len(days)

    def series(pairs, fill=None):
        out = [fill] * n
        for d, v in pairs:
            if d in idx and v is not None:
                out[idx[d]] = (out[idx[d]] or 0) + v if fill == 0 else v
        return out

    def zeros_from(pairs_days, arr):
        """Days before a source existed stay null, days after it with no row are 0."""
        first = min((d for d in pairs_days if d in idx), default=None)
        if first is None:
            return arr
        return [None if i < idx[first] else (v or 0) for i, v in enumerate(arr)]

    m = {}
    visits = db.get("visits", [])
    m["visits"] = zeros_from([d for d, _ in visits], series(visits))
    su = db.get("signups", [])
    m["signups"] = zeros_from([r[0] for r in su], series([(r[0], r[1]) for r in su]))
    dau = db.get("dau", [])
    m["dau"] = zeros_from([r[0] for r in dau], series([(r[0], r[1]) for r in dau]))
    m["play_minutes"] = zeros_from([r[0] for r in dau], series([(r[0], round(r[2] / 60 / max(r[1], 1), 1)) for r in dau]))
    pl = db.get("players", [])
    m["players"] = zeros_from([r[0] for r in pl], series([(r[0], r[1]) for r in pl]))
    pa = db.get("players_all_daily", [])
    m["players_all"] = zeros_from([r[0] for r in pa], series(pa))
    plays = db.get("plays", [])
    pdays = [r[0] for r in plays]
    m["plays"] = zeros_from(pdays, series([(r[0], r[3]) for r in plays], 0))
    for mode in ("ai", "friend", "solo"):
        m["plays_" + mode] = zeros_from(pdays, series([(r[0], r[3]) for r in plays if r[2] == mode], 0))
    rooms = db.get("rooms", [])
    m["open_plays"] = zeros_from([r[0] for r in rooms], series([(r[0], r[1]) for r in rooms]))
    m["friend_plays"] = zeros_from([r[0] for r in rooms], series([(r[0], r[2]) for r in rooms]))
    on = db.get("online", [])
    m["online_peak"] = series([(r[0], r[1]) for r in on])
    sh = db.get("shares", [])
    m["kakao_shares"] = zeros_from([r[0] for r in sh], series([(r[0], r[3]) for r in sh if r[1] == "kakao"], 0))
    m["kakao_invites"] = zeros_from([r[0] for r in sh], series([(r[0], r[3]) for r in sh if r[1] == "kakao" and r[2] == "invite"], 0))
    m["x_shares"] = zeros_from([r[0] for r in sh], series([(r[0], r[3]) for r in sh if r[1] == "x"], 0))
    m["threads_shares"] = zeros_from([r[0] for r in sh], series([(r[0], r[3]) for r in sh if r[1] == "threads"], 0))
    pr = db.get("promo", [])
    for ev, key in (("banner_click", "pc_banner"), ("trailer_play", "pc_trailer"), ("trailer_end", "pc_trailer_end")):
        m[key] = zeros_from([r[0] for r in pr], series([(r[0], r[2]) for r in pr if r[1] == ev], 0))
    pd = db.get("pieces_daily", [])
    m["hard_wins"] = zeros_from([r[0] for r in pd], series([(r[0], r[1]) for r in pd]))
    m["piece_spent"] = zeros_from([r[0] for r in pd], series([(r[0], r[3] + r[5]) for r in pd]))
    m["item_uses"] = zeros_from([r[0] for r in pd], series([(r[0], r[6]) for r in pd]))
    ch = db.get("challenge", [])
    m["challenge_runs"] = zeros_from([r[0] for r in ch], series([(r[0], r[3]) for r in ch], 0))
    m["challenge_clears"] = zeros_from([r[0] for r in ch], series([(r[0], r[4]) for r in ch], 0))
    hc = db.get("hard_clears", [])
    m["hard_clears"] = zeros_from([r[0] for r in hc], series(hc))

    # Lounge: the DB keeps only its last 50 messages, so daily volume = growth of the message-id counter between
    # two consecutive daily snapshots (07:00 → 07:00), attributed to the first day.
    seq = sorted(((raw.get("history") or {}).get("lounge_seq") or {}).items())
    lounge = [(a, vb - va) for (a, va), (b, vb) in zip(seq, seq[1:]) if (D(b) - D(a)).days == 1]
    m["lounge"] = series(lounge)

    gd = ga.get("daily", [])
    for k, col in (("ga_users", 1), ("ga_new", 2), ("ga_sessions", 3), ("ga_views", 4), ("ga_engaged", 5)):
        m[k] = zeros_from([r[0] for r in gd], series([(r[0], r[col]) for r in gd]))
    m["ga_engagement_min"] = series([(r[0], round(r[6] / 60 / max(r[1], 1), 1)) for r in gd])
    sd = gsc.get("daily", [])
    m["gsc_clicks"] = zeros_from([r[0] for r in sd], series([(r[0], r[1]) for r in sd]))
    m["gsc_impr"] = zeros_from([r[0] for r in sd], series([(r[0], r[2]) for r in sd]))
    m["gsc_ctr"] = series([(r[0], round(r[3] * 100, 2)) for r in sd if r[2]])
    m["gsc_pos"] = series([(r[0], r[4]) for r in sd if r[2]])

    def stack(rows, label_fn=lambda x: x, top=None, value_col=-1):
        tot = {}
        for r in rows:
            if r[0] in idx:
                tot[label_fn(r[1])] = tot.get(label_fn(r[1]), 0) + r[value_col]
        keys = [k for k, _ in sorted(tot.items(), key=lambda t: -t[1])]
        if top and len(keys) > top:
            keep = set(keys[:top])
            label = lambda x, f=label_fn: f(x) if f(x) in keep else "기타"
            keys = keys[:top] + ([] if "기타" in keep else ["기타"])
        else:
            label = label_fn
        vals = {k: [0] * n for k in keys}
        for r in rows:
            if r[0] in idx:
                vals[label(r[1])][idx[r[0]]] += r[value_col]
        return {"keys": keys, "values": vals}

    stacks = {
        "channels": stack(ga.get("channels", []), lambda x: CHANNEL_KO.get(x, x), top=5),
        "sources": stack(ga.get("sources", []), top=40),
        "landing": stack(ga.get("landing", []), top=40),
        "countries": stack(ga.get("countries", []), top=12),
        "devices": stack(ga.get("devices", []), lambda x: DEVICE_KO.get(x, x)),
        "games": stack([(r[0], r[1], r[3]) for r in plays], lambda x: GAME_KO.get(x, x)),
        "signup_sources": stack(db.get("signup_sources", []), source_ko, top=9),
        "challenge": stack([(r[0], r[1], r[3]) for r in ch], lambda x: GAME_KO.get(x, x)),
    }
    fn = db.get("funnel", [])
    funnel = {k: series([(r[0], r[i]) for r in fn], 0) for i, k in enumerate(["", "signups", "nick", "played1", "back7", "played10"]) if k}

    # Retention cohorts: share of a signup day's members active k days later (activity_days).
    cohorts = []
    for d, size, ret in db.get("cohorts", []):
        age = (today - D(d)).days  # k is measurable once day d+k has finished: k <= age - 1
        cohorts.append({"day": d, "size": size,
                        "ret": {k: (ret.get(str(k), 0) if k <= age - 1 else None) for k in (1, 2, 3, 7, 14, 30)}})

    hours = ga.get("hours") or []
    hours_src = "ga"
    if not hours:
        hours, hours_src = db.get("plays_hourly", []), "db"

    data = {
        "generated_at": raw.get("generated_at"), "today": today.isoformat(), "ref_day": ref.isoformat(),
        "days": [d.isoformat() for d in days], "metrics": m, "stacks": stacks, "funnel": funnel, "cohorts": cohorts,
        "hours": {"src": hours_src, "cells": hours},
        "gsc_windows": gsc.get("windows", {}),
        "pieces": {"weeks": db.get("piece_weeks", []), "tokens": db.get("tokens", [])},
        "totals": {"members": db.get("members_total"), "supporters": (db.get("supporters") or {}).get("total"),
                   "lounge_messages": db.get("lounge_seq"),
                   "challenge_runs": sum(r[3] for r in ch), "hard_clears": sum(r[1] for r in hc)},
        "errors": raw.get("errors", {}),
    }
    data["game_daily"] = game_daily(data, raw)
    data["impact"] = impact(data, raw)
    data["gsc_ref_day"] = gsc_ref_day(data)
    data["kpis"] = kpis(data)
    data["insights"] = insights(data, raw)
    return data


# ---------------------------------------------------------------- per game, per day

GAME_KO.update({"missing_study": "퍼즐 크라임 EP.1", "hidden_word_liar": "히든 워드: 라이어", "blockglass": "블록쌓기 유리"})


def game_daily(data, raw):
    """One row per game: daily series on the shared axis. A game's days before its first row in any source are null.
      plays    — finished games (game_plays_daily: every finished game a player sees, guests included);
                 퍼즐 크라임 has no such counter, so its finished runs stand in
      results  — finished games saved by signed-in members (game_results)
      players  — distinct members who started or finished something in the game that day
      started / finished / cleared — run tables (challenge maps, logic puzzles, 명제 바둑, 퍼즐 크라임) only
      first    — members who joined that day or the day before and whose first recorded play was this game
      views / users — GA page views and users of the game's pages (users summed over paths: an upper bound)"""
    db, ga = raw.get("db") or {}, raw.get("ga") or {}
    days = data["days"]
    idx = {d: i for i, d in enumerate(days)}
    n = len(days)
    g = {}

    def put(game, key, day, v):
        if day in idx and v:
            row = g.setdefault(game, {})
            arr = row.setdefault(key, [0] * n)
            arr[idx[day]] += v

    for d, game, mode, c in db.get("plays", []):
        put(game, "plays", d, c)
        if mode == "friend":
            put(game, "friend", d, c)
    for d, game, c in db.get("game_results_daily", []):
        put(game, "results", d, c)
    for d, game, c in db.get("game_players_daily", []):
        put(game, "players", d, c)
    for d, game, st, fin, cl in db.get("runs_daily", []):
        put(game, "started", d, st)
        put(game, "finished", d, fin)
        put(game, "cleared", d, cl)
    for d, game, c in db.get("first_game_daily", []):
        put(game, "first", d, c)
    for d, game, v, u in ga.get("game_pages", []):
        put(game, "views", d, v)
        put(game, "users", d, u)
    # first day each source exists at all (before that a game's value is unknown, not 0)
    src_first = {}
    for key, rows in (("plays", db.get("plays", [])), ("results", db.get("game_results_daily", [])),
                      ("views", ga.get("game_pages", []))):
        if rows:
            src_first[key] = min(r[0] for r in rows)
    out = []
    for game, row in g.items():
        if game not in GAME_KO and sum(row.get("plays", [0])) + sum(row.get("players", [0])) < 5:
            continue
        if "plays" not in row and "finished" in row:
            row["plays"] = list(row["finished"])
            row["plays_from_runs"] = True
        active = [i for i in range(n) if any(isinstance(v, list) and v[i] for k, v in row.items() if k not in ("views", "users"))]
        first_i = active[0] if active else n
        series = {}
        for key in ("plays", "results", "players", "started", "finished", "cleared", "first", "friend", "views", "users"):
            if key not in row and key in ("started", "finished", "cleared", "friend"):
                continue
            arr = row.get(key, [0] * n)
            lo = first_i if key not in ("views", "users") else next((i for i, d in enumerate(days) if d >= src_first.get("views", "9")), n)
            series[key] = [None if i < lo else arr[i] for i in range(n)]
        out.append({"key": game, "name": GAME_KO.get(game, game), "first_day": days[first_i] if first_i < n else None,
                    "plays_from_runs": bool(row.get("plays_from_runs")), "s": series})
    out.sort(key=lambda r: -sum(v or 0 for v in r["s"]["plays"][-7:]))
    return out


# ---------------------------------------------------------------- update impact

IMPACT_WINDOWS = (3, 7)
IMPACT_METRICS = (("plays", "plays", "판 수"), ("players", "players_all", "플레이어"), ("views", "ga_views", "GA 조회"))  # game key, site key, label
IMPACT_FLOOR = {"plays": 5, "players": 3, "views": 20}  # per-day average below which a change in % means nothing


def note_day(mmdd, today):
    """'MM/DD' (KST) → a date: this year's, or last year's if that would be in the future."""
    mo, dd = (int(x) for x in mmdd.split("/"))
    d = dt.date(today.year, mo, dd)
    return d if d <= today else dt.date(today.year - 1, mo, dd)


def load_events():
    """Site-wide events that move every game (ads, launches, outages): $PUZZLTHINK_DASH_DIR/events.json, outside the
    repo — [{"start": "YYYY-MM-DD", "end": "YYYY-MM-DD", "label": "…"}]. Optional."""
    path = os.path.join(DASH_DIR, "events.json")
    try:
        return [e for e in json.load(open(path)) if e.get("start") and e.get("label")]
    except (OSError, ValueError):
        return []


def impact(data, raw):
    """Every update date in gameUpdates.ts (one event per game and day; same-day notes are one change), compared over
    k days before vs k days after (k = 3, 7; the update day itself is left out of both: it is half and half).
    Values are per-day averages over the days that exist; the site-wide change over the same days is the yardstick.
    Correlation only: flags mark the weak cases."""
    notes = raw.get("updates") or {}
    today, ref = D(data["today"]), D(data["ref_day"])
    days = data["days"]
    idx = {d: i for i, d in enumerate(days)}
    games = {r["key"]: r for r in data.get("game_daily", [])}
    site = data["metrics"]
    events_ext = load_events()

    def by_date(items):
        out = {}
        for mmdd, title in items:
            out.setdefault(note_day(mmdd, today).isoformat(), []).append(title)
        return out

    own = {}  # game → {date: [titles]}
    names = {}
    for gl in notes.get("games", []):
        own[gl["game"]] = by_date(gl["items"])
        names[gl["game"]] = gl["name"]
    shared = []  # (date, label, games or '*', titles)
    for sl_ in notes.get("shared", []):
        for d, titles in by_date(sl_["items"]).items():
            shared.append((d, sl_["label"], sl_["games"], titles, sl_["id"]))

    def avg(arr, lo, hi):
        """Mean over days lo..hi (inclusive indices) that have a value; (mean, n days)."""
        vals = [arr[i] for i in range(max(lo, 0), min(hi, len(arr) - 1) + 1) if arr[i] is not None]
        return (sum(vals) / len(vals), len(vals)) if vals else (None, 0)

    def chg(a, b):
        return None if a is None or b is None or b == 0 else a / b - 1

    n = len(days)

    def same_store(exclude, start_i, metric):
        """The yardstick: the same metric summed over the OTHER games that already existed when the compared days
        began (a launch inside the window would otherwise swamp it: 히든 워드 doubled the site's plays on 11/26)."""
        arr = [None] * n
        for key, r in games.items():
            fi = idx.get(r["first_day"]) if r["first_day"] else None
            if key in exclude or fi is None or fi > start_i:
                continue
            for j, v in enumerate(r["s"].get(metric) or []):
                if v is not None:
                    arr[j] = (arr[j] or 0) + v
        return arr if any(v for v in arr if v) else None

    def compare(series, d, k, exclude):
        """series: {metric: array}. Before = d-k..d-1, after = d+1..d+k (only finished days)."""
        i = idx.get(d)
        if i is None:
            # an update day outside the axis: before the data or after the last finished day
            if d > data["ref_day"]:
                i = len(days) + (D(d) - ref).days - 1
            else:
                return None
        out = {"before_days": [], "after_days": [], "m": {}, "yard_games": 0}
        p = series.get("plays")
        _, nb_p = avg(p, i - k, i - 1) if p else (None, 0)
        start_i = max(0, i - (nb_p or k))
        out["yard_games"] = sum(1 for key, r in games.items() if key not in exclude and r["first_day"] and idx.get(r["first_day"], n) <= start_i)
        for gk, _sk, _ in IMPACT_METRICS:
            arr = series.get(gk)
            if arr is None:
                continue
            b, nb = avg(arr, i - k, i - 1)
            a, na = avg(arr, i + 1, i + k)
            yard = same_store(exclude, start_i, gk)
            sb = sa = None
            if nb and na and yard:  # the yardstick over exactly the days the game has
                sb, _ = avg(yard, i - nb, i - 1)
                sa, _ = avg(yard, i + 1, i + na)
            g_, s_ = chg(a, b), chg(sa, sb)
            if b is not None and b < IMPACT_FLOOR[gk]:  # a near-empty base (test hits before a launch) gives no %
                g_ = None
            rel = None if g_ is None or s_ is None else (1 + g_) / (1 + s_) - 1
            out["m"][gk] = {"before": b, "after": a, "nb": nb, "na": na, "chg": g_, "site_chg": s_, "rel": rel}
        pm = out["m"].get("plays")
        if pm:  # the days the comparison really used (a game that opened mid-window has fewer)
            out["before_days"] = [days[j] for j in (i - pm["nb"], i - 1)] if pm["nb"] else []
            out["after_days"] = [days[j] for j in (i + 1, i + pm["na"])] if pm["na"] else []
            if pm["nb"] and pm["na"]:  # whole-site traffic over the same days, for context
                vb, _ = avg(site.get("visits", []), i - pm["nb"], i - 1)
                va, _ = avg(site.get("visits", []), i + 1, i + pm["na"])
                out["visits"] = {"before": vb, "after": va, "chg": chg(va, vb)}
        return out

    events = []
    for game, dates in own.items():
        row = games.get(game)
        for d, titles in sorted(dates.items()):
            if d < days[0]:
                continue
            events.append({"game": game, "name": names.get(game) or GAME_KO.get(game, game), "date": d, "titles": titles,
                           "kind": "game", "series": row["s"] if row else {}, "first_day": row["first_day"] if row else None,
                           "others": sorted(x for x in dates if x != d)})
    for d, label, reach, titles, sid in shared:
        if d < days[0]:
            continue
        rows = [r for k, r in games.items() if reach == "*" or k in reach]
        key = "friend" if sid.startswith("ROOM") else "plays"
        n = len(days)

        def total(metric, rows=rows):
            arr = [None] * n
            for r in rows:
                for i, v in enumerate(r["s"].get(metric) or []):
                    if v is not None:
                        arr[i] = (arr[i] or 0) + v
            return arr
        events.append({"game": "_" + sid.lower(), "name": label, "date": d, "titles": titles, "kind": "shared",
                       "series": {"plays": total(key), "players": total("players"), "views": total("views")},
                       "first_day": days[0], "others": [], "reach": len(rows), "exclude": set(games) if reach == "*" else set(reach), "plays_label": "친구·오픈 대전 판 수" if key == "friend" else None})

    out = []
    for e in events:
        res = {"game": e["game"], "name": e["name"], "date": e["date"], "titles": e["titles"], "kind": e["kind"],
               "reach": e.get("reach"), "plays_label": e.get("plays_label"), "w": {}}
        for k in IMPACT_WINDOWS:
            c = compare(e["series"], e["date"], k, {e["game"]} if e["kind"] == "game" else e["exclude"])
            if c is None:
                continue
            flags = []
            m = c["m"].get("plays") or {}
            if m.get("na", 0) == 0:
                flags.append(["wait", "아직 이후 데이터가 없어요"])
            elif m.get("na", 0) < k:
                flags.append(["short", f"이후 {m['na']}일뿐이에요"])
            if m.get("nb", 0) == 0:
                flags.append(["new", "이전 데이터가 없어요 (새 게임)"])
            elif m.get("nb", 0) < k:
                flags.append(["short", f"이전 {m['nb']}일뿐이에요 (출시 직후)"])
            if m.get("before") is not None and (m["before"] < 10 or (c["m"].get("players", {}).get("before") or 0) < 3):
                flags.append(["tiny", "기준이 작아요 (하루 10판 미만)"])
            lo, hi = D(e["date"]) - dt.timedelta(days=k), D(e["date"]) + dt.timedelta(days=k)
            near = [x for x in e["others"] if lo <= D(x) <= hi]
            if near:
                flags.append(["overlap", "같은 게임 업데이트 " + ", ".join(f"{D(x).month}/{D(x).day}" for x in near)])
            info = []
            if e["kind"] == "game":
                for d2, label, reach, titles, sid in shared:
                    if (reach == "*" or e["game"] in reach) and lo <= D(d2) <= hi and d2 != e["date"]:
                        info.append(f"{label.replace(' (공통)', '')} 공통 {D(d2).month}/{D(d2).day}")
                    elif (reach == "*" or e["game"] in reach) and d2 == e["date"]:
                        info.append(f"같은 날 공통 업데이트")
            for ev in events_ext:  # only when it starts or ends inside the windows: a constant backdrop moves both sides
                s0, s1 = D(ev["start"]), D(ev.get("end") or ev["start"]) + dt.timedelta(days=1)
                if lo <= s0 <= hi or lo <= s1 <= hi:
                    info.append(ev["label"])
            weak = any(f[0] in ("wait", "short", "new", "tiny", "overlap") for f in flags)
            res["w"][str(k)] = {"before_days": c["before_days"], "after_days": c["after_days"], "m": c["m"],
                                "visits": c.get("visits"), "yard_games": c["yard_games"],
                                "flags": flags, "info": sorted(set(info)), "weak": weak}
        # the daily series around the date for the small chart: 10 days either side
        i = idx.get(e["date"])
        if i is None and e["date"] > data["ref_day"]:
            i = len(days) - 1 + (D(e["date"]) - ref).days
        lo_i, hi_i = max(0, (i or 0) - 10), min(len(days) - 1, (i or 0) + 10)
        res["chart"] = {"from": days[lo_i], "plays": (e["series"].get("plays") or [])[lo_i:hi_i + 1],
                        "site": site.get("plays", [])[lo_i:hi_i + 1]}
        w = res["w"].get("7") if res["w"].get("7") and (res["w"]["7"]["m"].get("plays") or {}).get("na", 0) >= 3 else res["w"].get("3")
        r = ((w or {}).get("m", {}).get("plays") or {}).get("rel")
        res["score"] = None if r is None else round(abs(r), 4)
        out.append(res)
    out.sort(key=lambda r: (r["date"], r["kind"] == "game"), reverse=True)
    return {"events": out, "source": notes.get("source"), "windows": list(IMPACT_WINDOWS),
            "skipped_old": sum(1 for gl in notes.get("games", []) for mmdd, _ in gl["items"] if note_day(mmdd, today).isoformat() < days[0]),
            "site_events": events_ext}


def gsc_ref_day(data):
    """Search Console's last days are partial: use the latest day at least two days old that has data."""
    days, v = data["days"], data["metrics"]["gsc_impr"]
    cut = (D(data["ref_day"]) - dt.timedelta(days=1)).isoformat()
    for i in range(len(days) - 1, -1, -1):
        if days[i] <= cut and v[i]:
            return days[i]
    return None


# ---------------------------------------------------------------- KPIs & insights

METRICS = {  # key: (label, unit, higher_is_better, kind) — kind "sum" metrics get WoW sums, "level" ones averages
    "visits": ("방문자", "명", True, "sum"),
    "ga_users": ("GA 사용자", "명", True, "sum"),
    "ga_sessions": ("세션", "회", True, "sum"),
    "plays": ("플레이", "판", True, "sum"),
    "signups": ("가입", "명", True, "sum"),
    "dau": ("활동 회원", "명", True, "sum"),
    "open_plays": ("오픈 대전", "판", True, "sum"),
    "gsc_clicks": ("검색 클릭", "회", True, "sum"),
    "gsc_impr": ("검색 노출", "회", True, "sum"),
    "gsc_pos": ("평균 검색 순위", "위", False, "level"),
    "online_peak": ("최대 동시 접속", "명", True, "level"),
    "challenge_runs": ("도전 맵 도전", "회", True, "sum"),
    "kakao_shares": ("카카오톡 공유", "회", True, "sum"),
    "x_shares": ("X 공유", "회", True, "sum"),
    "threads_shares": ("스레드 공유", "회", True, "sum"),
    "pc_trailer": ("퍼즐 크라임 트레일러 재생", "회", True, "sum"),
}
KPI_KEYS = ["visits", "ga_users", "plays", "signups", "dau", "gsc_clicks", "gsc_pos", "online_peak"]


def at(data, key, day):
    i = data["days"].index(day) if day in data["days"] else None
    return None if i is None else data["metrics"][key][i]


def window(data, key, end_day, length, offset=0):
    """Values of the `length` days ending `offset` days before end_day (None where missing)."""
    days = data["days"]
    if end_day not in days:
        return []
    e = days.index(end_day) - offset
    return data["metrics"][key][max(0, e - length + 1): e + 1] if e >= 0 else []


def ref_for(data, key):
    return data["gsc_ref_day"] if key.startswith("gsc_") else data["ref_day"]


def kpis(data):
    out = []
    for key in KPI_KEYS:
        label, unit, good_up, _ = METRICS[key]
        day = ref_for(data, key)
        v = at(data, key, day) if day else None
        prev = [x for x in window(data, key, day, 7, 1) if x is not None] if day else []
        avg = sum(prev) / len(prev) if prev else None
        out.append({"key": key, "label": label, "unit": unit, "day": day, "value": v, "avg7": avg,
                    "delta": pct(v, avg) if v is not None and avg else None, "good_up": good_up,
                    "spark": window(data, key, day, 28) if day else []})
    return out


def insights(data, raw):
    out = []  # (score, tone, text) — tone: up / down / new / info

    def add(score, tone, text):
        out.append({"score": round(score, 2), "tone": tone, "text": text})

    # 1. Anomalies: the last finished day vs the trailing 28 days (z-score, at least 7 days of history).
    #    A new high (above every day of the window) is gathered into one "최고 기록" line instead.
    records = []
    for key, (label, unit, good_up, _) in METRICS.items():
        day = ref_for(data, key)
        if not day:
            continue
        v = at(data, key, day)
        hist = [x for x in window(data, key, day, 28, 1) if x is not None]
        if v is None or len(hist) < 7:
            continue
        mean = sum(hist) / len(hist)
        sd = math.sqrt(sum((x - mean) ** 2 for x in hist) / (len(hist) - 1))
        if sd <= 0:
            continue
        z = (v - mean) / sd
        when = "어제" if day == data["ref_day"] else f"{D(day).month}/{D(day).day}"
        if v > max(hist) and good_up:
            times = f", 평균의 {v / mean:.1f}배" if mean > 0 else ""
            records.append((abs(z), f"{label} {fmt(v)}{unit}" + (f" ({when}{times})" if when != "어제" else f" ({times[2:]})" if times else "")))
        elif abs(z) >= 2:
            high = z > 0
            word = "높아요" if high else "낮아요"
            if key == "gsc_pos":
                word = "나빠졌어요 (숫자가 클수록 아래)" if high else "좋아졌어요"
            tone = "up" if (high == good_up) else "down"
            add(abs(z), tone, f"{when} {label} {fmt(v, 1 if unit == '위' else 0)}{unit}{josa(unit, ('은', '는'))} 지난 28일 평균({fmt(mean, 1 if unit == '위' else 0)}{unit})보다 크게 {word} (z = {z:+.1f}).")

    if records:
        records.sort(key=lambda r: -r[0])
        add(4.5, "up", "어제 새 최고 기록 (지난 28일 기준, 검색은 마지막 확정일): " + " · ".join(t for _, t in records[:5]) + ".")

    # 2. Week over week: last 7 days vs the 7 before (needs 14 full days); the three largest changes only.
    wow = []
    for key, (label, unit, good_up, kind) in METRICS.items():
        day = ref_for(data, key)
        if not day:
            continue
        a, b = window(data, key, day, 7), window(data, key, day, 7, 7)
        if len(a) < 7 or len(b) < 7 or None in a or None in b:
            continue
        if kind == "level":
            ca, cb = sum(a) / 7, sum(b) / 7
        else:
            ca, cb = sum(a), sum(b)
        if key == "gsc_pos":
            diff = ca - cb
            if abs(diff) >= 0.5:
                add(abs(diff) * 2, "up" if diff < 0 else "down",
                    f"최근 7일 평균 검색 순위 {ca:.1f}위 — 그 전 7일({cb:.1f}위)보다 {abs(diff):.1f}계단 {'올랐어요' if diff < 0 else '내려갔어요'}.")
            continue
        p = pct(ca, cb)
        if p is not None and abs(p) >= 0.15 and max(ca, cb) >= (70 if kind == "sum" else 10):
            tone = "up" if (p > 0) == good_up else "down"
            wow.append((min(abs(p) * 3, 4), tone, f"최근 7일 {label} {fmt(ca)}{unit} — 그 전 7일보다 {abs(p) * 100:.0f}% {'늘었어요' if p > 0 else '줄었어요'} ({fmt(cb)}{unit})."))

    for w_ in sorted(wow, key=lambda x: -x[0])[:3]:
        add(*w_)

    # 3. Biggest movers: games, traffic sources (7 days vs the 7 before, by absolute change).
    def movers(stack, name, unit, min_total):
        days = data["days"]
        if data["ref_day"] not in days or len(days) < 14:
            return
        e = days.index(data["ref_day"])
        rows = []
        for k, vals in stack["values"].items():
            if k == "기타":
                continue
            cur, prev = sum(vals[e - 6: e + 1]), sum(vals[e - 13: e - 6])
            if cur + prev >= min_total:
                rows.append((cur - prev, k, cur, prev))
        if not rows:
            return
        fresh = sorted((r for r in rows if r[3] == 0), key=lambda r: -r[2])
        if fresh:
            add(2.6, "new", f"{name}: " + ", ".join(f"‘{r[1]}’ {fmt(r[2])}{unit}" for r in fresh[:3]) + " — 지난주엔 없다가 새로 떴어요 (최근 7일).")
        rows = sorted(r for r in rows if r[3] > 0)
        if not rows:
            return
        up, down = rows[-1], rows[0]
        if up[0] > 0:
            add(1.5 + min(up[0] / max(up[3], 1), 2), "up",
                f"{name} 상승 1위: ‘{up[1]}’ {fmt(up[3])} → {fmt(up[2])}{unit} (+{fmt(up[0])}, 7일 대비).")
        if down[0] < 0 and down[1] != up[1]:
            add(1.4 + min(-down[0] / max(down[3], 1), 2), "down",
                f"{name} 하락 1위: ‘{down[1]}’ {fmt(down[3])} → {fmt(down[2])}{unit} ({fmt(down[0])}, 7일 대비).")

    movers(data["stacks"]["games"], "게임", "판", 100)
    movers(data["stacks"]["sources"], "유입 경로", "세션", 60)

    # 4. Search queries: biggest movers and new entries in the top 20 by clicks.
    w = data["gsc_windows"]
    if w.get("7") and w.get("prev7"):
        cur = {q[0]: q for q in w["7"]["queries"]}
        prev = {q[0]: q for q in w["prev7"]["queries"]}
        top_cur = [q[0] for q in sorted(w["7"]["queries"], key=lambda q: -q[1])[:20]]
        top_prev = {q[0] for q in sorted(w["prev7"]["queries"], key=lambda q: -q[1])[:20]}
        fresh = [q for q in top_cur if q not in top_prev and cur[q][1] > 0]
        if fresh and top_prev:
            add(2.2, "new", "검색어 TOP 20에 새로 들어온 말: " + ", ".join(f"‘{q}’({fmt(cur[q][1])}클릭)" for q in fresh[:5]) + ".")
        diffs = sorted(((cur.get(q, [q, 0])[1] - prev.get(q, [q, 0])[1], q) for q in set(cur) | set(prev)))
        if diffs and diffs[-1][0] >= 20:
            d, q = diffs[-1]
            add(1.6, "up", f"클릭이 가장 많이 늘어난 검색어: ‘{q}’ +{fmt(d)}클릭 (최근 7일 {fmt(cur.get(q, [q, 0])[1])}).")
        if diffs and diffs[0][0] <= -20:
            d, q = diffs[0]
            add(1.5, "down", f"클릭이 가장 많이 줄어든 검색어: ‘{q}’ {fmt(d)}클릭 (최근 7일 {fmt(cur.get(q, [q, 0])[1])}).")

    # 5. Retention: the newest cohort with a finished D1 vs the earlier ones (cohorts of 20+).
    cs = [c for c in data["cohorts"] if c["size"] >= 20 and c["ret"].get(1) is not None]
    if len(cs) >= 4:
        last, earlier = cs[-1], cs[-8:-1]
        r_last = last["ret"][1] / last["size"]
        r_avg = sum(c["ret"][1] / c["size"] for c in earlier) / len(earlier)
        if abs(r_last - r_avg) >= 0.05:
            dd = D(last["day"])
            add(1.8, "up" if r_last > r_avg else "down",
                f"{dd.month}/{dd.day} 가입자의 다음날 재방문(D1) {r_last * 100:.0f}% — 직전 코호트 평균 {r_avg * 100:.0f}%보다 {abs(r_last - r_avg) * 100:.0f}%p {'높아요' if r_last > r_avg else '낮아요'}.")

    # 6. Data gaps worth knowing.
    for src, msg in (raw.get("errors") or {}).items():
        add(5, "info", f"{ {'db': 'DB', 'ga': 'GA', 'gsc': '서치 콘솔', 'history': '스냅샷'}.get(src, src)} 데이터를 불러오지 못했어요: {msg[:90]}")

    out.sort(key=lambda x: -x["score"])
    seen, uniq = set(), []
    for x in out:
        if x["text"] not in seen:
            seen.add(x["text"])
            uniq.append(x)
    return uniq[:9]


# ---------------------------------------------------------------- main

def main():
    args = sys.argv[1:]
    raw_path = args[args.index("--raw") + 1] if "--raw" in args else os.path.join(DASH_DIR, "raw.json")
    out = args[args.index("--out") + 1] if "--out" in args else os.path.join(DASH_DIR, "site")
    raw = json.load(open(raw_path))
    data = build_data(raw)
    tmp = out + ".tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(SITE_SRC, tmp, ignore=shutil.ignore_patterns("data.json", "*.md", ".DS_Store"))
    with open(os.path.join(tmp, "data.json"), "w") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    shutil.rmtree(out, ignore_errors=True)
    os.replace(tmp, out)
    print(out)


if __name__ == "__main__":
    main()
