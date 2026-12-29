#!/bin/zsh
# Reads 1:1 매우 어려움 games (or another level's) of 벽바둑 / 벽바둑 II from the live DB (read-only) into a PRIVATE folder outside the repo.
# The output holds players' games: never commit it. Only the aggregated weights (src/lib/wallgoStyleWeights.ts) go in the repo.
#
#   zsh scripts/wallgo-style/extract.sh [out-dir] [hell|hard|normal]
#
# Below 매우 어려움 only games since 2026-12-25 have moves (match_moves), wins and losses alike. Give another level its own
# out-dir, and pass it to the other scripts as WALLGO_STYLE_DIR.
#
# Writes games.jsonl (one game per line: game, player number, result, replay and/or moves) and players.tsv (who is who,
# most wins first; player 1 of each game is the reference player).
set -euo pipefail
OUT=${1:-$HOME/wallgo/reports/wallgo-style}
LEVEL=${2:-hell}
[[ $LEVEL == (hell|hard|normal) ]] || { echo "level: hell, hard or normal" >&2; exit 1; }
mkdir -p "$OUT"; chmod 700 "$OUT"
sql() { docker exec -i -e PGOPTIONS='-c default_transaction_read_only=on' supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"; }
BASE="with g as (
  select r.*, m.moves from public.game_results r left join public.match_moves m on m.result_id = r.id
   where r.game in ('wallgo','wallgo2') and r.mode = 'ai' and r.detail->>'difficulty' = '$LEVEL' and r.detail->>'players' = '2'
     and not (r.detail ? 'voided')
), n as (
  select game, user_id, count(*) as games, count(*) filter (where result = 'win') as wins,
         row_number() over (partition by game order by count(*) filter (where result = 'win') desc, count(*) asc) as no
    from g group by game, user_id having count(*) filter (where result = 'win') > 0
)"
sql -At -F $'\t' -c "$BASE select n.game, n.no, p.nickname, n.games, n.wins from n join public.profiles p on p.id = n.user_id order by 1, 2" > "$OUT/players.tsv"
sql -At -c "$BASE select jsonb_build_object('game', g.game, 'no', n.no, 'result', g.result, 'at', g.played_at, 'replay', g.detail->'replay', 'moves', g.moves)
  from g join n using (game, user_id) where g.detail ? 'replay' or g.moves is not null order by g.game, n.no, g.played_at" > "$OUT/games.jsonl"
wc -l "$OUT/games.jsonl" "$OUT/players.tsv"
