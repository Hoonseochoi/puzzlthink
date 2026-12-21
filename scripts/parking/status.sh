#!/bin/zsh
# 오늘의 주차장: what the lot pool has left on the server, and today's lots. Read only.
#   scripts/parking/status.sh [database=postgres]
# Since 12/22 lots are dealt by fewest moves (20271231150000_parking_20plus.sql): 27 a day from 'lot 20–29', 3 hidden
# stages from 'hidden 30+'; 'below 20' is not dealt. days_left is at that pace. Refill well before a range nears 30 days:
#   node scripts/parking/pool.ts gen <file outside the repo> hard=0 hell=… hellmin=30   (only 30+ boards)
#   node scripts/parking/pool.ts sql <out.sql> <file>…   then load out.sql into supabase-db.
# An empty range does not stop the game (hidden takes the hardest unused 20+ board, then boards are dealt again), but
# lots then repeat.
DB=${1:-postgres}
docker exec supabase-db psql -U postgres -d "$DB" -c "select * from public.parking_pool_status()" \
  -c "select level, count(*) as made_today, count(*) filter (where holder is not null) as owned,
             count(*) filter (where holder is null and claimer is not null) as claimed
        from public.parking_lots where day = public.kst_today() group by level order by level" \
  -c "select public.parking_left() as left_today"
