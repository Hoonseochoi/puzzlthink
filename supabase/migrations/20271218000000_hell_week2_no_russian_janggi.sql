-- 블랙피스 경쟁전 2W (2026-12-02 00:00 KST): 러시아장기 leaves AI 헬모드.
-- The owner (12/01): it had a line that always won (1W: 432 hell wins by 60 players). From 2W on, a 러시아장기
-- 매우 어려움 win is no black piece, no new hell certificate, and 러시아장기 is not needed for HIDDEN MISSION · ALL HELL.
-- 1W stays exactly as it was: its board, its icons (h1-*), every certificate already issued, and a 1W win that was
-- never claimed can still be claimed (the rule looks at when the game was played, not when it is claimed).
--
-- One rule says it: public.hell_game_on(game, played_at) (src/lib/hell.ts HELL_LAST_WEEK is the same rule).
-- Changed: black_piece_counted (the board, balances and the weekly freeze all read it), claim_hell_clear,
-- check_clear_missions (the ALL HELL mission now asks for the games in hell mode at the time: hell_games(now())).
-- Unchanged: is_hell_clear (immutable, also used to keep result details), hell_week_of/bounds, finalize_hell_weeks,
-- the whole 피스 side (competition_ranking, piece_*), hall_ranking.
--
-- Apply in ONE transaction: docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < this file
-- (the file has no BEGIN/COMMIT of its own). Idempotent. Then: notify pgrst, 'reload schema'.
-- It sets REPEATABLE READ itself (one snapshot, so live games played meanwhile do not trip the guard).
-- Guard (inside the same transaction): hashes before and after of competition_ranking, black_piece_rows(1),
-- black_piece_rows(running week), hall_ranking and every member's piece_balance and black_piece_balance.
-- Any difference raises an exception, so nothing is applied. The one difference allowed on purpose: when this runs
-- after 12/02 00:00 KST and someone already won 러시아장기 매우 어려움 in 2W, the running week's board and black-piece
-- balances drop those wins; then those two hashes are skipped and the number of such wins is shown in a NOTICE.
-- Rollback: scripts/race-week3/rollback_hell_week2.sql (the previous definitions, verbatim from the live DB).

-- ===== guard: before
-- One snapshot for the whole file: under the default READ COMMITTED every statement sees new games, so the
-- before/after hashes (each takes ~1.5 min) would differ just because people kept playing.
set transaction isolation level repeatable read;
-- Refuse to run outside one transaction (each statement on its own would make the guard's abort useless).
do $tx$ begin
  if now() = statement_timestamp() then raise exception 'run this file in one transaction: psql -1 (nothing applied)'; end if;
  if current_setting('transaction_isolation') not in ('repeatable read', 'serializable') then
    raise exception 'needs one snapshot: start the transaction with this file first (nothing applied)';
  end if;
end $tx$;
create temp table if not exists hell2w_members on commit drop as
  select id as user_id from public.profiles union select distinct user_id from public.game_results where user_id is not null;
create temp table if not exists hell2w_hash (at text, k text, h text) on commit drop;
delete from hell2w_hash;
insert into hell2w_hash
select 'before', k, h from (values
  ('competition_ranking', (select md5(coalesce(string_agg(t::text, '|' order by t.rank), '')) from public.competition_ranking(100) t)),
  ('black_piece_rows_w1', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_rows(1) t)),
  ('black_piece_rows_now', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_rows(public.hell_week_of(now())) t)),
  ('hall_ranking', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.hall_ranking() t)),
  ('piece_balance', (select md5(coalesce(string_agg(m.user_id::text || ':' || public.piece_balance(m.user_id), '|' order by m.user_id), '')) from hell2w_members m)),
  ('black_piece_balance', (select md5(coalesce(string_agg(m.user_id::text || ':' || public.black_piece_balance(m.user_id), '|' order by m.user_id), '')) from hell2w_members m))
) v(k, h);

-- ===== the rule
-- Is a game in hell mode for a win played at p_at? 러시아장기 only in 1W (before 2026-12-02 00:00 KST).
create or replace function public.hell_game_on(p_game text, p_at timestamptz)
returns boolean language sql immutable parallel safe as $$
  select case p_game
    when 'russian_janggi' then p_at < timestamptz '2026-12-02 00:00:00+09'
    else p_game in ('wallgo2', 'wallgo', 'janggi', 'blind_gomoku', 'color_link_duel') end;
$$;

-- The games in hell mode at a moment, in page order.
create or replace function public.hell_games(p_at timestamptz)
returns text[] language sql immutable parallel safe as $$
  select array(select g.game from unnest(array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel']) with ordinality g(game, i)
                where public.hell_game_on(g.game, p_at) order by g.i);
$$;

revoke all on function public.hell_game_on(text, timestamptz) from public, anon, authenticated;
revoke all on function public.hell_games(timestamptz) from public, anon, authenticated;

-- ===== black pieces: the live definition, plus hell_game_on (a 2W+ 러시아장기 win is not counted)
create or replace function public.black_piece_counted(p_week integer)
returns table(user_id uuid, game text, played_at timestamptz)
language sql stable security definer set search_path to 'public'
as $function$
  with b as (
    select * from public.hell_week_bounds(p_week)
  ), hell as (
    select r.user_id, r.game, r.played_at,
           lag(r.played_at) over (partition by r.user_id, r.game order by r.played_at) as prev_at
      from public.game_results r, b
     where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel')
       and r.mode = 'ai' and r.result = 'win'
       and public.is_hell_clear(r.game, r.mode, r.result, r.detail)
       and public.hell_game_on(r.game, r.played_at)
       and r.played_at >= b.starts and r.played_at < b.ends
  ), spaced as (
    select h.* from hell h where h.prev_at is null or h.played_at - h.prev_at >= interval '60 seconds'
  ), numbered as (
    select s.*,
           row_number() over (partition by s.user_id, s.game order by s.played_at) as k,
           count(*) filter (where s.played_at < timestamptz '2026-11-25 23:06:00+00') over (partition by s.user_id, s.game) as before_cap
      from spaced s
  )
  select n.user_id, n.game, n.played_at from numbered n
   where n.game <> 'russian_janggi' or n.k <= greatest(30, n.before_cap);
$function$;

-- ===== hell certificate: the live definition; the first win must be one played while the game was in hell mode
create or replace function public.claim_hell_clear(p_game text)
returns table(id text, clear_no integer, is_new boolean)
language plpgsql security definer set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  first_win timestamptz;
  cert public.hell_clears;
begin
  if uid is null then return; end if;
  select * into cert from public.hell_clears h where h.game = p_game and h.user_id = uid;
  if not found then
    select min(r.played_at) into first_win from public.game_results r
     where r.user_id = uid and r.game = p_game and public.is_hell_clear(r.game, r.mode, r.result, r.detail)
       and public.hell_game_on(r.game, r.played_at);
    if first_win is null then return; end if;
    perform pg_advisory_xact_lock(hashtext('hell_clear:' || p_game));
    insert into public.hell_clears (id, game, user_id, clear_no, cleared_at)
    values ('h' || substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 12), p_game, uid,
            coalesce((select max(h.clear_no) from public.hell_clears h where h.game = p_game), 0) + 1, first_win)
    on conflict (game, user_id) do nothing;
    select * into cert from public.hell_clears h where h.game = p_game and h.user_id = uid;
  end if;
  return query select cert.id, cert.clear_no, not cert.seen;
  if not cert.seen then update public.hell_clears h set seen = true where h.id = cert.id; end if;
end; $function$;

-- ===== HIDDEN MISSION · ALL HELL: every game in hell mode now (from 2W: the five without 러시아장기). Holders keep it.
create or replace function public.check_clear_missions(p_user uuid)
returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  if p_user is null then return; end if;
  if (select count(*) from unnest(public.mission_games('hard')) g
       where exists (select 1 from public.hard_clears h where h.user_id = p_user and h.game = g)
          or exists (select 1 from public.hell_clears h where h.user_id = p_user and h.game = g)) >= public.mission_hard_need() then
    perform public.grant_icon(p_user, 'hm-hard');
  end if;
  if not exists (select 1 from unnest(public.hell_games(now())) g
                  where not exists (select 1 from public.hell_clears h where h.user_id = p_user and h.game = g)) then
    perform public.grant_icon(p_user, 'hm-hell');
  end if;
end; $function$;

-- ===== guard: after
insert into hell2w_hash
select 'after', k, h from (values
  ('competition_ranking', (select md5(coalesce(string_agg(t::text, '|' order by t.rank), '')) from public.competition_ranking(100) t)),
  ('black_piece_rows_w1', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_rows(1) t)),
  ('black_piece_rows_now', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_rows(public.hell_week_of(now())) t)),
  ('hall_ranking', (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.hall_ranking() t)),
  ('piece_balance', (select md5(coalesce(string_agg(m.user_id::text || ':' || public.piece_balance(m.user_id), '|' order by m.user_id), '')) from hell2w_members m)),
  ('black_piece_balance', (select md5(coalesce(string_agg(m.user_id::text || ':' || public.black_piece_balance(m.user_id), '|' order by m.user_id), '')) from hell2w_members m))
) v(k, h);

do $guard$
declare
  dropped integer;
  bad text;
begin
  -- 러시아장기 매우 어려움 wins played since 2W began: the only black pieces this migration takes away on purpose.
  select count(*) into dropped from public.game_results r
   where r.game = 'russian_janggi' and r.played_at >= timestamptz '2026-12-02 00:00:00+09'
     and public.is_hell_clear(r.game, r.mode, r.result, r.detail);
  select string_agg(b.k, ', ' order by b.k) into bad
    from hell2w_hash b join hell2w_hash a on a.k = b.k and a.at = 'after'
   where b.at = 'before' and b.h is distinct from a.h
     and not (dropped > 0 and b.k in ('black_piece_rows_now', 'black_piece_balance'));
  if bad is not null then
    raise exception 'hell 2W guard: changed % (nothing applied)', bad;
  end if;
  if dropped > 0 then
    raise notice 'hell 2W guard: % 러시아장기 매우 어려움 win(s) played since 12/02 00:00 KST are no longer black pieces (running-week hashes not compared)', dropped;
  end if;
  raise notice 'hell 2W guard: competition_ranking, black_piece_rows, hall_ranking, piece_balance, black_piece_balance unchanged';
end $guard$;
