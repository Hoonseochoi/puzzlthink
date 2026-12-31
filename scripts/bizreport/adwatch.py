"""퍼즐띵크 사업보고서 — odd ad clicks, and whether Google limits our ads right now.

Clicks nobody meant (a finger slip, a faulty or automatic ad) can get the whole AdSense account limited. One buyer's odd ads
drown in a unit's average, so every unit is looked at per buyer too. An alert is `stop` (turn the unit off today) or `watch`
(look again tomorrow; a second day in a row makes it `stop`). The page shows it on its own and `check` wants it in the summary.
"""
import statistics

PAIR_CLICKS, PAIR_CTR, PAIR_STOP = 5, 0.05, 20    # one buyer in one unit
UNIT_CLICKS, UNIT_CTR, UNIT_STOP = 20, 0.015, 0.02  # a whole unit
TOTAL_CLICKS, TOTAL_TIMES = 100, 1.6              # the whole site, against the median of the week before

pct = lambda x: f"{x * 100:.1f}%"


def hits(ads):
    """{unit: {"level", "clicks", "impressions", "ctr", "buyers": [...]}} for one saved day; None when it was never read."""
    if not ads or not ads.get("units"):
        return None
    out = {}
    for k, u in ads["units"].items():
        c, i = u["clicks"], u["impressions"]
        buyers = [n for n in ads.get("networks") or [] if n["unit"] == k and n["clicks"] >= PAIR_CLICKS and n["clicks"] >= PAIR_CTR * n["impressions"]]
        whole = c >= UNIT_CLICKS and c >= UNIT_CTR * i
        if buyers or whole:
            stop = any(n["clicks"] >= PAIR_STOP for n in buyers) or (whole and c >= UNIT_STOP * i)
            out[k] = {"level": "stop" if stop else "watch", "clicks": c, "impressions": i, "ctr": round(c / i, 5) if i else None, "buyers": sorted(buyers, key=lambda n: -n["clicks"])}
    return out


def watch(day, before, week, names):
    """`day` and `before`: the saved AdSense files of the report day and the day before; `week`: total clicks of the 7 days before."""
    found, alerts = hits(day), []
    old = hits(before) or {}
    for k, h in (found or {}).items():
        again = k in old
        level = "stop" if again else h["level"]
        who = " · ".join(f"{n['buyer']} 광고가 {n['impressions']}번 떠서 {n['clicks']}번 눌림({pct(n['clicks'] / max(1, n['impressions']))})" for n in h["buyers"][:3])
        alerts.append({
            "level": level, "unit": k, "name": names.get(k, k), "clicks": h["clicks"], "ctr": h["ctr"], "buyers": h["buyers"][:3],
            "text": f"클릭 {h['clicks']}번, 클릭률 {pct(h['ctr'] or 0)}" + (f". {who}" if who else "") + (". 이틀 이상 이어지고 있어요" if again else ""),
            "do": "오늘 이 자리를 끄는 게 안전해요" if level == "stop" else "내일도 이러면 끄는 게 좋아요"})
    total = ((day or {}).get("total") or {}).get("clicks")
    usual = statistics.median(week) if len(week) >= 3 else None
    if found is not None and usual and total >= TOTAL_CLICKS and total >= TOTAL_TIMES * usual:
        alerts.append({"level": "watch", "unit": None, "name": "사이트 전체", "clicks": total, "ctr": None, "buyers": [], "text": f"클릭이 평소 {usual:.0f}번에서 {total}번으로 뛰었어요", "do": "어느 자리에서 늘었는지 봐야 해요"})
    alerts.sort(key=lambda a: a["level"] != "stop")
    return {"checked": found is not None, "by_buyer": bool((day or {}).get("networks")), "limited": (day or {}).get("limited"), "was_limited": (before or {}).get("limited"), "alerts": alerts}


def lines(w):
    """For the brief."""
    if not w["checked"]:
        return ["!! 애드센스 숫자가 없어서 광고 클릭을 확인하지 못했어요. 요약에 '광고 클릭'을 확인하지 못했다고 적어 주세요"]
    out = [f"!! [{'끄기' if a['level'] == 'stop' else '지켜보기'}] {a['name']}: {a['text']}. {a['do']}" for a in w["alerts"]]
    if out:
        out.insert(0, "!! 광고 클릭 경고. summary 첫 줄과 오너에게 보내는 메시지 첫 줄에 '광고 클릭'이라는 말과 함께 넣고, 끄기 경고는 가장 먼저 할 일(top)로 조언해 주세요 (보고서 맨 위 경고는 저절로 떠요)")
    if w["limited"]:
        out.append("!! 지금 애드센스 광고 게재 제한이 걸려 있어요. 이 동안에는 광고 자리를 늘리는 조언을 하지 마세요")
    elif w["limited"] is False and w["was_limited"]:
        out.append("!! 애드센스 광고 게재 제한이 풀렸어요. 요약에 적고, 껐던 광고 자리를 되돌릴지 오너에게 물어봐 주세요")
    return out or ["- 이상한 클릭이 몰린 자리가 없어요"]


def problems(w, analysis):
    said = " ".join([analysis.get("headline") or "", *(analysis.get("summary") or [])])
    out = []
    if w and (w["alerts"] or not w["checked"]) and "광고 클릭" not in said:
        out.append("광고 클릭 경고가 있어요 (또는 확인하지 못했어요). summary 에 '광고 클릭'을 넣어 알려 주세요")
    if w and w["limited"] is False and w["was_limited"] and "제한" not in said:
        out.append("광고 게재 제한이 풀렸어요. summary 에 '제한'을 넣어 알려 주세요")
    return out
