-- 슬리더링크 대항전: a region run's seed no longer reaches the browser (12/02). With the seed the page rebuilt the whole
-- board, answer included (generatePuzzle), so the answer could be read out of the page and traced line by line.
-- Now rw_start and slither_run_state (behind rw_my_run, slither_resume and slither_current) send no seed for kind 'region';
-- the page asks the slither-finish Edge Function for the board as numbers ({ run, board: true } → { dots, clues }) and
-- spots the clear by the numbers and the loop. The Edge Function still replays every move on its own copy of the board.
-- 새로운 맵 / 맵 뺏기 (kind 'new' / 'beat') keep their seed for now (hints and the answer reveal are drawn in the page).
--
-- Order: deploy the slither-finish Edge Function and the browser code first, then apply this. An older page needs the
-- seed to draw the board; after this a region board left open in an old tab can't be cleared until it is reloaded.
-- Patched from LIVE (raises if the expected text is missing). One transaction, idempotent.
begin;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.rw_start(integer)'::regprocedure);
  if position('''seed''' in d) > 0 then
    if position('''challenge'', ch.id, ''seed'', ch.seed, ''dots''' in d) = 0 then raise exception 'unexpected rw_start: %', d; end if;
    d := replace(d, '''challenge'', ch.id, ''seed'', ch.seed, ''dots''', '''challenge'', ch.id, ''dots''');
    if position('''seed''' in d) > 0 then raise exception 'rw_start still sends a seed: %', d; end if;
    execute d;
  end if;

  d := pg_get_functiondef('public.slither_run_state(public.slither_runs)'::regprocedure);
  if position('when r.kind = ''region'' then null' in d) = 0 then
    if position('''seed'', c.seed,' in d) = 0 then raise exception 'unexpected slither_run_state: %', d; end if;
    d := replace(d, '''seed'', c.seed,', '''seed'', case when r.kind = ''region'' then null else c.seed end,');
    execute d;
  end if;
end $$;

-- The grants are unchanged by create or replace; stated again so this file reads on its own.
revoke all on function public.rw_start(integer) from public, anon;
grant execute on function public.rw_start(integer) to authenticated;
revoke all on function public.slither_run_state(public.slither_runs) from public, anon, authenticated;
grant execute on function public.slither_run_state(public.slither_runs) to service_role;

commit;
