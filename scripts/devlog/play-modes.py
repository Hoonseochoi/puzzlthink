"""개발 이야기 5화: friend rooms, open matches and AI games — what people come back for.

    python3 scripts/devlog/play-modes.py > modes.json

Reads public.game_results and public.game_plays_daily read-only (docker exec supabase-db, default_transaction_read_only)
and prints aggregates only: counts and shares per day, per game and per mode. No user id, nickname or e-mail leaves the
database: every query groups before it returns, and opponent ids are only compared inside SQL.

Modes: 'ai' (against the AI), 'friend' (a private room, mode friend without open = true), 'open' (an open match,
detail.open = true), 'solo' (puzzles and challenges, for context only). game_results holds signed-in players only;
game_plays_daily also counts guests but does not split friend rooms from open matches.

Fun proxies (per game and mode, on result rows):
  one_more    the same player finished the same game in the same mode again within 15 minutes ("한 판 더")
  next_day    the player finished any game the next KST day
  gave_up     the result's reason is resign / gave-up / timeout / abandon (only some games record a reason)
  again_day   (friend/open, rows with opponents) the same player met the same opponent set again on another day
  balance     (2-player friend/open, pairs with 4+ games) mean win share of the stronger side of each pair
"""
import json, subprocess

def q(sql):
    out = subprocess.run(['docker', 'exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
                          'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-c', sql], capture_output=True, text=True, check=True)
    return json.loads(out.stdout.strip() or 'null')

BASE = """
with r as (
  select user_id, game, played_at, result, detail,
         (played_at at time zone 'Asia/Seoul')::date as d,
         case when mode = 'friend' and detail->>'open' = 'true' then 'open' when mode = 'friend' then 'friend' else mode end as m,
         case when jsonb_typeof(detail->'vs') = 'array'
              then (select string_agg(x, ',' order by x) from jsonb_array_elements_text(detail->'vs') x) end as opp,
         case when jsonb_typeof(detail->'vs') = 'array' then jsonb_array_length(detail->'vs') end as nopp
    from public.game_results
)
"""

daily = q(BASE + """
select json_agg(row_to_json(t) order by t.d, t.m) from (
  select d, m, count(*) n, count(distinct user_id) players from r where d < (now() at time zone 'Asia/Seoul')::date group by 1, 2
) t""")

daily_all = q("""
select json_agg(row_to_json(t) order by t.day, t.mode) from (
  select day, mode, sum(count)::bigint n from public.game_plays_daily where day < (now() at time zone 'Asia/Seoul')::date group by 1, 2
) t""")

per_game = q(BASE + """
, days as (select distinct user_id, d from r)
, s as (
  select r.*,
         lead(played_at) over (partition by r.user_id, game, m order by played_at) as next_same,
         (n.user_id is not null) as came_back
    from r left join days n on n.user_id = r.user_id and n.d = r.d + 1
)
select json_agg(row_to_json(t) order by t.game, t.m) from (
  select game, m, count(*) n, count(distinct user_id) players,
         round(avg((next_same is not null and next_same - played_at <= interval '15 minutes')::int)::numeric, 3) one_more,
         round(avg(came_back::int)::numeric, 3) next_day,
         round(avg((detail->>'reason' in ('resign', 'gave-up', 'timeout', 'abandon'))::int)::numeric, 3) gave_up,
         round(avg(case when result = 'win' then 1 when result = 'loss' then 0 end)::numeric, 3) win_share,
         round(avg(nopp)::numeric, 2) opponents
    from s group by 1, 2
) t""")

again = q(BASE + """
select json_agg(row_to_json(t) order by t.game, t.m) from (
  select game, m, count(*) pairs, round(avg((days >= 2)::int)::numeric, 3) again_day
    from (select game, m, user_id, opp, count(distinct d) days from r where m in ('friend', 'open') and opp is not null group by 1, 2, 3, 4) x
   group by 1, 2
) t""")

balance = q(BASE + """
select json_agg(row_to_json(t) order by t.game, t.m) from (
  select game, m, count(*) pairs, round(avg(greatest(w, n - w)::numeric / n), 3) stronger_share, sum(n) games
    from (select game, m, user_id, opp, count(*) n, count(*) filter (where result = 'win') w
            from r where m in ('friend', 'open') and nopp = 1 and result in ('win', 'loss') and user_id::text < opp
           group by 1, 2, 3, 4 having count(*) >= 4) x
   group by 1, 2
) t""")

# Sessions: consecutive finished games by one player in one game and mode with gaps of at most 15 minutes.
sessions = q(BASE + """
, g as (
  select user_id, game, m, played_at,
         case when played_at - lag(played_at) over (partition by user_id, game, m order by played_at) <= interval '15 minutes' then 0 else 1 end as new_s
    from r
), s as (
  select user_id, game, m, sum(new_s) over (partition by user_id, game, m order by played_at) sid from g
)
select json_agg(row_to_json(t) order by t.game, t.m) from (
  select game, m, count(*) sessions, round(avg(k)::numeric, 2) games_per_session,
         percentile_cont(0.5) within group (order by k) median_games
    from (select game, m, user_id, sid, count(*) k from s group by 1, 2, 3, 4) x group by 1, 2
) t""")

# The same people in both modes: players with 5+ finished games of a game in both 'ai' and a human mode.
both = q(BASE + """
, u as (
  select game, user_id,
         count(*) filter (where m = 'ai') ai, count(*) filter (where m in ('friend', 'open')) human
    from r group by 1, 2
)
select json_agg(row_to_json(t) order by t.game) from (
  select game, count(*) players, round(avg(ai::numeric / (ai + human)), 3) ai_share, sum(ai) ai_games, sum(human) human_games
    from u where ai >= 5 and human >= 5 group by 1
) t""")

print(json.dumps({'daily': daily, 'dailyAll': daily_all, 'perGame': per_game, 'again': again, 'balance': balance,
                  'sessions': sessions, 'both': both}, ensure_ascii=False, default=str))
