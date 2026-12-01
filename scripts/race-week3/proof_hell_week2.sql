-- Proof run for supabase/migrations/20271218000000_hell_week2_no_russian_janggi.sql, inside ONE transaction that ends
-- in ROLLBACK. psql runs inside docker and cannot see this checkout, so the migration is pasted in (twice: it must be
-- idempotent) in place of the marker line under "MIGRATION" below, by scripts/race-week3/run_proof.sh.
-- Throwaway members only; nothing is kept.
\set ON_ERROR_STOP 1
\pset footer off
begin isolation level repeatable read;  -- the migration asks for this too (one snapshot for its guard)
set local statement_timeout = '300s';

-- ===== throwaway members: a1 won 러시아장기 매우 어려움 in 1W and in 2W, and 벽바둑 II 1:1 in 2W; b1 only in 2W.
set local session_replication_role = replica;  -- no triggers for the throwaway rows
insert into auth.users (id, aud, role, email)
select ('00000000-0000-4000-8000-0000000000' || s)::uuid, 'authenticated', 'authenticated', 'throwaway-' || s || '@example.invalid' from unnest(array['a1', 'b1']) s;
insert into public.profiles (id, nickname, show_in_hall)
select ('00000000-0000-4000-8000-0000000000' || s)::uuid, 'zz-test-' || s, true from unnest(array['a1', 'b1']) s;
insert into public.game_results (id, user_id, game, mode, result, detail, played_at) values
  (gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', 'russian_janggi', 'ai', 'win', '{"difficulty":"hell"}', timestamptz '2026-11-30 12:00+09'),
  (gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', 'russian_janggi', 'ai', 'win', '{"difficulty":"hell"}', timestamptz '2026-12-02 01:00+09'),
  (gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', 'wallgo2', 'ai', 'win', '{"difficulty":"hell","players":2}', timestamptz '2026-12-02 01:00+09'),
  (gen_random_uuid(), '00000000-0000-4000-8000-0000000000b1', 'russian_janggi', 'ai', 'win', '{"difficulty":"hell"}', timestamptz '2026-12-02 02:00+09');
set local session_replication_role = origin;

create temp table t_before on commit drop as
  select 'w1' as w, user_id, game, played_at from public.black_piece_counted(1)
  union all select 'w2', user_id, game, played_at from public.black_piece_counted(2);

\echo '===== MIGRATION (twice)'
\timing on
--@@MIGRATION@@
\timing off

\echo '===== P1. 1W black pieces: identical row for row (counted wins of week 1, before vs after)'
select (select count(*) from t_before where w = 'w1') as w1_rows_before,
       (select count(*) from public.black_piece_counted(1)) as w1_rows_after,
       (select count(*) from (select user_id, game, played_at from t_before where w = 'w1'
                              except select * from public.black_piece_counted(1)) x) as w1_lost,
       (select count(*) from (select * from public.black_piece_counted(1)
                              except select user_id, game, played_at from t_before where w = 'w1') x) as w1_gained;

\echo '===== P2. 2W: the throwaway wins (russian_janggi out, wallgo2 in)'
select 'before' as at, game, count(*) from t_before where w = 'w2' and user_id::text like '00000000-0000-4000-8000-0000000000%' group by game
union all
select 'after', game, count(*) from public.black_piece_counted(2) where user_id::text like '00000000-0000-4000-8000-0000000000%' group by game
order by 1 desc, 2;

\echo '===== P3. certificates: a1 (1W win) can still claim 러시아장기, b1 (2W win only) cannot'
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true) is not null as as_a1;
select 'a1' as who, (select count(*) from public.claim_hell_clear('russian_janggi')) as cert_rows;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}', true) is not null as as_b1;
select 'b1' as who, (select count(*) from public.claim_hell_clear('russian_janggi')) as cert_rows;
select 'b1 wallgo2 (none)' as who, (select count(*) from public.claim_hell_clear('wallgo2')) as cert_rows;

\echo '===== P4. the hell list (ALL HELL mission) now and in 2W'
select public.hell_games(now()) as now_list, public.hell_games(timestamptz '2026-12-02 00:00:00+09') as from_2w,
       public.hell_games(timestamptz '2026-12-01 23:59:59+09') as last_1w_second;

\echo '===== P5. 피스 side untouched: 3W runs at 5 per game, the 1W+2W exchange is still due at 12/02 00:00'
select public.piece_period_of(timestamptz '2026-12-02 00:00+09') as period_at_midnight, public.piece_period_cap(3) as cap_3w,
       public.piece_token_upto(timestamptz '2026-12-01 23:59:59+09') as exchanged_upto_before, public.piece_token_upto(timestamptz '2026-12-02 00:00+09') as exchanged_upto_after,
       (select string_agg(kind || ':' || week, ', ' order by kind, week) from public.contest_frozen where kind in ('piece', 'piece_exchange', 'hell')) as frozen_markers_now;

rollback;
\echo '(rolled back: nothing kept)'
