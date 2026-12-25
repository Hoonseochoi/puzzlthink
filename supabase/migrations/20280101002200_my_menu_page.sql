-- The phone menu as "my page" for a signed-in member: everything its member view shows, in one call.
-- Page side: src/components/menu/useMyPage.ts, src/components/menu/MyPage.tsx.
--
--  * my_menu_page() is about auth.uid() only: it takes no parameter, is not callable by anon, and answers with nothing
--    about any other player (no opponent ids, room codes or details of a game: only its game, mode, result and time).
--      total   every finished game; those against someone (AI, friend, open) as won / lost / drawn; puzzles cleared alone
--      top     the five games played most: how often, alone (s) and against someone (v), and the game's own best
--      recent  the last five results, newest first
--      icons   the icons held now, newest first; play = seconds played, for the next play-time icon
--      board   home_board()'s answer (today's own clears), so the menu asks once instead of twice
--  * Results count as they are stored (game_results.result: win / loss / draw). Games voided by the operators are left
--    out, as in /recap. 히든 워드's solo games are matches against the AI, so they are won and lost, not cleared.
--    블록쌓기's glass mode counts with 블록쌓기, as in the home chart.
--  * `kind` (versus / clears / plays) and `best` come from game_review_record(), the line reviews already show, so a
--    game's best is the same number everywhere.
--  * Cost: two passes over the member's own rows through game_results_user_idx (user_id, game): a few ms for the member
--    with the most rows, so no new index. The best of a game is read only for the five shown.
--
-- Apply by hand on the live DB (before or after the frontend: without it a member sees the signed-out layout):
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101002200_my_menu_page.sql
-- Undo: drop function public.my_menu_page();

begin;
set local lock_timeout = '4s';

create or replace function public.my_menu_page() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v jsonb;
begin
  if uid is null then return null; end if;
  with g as (
    select case when r.game = 'blockglass' then 'blockstack' else r.game end as game,
           r.mode = 'solo' and r.game not in ('hidden_word', 'hidden_word_plus') as alone, r.result, r.played_at
      from public.game_results r
     where r.user_id = uid and not (r.detail ? 'voided')
  ), by_game as (
    select g.game, count(*)::int as n, max(g.played_at) as last_at,
           (count(*) filter (where g.alone and g.result = 'win'))::int as sw, (count(*) filter (where g.alone))::int as sn,
           (count(*) filter (where not g.alone and g.result = 'win'))::int as vw,
           (count(*) filter (where not g.alone and g.result = 'loss'))::int as vl,
           (count(*) filter (where not g.alone and g.result = 'draw'))::int as vd
      from g group by g.game
  ), top as (
    select b.*, public.game_review_record(uid, b.game) as rec
      from (select * from by_game order by n desc, last_at desc, game limit 5) b
  )
  select jsonb_build_object(
    'total', (select jsonb_build_object('n', coalesce(sum(b.n), 0), 'w', coalesce(sum(b.vw), 0), 'l', coalesce(sum(b.vl), 0),
                                        'd', coalesce(sum(b.vd), 0), 'clears', coalesce(sum(b.sw), 0)) from by_game b),
    'top', coalesce((select jsonb_agg(jsonb_build_object('game', t.game, 'n', t.n, 'kind', t.rec ->> 'kind', 'best', t.rec -> 'best',
                                        's', jsonb_build_object('n', t.sn, 'w', t.sw), 'v', jsonb_build_object('w', t.vw, 'l', t.vl, 'd', t.vd))
                                      order by t.n desc, t.last_at desc, t.game) from top t), '[]'::jsonb)) into v;
  return v || jsonb_build_object(
    'recent', coalesce((select jsonb_agg(jsonb_build_object('game', x.game, 'mode', x.kind, 'result', x.result, 'at', x.played_at) order by x.played_at desc, x.id desc)
                from (select r.id, r.game, r.result, r.played_at,
                             case when r.mode = 'friend' and r.detail -> 'open' = 'true'::jsonb then 'open' else r.mode end as kind
                        from public.game_results r where r.user_id = uid and not (r.detail ? 'voided')
                       order by r.played_at desc, r.id desc limit 5) x), '[]'::jsonb),
    'icons', coalesce((select jsonb_agg(i.icon order by i.granted_at desc, i.icon)
                from public.profile_icons i where i.user_id = uid and i.revoked_at is null), '[]'::jsonb),
    'play', coalesce((select p.base_seconds + p.tracked_seconds from public.play_time p where p.user_id = uid), 0),
    'board', public.home_board());
end $$;
revoke all on function public.my_menu_page() from public, anon, authenticated;
grant execute on function public.my_menu_page() to authenticated;

notify pgrst, 'reload schema';
commit;
