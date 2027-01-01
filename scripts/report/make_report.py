"""PUZZLTHINK 현황 보고서 — one HTML page with charts.

Run (from anywhere):
  GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/application_default_credentials.json \
  ~/.local/bin/uvx --python 3.12 --from analytics-mcp python -I scripts/report/make_report.py   (or: scripts/report/report.sh)
  Add --day YYYY-MM-DD (or --day yesterday) for a finished day instead of today so far.

Data: Supabase admin_report() (aggregates only, guarded by ~/.config/puzzlthink/report_token),
Google Analytics (property 525486998) and Search Console (sc-domain:puzzlthink.com) and AdSense via the
gcloud application-default login (AdSense falls back to reports/ads/adsense/<day>.json), play counts from the local DB. Writes reports/puzzlthink-report-YYYYMMDD-HHMM.html (git-ignored).
"""
import datetime as dt
import html
import json
import os
import sys
import urllib.request

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "reports")
ENV_FILE = os.environ.get("PUZZLTHINK_ENV", "/Users/hoons/wallgo/.env.local")
TOKEN_FILE = os.path.expanduser("~/.config/puzzlthink/report_token")
GA_PROPERTY = "properties/525486998"
GSC_SITE = "sc-domain:puzzlthink.com"
KST = dt.timezone(dt.timedelta(hours=9))

GAME_KO = {"wallgo": "벽바둑", "heavy13": "무거운 13", "janggi": "십이장기", "russian_janggi": "러시아장기",
           "time_auction": "시간 경매", "mine_oblivion": "망각의 지뢰", "three_story_omok": "3층 오목", "gold_silver_bronze": "금은동", "russian_roulette": "러시안 룰렛", "blind_gomoku": "블라인드 오목", "laser_janggi": "레이저 장기",
           "nemo_count": "네모 세기", "black_white": "흑과 백", "black_white_2": "흑과 백 II", "piggy_bank": "돼지 저금통",
           "paint_it": "Paint it", "ice_delivery": "산타의 빙판 배달", "puzzle_stage": "퍼즐스테이지", "ox_quiz": "OX:실력과운", "puzzle_half": "퍼즐하프", "puzzle_cube": "퍼즐띵크 큐브", "sniper_holdem": "스나이퍼 홀덤", "choice_holdem": "초이스 홀덤", "mystery_sign": "미스터리 사인", "fog_slither": "안개 슬리더", "parking": "오늘의 주차장", "puzzle_snug": "퍼즐 스너그", "three_doors": "3개의 문", "hexagon": "헥사곤", "equation_signal": "수식 신호등", "equation_tower": "수식의 탑", "merge2048": "2048", "nine_mens_morris": "나인 멘스 모리스", "flip_omok": "뒤집기 오목", "four_three": "4인 3목", "point_omok": "포인트 오목", "hit_stay": "Hit,Stay", "gradation": "그라데이션", "card_janggi": "카드 장기", "color_link_duel": "컬러 링크", "sudoku": "스도쿠",
           "wallgo2": "벽바둑 II", "slitherlink": "슬리더링크", "gyulhap": "결합", "indian_poker": "인디언 포커",
           "starbattle": "스타배틀", "nonogram": "노노그램", "colorlink": "컬러링크", "hidden_word": "히든 워드", "hidden_word_plus": "히든 워드+",
           "hidden_word_liar": "히든 워드 라이어", "hexslither": "육각 슬리더", "onestroke": "한붓그리기", "lightup": "라이트업", "kakuro": "카쿠로",
           "nurikabe": "누리카베", "hitori": "히토리", "kenken": "켄켄", "masyu": "마슈", "binairo": "비나이로", "monorail": "모노레일",
           "magicswap": "매직 스왑", "blockstack": "블록 쌓기", "blockglass": "블록 쌓기 · 유리", "proposition_go": "명제 바둑", "two_sided_poker": "양면 포커"}
MODE_KO = {"ai": "AI", "friend": "친구", "solo": "혼자"}
SOURCE_KO = {"header": "상단 헤더", "header_menu": "모바일 메뉴", "result": "게임 결과 화면", "open_room": "오픈 대전 대기방",
             "game_open": "게임 페이지 오픈 대전", "home_open": "홈 오픈 대전 카드", "hard_clear": "어려움 클리어 팝업",
             "records": "기록실", "hidden_word_plus": "히든 워드 확장판 (가입자 전용)", "slitherlink": "슬리더링크",
             "job_print": "취업띵크 인쇄", "job_pdf": "취업띵크 PDF", "job_mock_start": "취업띵크 모의고사 시작", "job_mock_result": "취업띵크 모의고사 결과",
             "job_records": "취업띵크 기록실", "job_other": "취업띵크 다른 버튼", "other": "기타"}
SUPPORT_KO = {"card": "후원 카드", "footer": "푸터 링크", "result": "결과 화면 문구", "hall": "명예의 전당 팝업",
              "open_rank": "오픈 랭킹 팝업", "hard_clear": "클리어 인증서 팝업"}


# ---------------------------------------------------------------- data

def env():
    out = {}
    for line in open(ENV_FILE):
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.strip().split("=", 1)
            out[k] = v.strip().strip('"')
    return out


def pick_day():
    """The day to report: --day YYYY-MM-DD / --day yesterday, else today (KST)."""
    today = dt.datetime.now(KST).date()
    if "--day" in sys.argv:
        arg = sys.argv[sys.argv.index("--day") + 1]
        return today - dt.timedelta(days=1) if arg == "yesterday" else dt.date.fromisoformat(arg)
    return today


def site_data(day):
    e = env()
    url = e["NEXT_PUBLIC_SUPABASE_URL"] + "/rest/v1/rpc/admin_report"
    key = e.get("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") or e.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    body = json.dumps({"p_token": open(TOKEN_FILE).read().strip(), "p_day": str(day)}).encode()
    req = urllib.request.Request(url, data=body, headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "puzzlthink-report"})
    return json.load(urllib.request.urlopen(req, timeout=30))


def ga_data(day):
    from google.analytics.data_v1beta import BetaAnalyticsDataClient
    from google.analytics.data_v1beta.types import DateRange, Dimension, Metric, OrderBy, RunReportRequest, RunRealtimeReportRequest
    c = BetaAnalyticsDataClient()

    def run(dims, mets, start="today", end="today", limit=50, order_dim=None):
        ob = [OrderBy(dimension=OrderBy.DimensionOrderBy(dimension_name=order_dim))] if order_dim else [OrderBy(metric=OrderBy.MetricOrderBy(metric_name=mets[0]), desc=True)]
        r = c.run_report(RunReportRequest(property=GA_PROPERTY, date_ranges=[DateRange(start_date=start, end_date=end)],
                                          dimensions=[Dimension(name=d) for d in dims], metrics=[Metric(name=m) for m in mets], order_bys=ob, limit=limit))
        return [[v.value for v in row.dimension_values] + [v.value for v in row.metric_values] for row in r.rows]

    d0, d1, d13 = str(day), str(day - dt.timedelta(days=1)), str(day - dt.timedelta(days=13))
    live = day == dt.datetime.now(KST).date()
    rt = c.run_realtime_report(RunRealtimeReportRequest(property=GA_PROPERTY, metrics=[Metric(name="activeUsers")])) if live else None
    d7, d8 = str(day - dt.timedelta(days=7)), str(day - dt.timedelta(days=1))
    hours = {k: {int(h): int(s) for h, s in run(["hour"], ["sessions"], d, d, 24)} for k, d in (("today", d0), ("yesterday", d1))}
    users_h = {k: {int(h): int(s) for h, s in run(["hour"], ["activeUsers"], d, d, 24)} for k, d in (("today", d0), ("yesterday", d1))}
    # the 7 days before the report day, summed per hour (divided by 7 when drawn)
    users_h["week"] = {int(h): int(s) for h, s in run(["hour"], ["activeUsers"], d7, d8, 24)}
    as_map = lambda rows: {r[0]: int(r[1]) for r in rows}
    return {
        "realtime": (int(rt.rows[0].metric_values[0].value) if rt.rows else 0) if rt else None,
        "today": run([], ["activeUsers", "sessions", "screenPageViews"], d0, d0),
        "yesterday": run([], ["activeUsers", "sessions", "screenPageViews"], d1, d1),
        "daily": run(["date"], ["activeUsers"], d13, d0, 20, order_dim="date"),
        "hours": hours,
        "users_h": users_h,
        "sources": run(["sessionSource"], ["sessions"], d0, d0, 10),
        "channels": run(["sessionDefaultChannelGroup"], ["sessions"], d0, d0, 12),
        "channels_prev": as_map(run(["sessionDefaultChannelGroup"], ["sessions"], d1, d1, 12)),
        "srcmed": run(["sessionSourceMedium"], ["sessions"], d0, d0, 15),
        "srcmed_prev": as_map(run(["sessionSourceMedium"], ["sessions"], d1, d1, 40)),
        "landing": run(["landingPage"], ["sessions"], d0, d0, 10),
        "countries": run(["country"], ["activeUsers"], d0, d0, 6),
        "devices": run(["deviceCategory"], ["activeUsers"], d0, d0),
    }


def gsc_data(day):
    import google.auth
    import google.auth.transport.requests as tr
    import urllib.parse
    creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/webmasters.readonly"])
    s = tr.AuthorizedSession(creds)
    u = f"https://www.googleapis.com/webmasters/v3/sites/{urllib.parse.quote(GSC_SITE, safe='')}/searchAnalytics/query"
    end = dt.date.today(); start = end - dt.timedelta(days=14)

    def q(dims, limit, a=None, b=None):
        r = s.post(u, json={"startDate": str(a or start), "endDate": str(b or end), "dimensions": dims, "rowLimit": limit, "dataState": "all"}).json()
        return r.get("rows", [])
    daily = q(["date"], 20)
    # Search Console runs ~2 days behind: "the day" is the newest date it has.
    last = max((r["keys"][0] for r in daily if r["keys"][0] <= str(day)), default=str(day))
    return {"daily": daily, "queries": q(["query"], 12), "last": last,
            "day_queries": q(["query"], 25, last, last), "day_pages": q(["page"], 10, last, last),
            "pool": q(["query"], 300),  # 2 weeks, for the "worth a better title" list
            "by_country": q(["query", "country"], 500)}


# private AdSense numbers live in the main checkout, shared by every worktree (never in git)
ADS_DIR = os.environ.get("PUZZLTHINK_ADS_DIR", "/Users/hoons/wallgo/reports/ads/adsense")


def ads_api(day):
    """AdSense Management API → writes reports/ads/adsense/<day>.json (needs the adsense.readonly login scope)."""
    import google.auth
    import google.auth.transport.requests as tr
    creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/adsense.readonly"])
    s = tr.AuthorizedSession(creds)
    accts = s.get("https://adsense.googleapis.com/v2/accounts").json()
    if "accounts" not in accts:
        raise RuntimeError(str(accts.get("error", {}).get("message", accts))[:140])
    acct = accts["accounts"][0]["name"]
    mets = ["ESTIMATED_EARNINGS", "PAGE_VIEWS", "IMPRESSIONS", "CLICKS", "ACTIVE_VIEW_VIEWABILITY"]

    def gen(dims, a, b):
        p = [("dateRange", "CUSTOM"), ("currencyCode", "USD")] + [(f"startDate.{k}", v) for k, v in (("year", a.year), ("month", a.month), ("day", a.day))] \
            + [(f"endDate.{k}", v) for k, v in (("year", b.year), ("month", b.month), ("day", b.day))] + [("metrics", m) for m in mets] + [("dimensions", d) for d in dims]
        r = s.get(f"https://adsense.googleapis.com/v2/{acct}/reports:generate", params=p).json()
        if "error" in r:
            raise RuntimeError(r["error"].get("message", "")[:140])
        hs = [h["name"] for h in r.get("headers", [])]
        return [dict(zip(hs, [c.get("value") for c in row["cells"]])) for row in r.get("rows", [])]

    num = lambda x: float(x or 0)
    vals = lambda r: {"earnings": num(r["ESTIMATED_EARNINGS"]), "pageviews": int(num(r["PAGE_VIEWS"])), "impressions": int(num(r["IMPRESSIONS"])),
                      "clicks": int(num(r["CLICKS"])), "viewability": num(r["ACTIVE_VIEW_VIEWABILITY"])}
    os.makedirs(ADS_DIR, exist_ok=True)
    for r in gen(["DATE"], day - dt.timedelta(days=13), day):
        path = os.path.join(ADS_DIR, f'{r["DATE"]}.json')
        j = json.load(open(path)) if os.path.exists(path) else {}
        j.update({"currency": "USD", "source": "AdSense Management API", "total": vals(r)})
        json.dump(j, open(path, "w"), ensure_ascii=False, indent=1)
    path = os.path.join(ADS_DIR, f"{day}.json")
    j = json.load(open(path)) if os.path.exists(path) else {"currency": "USD", "source": "AdSense Management API"}
    j["units"] = {r["AD_UNIT_NAME"]: vals(r) for r in gen(["AD_UNIT_NAME"], day, day)}
    j["countries"] = {r["COUNTRY_CODE"]: vals(r) for r in gen(["COUNTRY_CODE"], day, day)}
    json.dump(j, open(path, "w"), ensure_ascii=False, indent=1)
    # for the odd-click watch (scripts/bizreport/adwatch.py): clicks per unit and buyer, and whether Google limits our ads now
    j["networks"] = [{"unit": r["AD_UNIT_NAME"], "buyer": r["BUYER_NETWORK_NAME"], **{k: v for k, v in vals(r).items() if k in ("earnings", "impressions", "clicks")}}
                     for r in gen(["AD_UNIT_NAME", "BUYER_NETWORK_NAME"], day, day)]
    if day == dt.datetime.now(KST).date() - dt.timedelta(days=1):
        al = s.get(f"https://adsense.googleapis.com/v2/{acct}/alerts", params={"languageCode": "ko"}).json()
        if "error" not in al:
            j["limited"] = any(x.get("type") == "adsense-traffic-throttled" for x in al.get("alerts", []))
    json.dump(j, open(path, "w"), ensure_ascii=False, indent=1)


def ads_data(day):
    """AdSense numbers: fetched through the API when the login allows it, else the JSON read earlier by hand (Chrome)."""
    note = None
    try:
        ads_api(day)
    except Exception as e:
        note = f"애드센스 API를 못 써서 저장해 둔 숫자를 썼어요 ({type(e).__name__})."
    daily = {}
    for i in range(13, -1, -1):
        d = str(day - dt.timedelta(days=i))
        p = os.path.join(ADS_DIR, f"{d}.json")
        if os.path.exists(p):
            daily[d] = json.load(open(p))
    if str(day) not in daily:
        raise RuntimeError("이 날짜의 애드센스 숫자가 아직 없어요")
    return {"daily": daily, "note": note}


def plays_trend(day):
    """Plays per day for 14 days and per game for the day and the day before (local DB, read only)."""
    import subprocess
    a, b = day - dt.timedelta(days=13), day
    sql = (f"select day, game, sum(count) from public.game_plays_daily where day between '{a}' and '{b}' group by 1, 2 order by 1")
    out = subprocess.run(["docker", "exec", "-i", "supabase-db", "psql", "-U", "postgres", "-d", "postgres", "-AtF", "\t", "-c", sql],
                         capture_output=True, text=True, timeout=60, check=True).stdout
    rows = [ln.split("\t") for ln in out.strip().splitlines() if ln.count("\t") == 2]
    per_day, per_game = {}, {}
    for d, g, n in rows:
        per_day[d] = per_day.get(d, 0) + int(n)
        per_game.setdefault(g, {})[d] = int(n)
    return {"per_day": per_day, "per_game": per_game}


def safe(fn):
    try:
        return fn()
    except Exception as e:  # a section that fails shows a note instead of breaking the report
        return {"error": f"{type(e).__name__}: {str(e)[:160]}"}


# ---------------------------------------------------------------- charts (inline SVG, no libraries)

esc = lambda s: html.escape(str(s))
fmt = lambda n: f"{int(n):,}"


def hbar(items, unit=""):
    """Horizontal bars: [(label, value)], one series."""
    if not items:
        return '<p class="empty">아직 데이터가 없어요</p>'
    mx = max(v for _, v in items) or 1
    row_h, w, lw = 30, 640, 150
    h = row_h * len(items) + 8
    out = [f'<svg viewBox="0 0 {w} {h}" class="chart" role="img">']
    for i, (label, v) in enumerate(items):
        y = i * row_h + 4
        bw = max(3, (w - lw - 70) * v / mx)
        out.append(f'<g class="hit" data-tip="{esc(label)}: {fmt(v)}{unit}"><rect x="0" y="{y}" width="{w}" height="{row_h}" fill="transparent"/>'
                   f'<text x="{lw - 10}" y="{y + 19}" text-anchor="end" class="lab">{esc(label)}</text>'
                   f'<rect x="{lw}" y="{y + 6}" width="{bw:.1f}" height="{row_h - 12}" rx="4" class="s1"/>'
                   f'<text x="{lw + bw + 8:.1f}" y="{y + 19}" class="val">{fmt(v)}{unit}</text></g>')
    out.append("</svg>")
    return "".join(out)


def vbar(items, unit=""):
    """Vertical bars over days: [(label, value)]."""
    if not items:
        return '<p class="empty">아직 데이터가 없어요</p>'
    mx = max(v for _, v in items) or 1
    w, h, pad_b, pad_t = 640, 220, 26, 22
    bw = (w - 20) / len(items)
    out = [f'<svg viewBox="0 0 {w} {h}" class="chart" role="img"><line x1="0" x2="{w}" y1="{h - pad_b}" y2="{h - pad_b}" class="axis"/>']
    for i, (label, v) in enumerate(items):
        bh = (h - pad_b - pad_t) * v / mx
        x = 10 + i * bw
        last = i == len(items) - 1
        out.append(f'<g class="hit" data-tip="{esc(label)}: {fmt(v)}{unit}"><rect x="{x:.1f}" y="0" width="{bw:.1f}" height="{h}" fill="transparent"/>'
                   f'<rect x="{x + 2:.1f}" y="{h - pad_b - bh:.1f}" width="{max(2, bw - 4):.1f}" height="{bh:.1f}" rx="4" class="{"s1" if last else "s1 soft"}"/>'
                   f'<text x="{x + bw / 2:.1f}" y="{h - 8}" text-anchor="middle" class="tick">{esc(label)}</text>'
                   + (f'<text x="{x + bw / 2:.1f}" y="{h - pad_b - bh - 6:.1f}" text-anchor="middle" class="val">{fmt(v)}</text>' if (last or v == mx or len(items) <= 7) else "")
                   + "</g>")
    out.append("</svg>")
    return "".join(out)


def lines(series, labels, cut=None):
    """Two-series line chart (today vs yesterday by hour). series: [(name, values, cls)]."""
    w, h, pad_l, pad_b, pad_t = 640, 230, 34, 26, 16
    mx = max([max(v) for _, v, _ in series if v] + [1])
    n = len(labels)
    X = lambda i: pad_l + (w - pad_l - 10) * i / (n - 1)
    Y = lambda v: h - pad_b - (h - pad_b - pad_t) * v / mx
    out = [f'<svg viewBox="0 0 {w} {h}" class="chart" role="img">']
    for t in (0, mx / 2, mx):
        out.append(f'<line x1="{pad_l}" x2="{w - 10}" y1="{Y(t):.1f}" y2="{Y(t):.1f}" class="grid"/><text x="{pad_l - 6}" y="{Y(t) + 4:.1f}" text-anchor="end" class="tick">{fmt(t)}</text>')
    for i in range(0, n, 3):
        out.append(f'<text x="{X(i):.1f}" y="{h - 8}" text-anchor="middle" class="tick">{labels[i]}</text>')
    for name, vals, cls in series:
        upto = len(vals) if cut is None or cls != "s1" else cut
        pts = " ".join(f"{X(i):.1f},{Y(v):.1f}" for i, v in enumerate(vals[:upto]))
        out.append(f'<polyline points="{pts}" class="line {cls}"/>')
        if upto and len(series) <= 2:  # with 3 lines the end labels collide; the legend names them
            lx = X(upto - 1)
            anchor = "end" if lx > w - 60 else "start"
            out.append(f'<text x="{lx + (-6 if anchor == "end" else 6):.1f}" y="{Y(vals[upto - 1]) - 8:.1f}" text-anchor="{anchor}" class="lab">{esc(name)}</text>')
    for i in range(n):  # hover columns
        tip = " · ".join(f"{name} {fmt(vals[i])}" for name, vals, cls in series if (cut is None or cls != 's1' or i < cut))
        out.append(f'<rect x="{X(i) - 10:.1f}" y="0" width="20" height="{h}" fill="transparent" class="hit col" data-tip="{labels[i]}시 · {esc(tip)}"/>')
    out.append("</svg>")
    return "".join(out)


def table(headers, rows):
    head = "".join(f"<th>{esc(x)}</th>" for x in headers)
    body = "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in rows)
    return f'<details><summary>표로 보기</summary><table><tr>{head}</tr>{body}</table></details>'


# ---------------------------------------------------------------- page

def pct(a, b):
    """'+12%' style change from b to a ('—' when there is no base)."""
    if not b:
        return "—"
    p = round((a - b) / b * 100)
    return f"{p:+d}%" if p else "0%"


CH_KO = {"Direct": "직접 (주소·카톡 등)", "Organic Search": "검색 (구글·네이버 등)", "Referral": "다른 사이트 링크", "Organic Social": "SNS",
         "Paid Search": "검색 광고", "Display": "디스플레이 광고", "Unassigned": "분류 안 됨", "Organic Video": "동영상", "Email": "메일", "Paid Social": "SNS 광고", "AI Assistant": "AI 챗봇 (ChatGPT 등)"}
COUNTRY_KO = {"KR": "한국", "US": "미국", "CA": "캐나다", "GB": "영국", "AU": "호주", "SG": "싱가포르", "DE": "독일", "JP": "일본", "FR": "프랑스",
              "NZ": "뉴질랜드", "IE": "아일랜드", "HK": "홍콩", "TW": "대만", "AT": "오스트리아", "NL": "네덜란드"}
UNIT_KO = {"pt-inline": "게임 중·본문 중간", "pt-intro": "게임 소개 화면", "pt-home-feed": "홈 피드 카드", "pt-home-top": "홈 맨 위", "pt-list": "게임 목록",
           "pt-rail": "PC 오른쪽 기둥", "pt-howto": "게임 방법 아래", "pt-article-mid": "글 중간", "pt-sticky-top": "글·목록 상단 고정",
           "pt-result-puzzle": "퍼즐 결과 화면", "pt-result-match": "대전 결과 화면", "pt-home": "PC 홈", "pt-multiplex": "글 끝 추천"}
EN_COUNTRIES = {"US", "CA", "GB", "AU", "NZ", "IE"}


def build(site, ga, gsc, ads, plays, day):
    now = site.get("generated_at", dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M"))
    today = day
    live = day == dt.datetime.now(KST).date()
    T, Y = ("오늘", "어제") if live else (f"{day.month}/{day.day}", "전날")  # labels for the day and the one before
    d0, d1 = str(day), str(day - dt.timedelta(days=1))
    visits = site.get("visits", [])
    v_today = next((x["n"] for x in visits if x["day"] == d0), 0)
    v_yest = next((x["n"] for x in visits if x["day"] == d1), 0)
    plays_ok = "error" not in plays
    plays_today = plays["per_day"].get(d0, 0) if plays_ok else sum(x["n"] for x in site.get("plays_today", []))
    plays_yest = plays["per_day"].get(d1, 0) if plays_ok else 0
    signups_today = next((x["n"] for x in site.get("signups_daily", []) if x["day"] == d0), 0)
    ga_ok = "error" not in ga
    gsc_ok = "error" not in gsc
    ads_ok = "error" not in ads
    ga_today = int(ga["today"][0][0]) if ga_ok and ga["today"] else 0

    ad_day = ads["daily"][d0]["total"] if ads_ok else None
    ad_prev = ads["daily"].get(d1, {}).get("total") if ads_ok else None
    rt_note = (f"지금 접속 {ga['realtime']}명 (30분)" if live else f"{Y} {fmt(int(ga['yesterday'][0][0]) if ga['yesterday'] else 0)}") if ga_ok else "GA 연결 안 됨"
    tiles = [(f"{T} 방문자", fmt(v_today), f"{Y} {fmt(v_yest)} · {pct(v_today, v_yest)}"),
             (f"{T} 플레이", fmt(plays_today), f"{Y} {fmt(plays_yest)} · {pct(plays_today, plays_yest)}" if plays_yest else "판"),
             ("전체 회원", fmt(site.get("members", 0)), f"{T} +{signups_today}"),
             (f"GA {T} 사용자", fmt(ga_today) if ga_ok else "—", rt_note)]
    if ad_day:
        tiles.append((f"{T} 광고 수입", f"${ad_day['earnings']:.2f}", f"{Y} ${ad_prev['earnings']:.2f} · {pct(ad_day['earnings'], ad_prev['earnings'])}" if ad_prev else "USD"))
        per_k = ad_day["earnings"] / plays_today * 1000 if plays_today else 0
        tiles.append(("플레이 1천 판당 광고", f"${per_k:.2f}", f"페이지 1천 회당 ${ad_day['earnings'] / ad_day['pageviews'] * 1000:.2f}" if ad_day.get("pageviews") else ""))
    tiles_html = "".join(f'<div class="tile"><p class="k">{k}</p><p class="v">{v}</p><p class="s">{s}</p></div>' for k, v, s in tiles)

    sections, notes = [], []  # notes = the insight lines at the top

    def sec(title, desc, body):
        sections.append(f'<section><h2>{title}</h2><p class="desc">{desc}</p>{body}</section>')

    # ---- insights (rule based: each line names a number and what it suggests)
    if v_yest:
        notes.append(f"방문자 {fmt(v_today)}명, {Y}보다 {pct(v_today, v_yest)}. 플레이 {fmt(plays_today)}판 ({pct(plays_today, plays_yest)}).")
    if plays_ok:
        pg = plays["per_game"]
        ranked = sorted(pg.items(), key=lambda kv: -kv[1].get(d0, 0))
        if ranked:
            g, v = ranked[0]
            notes.append(f"가장 많이 한 게임은 {GAME_KO.get(g, g)} {fmt(v.get(d0, 0))}판.")
        movers = sorted(((g, v.get(d0, 0) - v.get(d1, 0), v.get(d1, 0)) for g, v in pg.items() if max(v.get(d0, 0), v.get(d1, 0)) >= 80), key=lambda t: -abs(t[1]))
        for g, delta, base in movers[:2]:
            notes.append(f"{GAME_KO.get(g, g)} {'+' if delta > 0 else ''}{fmt(delta) if delta >= 0 else '-' + fmt(-delta)}판 ({pct(base + delta, base)}): {Y}보다 가장 크게 {'늘었어요' if delta > 0 else '줄었어요'}.")
    if ga_ok:
        uh = ga["users_h"]
        if not live and uh["today"]:
            peak = max(range(24), key=lambda h: uh["today"].get(h, 0))
            avg = uh["week"].get(peak, 0) / 7
            notes.append(f"이용자가 가장 많은 시간은 {peak}시 ({fmt(uh['today'].get(peak, 0))}명, 지난 7일 같은 시간 평균 {avg:.0f}명).")
        ch, chp = {r[0]: int(r[1]) for r in ga["channels"]}, ga["channels_prev"]
        if ch:
            big = max(ch, key=lambda k: abs(ch[k] - chp.get(k, 0)))
            notes.append(f"유입 변화가 가장 큰 경로는 {CH_KO.get(big, big)} {fmt(ch[big])}세션 ({pct(ch[big], chp.get(big, 0))}).")
    if gsc_ok and gsc.get("day_queries"):
        q0 = gsc["day_queries"][0]
        notes.append(f"구글 검색 1위 검색어({gsc['last'][5:].replace('-', '/')}): '{q0['keys'][0]}' 클릭 {int(q0['clicks'])} · 평균 {q0['position']:.1f}위.")
        opp = sorted((r for r in gsc.get("pool", []) if r["impressions"] >= 80 and 4 <= r["position"] <= 15 and r["ctr"] < 0.03), key=lambda r: -r["impressions"])
        if opp:
            r = opp[0]
            notes.append(f"'{r['keys'][0]}'은 2주 노출 {fmt(r['impressions'])}회인데 {r['position']:.1f}위·클릭률 {r['ctr'] * 100:.1f}%: 제목·설명을 다듬으면 클릭이 늘 자리예요.")
    if ad_day:
        rpm = ad_day["earnings"] / ad_day["impressions"] * 1000 if ad_day["impressions"] else 0
        line = f"광고 수입 ${ad_day['earnings']:.2f}, 노출 1천 회당 ${rpm:.2f}, 실제로 보인 비율 {ad_day['viewability'] * 100:.0f}%."
        if ad_prev and ad_prev.get("impressions"):
            rpm0 = ad_prev["earnings"] / ad_prev["impressions"] * 1000
            line += f" {Y}(1천 회당 ${rpm0:.2f})보다 {'단가가 올랐어요' if rpm > rpm0 * 1.05 else ('단가가 내렸어요' if rpm < rpm0 * 0.95 else '단가는 비슷해요')}."
        notes.append(line)
        units = ads["daily"][d0].get("units") or {}
        clicks = sum(u.get("clicks", 0) for u in units.values())
        if clicks >= 10:
            k, u = max(units.items(), key=lambda kv: kv[1].get("clicks", 0))
            share = u.get("clicks", 0) / clicks
            if share >= 0.45:
                notes.append(f"클릭의 {share * 100:.0f}%가 {UNIT_KO.get(k, k)} 광고 한 자리에서 나와요 (실제로 보인 비율 {u.get('viewability', 0) * 100:.0f}%). 실수 클릭이 많으면 단가가 깎일 수 있어요.")
    if notes:
        sections.append('<section class="insight"><h2>오늘의 인사이트</h2><ul>' + "".join(f"<li>{esc(n)}</li>" for n in notes) + "</ul></section>")

    vis_items = [(x["day"][5:].replace("-", "/"), x["n"]) for x in visits if x["day"] <= d0][-14:]
    sec("방문자 추이", "PUZZLTHINK 자체 집계 (같은 날 같은 브라우저는 1명)." + (" 오늘은 진행 중이에요." if live else ""), vbar(vis_items, "명") + table(["날짜", "방문자"], vis_items))

    if ga_ok:
        uh = ga["users_h"]
        t_vals = [uh["today"].get(h, 0) for h in range(24)]
        # GA processes today with a lag: stop today's line at the last hour that has data (not a fake drop to 0).
        now_h = max([h for h in range(24) if uh["today"].get(h, 0) > 0] or [0]) if live else 23
        y_vals = [uh["yesterday"].get(h, 0) for h in range(24)]
        w_vals = [round(uh["week"].get(h, 0) / 7) for h in range(24)]
        sec(f"시간대별 이용자 (GA) — {T} · {Y} · 7일 평균", (f"GA는 오늘 데이터를 몇 시간 늦게 처리해요. 오늘 선은 처리된 {now_h}시까지예요." if live else "하루 전체 (0–23시), 그 시간에 들어온 사용자 수예요."),
            f'<p class="legend"><i class="sw s1"></i>{T} <i class="sw s2"></i>{Y} <i class="sw s3"></i>지난 7일 평균</p>'
            + lines([(T, t_vals, "s1"), (Y, y_vals, "s2"), ("7일 평균", w_vals, "s3")], [str(h) for h in range(24)], cut=now_h + 1)
            + table(["시", T, Y, "7일 평균"], [(h, t_vals[h], y_vals[h], w_vals[h]) for h in range(24)]))

        chp = ga["channels_prev"]
        ch_items = [(CH_KO.get(r[0], r[0]), int(r[1])) for r in ga["channels"]]
        sm_rows = [(r[0], fmt(r[1]), pct(int(r[1]), ga["srcmed_prev"].get(r[0], 0))) for r in ga["srcmed"]]
        land = [(r[0][:60], fmt(r[1])) for r in ga["landing"]]
        sec(f"{T} 유입 경로 (GA)", f"세션 기준. 막대는 경로 종류별, 아래 표는 사이트별이고 오른쪽은 {Y} 대비예요.",
            hbar(ch_items, "세션")
            + '<table class="plain"><tr><th>출처 / 매체</th><th>세션</th><th>' + Y + ' 대비</th></tr>'
            + "".join(f"<tr><td>{esc(a)}</td><td>{b}</td><td>{c}</td></tr>" for a, b, c in sm_rows) + "</table>"
            + table(["경로 종류", "세션", Y], [(a, b, chp.get(k, 0)) for (a, b), k in zip(ch_items, [r[0] for r in ga["channels"]])])
            + '<h3>처음 들어온 페이지</h3><table class="plain"><tr><th>페이지</th><th>세션</th></tr>'
            + "".join(f"<tr><td>{esc(a)}</td><td>{b}</td></tr>" for a, b in land) + "</table>")
    else:
        sec("GA", "구글 애널리틱스를 불러오지 못했어요.", f'<p class="empty">{esc(ga["error"])}</p>')

    if gsc_ok:
        last = gsc["last"]
        dq = [(r["keys"][0], int(r["clicks"]), fmt(r["impressions"]), f'{r["ctr"] * 100:.1f}%', f'{r["position"]:.1f}') for r in gsc.get("day_queries", [])]
        gd = [(r["keys"][0][5:].replace("-", "/"), int(r["clicks"])) for r in gsc.get("daily", [])]
        opp = sorted((r for r in gsc.get("pool", []) if r["impressions"] >= 80 and 4 <= r["position"] <= 15 and r["ctr"] < 0.03), key=lambda r: -r["impressions"])[:8]
        en = {}
        for r in gsc.get("by_country", []):
            qk, cc = r["keys"]
            if cc != "kor":
                e = en.setdefault(qk, [0, 0, 0.0, set()])
                e[0] += r["clicks"]; e[1] += r["impressions"]; e[2] += r["position"] * r["impressions"]; e[3].add(cc.upper())
        en_rows = sorted(en.items(), key=lambda kv: -kv[1][1])[:10]
        pages = [(r["keys"][0].replace("https://www.puzzlthink.com", "")[:60], int(r["clicks"]), fmt(r["impressions"])) for r in gsc.get("day_pages", [])]
        tbl = lambda head, rows: '<table class="plain"><tr>' + "".join(f"<th>{h}</th>" for h in head) + "</tr>" + "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in rows) + "</table>"
        sec(f"검색어 유입 (구글 서치 콘솔) — {last[5:].replace('-', '/')}", "서치 콘솔은 2일쯤 늦게 들어와서, 데이터가 있는 가장 최근 날짜를 보여 줘요. 막대는 최근 2주 날짜별 클릭이에요.",
            vbar(gd, "클릭") + "<h3>그날 검색어</h3>" + tbl(["검색어", "클릭", "노출", "클릭률", "평균 순위"], dq)
            + "<h3>제목만 다듬어도 클릭이 늘 검색어 (2주)</h3><p class=\"desc\">노출은 많은데 4~15위이고 클릭률이 3% 미만인 검색어예요.</p>"
            + (tbl(["검색어", "노출", "평균 순위", "클릭률"], [(r["keys"][0], fmt(r["impressions"]), f'{r["position"]:.1f}', f'{r["ctr"] * 100:.1f}%') for r in opp]) if opp else '<p class="empty">해당하는 검색어가 없어요</p>')
            + "<h3>해외 검색어 (한국 밖, 2주)</h3>"
            + (tbl(["검색어", "클릭", "노출", "평균 순위", "나라"], [(k, int(v[0]), fmt(v[1]), f"{v[2] / v[1]:.1f}" if v[1] else "—", ", ".join(sorted(v[3]))[:24]) for k, v in en_rows]) if en_rows else '<p class="empty">아직 없어요</p>')
            + "<h3>검색으로 들어온 페이지</h3>" + tbl(["페이지", "클릭", "노출"], pages))

    if plays_ok:
        pd_items = [(d[5:].replace("-", "/"), plays["per_day"].get(d, 0)) for d in (str(day - dt.timedelta(days=i)) for i in range(13, -1, -1))]
        rows = sorted(((GAME_KO.get(g, g), v.get(d0, 0), v.get(d1, 0)) for g, v in plays["per_game"].items() if v.get(d0, 0) or v.get(d1, 0)), key=lambda t: -t[1])
        sec("플레이 횟수", "AI·친구·혼자 플레이를 합친 판 수예요. 막대는 최근 2주, 표는 게임별이에요.",
            vbar(pd_items, "판")
            + '<table class="plain"><tr><th>게임</th><th>' + T + '</th><th>' + Y + '</th><th>변화</th></tr>'
            + "".join(f"<tr><td>{esc(a)}</td><td>{fmt(b)}</td><td>{fmt(c)}</td><td>{pct(b, c)}</td></tr>" for a, b, c in rows[:25]) + "</table>"
            + table(["게임", T, Y], rows[25:]))
    else:
        games = {}
        for x in site.get("plays_today", []):
            games[x["game"]] = games.get(x["game"], 0) + x["n"]
        g_items = sorted(((GAME_KO.get(k, k), v) for k, v in games.items()), key=lambda t: -t[1])
        sec(f"{T} 게임별 플레이", "AI·친구·혼자 플레이를 합친 판 수예요.", hbar(g_items, "판"))

    if ads_ok:
        days = sorted(ads["daily"])
        rev = [(d[5:].replace("-", "/"), round(ads["daily"][d]["total"]["earnings"] * 100)) for d in days]
        u = ads["daily"][d0].get("units") or {}
        urows = sorted(u.items(), key=lambda kv: -kv[1].get("earnings", 0))
        uc = sum(x.get("clicks", 0) for x in u.values()) or 1
        c = ads["daily"][d0].get("countries") or {}
        crow = sorted(c.items(), key=lambda kv: -kv[1].get("earnings", 0))[:10]
        en_e = sum(v.get("earnings", 0) for k, v in c.items() if k in EN_COUNTRIES)
        en_pv = sum(v.get("pageviews", 0) for k, v in c.items() if k in EN_COUNTRIES)
        kr = c.get("KR", {})
        body = (vbar(rev, "¢") + '<p class="desc">막대 단위는 센트(¢)예요. 100¢ = $1.</p>'
                + '<h3>광고 자리별</h3><table class="plain"><tr><th>자리</th><th>수입</th><th>노출</th><th>클릭 (비중)</th><th>클릭률</th><th>보인 비율</th></tr>'
                + "".join(f"<tr><td>{esc(UNIT_KO.get(k, k))}</td><td>${v.get('earnings', 0):.2f}</td><td>{fmt(v.get('impressions', 0))}</td><td>{v.get('clicks', 0)} ({v.get('clicks', 0) / uc * 100:.0f}%)</td>"
                          f"<td>{(v.get('clicks', 0) / v['impressions'] * 100 if v.get('impressions') else 0):.2f}%</td><td>{v.get('viewability', 0) * 100:.0f}%</td></tr>" for k, v in urows) + "</table>")
        if crow:
            body += ('<h3>나라별</h3><table class="plain"><tr><th>나라</th><th>수입</th><th>페이지뷰</th><th>페이지 1천 회당</th></tr>'
                     + "".join(f"<tr><td>{esc(COUNTRY_KO.get(k, k))}</td><td>${v.get('earnings', 0):.2f}</td><td>{fmt(v.get('pageviews', 0))}</td><td>${(v.get('earnings', 0) / v['pageviews'] * 1000 if v.get('pageviews') else 0):.2f}</td></tr>" for k, v in crow) + "</table>")
            if en_pv and kr.get("pageviews"):
                body += f'<p class="desc">영어권(미국·캐나다·영국·호주 등) 페이지 1천 회당 ${en_e / en_pv * 1000:.2f}, 한국 ${kr["earnings"] / kr["pageviews"] * 1000:.2f}.</p>'
        sec("광고 (애드센스)", "예상 수입 기준(USD)이고 나중에 조금 바뀔 수 있어요. " + (ads["note"] or ""), body)
    else:
        sec("광고 (애드센스)", "광고 숫자를 불러오지 못했어요.", f'<p class="empty">{esc(ads["error"])}</p>')

    su = [(x["day"][5:].replace("-", "/"), x["n"]) for x in site.get("signups_daily", []) if x["day"] <= d0][-14:]
    sec("가입자 추이", "날짜별 새 회원 수예요.", vbar(su, "명") + table(["날짜", "가입"], su))

    src_items = [(SOURCE_KO.get(x["source"], x["source"]), x["n"]) for x in site.get("signup_sources", [])]
    sec("가입 경로", "새 회원이 어느 로그인 버튼으로 가입했는지 (추적을 시작한 뒤 가입자만).", hbar(src_items, "명") + table(["경로", "가입"], src_items))

    o, d = site.get("open", {}), site.get("duels", {})
    app = {}
    for x in site.get("app", []):
        app[x["event"]] = app.get(x["event"], 0) + x["n"]
    feats = [
        ("오픈 대전", f'누적 {fmt(o.get("games", 0))}판 · 참여 {fmt(o.get("players", 0))}명 · {T} {fmt(o.get("today", 0))}판'),
        ("명예의 전당", " · ".join(f'{GAME_KO.get(x["game"], x["game"])} {x["n"]}명' for x in site.get("hall", [])[:6]) or "—"),
        ("어려움 클리어 인증서", " · ".join(f'{GAME_KO.get(x["game"], x["game"])} {x["n"]}' for x in site.get("certs", [])) or "—"),
        ("네모 세기 도전장", f'만든 도전장 {fmt(d.get("made", 0))}개 · 도전 {fmt(d.get("runs", 0))}회'),
        ("후원 클릭", " · ".join(f'{SUPPORT_KO.get(x["place"], x["place"])} {x["n"]}' for x in site.get("support", [])) or "아직 없음"),
        ("앱 설치", f'설치 안내 노출 {fmt(app.get("shown_top", 0) + app.get("shown_game", 0))} · 설치 클릭 {fmt(app.get("click", 0))} · 설치 완료 {fmt(app.get("installed", 0))} · {T} 앱으로 연 기기 {fmt(site.get("app_today_opens", 0))}'),
    ]
    sec("기능별 현황", "새로 만든 기능들이 얼마나 쓰이는지 (누적).",
        '<table class="plain">' + "".join(f"<tr><th>{esc(k)}</th><td>{esc(v)}</td></tr>" for k, v in feats) + "</table>")

    if ga_ok:
        extra = [("국가", ", ".join(f"{r[0]} {r[1]}" for r in ga["countries"])), ("기기", ", ".join(f"{r[0]} {r[1]}" for r in ga["devices"]))]
        sec(f"{T} 방문자 특징 (GA)", "사용자 수 기준.", '<table class="plain">' + "".join(f"<tr><th>{k}</th><td>{esc(v)}</td></tr>" for k, v in extra) + "</table>")

    when = esc(now) + " (한국 시간) 기준" if live else f"{day.year}년 {day.month}월 {day.day}일 하루 · {esc(now)} 생성"
    return PAGE.replace("{{NOW}}", when).replace("{{TILES}}", tiles_html).replace("{{SECTIONS}}", "".join(sections))


PAGE = """<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PUZZLTHINK 현황 보고서</title>
<style>
.viz-root{color-scheme:light;--surface-0:#f6f5f1;--surface-1:#fcfcfb;--border:#e4e2dc;--text-primary:#0b0b0b;--text-secondary:#52514e;--text-muted:#8a8984;
--series-1:#2a78d6;--series-2:#eb6834;--grid:#ecebe6}
@media (prefers-color-scheme:dark){.viz-root{color-scheme:dark;--surface-0:#121211;--surface-1:#1a1a19;--border:#2c2c2a;--text-primary:#f0efec;--text-secondary:#c3c2b7;--text-muted:#8f8e86;
--series-1:#3987e5;--series-2:#d95926;--grid:#2a2a28}}
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
.viz-root{background:var(--surface-0);color:var(--text-primary);min-height:100vh;padding:28px 16px 60px}
.wrap{max-width:760px;margin:0 auto}
h1{font-size:28px;margin:4px 0 2px;letter-spacing:-.02em}.sub{color:var(--text-secondary);font-size:13px;margin:0}
.kicker{font-size:11px;font-weight:800;letter-spacing:.2em;color:var(--series-2)}
.tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:20px 0}@media(min-width:640px){.tiles{grid-template-columns:repeat(4,1fr)}}
.tile{background:var(--surface-1);border:1px solid var(--border);border-radius:16px;padding:14px}
.tile .k{margin:0;font-size:12px;color:var(--text-secondary);font-weight:700}.tile .v{margin:4px 0 0;font-size:30px;font-weight:900;letter-spacing:-.02em}
.tile .s{margin:2px 0 0;font-size:12px;color:var(--text-muted)}
section{background:var(--surface-1);border:1px solid var(--border);border-radius:18px;padding:18px 18px 12px;margin-top:14px}
h2{font-size:17px;margin:0}.desc{margin:4px 0 12px;font-size:12px;color:var(--text-secondary)}
.chart{width:100%;height:auto;display:block}
.s1{fill:var(--series-1)}.soft{opacity:.55}.s2{fill:var(--series-2)}
.line{fill:none;stroke-width:2;stroke-linejoin:round}.line.s1{stroke:var(--series-1);fill:none}.line.s2{stroke:var(--series-2);fill:none;stroke-dasharray:5 4}.line.s3{stroke:var(--text-muted);fill:none;stroke-dasharray:2 3}
.axis{stroke:var(--border)}.grid{stroke:var(--grid)}
.lab{font-size:13px;fill:var(--text-primary);font-weight:600}.val{font-size:12px;fill:var(--text-secondary);font-weight:700}.tick{font-size:11px;fill:var(--text-muted)}
.hit:hover rect.s1{opacity:1}.hit:hover .lab{text-decoration:underline}
.legend{font-size:12px;color:var(--text-secondary);margin:0 0 6px}.sw{display:inline-block;width:12px;height:4px;border-radius:2px;margin:0 4px 2px 10px;vertical-align:middle}
.sw.s1{background:var(--series-1)}.sw.s2{background:var(--series-2)}.sw.s3{background:var(--text-muted)}
h3{font-size:14px;margin:16px 0 4px}.insight ul{margin:6px 0 4px;padding-left:18px;font-size:14px;line-height:1.6}.insight li{margin:3px 0}.insight{border-color:var(--series-1)}
details{margin:8px 0 4px;font-size:12px;color:var(--text-secondary)}summary{cursor:pointer}
table{border-collapse:collapse;width:100%;font-size:13px;margin-top:6px}th,td{text-align:left;padding:7px 6px;border-top:1px solid var(--border);vertical-align:top}
th{color:var(--text-secondary);font-weight:700;white-space:nowrap}table.plain td{color:var(--text-primary)}
.empty{color:var(--text-muted);font-size:13px;padding:14px 0;margin:0}
#tip{position:fixed;pointer-events:none;background:var(--text-primary);color:var(--surface-1);font-size:12px;font-weight:700;padding:6px 9px;border-radius:8px;opacity:0;transition:opacity .1s;z-index:9}
.foot{margin-top:22px;font-size:11px;color:var(--text-muted);line-height:1.6}
</style></head><body><div class="viz-root"><div class="wrap">
<p class="kicker">PUZZLTHINK REPORT</p><h1>현황 보고서</h1><p class="sub">{{NOW}}</p>
<div class="tiles">{{TILES}}</div>{{SECTIONS}}
<p class="foot">방문자·플레이·회원·기능 현황: PUZZLTHINK 데이터베이스 · 유입·국가·기기·시간대: 구글 애널리틱스 · 검색어: 구글 서치 콘솔 · 광고: 구글 애드센스 · 플레이 추이: 게임 기록.<br>
GA와 사이트 자체 방문자 수는 세는 방식이 달라서 다를 수 있어요 (GA는 광고 차단기를 쓰는 사람을 못 세요).</p>
</div><div id="tip"></div></div>
<script>
const tip=document.getElementById('tip');
document.querySelectorAll('.hit').forEach(el=>{el.addEventListener('mousemove',e=>{tip.textContent=el.dataset.tip;tip.style.opacity=1;tip.style.left=(e.clientX+12)+'px';tip.style.top=(e.clientY-30)+'px'});
el.addEventListener('mouseleave',()=>tip.style.opacity=0);el.addEventListener('touchstart',()=>{tip.textContent=el.dataset.tip;tip.style.opacity=1;const r=el.getBoundingClientRect();tip.style.left=r.left+'px';tip.style.top=(r.top-30)+'px'},{passive:true})});
</script></body></html>"""


if __name__ == "__main__":
    day = pick_day()
    site = site_data(day)
    ga = safe(lambda: ga_data(day))
    gsc = safe(lambda: gsc_data(day))
    ads = safe(lambda: ads_data(day))
    plays = safe(lambda: plays_trend(day))
    live = day == dt.datetime.now(KST).date()
    stamp = dt.datetime.now(KST).strftime("%Y%m%d-%H%M") if live else day.strftime("%Y%m%d") + "-day"
    os.makedirs(HERE, exist_ok=True)
    path = os.path.abspath(os.path.join(HERE, f"puzzlthink-report-{stamp}.html"))
    with open(path, "w") as f:
        f.write(build(site, ga, gsc, ads, plays, day))
    print(path)
