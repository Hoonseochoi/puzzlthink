"""퍼즐띵크 사업보고서 — stars and reviews players left that day: per game, per star, and the texts for the analyst to sort by topic.

Two tables: game_reviews (every game's 플레이어 리뷰) and ms_reviews (퍼즐 크라임, per episode). No author is ever read. Reviews
hidden after reports or deleted by their author are left out. A review counts on the day it was first posted; one changed
on a later day is counted apart as `edited`.
"""

ROWS = """select game id, stars, btrim(body) body, created_at c, updated_at u, id n from public.game_reviews where not hidden and not removed
  union all select 'crime_' || episode, stars, btrim(body), created_at, updated_at, id from public.ms_reviews where not hidden"""

SQL = r"""
with b as (select (date '{d}')::timestamp at time zone 'Asia/Seoul' s, (date '{d}' + 1)::timestamp at time zone 'Asia/Seoul' e),
r as (""" + ROWS + r"""),
t as (select r.* from r, b where c < e)
select json_build_object(
  'games', (select coalesce(json_agg(json_build_object('id', id, 'new', new, 'text', txt, 'sum', new_sum, 'dist', dist, 'total', total, 'total_sum', total_sum)), '[]') from (
      select id, count(*) filter (where c >= s) new, count(*) filter (where c >= s and body <> '') txt, coalesce(sum(stars) filter (where c >= s), 0) new_sum,
             json_build_array(count(*) filter (where c >= s and stars = 5), count(*) filter (where c >= s and stars = 4), count(*) filter (where c >= s and stars = 3),
                              count(*) filter (where c >= s and stars = 2), count(*) filter (where c >= s and stars = 1)) dist,
             count(*) total, sum(stars) total_sum
        from t, b group by id) g),
  'texts', (select coalesce(json_agg(json_build_object('id', id, 'stars', stars, 'body', body, 'edited', c < s) order by id, c, n), '[]')
              from t, b where body <> '' and (c >= s or (u >= s and u < e))),
  'edited', (select count(*) from t, b where c < s and u >= s and u < e))
"""


def name(gid, names):
    return "퍼즐 크라임 EP." + gid[len("crime_ep"):] if gid.startswith("crime_ep") else names.get(gid, gid)


def shape(raw, names, change):
    """facts.reviews. `change`: the day's count with the day before and the 7-day average (series.json)."""
    avg = lambda s, n: round(s / n, 2) if n else None
    rows = [{"id": g["id"], "name": name(g["id"], names), "new": g["new"], "text": g["text"], "avg": avg(g["sum"], g["new"]), "dist": g["dist"],
             "total": g["total"], "total_avg": avg(g["total_sum"], g["total"])} for g in raw["games"]]
    new = sum(g["new"] for g in raw["games"])
    total = sum(g["total"] for g in raw["games"])
    return {
        "new": {**change, "value": new}, "text": sum(g["text"] for g in raw["games"]), "stars_only": new - sum(g["text"] for g in raw["games"]), "edited": raw["edited"],
        "avg": avg(sum(g["sum"] for g in raw["games"]), new), "dist": [sum(g["dist"][i] for g in raw["games"]) for i in range(5)],
        "total": total, "total_avg": avg(sum(g["total_sum"] for g in raw["games"]), total),
        "games": sorted(rows, key=lambda r: (-r["new"], -r["total"], r["name"])),
        "texts": [{"game": name(t["id"], names), "stars": t["stars"], "body": t["body"], "edited": t["edited"]} for t in raw["texts"]],
    }


def collect(sql, day, names, change):
    return shape(sql(SQL.format(d=day)), names, change)


FEEL = {"good": "좋은 말", "bad": "아쉬운 말", "ask": "바라는 점"}


def problems(rv, a):
    """What analysis.json still misses about the day's reviews (report.py check)."""
    if not rv:
        return []
    bad, topics = [], a.get("review_topics") or []
    if (rv["new"]["value"] or rv["edited"]) and not (a.get("comments") or {}).get("reviews"):
        bad.append("comments.reviews 가 없어요 (새 별점과 리뷰를 읽은 한 단락)")
    seen = set()
    for t in topics:
        items = t.get("items") or []
        if not t.get("name") or t.get("feel") not in FEEL or not items or len(set(items)) != len(items) or not all(isinstance(i, int) and 0 <= i < len(rv["texts"]) for i in items):
            bad.append(f"review_topics 「{t.get('name')}」: name, feel({'|'.join(FEEL)}), items(brief 의 리뷰 번호, 겹치지 않게)")
        else:
            seen.update(items)
    left = [i for i in range(len(rv["texts"])) if i not in seen]
    if left:
        bad.append(f"review_topics 에 넣지 않은 리뷰 번호: {left}")
    return bad
