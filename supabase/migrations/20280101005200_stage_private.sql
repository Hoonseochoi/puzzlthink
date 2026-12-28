-- PUZZLSTAGE (퍼즐스테이지), over 20280101005100_stage_rank.sql: what decides whether a run or a play counts is kept in private functions.
-- Nothing changes for players.
--
-- ORDER: reports/puzzle-stage/stage-smell.sql (private, first: without it no play is counted) -> this file. No deploy is needed.
-- Not applied automatically. Running it twice changes nothing.
-- On a new database: 005100 -> charts -> stage-smell.sql -> stage-config.sql -> this file.
begin;
set local lock_timeout = '4s';

-- Open when the private values are there; more of them do not close it.
create or replace function public.stage_is_open() returns boolean language sql stable security definer set search_path = public as $$
  select count(*) >= 9 and coalesce(bool_or(c.key = 'open' and c.value = 1), false) from public.stage_config c
$$;

-- Whether a play that ended after p_ms counts. The body is private; one that is already loaded is left as it is.
do $do$
begin
  if to_regprocedure('public.stage_play_ok(text, integer, numeric)') is null then
    execute 'create function public.stage_play_ok(p_song text, p_needs_ms integer, p_ms numeric) returns boolean language sql volatile security definer set search_path = public, pg_temp as $f$ select false $f$';
  end if;
end $do$;

-- The song was played to its end: one play, once a ticket.
create or replace function public.stage_done(p_ticket uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare k public.stage_tickets; at_ timestamptz := clock_timestamp();
begin
  select * into k from public.stage_tickets x where x.id = p_ticket and x.done_at is null for update;
  if not found then return; end if;
  if not coalesce(public.stage_play_ok(k.song, k.needs_ms, extract(epoch from at_ - k.started_at) * 1000), false) then return; end if;
  update public.stage_tickets x set done_at = at_, counted = true where x.id = k.id;
  perform public.stage_count(k.song, at_);
  if random() < 0.01 then perform public.stage_prune(); end if;
end $$;

-- As before; stage_smell alone says what is flagged.
create or replace function public.stage_finish(p_run uuid, p_hits int[], p_keys jsonb, p_pauses int[]) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.stage_runs; c public.stage_charts; v record; s jsonb; at_ timestamptz := clock_timestamp(); got text[] := '{}'; f text; had public.stage_bests;
begin
  select * into r from public.stage_runs x where x.id = p_run and x.user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is not null then return public.stage_told(r); end if;      -- asked again after a bad line
  if at_ > r.started_at + interval '1 hour' then raise exception 'late'; end if;
  if not public.stage_is_open() then raise exception 'closed'; end if;
  select * into c from public.stage_charts x where x.song = r.song and x.diff = r.diff and x.ver = r.ver;
  if p_hits is null or p_keys is null or jsonb_typeof(p_keys) <> 'array' or jsonb_array_length(p_keys) > 6 * c.total + 200 or length(p_keys::text) > 600000 or coalesce(cardinality(p_pauses), 0) > 200 then raise exception 'bad: size'; end if;
  p_pauses := coalesce(p_pauses, '{}');
  begin
    select * into v from public.stage_judge(c, p_hits, p_keys, p_pauses);
    s := public.stage_smell(c, p_hits, p_keys, p_pauses, (extract(epoch from at_ - r.started_at) * 1000)::bigint);
  exception when others then raise exception 'bad: shape'; end;
  if v.why is not null then raise exception 'bad: %', v.why; end if;

  f := s->>'flag';
  perform pg_advisory_xact_lock(hashtextextended('stage:' || uid, 0));         -- one run of a member at a time
  select * into had from public.stage_bests b where b.user_id = uid and b.song = r.song and b.diff = r.diff and b.ver = r.ver;
  update public.stage_runs x set finished_at = at_, score = v.score, acc = (v.perfect * 100 + v.great * 70 + v.good * 35) * 100 / c.total,
         perfect = v.perfect, great = v.great, good = v.good, miss = v.miss, combo = v.combo, fevers = v.fevers, was = had.score, was_at = had.at, flag = f, stats = s, mark = s->>'mark', hits = p_hits, keys = p_keys, pauses = p_pauses
   where x.id = r.id returning x.* into r;
  if f is null then
    insert into public.stage_bests as b (user_id, song, diff, ver, run, score, acc, combo, miss, at) select uid, r.song, r.diff, r.ver, r.id, r.score, r.acc, r.combo, r.miss, r.finished_at where r.score > 0
      on conflict (user_id, song, diff, ver) do update set run = excluded.run, score = excluded.score, acc = excluded.acc, combo = excluded.combo, miss = excluded.miss, at = excluded.at where b.score < excluded.score;
    if to_regprocedure('public.stage_grant_rewards(uuid, text, text, integer, text)') is not null then
      begin
        execute 'select public.stage_grant_rewards($1, $2, $3, $4, $5)' into got using uid, r.song, r.diff, c.stones, public.stage_grade(r.acc);
      exception when others then raise warning 'stage_grant_rewards: %', sqlerrm;
      end;
    end if;
  end if;
  return public.stage_told(r, coalesce(got, '{}'));
end $$;

revoke all on function public.stage_is_open(), public.stage_play_ok(text, integer, numeric), public.stage_done(uuid), public.stage_finish(uuid, int[], jsonb, int[]) from public, anon, authenticated;
grant execute on function public.stage_done(uuid) to anon, authenticated;
grant execute on function public.stage_finish(uuid, int[], jsonb, int[]) to authenticated;

commit;
notify pgrst, 'reload schema';
