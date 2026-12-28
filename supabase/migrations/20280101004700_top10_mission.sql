-- HIDDEN MISSION · TOP 10 (hm-rank): the condition changes.
--   before: on EVERY ranking at once AND an average rank of 10 or better — out of reach (the best player was on
--           55 of 58 rankings with an average of 14.3), and brittle: a map-stealing game drops you off its board
--           the moment you hold no map, so a full set fell apart by itself.
--   now:    10th or better in 30 games. One number, the icon's own name, nothing to keep all at once.
-- The games counted are the ones my_game_ranks() returns, so the gauge in the icon sheet is the grant's own count
-- (it adds 퍼즐하프 · OX · 빙판 배달 · 큐브, which the old condition left out). Granting stays permanent.
create or replace function public.rank_mission_tick()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_n int := 0; r record;
begin
  for r in
    with boards(game, board) as (values
      ('slitherlink', 'slither'), ('binairo', 'binairo'), ('onestroke', 'onestroke'), ('colorlink', 'colorlink'),
      ('magicswap', 'magicswap'), ('blockstack', 'blockstack'), ('blockglass', 'blockglass'), ('nurikabe', 'nurikabe'), ('hitori', 'hitori'), ('kenken', 'kenken'), ('hexslither', 'hexslither'), ('lightup', 'lightup'), ('kakuro', 'kakuro'), ('starbattle', 'starbattle'), ('masyu', 'masyu'), ('nonogram', 'nonogram'),
      ('gyulhap', 'gyulhap10'), ('nemo_count', 'nemo_hard'), ('hexagon', 'hexagon'), ('equation_signal', 'eqsignal'),
      ('equation_tower', 'eqtower'), ('merge2048', 'merge2048'), ('hidden_word', 'hidden_word'), ('hidden_word_plus', 'hidden_word_plus'), ('mystery_sign', 'mystery_sign'), ('three_doors', 'three_doors'), ('fog_slither', 'fog_slither'), ('parking', 'parking'), ('puzzle_half', 'puzzle_half'), ('ox_quiz', 'ox_quiz'), ('ice_delivery', 'ice_delivery'), ('puzzle_cube', 'puzzle_cube'), ('puzzle_snug', 'puzzle_snug')),
    ranks as (
      select h.game, h.user_id, h.rn::int as rnk from public.hall_ranking() h where h.game not in (select b.game from boards b)
      union all
      select b.game, c.user_id, c.rnk from boards b cross join lateral public.challenge_rows(b.board) c)
    select k.user_id from ranks k
     where k.rnk <= 10
     group by k.user_id
    having count(distinct k.game) >= 30
  loop
    if public.grant_icon(r.user_id, 'hm-rank') then v_n := v_n + 1; end if;
  end loop;
  return v_n;
end; $$;

revoke all on function public.rank_mission_tick() from public, anon, authenticated;
