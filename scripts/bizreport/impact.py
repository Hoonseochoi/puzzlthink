"""Before/after of each shipped change: 3 days vs 3 days, then 7 vs 7 (the ship day itself is in neither window).

The analyst names a change and up to four metric keys for it (analysis.json → updates[].metrics); this module does the
arithmetic, so the page never shows an effect that was typed in by hand. Results go to impact/<update id>.json once, when
the window has closed, and are never rewritten.

Metric keys
  site.visits|signups|plays|members|reviews|return1|return7|newbie_return1
  ga.users|sessions|engage_min|users_en|users_kr          ga.page.<region_war|puzzle_tower|puzzle_crime|ranking>
  game.<id>.plays|members|return1                          app.users|installs|uninstalls|active
  ads.revenue|page_rpm|imp_rpm|impressions|viewability|ctr|imp_per_page
  ads.unit.<pt-…>.revenue|impressions|viewability|ctr|clicks|imp_rpm
  search.clicks|impressions|ctr                            search.page.<path or prefix*>.clicks|impressions
"""
import math
import os

from common import ADS_FIRST_FULL_DAY, BIZ, day_path, days_between, load, report_days, save, shift

WINDOWS = (3, 7)
SITE = {"visits": "방문자", "signups": "가입", "plays": "전체 판 수", "members": "활동 회원", "reviews": "새 별점·리뷰", "return1": "회원 다음 날 재방문율",
        "return7": "회원 7일 안 재방문율", "newbie_return1": "새 회원 다음 날 재방문율"}
GAF = {"users": "GA 사용자", "sessions": "GA 세션", "engage_min": "1인당 이용 시간(분)", "users_en": "영어권 사용자", "users_kr": "한국 사용자"}
APPF = {"users": "앱으로 들어온 사용자", "installs": "앱을 새로 설치한 사람", "uninstalls": "앱을 지운 사람", "active": "앱이 깔린 기기"}
PAGES = {"region_war": "지역대전 페이지 사용자", "puzzle_tower": "퍼즐의 탑 페이지 사용자", "puzzle_crime": "퍼즐 크라임 페이지 사용자", "ranking": "랭킹 페이지 사용자"}
GAMEF = {"plays": "판 수", "members": "플레이한 회원", "return1": "다음 날 또 한 비율"}
ADF = {"revenue": "광고 수익", "page_rpm": "페이지 RPM", "imp_rpm": "노출 RPM", "impressions": "광고 노출", "viewability": "조회가능률", "ctr": "광고 클릭률",
       "imp_per_page": "페이지당 광고 수", "clicks": "광고 클릭"}
SEF = {"clicks": "검색 클릭", "impressions": "검색 노출", "ctr": "검색 클릭률"}
FMT = {"return1": "pct", "return7": "pct", "newbie_return1": "pct", "viewability": "pct", "ctr": "pct2", "revenue": "usd", "page_rpm": "usd", "imp_rpm": "usd3",
       "engage_min": "num1", "imp_per_page": "num1"}


def parse(key):
    """key → (label, format, family, fn(row) → (numerator, denominator) or None)."""
    from labels import GAME_KO, UNIT_KO
    p = key.split(".")
    f = p[-1]
    fmt = FMT.get(f, "num")

    def games(r):
        return r.get("games") or None

    if p[0] == "site" and len(p) == 2 and f in SITE:
        fn = {"visits": lambda r: _one(r.get("visits")), "signups": lambda r: _one(r.get("signups")), "members": lambda r: _one(r.get("members")), "reviews": lambda r: _one(r.get("reviews")),
              "plays": lambda r: _one(sum(games(r).values())) if games(r) else None,
              "return1": lambda r: _rat(r.get("back1"), r.get("members")), "return7": lambda r: _rat(r.get("back7"), r.get("members")),
              "newbie_return1": lambda r: _rat(r.get("signups_back1"), r.get("signups"))}[f]
        return SITE[f], fmt, "return" if "return" in f else "site", fn
    if p[0] == "ga" and len(p) == 3 and p[1] == "page" and f in PAGES:
        return PAGES[f], "num", "site", lambda r: _one(((r.get("ga") or {}).get("pages") or {}).get(f, 0)) if r.get("ga") else None
    if p[0] == "ga" and len(p) == 2 and f in GAF:
        g = lambda r: r.get("ga") or {}
        fn = {"users": lambda r: _one(g(r).get("users")), "sessions": lambda r: _one(g(r).get("sessions")),
              "engage_min": lambda r: _rat((g(r).get("eng_secs") or 0) / 60, g(r).get("users")),
              "users_en": lambda r: _one((g(r).get("regions") or {}).get("EN")), "users_kr": lambda r: _one((g(r).get("regions") or {}).get("KR"))}[f]
        return GAF[f], fmt, "site", fn
    if p[0] == "app" and len(p) == 2 and f in APPF:
        return APPF[f], "num", "site" if f == "users" else "play", lambda r: _one((r.get("app") or {}).get(f))
    if p[0] == "game" and len(p) == 3 and f in GAMEF:
        gid = p[1]
        if gid not in GAME_KO:
            raise KeyError(f"unknown game id: {gid}")
        fn = {"plays": lambda r: _one(games(r).get(gid, 0)) if games(r) else None,
              "members": lambda r: _one((r.get("game_members") or {}).get(gid, [0])[0]) if r.get("game_members") else None,
              "return1": lambda r: _rat((r.get("game_members") or {}).get(gid, [0, 0])[1], (r.get("game_members") or {}).get(gid, [0, 0])[0])}[f]
        return f"{GAME_KO[gid]} {GAMEF[f]}", fmt, "return" if f == "return1" else "game", fn
    if p[0] == "ads":
        unit = p[2] if len(p) == 4 and p[1] == "unit" else None
        if f not in ADF or (len(p) != 2 and not unit):
            raise KeyError(key)

        def ad(r):
            a = r.get("ads") or {}
            return ((a.get("units") or {}).get(unit, {"earnings": 0, "impressions": 0, "clicks": 0, "viewability": 0}) if a.get("units") else None) if unit else a.get("total")
        pair = {"revenue": lambda x: (x["earnings"], 1), "impressions": lambda x: (x["impressions"], 1), "clicks": lambda x: (x["clicks"], 1),
                "imp_rpm": lambda x: (x["earnings"] * 1000, x["impressions"]), "ctr": lambda x: (x["clicks"], x["impressions"]),
                "viewability": lambda x: (x["viewability"] * x["impressions"], x["impressions"]),
                "page_rpm": lambda x: (x["earnings"] * 1000, x.get("pageviews")), "imp_per_page": lambda x: (x["impressions"], x.get("pageviews"))}[f]
        return (f"{UNIT_KO.get(unit, unit)} · " if unit else "") + ADF[f], fmt, "ads", lambda r: pair(ad(r)) if ad(r) else None
    if p[0] == "search" and len(p) == 2 and f in SEF:
        s = lambda r: r.get("gsc") if (r.get("gsc") or {}).get("final") else None
        fn = {"clicks": lambda r: _one(s(r)["clicks"]) if s(r) else None, "impressions": lambda r: _one(s(r)["impressions"]) if s(r) else None,
              "ctr": lambda r: (s(r)["clicks"], s(r)["impressions"]) if s(r) else None}[f]
        return SEF[f], fmt, "search", fn
    if key.startswith("search.page.") and f in ("clicks", "impressions"):
        path = key[len("search.page."):-len(f) - 1]
        hit = (lambda q: q.startswith(path[:-1])) if path.endswith("*") else (lambda q: q == path)
        i = 0 if f == "clicks" else 1
        return f"{path} {SEF[f]}", "num", "search", lambda r: _one(sum(v[i] for q, v in r["gsc"]["pages"].items() if hit(q))) if (r.get("gsc") or {}).get("final") else None
    raise KeyError(f"unknown metric: {key}")


_one = lambda v: None if v is None else (v, 1)
_rat = lambda a, b: None if a is None or not b else (a, b)


def last_known(key, family, upto):
    """The newest day ≤ upto a report made the morning after `upto` could use for this metric."""
    if family == "return":
        return shift(upto, -7 if key.endswith("return7") else -1)  # the cohort's window has to close first
    if family == "search":
        return shift(upto, -2)  # Search Console settles two days later than the rest
    if family == "play":
        return shift(upto, -5)  # Play writes its installs about four days late
    return upto


def measure(key, ship, w, series):
    label, fmt, family, fn = parse(key)
    B = [d for d in days_between(shift(ship, -w), shift(ship, -1)) if d in series and not (family == "ads" and d < ADS_FIRST_FULL_DAY)]
    A = days_between(shift(ship, 1), shift(ship, w))
    pick = lambda ds: [(d, fn(series[d])) for d in ds if d in series and fn(series[d])]
    b, a = pick(B), pick(A)
    agg = lambda xs: sum(x[0] for _, x in xs) / sum(x[1] for _, x in xs) if xs and sum(x[1] for _, x in xs) else None
    mb, ma = agg(b), agg(a)
    out = {"label": label, "fmt": fmt, "before": _r(mb), "after": _r(ma), "before_days": len(b), "after_days": len(a), "window": w}
    out["change"] = _r((ma - mb) / mb) if mb and ma is not None else None
    # the usual day-to-day swing of this metric over the two weeks before the change
    hist = [x[0] / x[1] for d, x in pick(days_between(shift(ship, -14), shift(ship, -1))) if x[1] and not (family == "ads" and d < ADS_FIRST_FULL_DAY)]
    if len(hist) >= 5 and mb is not None and ma is not None:
        m = sum(hist) / len(hist)
        # detrend: day-over-day differences, so a site-wide slide does not pass for noise (or hide inside it)
        diffs = [hist[i + 1] - hist[i] for i in range(len(hist) - 1)]
        sd = math.sqrt(sum(x * x for x in diffs) / len(diffs) / 2)
        out["noise"] = _r(sd * math.sqrt(1 / max(1, len(b)) + 1 / max(1, len(a))) / m) if m else None
    if family == "game" and key.endswith(".plays"):  # everything else on the site over the same days
        gid = key.split(".")[1]
        others = lambda ds: sum(sum(v for g, v in series[d]["games"].items() if g != gid) for d in ds if series.get(d, {}).get("games"))
        ob, oa = others([d for d, _ in b]) / max(1, len(b)), others([d for d, _ in a]) / max(1, len(a))
        out["others_change"] = _r((oa - ob) / ob) if ob else None
    wk = lambda xs: sum(1 for d, _ in xs if _weekday(d) >= 5)
    out["weekend_mismatch"] = wk(a) != wk(b)
    return out, family


def _weekday(d):
    import datetime as dt
    return dt.date.fromisoformat(d).weekday()


_r = lambda v: None if v is None else round(v, 4)


def verdict(m, overlaps):
    """Plain-Korean reading of one measurement; code: up|down|flat|new|short."""
    if m["before_days"] == 1 and m["before"] and m["after_days"] >= 2 and not 1 / 3 < m["after"] / m["before"] < 3:
        return ("up" if m["change"] > 0 else "down"), "이전 날이 하루뿐이지만 차이가 아주 커서 바뀐 건 분명해요. 정확한 크기는 더 지켜봐야 해요."
    if m["before_days"] < 2 or m["before"] is None:
        return "short", "비교할 이전 날이 없거나 하루뿐이라 효과를 말할 수 없어요."
    if m["before"] == 0 or (0 < m["before"] < 5 and m["after"] > 5 * m["before"] and m["fmt"] == "num"):
        return "new", "이전에는 거의 없던 것이라 전후 비교 대신 크기만 봐요."
    c = m["change"]
    if m["before_days"] < m["window"] or m["after_days"] < m["window"]:
        tail = f"이전 {m['before_days']}일 · 이후 {m['after_days']}일뿐이라 약한 근거예요."
    elif overlaps:
        tail = "다른 변경과 겹쳐서 이 변경 덕분(탓)이라고 단정할 수 없어요."
    elif m.get("weekend_mismatch"):
        tail = "앞뒤 기간의 주말 수가 달라서 조심해서 읽어야 해요."
    else:
        tail = "겹친 변경이 없어서 비교적 믿을 만해요."
    if m.get("noise") is not None and abs(c) < 2 * m["noise"]:
        return "flat", "평소 출렁임 안의 변화예요. " + tail
    if "others_change" in m and m["others_change"] is not None and abs(c - m["others_change"]) < 0.1:
        return "flat", "다른 게임도 비슷하게 움직여서 사이트 전체 흐름으로 보여요. " + tail
    head = "" if m.get("noise") is not None else "평소 출렁임을 알 만큼 날이 쌓이지 않았어요. "
    return ("up" if c > 0 else "down"), head + tail


def all_updates():
    out = []
    for d in report_days():
        for u in load(day_path(d, "analysis.json"))["updates"]:
            out.append({**u, "ship": d})
    return out


def overlapping(u, key, w, ups):
    """Other changes shipped inside the two windows that could move the same metric."""
    fam = parse(key)[2]
    lo, hi = shift(u["ship"], -w), shift(u["ship"], w)
    res = []
    for o in ups:
        if o["id"] == u["id"] or not lo <= o["ship"] <= hi:
            continue
        same_key = any(k == key or (k.split(".")[:2] == key.split(".")[:2] and k.startswith(("game.", "ads.unit.")) and k.split(".")[2 if k.startswith("ads.") else 1] == key.split(".")[2 if key.startswith("ads.") else 1]) for k in o.get("metrics", []))
        broad = key.split(".")[0] in ("site", "ga") or key in ("ads.revenue", "ads.impressions", "ads.page_rpm", "ads.imp_rpm", "ads.viewability", "ads.ctr", "ads.imp_per_page", "search.clicks", "search.impressions", "search.ctr")
        if same_key or (broad and any(parse(k)[2] == fam for k in o.get("metrics", []))):
            res.append(o["id"])
    return res


def refresh(upto=None):
    """Write every window that has closed by report day `upto` (default: the newest day of series.json).
    Backfilling several days: call it once per day, oldest first, so each result lands in the right report."""
    series = load(os.path.join(BIZ, "series.json"), {})
    upto = str(upto or max(series))
    ups = [u for u in all_updates() if u["ship"] <= upto]
    for u in ups:
        path = os.path.join(BIZ, "impact", u["id"] + ".json")
        led = load(path, {"id": u["id"], "ship": u["ship"], "windows": {}})
        n = 0
        for w in WINDOWS:
            box = led["windows"].setdefault(str(w), {})
            for key in u.get("metrics", []):
                if key in box:
                    continue
                family = parse(key)[2]
                need = shift(u["ship"], w)
                if last_known(key, family, upto) < need or (family == "search" and not (series.get(need, {}).get("gsc") or {}).get("final")):
                    continue
                if family == "ads" and not (series.get(need) or {}).get("ads"):
                    continue
                m, _ = measure(key, u["ship"], w, series)
                m["overlaps"] = overlapping(u, key, w, ups)
                m["verdict"], m["reading"] = verdict(m, m["overlaps"])
                m["report_day"] = upto  # the report this result first appears in
                box[key] = m
                n += 1
        if n:
            save(path, led)
    return ups


def due_on(day):
    """Results whose window closed with the report of `day`: [(update, window, key, m)]."""
    out = []
    for u in all_updates():
        led = load(os.path.join(BIZ, "impact", u["id"] + ".json"), {"windows": {}})
        for w, box in led["windows"].items():
            out += [(u, int(w), k, m) for k, m in box.items() if m["report_day"] == str(day)]
    return out


def due_date(key, ship, w):
    """The report day a pending result will appear in."""
    r = shift(ship, w)
    while last_known(key, parse(key)[2], r) < shift(ship, w):
        r = shift(r, 1)
    return r
