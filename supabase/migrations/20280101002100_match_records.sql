-- 내 대전 기록 + 최근 게임 복기: a member's own match records and the move lists of their recent games.
-- Page side: src/components/records/*, src/components/replay/*, src/lib/matchRecords.ts, src/lib/replay/*.
--
--  * match_moves holds the move list of one finished game, one row per game_results row, the newest 50 per member (older
--    ones go when a new one is saved). Nobody reads or writes the table directly: RLS is on with no policy and no grant.
--  * Four doors, all SECURITY DEFINER, all about auth.uid() only (there is no user parameter), none callable by anon:
--      my_match_save(result, game, moves)  keep the moves of a result I saved a moment ago
--      my_match_summary()                  counts per game and opponent kind, streaks, recent form
--      my_match_list(...)                  my finished games, newest first, a page at a time
--      my_match_moves(result)              one of my games with its moves
--  * None of them answers with another player: detail.vs (account ids), room codes and match ids stay on the server; the
--    list carries only the keys named in match_detail_public().
--  * game_results and report_game_result are not touched. Games voided by the operators are not counted, as in /recap.
--  * Opponent kind: ai (with its level), open (matched, detail.open) or friend. Puzzles solved alone (mode solo) are not
--    matches and are left to the other tabs of /records.
--  * Cost: every read goes through (user_id, ...) indexes. The new one serves the list in order; build time on the live
--    table is a second or two (use the CONCURRENTLY line below first if you would rather not hold writes at all).
--
-- Apply by hand on the live DB (before or after the frontend: the page keeps working without it and shows a retry):
--   docker exec -i supabase-db psql -U postgres -d postgres -c "create index concurrently if not exists game_results_user_recent_idx on public.game_results (user_id, played_at desc, id desc)"
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101002100_match_records.sql
-- Undo:
--   drop function public.my_match_save(uuid, text, jsonb); drop function public.my_match_summary();
--   drop function public.my_match_list(text, text, timestamptz, uuid, integer); drop function public.my_match_moves(uuid);
--   drop function public.match_kind(text, jsonb); drop function public.match_detail_public(jsonb);
--   drop table public.match_moves; drop index public.game_results_user_recent_idx;

create index if not exists game_results_user_recent_idx on public.game_results (user_id, played_at desc, id desc);

create table if not exists public.match_moves (
  result_id uuid primary key references public.game_results (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  moves jsonb not null,
  saved_at timestamptz not null default clock_timestamp()
);
create index if not exists match_moves_user_idx on public.match_moves (user_id, saved_at desc, result_id desc);
alter table public.match_moves enable row level security;
revoke all on public.match_moves from public, anon, authenticated;

-- ai | open | friend. Null for puzzles solved alone.
create or replace function public.match_kind(p_mode text, p_detail jsonb)
returns text language sql immutable set search_path to 'public', 'pg_temp' as $$
  select case when p_mode = 'ai' then 'ai' when p_mode = 'friend' and p_detail -> 'open' = 'true'::jsonb then 'open' when p_mode = 'friend' then 'friend' end;
$$;
revoke all on function public.match_kind(text, jsonb) from public, anon, authenticated;

-- The part of a result's detail the page may show: plain numbers, words and flags about the game itself. Anything that
-- points at a person or a room (vs, gid, ...) is not in the list, so a key added later stays private until it is named here.
create or replace function public.match_detail_public(p_detail jsonb)
returns jsonb language sql immutable set search_path to 'public', 'pg_temp' as $$
  select coalesce(jsonb_object_agg(k, p_detail -> k), '{}'::jsonb)
    from unnest(array['difficulty','level','players','reason','resign','resigned','moves','turns','rounds','score','rank','place']) k
   where jsonb_typeof(p_detail -> k) in ('number', 'string', 'boolean');
$$;
revoke all on function public.match_detail_public(jsonb) from public, anon, authenticated;

create or replace function public.my_match_save(p_result uuid, p_game text, p_moves jsonb)
returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or p_result is null or p_moves is null then return false; end if;
  if p_game is null or p_game not in ('janggi', 'russian_janggi', 'wallgo', 'wallgo2', 'point_omok', 'blind_gomoku', 'flip_omok',
                    'three_story_omok', 'laser_janggi', 'nine_mens_morris', 'monorail', 'color_link_duel') then return false; end if;
  if jsonb_typeof(p_moves) <> 'object' or octet_length(p_moves::text) > 16384 then return false; end if;
  -- Only right after the result itself was saved, and only once.
  perform 1 from public.game_results g
    where g.id = p_result and g.user_id = uid and g.game = p_game and g.mode in ('ai', 'friend') and g.played_at > now() - interval '10 minutes';
  if not found then return false; end if;
  insert into public.match_moves (result_id, user_id, game, moves) values (p_result, uid, p_game, p_moves)
    on conflict (result_id) do nothing;
  delete from public.match_moves m where m.user_id = uid and m.result_id in (
    select o.result_id from public.match_moves o where o.user_id = uid order by o.saved_at desc, o.result_id desc offset 50);
  return true;
end $$;
revoke all on function public.my_match_save(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.my_match_save(uuid, text, jsonb) to authenticated;

create or replace function public.my_match_summary()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := auth.uid(); v jsonb;
begin
  if uid is null then return jsonb_build_object('error', 'login'); end if;
  with r as materialized (
    select g.id, g.game, g.result, g.played_at, public.match_kind(g.mode, g.detail) as kind,
           case when g.mode = 'ai' then coalesce(g.detail ->> 'difficulty', g.detail ->> 'level') end as level
      from public.game_results g
     where g.user_id = uid and g.mode in ('ai', 'friend') and not (g.detail ? 'voided')
  ), kinds as (
    select r.game, r.kind, r.level, count(*) filter (where r.result = 'win')::int as w, count(*) filter (where r.result = 'loss')::int as l,
           count(*) filter (where r.result = 'draw')::int as d
      from r group by 1, 2, 3
  -- Runs of the same result, newest first: one numbering over everything, one per game. A draw ends a winning streak.
  ), n as (
    select r.game, r.result, row_number() over a as i, row_number() over (partition by r.result order by r.played_at desc, r.id desc) as j,
           row_number() over (partition by r.game order by r.played_at desc, r.id desc) as gi,
           row_number() over (partition by r.game, r.result order by r.played_at desc, r.id desc) as gj
      from r window a as (order by r.played_at desc, r.id desc)
  ), gruns as (
    select n.game, n.result, min(n.gi) as first, count(*)::int as len from n group by n.game, n.result, n.gi - n.gj
  ), aruns as (
    select n.result, min(n.i) as first, count(*)::int as len from n group by n.result, n.i - n.j
  ), games as (
    select r.game, count(*)::int as n, max(r.played_at) as last_at from r group by r.game
  )
  select jsonb_build_object(
    'streak', (select jsonb_build_object('result', a.result, 'n', a.len) from aruns a where a.first = 1),
    'best', coalesce((select max(a.len) from aruns a where a.result = 'win'), 0),
    'form', coalesce((select jsonb_agg(n.result order by n.i) from n where n.i <= 10), '[]'::jsonb),
    'games', coalesce((select jsonb_agg(jsonb_build_object(
        'game', g.game, 'n', g.n, 'last', g.last_at,
        'streak', (select jsonb_build_object('result', x.result, 'n', x.len) from gruns x where x.game = g.game and x.first = 1),
        'best', coalesce((select max(x.len) from gruns x where x.game = g.game and x.result = 'win'), 0),
        'kinds', (select jsonb_agg(jsonb_build_object('kind', k.kind, 'level', k.level, 'w', k.w, 'l', k.l, 'd', k.d)) from kinds k where k.game = g.game)
      ) order by g.n desc, g.last_at desc) from games g), '[]'::jsonb)
  ) into v;
  return v;
end $$;
revoke all on function public.my_match_summary() from public, anon, authenticated;
grant execute on function public.my_match_summary() to authenticated;

-- One page of my matches, newest first. The next page starts after the last row's (at, id). `replay` says whether its
-- moves can be opened: kept here, or in the result itself (wins against 매우 어려움 have carried them for longer).
create or replace function public.my_match_list(p_game text default null, p_kind text default null, p_at timestamptz default null, p_id uuid default null, p_limit integer default 20)
returns table (id uuid, game text, kind text, result text, at timestamptz, detail jsonb, replay boolean)
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select g.id, g.game, public.match_kind(g.mode, g.detail), g.result, g.played_at, public.match_detail_public(g.detail),
         exists (select 1 from public.match_moves m where m.result_id = g.id and m.user_id = auth.uid()) or coalesce(jsonb_typeof(g.detail -> 'replay') in ('array', 'object'), false)
    from public.game_results g
   where g.user_id = auth.uid() and g.mode in ('ai', 'friend') and not (g.detail ? 'voided')
     and (p_game is null or g.game = p_game)
     and (p_kind is null or public.match_kind(g.mode, g.detail) = p_kind)
     and (p_at is null or p_id is null or (g.played_at, g.id) < (p_at, p_id))
   order by g.played_at desc, g.id desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;
revoke all on function public.my_match_list(text, text, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.my_match_list(text, text, timestamptz, uuid, integer) to authenticated;

-- One of my games with its moves; null when it is not mine or does not exist; `moves` and `legacy` are null when none were kept.
create or replace function public.my_match_moves(p_result uuid)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select jsonb_build_object('id', g.id, 'game', g.game, 'kind', public.match_kind(g.mode, g.detail), 'result', g.result, 'at', g.played_at,
                            'detail', public.match_detail_public(g.detail), 'moves', m.moves, 'legacy', case when m.moves is null then g.detail -> 'replay' end)
    from public.game_results g left join public.match_moves m on m.result_id = g.id and m.user_id = g.user_id
   where g.id = p_result and g.user_id = auth.uid() and g.mode in ('ai', 'friend') and not (g.detail ? 'voided');
$$;
revoke all on function public.my_match_moves(uuid) from public, anon, authenticated;
grant execute on function public.my_match_moves(uuid) to authenticated;

notify pgrst, 'reload schema';
