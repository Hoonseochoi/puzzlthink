#!/bin/zsh
# 퍼즐 스너그: what the board pool has left on the server, and today's 30 maps. Read only.
#   scripts/puzzle-snug/status.sh [database=postgres]
# Maps are dealt 27 a day from 'map / normal' (9×9, 8–10 loose pieces) and 3 블랙홀 from 'map / hole' (11+); practice
# boards are reused at random. days_left is at that pace. Refill well before it nears 30 days:
#   node scripts/puzzle-snug/pool.ts gen <file outside the repo> 9 <count> <seconds>
#   node scripts/puzzle-snug/pool.ts sql <out.sql> <file>…   then load out.sql into supabase-db.
# An empty range does not stop the game (used boards are dealt again, least used first; a 블랙홀 falls back to the
# hardest normal board), but maps then repeat. Only a pool with no map boards at all fails (pool_empty).
DB=${1:-postgres}
docker exec supabase-db psql -U postgres -d "$DB" -c "select * from public.snug_pool_status()" \
  -c "select level, count(*) as maps_today, count(*) filter (where holder is not null) as owned, sum(attempts) as tries, sum(takeovers) as steals
        from public.snug_maps where day = public.kst_today() group by level order by level"
