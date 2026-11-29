-- APPLY LAST, by hand: only after the client that saves results through report_game_result is live and
-- `update public.result_flags set legacy_insert = false;` has run without problems (see 20271212000000).
-- Ends the browser's direct writes to game_results for good.

update public.result_flags set legacy_insert = false, updated_at = now() where id;

drop policy if exists "results: insert own" on public.game_results;
revoke insert, update, delete, truncate, references, trigger on public.game_results from anon, authenticated;
-- Rows are still read by their owner through the "results: read own" policy.
grant select on public.game_results to anon, authenticated;

-- Bounded detail for every writer (the largest saved detail today is a ~74 KB hell-clear replay).
alter table public.game_results drop constraint if exists game_results_detail_size;
alter table public.game_results add constraint game_results_detail_size check (octet_length(detail::text) <= 131072);
