"""퍼즐띵크 사업보고서 — how many days each consumable puzzle pool lasts.

Only pools that run dry are listed. The pace is the busiest of the 7 days up to the report day (boards solved for the first
time: a failed new map goes back to its pool), or the fixed number a day or a season takes. Below LIMIT days a pool is `low`:
the page shows a warning on its own and `check` wants the analyst to mention it.
"""
LIMIT = 14
FAIL, REPEAT = "새 판을 시작할 수 없어요", "이미 나온 판이 다시 나와요"

SQL = r"""
with days as (select generate_series(date '{d}' - 6, date '{d}', '1 day')::date d),
span as (select (date '{d}' - 6)::timestamp at time zone 'Asia/Seoul' s, (date '{d}' + 1)::timestamp at time zone 'Asia/Seoul' e),
used as (
  select game, (published_at at time zone 'Asia/Seoul')::date d, count(*) n from public.logic_boards, span where published_at >= s and published_at < e group by 1, 2
  union all
  select case n when 8 then 'fog_slither' else 'fog_slither_' || n end, (published_at at time zone 'Asia/Seoul')::date, count(*) from public.fog_maps, span where published_at >= s and published_at < e group by 1, 2),
stock as (
  select game, count(*) filter (where not used) n from public.logic_pool group by 1
  union all select case n when 8 then 'fog_slither' else 'fog_slither_' || n end, count(*) filter (where not used) from public.fog_boards where purpose = 'map' group by n),
mix as (select (m->>1)::int size, (m->>2)::int cells from public.rw_settings, jsonb_array_elements(pt_mix) m where m->>0 = 'fog')
select json_build_object(
  'maps', (select json_agg(json_build_object('id', k.game, 'left', k.n, 'per_day', (select coalesce(max(u.n), 0) from used u where u.game = k.game))) from stock k),
  'parking', (select json_agg(json_build_object('level', level, 'left', unused)) from public.parking_pool_status()),
  'snug', (select json_agg(json_build_object('level', level, 'left', unused)) from public.snug_pool_status() where purpose = 'map'),
  'prop', (select min(n) from (select count(*) filter (where used_on is null) n from public.prop_pool group by tier) t),
  'region', (select json_agg(json_build_object('size', x.size, 'cells', x.cells, 'left', (select count(*) from public.fog_boards b where b.purpose = 'region' and b.n = x.size and not b.used))) from mix x))
"""

# 산타의 빙판 배달 (its own query, so the rest still works before the migration is on the database)
ICE_SQL = "select json_agg(json_build_object('level', level, 'left', unused)) from public.ice_pool_status() where purpose = 'map'"

# 지역대전 from the 2027 New Year season: eight games (its own query for the same reason). per_season = cells + retakes of a week
RW_SQL = "select json_agg(row_to_json(x)) from public.rw_pool_status() x"
RW_NAMES = {"slither": "슬리더링크", "fog": "안개 슬리더", "lightup": "라이트업", "nonogram": "노노그램", "snug": "퍼즐 스너그", "colorlink": "컬러 잇기", "hexslither": "육각 슬리더링크"}


def pools(raw, names):
    """Rows {id, name, left, per_day, days, low, empty}, shortest first. days is None while nobody uses the pool."""
    out = []

    def row(pid, name, left, per_day, empty):
        days = 0 if not left else int(left / per_day) if per_day else None
        out.append({"id": pid, "name": name, "left": left, "per_day": round(per_day, 1), "days": days, "low": days is not None and days < LIMIT, "empty": empty})

    for m in raw["maps"]:
        base, _, size = m["id"].partition("fog_slither_")  # 안개 슬리더 9×9 and 10×10 have pools of their own
        title = f"{names.get('fog_slither', '안개 슬리더')} {size}×{size}" if size else names.get(base, base)
        row(m["id"], f"{title} 새로운 맵", m["left"], m["per_day"], FAIL)
    for m in raw["parking"]:  # 27 + 3 lots a day (parking_pool_status)
        if m["level"].startswith("lot"):
            row("parking", "오늘의 주차장 20~29수", m["left"], 27, REPEAT)
        elif m["level"].startswith("hidden"):
            row("parking_hidden", "오늘의 주차장 히든", m["left"], 3, REPEAT)
    for m in raw["snug"]:  # 27 + 3 maps a day (snug_pool_status)
        row(f"snug_{m['level']}", "퍼즐 스너그 " + ("블랙홀" if m["level"] == "hole" else "기본"), m["left"], 3 if m["level"] == "hole" else 27, REPEAT)
    for m in raw.get("ice") or []:  # 30 + 3 maps a day (ice_pool_status)
        row(f"ice_{m['level']}", "산타의 빙판 배달 " + ("우주산타" if m["level"] == "space" else "어려움"), m["left"], 3 if m["level"] == "space" else 30, REPEAT)
    row("prop", "명제 바둑", raw["prop"], 1, FAIL)
    for m in raw.get("rw") or []:  # a season deals a week's boards at once (rw_pool_status)
        row(f"region_{m['game']}_{m['size']}", f"지역대전 {RW_NAMES.get(m['game'], m['game'])} {m['size']}", m["unused"], m["per_season"] / 7, "새 시즌이 옛 세 게임 지도로 열려요")
    for m in [] if raw.get("rw") else raw["region"]:  # a season lasts about a week
        row(f"region_fog_{m['size']}", f"지역대전 안개 슬리더 {m['size']}×{m['size']}", m["left"], m["cells"] / 7, "일반 맵 재고를 대신 써요" if m["size"] == 8 else "더 큰 판으로 대신 채워요")
    out.sort(key=lambda r: (r["days"] is None, r["days"] or 0))
    return out


def collect(sql, day, names, as_of):
    raw = sql(SQL.format(d=day))
    try:
        raw["ice"] = sql(ICE_SQL)
    except Exception:  # noqa: BLE001 — not on the database yet
        raw["ice"] = None
    try:
        raw["rw"] = sql(RW_SQL)
    except Exception:  # noqa: BLE001 — not on the database yet
        raw["rw"] = None
    rows = pools(raw, names)
    return {"as_of": as_of, "limit": LIMIT, "low": sum(r["low"] for r in rows), "pools": rows}
