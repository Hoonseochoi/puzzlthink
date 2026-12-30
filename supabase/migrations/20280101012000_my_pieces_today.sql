-- 「오늘 받을 수 있는 피스」 (owner 12/31): what I have been paid since 00:00 KST, for the four marks on the home and on top of the
-- 피스 경쟁전. Reads the same rows the rankings do, so a mark means the piece is really there. Read only.
create or replace function public.my_pieces_today()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with d as (select (now() at time zone 'Asia/Seoul')::date as day),
  puz as (
    select z.game, count(*) as n from public.puzzle_pieces z, d where z.user_id = auth.uid() and z.day = d.day group by z.game
  )
  select case when auth.uid() is null then null else jsonb_build_object(
    'day', (select d.day from d),
    'ox', coalesce((select p.n from puz p where p.game = 'ox_quiz'), 0),
    'half', coalesce((select p.n from puz p where p.game = 'puzzle_half'), 0),
    -- any other puzzle, 명제 바둑's five-minute reward included
    'puzzle', coalesce((select sum(p.n) from puz p where p.game not in ('ox_quiz', 'puzzle_half')), 0)
      + (select coalesce(sum(g.amount), 0) from public.piece_grants g, d where g.user_id = auth.uid() and g.puzzle and g.source = 'prop_fast' and g.day = d.day),
    -- 피스 from the matches against the AI: 어려움 wins (as piece_race_rows counts them) and the games that pay through piece_grants
    'ai', (select count(*) from public.game_results r, d
            where r.user_id = auth.uid() and r.mode = 'ai' and r.result = 'win' and r.played_at >= d.day::timestamp at time zone 'Asia/Seoul'
              and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
              and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker'))
      + (select coalesce(sum(g.amount), 0) from public.piece_grants g, d where g.user_id = auth.uid() and not g.puzzle and g.source like 'win:%' and g.day = d.day)
  ) end
$$;
revoke all on function public.my_pieces_today() from public, anon;
grant execute on function public.my_pieces_today() to authenticated;
