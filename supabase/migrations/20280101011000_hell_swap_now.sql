-- AI 헬 모드: 컬러 링크가 빠지고 3층 오목이 들어오는 때를 7W(2027-01-06)에서 2026-12-31 07:20 KST로 당겨요 (owner 12/31).
-- Same times as src/lib/hell.ts HELL_FROM / HELL_UNTIL / HELL_LAST_WIN.
--   hell_games: the swap is at 07:20, for the hell list and HIDDEN MISSION · ALL HELL.
--   hell_game_on (which win pays): three_story_omok from 07:20; color_link_duel up to 08:00, so a game under way still pays.
-- Black pieces already won in 6W with 컬러 링크 stay, on its board and in the total.
-- Apply BEFORE 07:20 KST in ONE transaction: docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < this file
-- Guard: every black piece, every board up to 6W and the all-time rows must be the same before and after; any difference raises.

set transaction isolation level repeatable read;
do $tx$ begin
  if now() = statement_timestamp() then raise exception 'run this file in one transaction: psql -1 (nothing applied)'; end if;
  if current_setting('transaction_isolation') not in ('repeatable read', 'serializable') then
    raise exception 'needs one snapshot: start the transaction with this file first (nothing applied)';
  end if;
end $tx$;

create or replace function pg_temp.hellswap_state() returns table(k text, h text) language sql as $$
  select 'counted', md5(coalesce(string_agg(w || c::text, '|' order by w, c::text), ''))
    from generate_series(1, 6) w cross join lateral public.black_piece_counted(w) c
  union all
  select 'boards', md5(coalesce(string_agg(w || c::text, '|' order by w, c::text), ''))
    from generate_series(1, 6) w cross join lateral public.black_piece_rows(w) c
  union all
  select 'alltime', md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.black_piece_alltime_rows() t
  union all
  select 'piece_alltime', md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.piece_alltime_rows() t
$$;
drop table if exists hellswap_before;
create temp table hellswap_before on commit drop as select * from pg_temp.hellswap_state();

-- ===== the rule
create or replace function public.hell_game_on(p_game text, p_at timestamptz)
returns boolean language sql immutable parallel safe as $$
  select case p_game
    when 'russian_janggi' then p_at < timestamptz '2026-12-02 00:00:00+09'
    when 'color_link_duel' then p_at < timestamptz '2026-12-31 08:00:00+09'
    when 'three_story_omok' then p_at >= timestamptz '2026-12-31 07:20:00+09'
    else p_game in ('wallgo2', 'wallgo', 'janggi', 'blind_gomoku') end;
$$;

create or replace function public.hell_games(p_at timestamptz)
returns text[] language sql immutable parallel safe as $$
  select array(select g.game from unnest(array['wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'three_story_omok', 'color_link_duel']) with ordinality g(game, i)
                where public.hell_game_on(g.game, p_at) and not (g.game = 'color_link_duel' and p_at >= timestamptz '2026-12-31 07:20:00+09') order by g.i);
$$;

revoke all on function public.hell_game_on(text, timestamptz) from public, anon, authenticated;
revoke all on function public.hell_games(timestamptz) from public, anon, authenticated;

-- ===== guard: after
do $guard$
declare bad text;
begin
  select string_agg(coalesce(a.k, b.k), ', ') into bad
    from hellswap_before b full join pg_temp.hellswap_state() a on a.k = b.k where a.h is distinct from b.h;
  if bad is not null then raise exception 'past black pieces changed (%): nothing applied', bad; end if;
end $guard$;

notify pgrst, 'reload schema';
