-- PUZZLSTAGE (퍼즐스테이지): a stage keeps its ranking when its chart changes (owner 2027-01-01).
--
-- Not applied automatically. Needs 20280101005100_stage_rank.sql and 20280101007200_stage_carry_ranks.sql. Running it twice changes nothing.
--
-- Until now a chart with other notes started an empty ranking; only one of the same shape took its records along. Now every new version does:
--   * stage_charts.line: the versions that share one ranking. A new version joins the line of the one that was live.
--     Versions from before this file share a line when their notes are the same, so a ranking that did start again stays apart.
--   * stage_load_chart() gives a new version the ranking of the one that was live, as it is: score, accuracy, combo, misses, date and run.
--     Nothing is converted. A better run on the new chart takes its place, a lower one does not.
--     Loading the same charts again is safe, and picks up runs that were still being played on the old chart the first time
--     (stage_charts.since: when a version took over this way; only records made since then, less an hour, are looked for).
--     A stage whose chart did not change keeps exactly the ranking it has.
--   * stage_rebest() and stage_void_run(): when a run is taken off, the player's next best run on any version of the line takes its place.
--     Before, taking off a run on the new chart would have lost the older record with it.
--   * No live news: live2_stage() only tells about a best made within the last minute, and the same news only once in six hours.
--   * Rewards (stage_reward_log, stage_top_grades) do not belong to a version and are not touched.
--
-- WHEN: this file BEFORE the output of scripts/stage/charts.ts. Loaded the other way round, the changed stages would start empty.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101015000_stage_keep_ranks.sql
--   npx tsx scripts/stage/charts.ts | docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1     (as the deploy ends, and once more some minutes later)
begin;
set local lock_timeout = '4s';

alter table public.stage_charts add column if not exists line text, add column if not exists since timestamptz;
update public.stage_charts c set line = (select p.ver from public.stage_charts p
   where p.song = c.song and p.diff = c.diff and p.at = c.at and p.lane = c.lane and p.fin = c.fin order by p.loaded_at, p.ver limit 1)
 where c.line is null;
alter table public.stage_charts alter column line set not null;

create or replace function public.stage_load_chart(p_song text, p_diff text, p_ver text, p_stones int, p_bar int, p_starts int, p_ends int, p_at int[], p_lane int[], p_kind int[], p_fin int[], p_dest int[])
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare n int := cardinality(p_at); own text; line_ text; prev text; moved int;
begin
  if n = 0 or cardinality(p_lane) <> n or cardinality(p_kind) <> n or cardinality(p_fin) <> n or cardinality(p_dest) <> n then raise exception 'stage: % % does not add up', p_song, p_diff; end if;
  select c.line into own from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.ver = p_ver;
  select c.line, c.ver into line_, prev from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.live and c.ver <> p_ver limit 1;
  line_ := coalesce(line_, own, p_ver);
  -- an older version comes back: its line and the one that was live are one from now on
  if own <> line_ then update public.stage_charts c set line = line_ where c.song = p_song and c.diff = p_diff and c.line = own; end if;
  update public.stage_charts set live = false where song = p_song and diff = p_diff and ver <> p_ver and live;
  insert into public.stage_charts (song, diff, ver, stones, bar, starts, ends, at, lane, kind, fin, dest, total, line, since)
  values (p_song, p_diff, p_ver, p_stones, p_bar, p_starts, p_ends, p_at, p_lane, p_kind, p_fin, p_dest, n + (select count(*)::int from unnest(p_fin) f where f > 0), line_, case when prev is not null then now() end)
  on conflict (song, diff, ver) do update set live = true, stones = excluded.stones, since = coalesce(excluded.since, stage_charts.since);
  insert into public.stage_bests as b (user_id, song, diff, ver, run, score, acc, combo, miss, at)
  select distinct on (o.user_id) o.user_id, o.song, o.diff, p_ver, o.run, o.score, o.acc, o.combo, o.miss, o.at
    from public.stage_bests o join public.stage_charts c on c.song = o.song and c.diff = o.diff and c.ver = o.ver
   where o.song = p_song and o.diff = p_diff and c.line = line_ and o.ver <> p_ver
     and (o.ver = prev or o.at > (select x.since from public.stage_charts x where x.song = p_song and x.diff = p_diff and x.ver = p_ver) - interval '1 hour')
   order by o.user_id, o.score desc, o.at
  on conflict (user_id, song, diff, ver) do update set run = excluded.run, score = excluded.score, acc = excluded.acc, combo = excluded.combo, miss = excluded.miss, at = excluded.at where b.score < excluded.score;
  get diagnostics moved = row_count;
  return format('%s %s %s: %s notes', p_song, p_diff, p_ver, n) || case when moved > 0 then format(', %s records carried over', moved) else '' end;
end $$;
revoke all on function public.stage_load_chart(text, text, text, int, int, int, int, int[], int[], int[], int[], int[]) from public, anon, authenticated;

create or replace function public.stage_rebest(p_user uuid, p_song text, p_diff text, p_ver text) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  delete from public.stage_bests b where b.user_id = p_user and b.song = p_song and b.diff = p_diff and b.ver = p_ver;
  insert into public.stage_bests (user_id, song, diff, ver, run, score, acc, combo, miss, at)
  select r.user_id, r.song, r.diff, p_ver, r.id, r.score, r.acc, r.combo, r.miss, r.finished_at
    from public.stage_runs r join public.stage_charts c on c.song = r.song and c.diff = r.diff and c.ver = r.ver
   where r.user_id = p_user and r.song = p_song and r.diff = p_diff and r.finished_at is not null and r.flag is null and r.void is null and r.score > 0
     and c.line = (select x.line from public.stage_charts x where x.song = p_song and x.diff = p_diff and x.ver = p_ver)
   order by r.score desc, r.finished_at limit 1;
$$;
revoke all on function public.stage_rebest(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.stage_void_run(p_run uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.stage_runs; v text;
begin
  update public.stage_runs set void = 'operator' where id = p_run returning * into r;
  for v in select b.ver from public.stage_bests b where b.run = p_run loop perform public.stage_rebest(r.user_id, r.song, r.diff, v); end loop;
end $$;
revoke all on function public.stage_void_run(uuid) from public, anon, authenticated;

commit;
