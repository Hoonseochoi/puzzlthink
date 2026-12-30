-- 안개 슬리더 trial: run on a throwaway copy (never on the live database), after the migration and a test pool.
-- One transaction, rolled back. Every check raises on failure; the last line prints 'fog trial ok'.
--   docker exec -i supabase-db psql -U postgres -d <test db> -v ON_ERROR_STOP=1 -q < scripts/fog-slither/trial.sql
begin;

-- two members and a guest key
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000f001', 'fog1@test.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000f002', 'fog2@test.invalid', 'authenticated', 'authenticated');
insert into public.profiles (id, nickname, show_in_hall) values
  ('00000000-0000-4000-8000-00000000f001', '안개1', true), ('00000000-0000-4000-8000-00000000f002', '안개2', true)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u, ''), true),
         set_config('request.jwt.claims', case when u is null then '{"role":"anon"}' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;

-- 1. every symmetry keeps the board a valid puzzle: each number counts the turned answer's lines around it
do $$
declare b public.fog_boards; s int; cl text; an text; i int; k int; e int;
begin
  for b in select * from public.fog_boards loop
    for s in 0 .. 7 loop
      cl := public.fog_orient(b.n, s, b.clues, false);
      an := public.fog_orient(b.n, s, b.answer, true);
      if public.fog_lines(an) <> public.fog_lines(b.answer) or public.fog_lines(public.fog_orient(b.n, s, b.start, false)) <> public.fog_lines(b.start) then raise exception 'orient count %/%', b.id, s; end if;
      for i in 0 .. b.n * b.n - 1 loop
        continue when substr(cl, i + 1, 1) = '.';
        k := 0;
        foreach e in array array[(i / b.n) * b.n + i % b.n, (i / b.n + 1) * b.n + i % b.n,
                                 (b.n + 1) * b.n + (i / b.n) * (b.n + 1) + i % b.n, (b.n + 1) * b.n + (i / b.n) * (b.n + 1) + i % b.n + 1] loop
          k := k + substr(an, e + 1, 1)::int;
        end loop;
        if k <> substr(cl, i + 1, 1)::int then raise exception 'orient clue board % sym % cell %', b.id, s, i; end if;
      end loop;
    end loop;
  end loop;
end $$;

-- a helper that clears a run by drawing every line of its answer in batches of 20 (the answer read as the owner)
create function pg_temp.solve(run uuid) returns jsonb language plpgsql as $$
declare ans text := current_setting('fog.a' || replace(run::text, '-', '')); e int; r jsonb; batch jsonb := '[]';
begin
  for e in 0 .. char_length(ans) - 1 loop
    continue when substr(ans, e + 1, 1) <> '1';
    batch := batch || jsonb_build_array(jsonb_build_array(e, 1));
    if jsonb_array_length(batch) = 20 then
      r := public.fog_move(run, batch, null); batch := '[]';
      if (r -> 'view' ->> 'over')::boolean is not true and r -> 'view' -> 'answer' <> 'null'::jsonb then raise exception 'answer before the end'; end if;
    end if;
  end loop;
  if jsonb_array_length(batch) > 0 then r := public.fog_move(run, batch, null); end if;
  return r -> 'view';
end $$;
-- (test only, as the owner) remember a run's secret answer for pg_temp.solve
create function pg_temp.peek(run text) returns void language sql as $$
  select set_config('fog.a' || replace(run, '-', ''), (select answer from public.fog_runs where id = run::uuid), true);
$$;

-- 2. guests: no maps, tables closed
select pg_temp.as_user(null);
set local role anon;
do $$ begin
  begin perform public.fog_map_new(); raise exception 'anon map allowed'; exception when insufficient_privilege then null; end;
  begin perform public.fog_current(); raise exception 'anon current allowed'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.fog_boards; raise exception 'anon reads boards'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.fog_runs; raise exception 'anon reads runs'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.fog_maps; raise exception 'anon reads maps'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 3. member 1: a new map (a second one ends the first as left), played to the end with one mistake and one hint
select pg_temp.as_user('00000000-0000-4000-8000-00000000f001');
set local role authenticated;
do $$
declare v jsonb; v2 jsonb;
begin
  begin perform 1 from public.fog_runs; raise exception 'member reads runs'; exception when insufficient_privilege then null; end;
  v := public.fog_map_new();
  if v ? 'clues' or v -> 'answer' <> 'null'::jsonb or v::text ~ 'answer":"' then raise exception 'view leaks: %', v; end if;
  if (v ->> 'n')::int <> 8 or (v ->> 'lives')::int <> 3 or v ->> 'kind' <> 'new' or v ->> 'map' is null then raise exception 'bad start %', v; end if;
  if (public.fog_current() ->> 'id') <> v ->> 'id' then raise exception 'current'; end if;
  v2 := public.fog_map_new();
  if (public.fog_view((v ->> 'id')::uuid, null) ->> 'ended') <> 'left' then raise exception 'first run not left'; end if;
  if (public.fog_current() ->> 'id') <> v2 ->> 'id' then raise exception 'current 2'; end if;
  perform set_config('fog.run', v2 ->> 'id', true);
  perform set_config('fog.mapA', v2 ->> 'map', true);
end $$;
reset role;
select pg_temp.peek(current_setting('fog.run'));
set local role authenticated;
do $$
declare run uuid := current_setting('fog.run')::uuid; ans text := current_setting('fog.a' || replace(current_setting('fog.run'), '-', ''));
        e int; r jsonb; hinted jsonb; v jsonb; l record;
begin
  -- a hint lifts up to 9 cells; a second one is refused
  hinted := public.fog_hint(run, 27, null);
  if jsonb_array_length(hinted -> 'reveal') > 9 then raise exception 'hint too wide'; end if;
  begin perform public.fog_hint(run, 0, null); raise exception 'second hint'; exception when raise_exception then
    if sqlerrm <> 'no_hints' then raise; end if; end;
  -- one wrong move: a line where there is none
  e := position('0' in ans) - 1;
  r := public.fog_move(run, jsonb_build_array(jsonb_build_array(e, 1)), null);
  if (r -> 'results' -> 0 ->> 1)::int <> 0 or (r -> 'view' ->> 'lives')::int <> 2 or (r -> 'view' ->> 'mistakes')::int <> 1 then raise exception 'wrong move: %', r; end if;
  if substr(r -> 'view' ->> 'known', e + 1, 1) <> '0' then raise exception 'wrong edge not settled'; end if;
  if r -> 'view' -> 'scars' <> jsonb_build_array(e) then raise exception 'scar: %', r -> 'view' -> 'scars'; end if;
  -- the same edge again: already settled, no cost
  r := public.fog_move(run, jsonb_build_array(jsonb_build_array(e, 1)), null);
  if (r -> 'results' -> 0 ->> 1)::int <> -1 or (r -> 'view' ->> 'lives')::int <> 2 then raise exception 'repeat cost: %', r; end if;
  -- bad input
  begin perform public.fog_move(run, '[[9999, 1]]', null); raise exception 'bad edge taken'; exception when raise_exception then if sqlerrm <> 'bad_moves' then raise; end if; end;
  begin perform public.fog_move(run, '[["1", 1]]', null); raise exception 'string edge taken'; exception when raise_exception then if sqlerrm <> 'bad_moves' then raise; end if; end;
  begin perform public.fog_move(run, (select jsonb_agg(jsonb_build_array(0, 0)) from generate_series(1, 25)), null); raise exception 'long batch taken'; exception when raise_exception then if sqlerrm <> 'bad_moves' then raise; end if; end;
  -- not someone else's run
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000f002', true);
  begin perform public.fog_move(run, '[[0, 0]]', null); raise exception 'other member moved'; exception when raise_exception then if sqlerrm <> 'not_found' then raise; end if; end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000f001', true);
  v := pg_temp.solve(run);
  if v ->> 'result' <> 'clear' or (v ->> 'over')::boolean is not true then raise exception 'not cleared: %', v; end if;
  if (v ->> 'scoreMs')::int < 50000 then raise exception 'penalties missing: %', v; end if;   -- 30 s + 20 s at least
  if v -> 'answer' <> 'null'::jsonb then raise exception 'a map run shows the answer'; end if;
  if position('?' in v ->> 'shown') > 0 then raise exception 'fog left after the clear'; end if;
  if (v -> 'outcome' ->> 'won')::boolean is not true or (v -> 'outcome' ->> 'maps')::int <> 1 or (v -> 'outcome' ->> 'rank')::int <> 1 then raise exception 'outcome: %', v -> 'outcome'; end if;
  if public.fog_current() is not null then raise exception 'current after the end'; end if;
  select * into l from public.fog_maps_list(1, current_setting('fog.mapA'));
  if l.id <> current_setting('fog.mapA') or l.holder <> '안개1' or not l.mine or not l.tried then raise exception 'maps list: %', l; end if;
  if (select maps from public.fog_me()) <> 1 then raise exception 'fog_me'; end if;
  begin perform public.fog_map_beat(current_setting('fog.mapA')); raise exception 'beat own map'; exception when raise_exception then if sqlerrm <> 'mine' then raise; end if; end;
end $$;
reset role;

-- 4. member 2 takes map A (no mistakes, no hint: a lower score); no second try
select pg_temp.as_user('00000000-0000-4000-8000-00000000f002');
set local role authenticated;
do $$
declare v jsonb;
begin
  begin perform public.fog_map_beat('nosuchmap'); raise exception 'missing map'; exception when raise_exception then if sqlerrm <> 'not_found' then raise; end if; end;
  v := public.fog_map_beat(current_setting('fog.mapA'));
  if v ->> 'kind' <> 'beat' or (v ->> 'limitMs')::int < 50000 or v ->> 'holder' <> '안개1' then raise exception 'beat start: %', v; end if;
  perform set_config('fog.run2', v ->> 'id', true);
end $$;
reset role;
select pg_temp.peek(current_setting('fog.run2'));
set local role authenticated;
do $$
declare v jsonb; r record;
begin
  v := pg_temp.solve(current_setting('fog.run2')::uuid);
  if v ->> 'result' <> 'clear' or (v -> 'outcome' ->> 'won')::boolean is not true or v -> 'outcome' ->> 'rival' <> '안개1' then raise exception 'take: %', v; end if;
  begin perform public.fog_map_beat(current_setting('fog.mapA')); raise exception 'beat again'; exception when raise_exception then if sqlerrm <> 'mine' then raise; end if; end;
  select * into r from public.fog_map_history(current_setting('fog.mapA')) order by nth desc limit 1;
  if r.nth <> 2 or not r.took or r.nickname <> '안개2' then raise exception 'history: %', r; end if;
end $$;
reset role;

-- 5. member 1 can't retry map A; makes map B and clears it; member 2's try at map B runs out of time (slow)
select pg_temp.as_user('00000000-0000-4000-8000-00000000f001');
set local role authenticated;
do $$
declare v jsonb;
begin
  begin perform public.fog_map_beat(current_setting('fog.mapA')); raise exception 'retry'; exception when raise_exception then if sqlerrm <> 'tried' then raise; end if; end;
  if exists (select 1 from public.fog_me()) then raise exception 'member 1 still holds a map'; end if;
  v := public.fog_map_new();
  perform set_config('fog.run3', v ->> 'id', true);
  perform set_config('fog.mapB', v ->> 'map', true);
end $$;
reset role;
select pg_temp.peek(current_setting('fog.run3'));
set local role authenticated;
do $$ begin
  if (pg_temp.solve(current_setting('fog.run3')::uuid) -> 'outcome' ->> 'won')::boolean is not true then raise exception 'map B'; end if;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-4000-8000-00000000f002');
set local role authenticated;
select set_config('fog.run4', public.fog_map_beat(current_setting('fog.mapB')) ->> 'id', true);
reset role;
update public.fog_runs set limit_ms = 1 where id = current_setting('fog.run4')::uuid; -- (test only) as if the holder were very fast
set local role authenticated;
do $$
declare v jsonb;
begin
  v := public.fog_view(current_setting('fog.run4')::uuid, null);
  if v ->> 'result' <> 'fail' or v ->> 'ended' <> 'slow' or v -> 'answer' <> 'null'::jsonb then raise exception 'slow: %', v; end if;
  if (v -> 'outcome' ->> 'won')::boolean then raise exception 'slow run won'; end if;
end $$;
reset role;

-- 6. member 1 gives up a new map: no answer
select pg_temp.as_user('00000000-0000-4000-8000-00000000f001');
set local role authenticated;
do $$
declare v jsonb;
begin
  v := public.fog_map_new();
  v := public.fog_giveup((v ->> 'id')::uuid, null);
  if v ->> 'ended' <> 'giveup' or v -> 'answer' <> 'null'::jsonb then raise exception 'map give-up: %', v; end if;
  if (select count(*) from public.fog_ranking(10)) <> 2 then raise exception 'ranking rows'; end if;
end $$;
reset role;

-- 7. a guest practice run with a key; another key can't touch it; give-up shows the answer
select pg_temp.as_user(null);
set local role anon;
do $$
declare v jsonb; run uuid; k uuid := '00000000-0000-4000-8000-0000000000aa';
begin
  begin perform public.fog_practice_start(6, k); raise exception 'size 6'; exception when raise_exception then if sqlerrm <> 'bad_size' then raise; end if; end;
  v := public.fog_practice_start(5, k);
  run := (v ->> 'id')::uuid;
  if (v ->> 'n')::int <> 5 or v ->> 'mode' <> 'practice' then raise exception 'practice start: %', v; end if;
  begin perform public.fog_view(run, '00000000-0000-4000-8000-0000000000bb'); raise exception 'other key'; exception when raise_exception then if sqlerrm <> 'not_found' then raise; end if; end;
  v := public.fog_giveup(run, k);
  if v ->> 'result' <> 'fail' or char_length(v ->> 'answer') <> 60 then raise exception 'give-up: %', v; end if;
  if (select count(*) from public.fog_maps_list(40, null)) <> 2 then raise exception 'guest maps list'; end if;
end $$;
reset role;

-- 8. records: every member run is in game_results; the board counts maps held (one each)
do $$
declare c int;
begin
  select count(*) into c from public.game_results where game = 'fog_slither';
  if c <> 6 then raise exception 'game_results rows: %', c; end if;
  select count(*) into c from public.challenge_rows('fog_slither') where score = 1;
  if c <> 2 then raise exception 'challenge_rows: %', c; end if;
  select count(*) into c from public.fog_moves;
  if c < 10 then raise exception 'moves not logged'; end if;
  -- a claimed map keeps its board; a new map that failed gives it back (20271229130000_fog_recycle_failed_maps.sql)
  if exists (select 1 from public.fog_boards b where b.used is distinct from exists (select 1 from public.fog_maps m left join public.fog_runs r on r.map_id = m.id and r.kind = 'new'
       where m.board_id = b.id and (m.published_at is not null or r.finished_at is null))) then raise exception 'boards used'; end if;
end $$;

select 'fog trial ok';
rollback;
