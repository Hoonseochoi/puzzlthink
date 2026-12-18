#!/bin/zsh
# 주차장 뺏기: what the lot pool has left on the server, and today's lots. Read only.
#   scripts/parking/status.sh [database=postgres]
# days_left is at a full day's pace (10 easy, 10 normal, 9 hard, 1 special). Refill well before a level gets near 30:
#   node scripts/parking/pool.ts gen <file outside the repo> easy=… normal=… hard=… special=…
#   node scripts/parking/pool.ts sql <out.sql> <file>…   then load out.sql into supabase-db.
# An empty level does not stop the game (its least used board is dealt again), but lots then repeat.
DB=${1:-postgres}
docker exec supabase-db psql -U postgres -d "$DB" -c "select * from public.parking_pool_status()" \
  -c "select level, count(*) as made_today, count(*) filter (where holder is not null) as owned, count(*) filter (where special) as special
        from public.parking_lots where day = public.kst_today() group by level order by level"
