-- PUZZLSTAGE: a chart changed only in HOW its notes are hit (a sweep turned into a tap, a slide into a hold) keeps its ranking.
-- Same moments, same lanes, same ends = the same number of judgements and the same best possible score, so the old records
-- still compare. stage_load_chart() now copies the bests of the version that was live to such a new version. Any other
-- change starts an empty ranking, as before.
--   * The runs themselves stay on the version they were played on (their proof belongs to that chart).
--   * stage_void_run() used to renew only the version a run was played on; it now also takes the run off a copied ranking.
--   * No live news: live2_stage() only tells about a best made within the last minute.
-- Running this twice changes nothing.
--
-- WHEN: BEFORE the output of scripts/stage/charts.ts is loaded, and that before the deploy. Loaded the other way round, the
-- hard rankings of seven albums would start empty.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007200_stage_carry_ranks.sql
begin;
set local lock_timeout = '4s';

create or replace function public.stage_load_chart(p_song text, p_diff text, p_ver text, p_stones int, p_bar int, p_starts int, p_ends int, p_at int[], p_lane int[], p_kind int[], p_fin int[], p_dest int[])
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare n int := cardinality(p_at); prev text; moved int := 0;
begin
  if n = 0 or cardinality(p_lane) <> n or cardinality(p_kind) <> n or cardinality(p_fin) <> n or cardinality(p_dest) <> n then raise exception 'stage: % % does not add up', p_song, p_diff; end if;
  select c.ver into prev from public.stage_charts c where c.song = p_song and c.diff = p_diff and c.live and c.ver <> p_ver and c.at = p_at and c.lane = p_lane and c.fin = p_fin limit 1;
  update public.stage_charts set live = false where song = p_song and diff = p_diff and ver <> p_ver and live;
  insert into public.stage_charts (song, diff, ver, stones, bar, starts, ends, at, lane, kind, fin, dest, total)
  values (p_song, p_diff, p_ver, p_stones, p_bar, p_starts, p_ends, p_at, p_lane, p_kind, p_fin, p_dest, n + (select count(*)::int from unnest(p_fin) f where f > 0))
  on conflict (song, diff, ver) do update set live = true, stones = excluded.stones;
  if prev is not null then
    insert into public.stage_bests as b (user_id, song, diff, ver, run, score, acc, combo, miss, at)
    select o.user_id, o.song, o.diff, p_ver, o.run, o.score, o.acc, o.combo, o.miss, o.at from public.stage_bests o where o.song = p_song and o.diff = p_diff and o.ver = prev
    on conflict (user_id, song, diff, ver) do update set run = excluded.run, score = excluded.score, acc = excluded.acc, combo = excluded.combo, miss = excluded.miss, at = excluded.at where b.score < excluded.score;
    get diagnostics moved = row_count;
  end if;
  return format('%s %s %s: %s notes', p_song, p_diff, p_ver, n) || case when prev is not null then format(', %s records carried over', moved) else '' end;
end $$;
revoke all on function public.stage_load_chart(text, text, text, int, int, int, int, int[], int[], int[], int[], int[]) from public, anon, authenticated;

create or replace function public.stage_void_run(p_run uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.stage_runs; v text; a public.stage_charts;
begin
  update public.stage_runs set void = 'operator' where id = p_run returning * into r;
  for v in select b.ver from public.stage_bests b where b.run = p_run loop
    if v = r.ver then perform public.stage_rebest(r.user_id, r.song, r.diff, v); continue; end if;
    -- a copied record: the player's next best run on any version of the same shape takes its place
    select * into a from public.stage_charts c where c.song = r.song and c.diff = r.diff and c.ver = v;
    delete from public.stage_bests b where b.run = p_run and b.ver = v;
    insert into public.stage_bests (user_id, song, diff, ver, run, score, acc, combo, miss, at)
    select x.user_id, x.song, x.diff, v, x.id, x.score, x.acc, x.combo, x.miss, x.finished_at
      from public.stage_runs x join public.stage_charts c on c.song = x.song and c.diff = x.diff and c.ver = x.ver
     where x.user_id = r.user_id and x.song = r.song and x.diff = r.diff and c.at = a.at and c.lane = a.lane and c.fin = a.fin
       and x.finished_at is not null and x.flag is null and x.void is null and x.score > 0
     order by x.score desc, x.finished_at limit 1;
  end loop;
end $$;
revoke all on function public.stage_void_run(uuid) from public, anon, authenticated;

commit;
