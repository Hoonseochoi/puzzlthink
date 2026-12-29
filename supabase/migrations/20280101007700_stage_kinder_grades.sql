-- PUZZLSTAGE: a GREAT now counts as a whole note for the accuracy, so grades are kinder (owner, 12/30). WORTH in
-- src/lib/stage/play.ts. The limits of the grades (S 95, A 88, B 78, C 60) and the score stay, so no ranking changes its order.
--   * The accuracy of every finished run is worked out again from its counts, also on the rankings.
--   * Runs that count give their member the grades and rewards they are worth now, in the order they were played. Nothing is
--     taken away, and the icon a member wears is left as it is.
--   * stage_my_rewards() also gives the member's best runs, so the page can put the new accuracy on the record in the browser.
--   * No live news: live2_stage() listens to scores only.
-- Running this twice changes nothing.
--
-- WHEN: right before the deploy. A run finished in the same second may keep the old accuracy; running this again mends it.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007700_stage_kinder_grades.sql
begin;
set local lock_timeout = '4s';

-- accuracyOf in src/lib/stage/play.ts, in 0.01 %
create or replace function public.stage_acc(p_perfect int, p_great int, p_good int, p_total int) returns int
language sql immutable set search_path = public as $$ select ((p_perfect + p_great) * 100 + p_good * 35) * 100 / p_total $$;
revoke all on function public.stage_acc(int, int, int, int) from public, anon, authenticated;

-- As before but for the accuracy.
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
  update public.stage_runs x set finished_at = at_, score = v.score, acc = public.stage_acc(v.perfect, v.great, v.good, c.total),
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
revoke all on function public.stage_finish(uuid, int[], jsonb, int[]) from public, anon, authenticated;
grant execute on function public.stage_finish(uuid, int[], jsonb, int[]) to authenticated;

create or replace function public.stage_my_rewards()
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'wins', coalesce((select jsonb_agg(jsonb_build_object('song', t.song, 'diff', t.diff, 'grade', t.grade)) from public.stage_top_grades t where t.user_id = auth.uid()), '[]'::jsonb),
    'bests', coalesce((select jsonb_agg(jsonb_build_object('song', b.song, 'diff', b.diff, 'score', b.score, 'acc', b.acc)) from public.stage_bests b
      join public.stage_charts c on c.song = b.song and c.diff = b.diff and c.ver = b.ver and c.live where b.user_id = auth.uid()), '[]'::jsonb),
    'rewards', coalesce((select jsonb_agg(l.reward order by l.earned_at, l.reward) from public.stage_reward_log l where l.user_id = auth.uid()
      and (l.reward not like 'icon:%' or exists (select 1 from public.profile_icons i where i.user_id = l.user_id and i.icon = substr(l.reward, 6) and i.revoked_at is null))), '[]'::jsonb));
$$;
revoke all on function public.stage_my_rewards() from public, anon;
grant execute on function public.stage_my_rewards() to authenticated;

-- The runs so far.
update public.stage_runs r set acc = public.stage_acc(r.perfect, r.great, r.good, c.total) from public.stage_charts c
 where c.song = r.song and c.diff = r.diff and c.ver = r.ver and r.finished_at is not null and r.perfect is not null
   and r.acc is distinct from public.stage_acc(r.perfect, r.great, r.good, c.total);
update public.stage_bests b set acc = r.acc from public.stage_runs r where r.id = b.run and b.acc <> r.acc;

do $$
declare r record; got text[];
begin
  create temp table worn on commit drop as select * from public.stone_choices;
  for r in select x.user_id, x.song, x.diff, x.acc, c.stones from public.stage_runs x join public.stage_charts c on c.song = x.song and c.diff = x.diff and c.ver = x.ver
            where x.finished_at is not null and x.flag is null and x.void is null and x.score > 0 order by x.finished_at, x.id loop
    got := public.stage_grant_rewards(r.user_id, r.song, r.diff, r.stones, public.stage_grade(r.acc));
    update public.stage_reward_log l set earned_at = clock_timestamp() where l.user_id = r.user_id and l.reward = any (got);   -- who was first stays in order
  end loop;
  update public.stone_choices s set stone = w.stone, updated_at = w.updated_at from worn w where w.user_id = s.user_id and s.stone is distinct from w.stone;
end $$;

do $$
begin
  if public.stage_acc(0, 200, 0, 200) <> 10000 or public.stage_acc(100, 50, 40, 200) <> 8200 then raise exception 'stage_kinder_grades: stage_acc'; end if;
  if exists (select 1 from public.stage_bests b join public.stage_runs r on r.id = b.run where b.acc <> r.acc) then raise exception 'stage_kinder_grades: bests'; end if;
  if exists (select 1 from public.stage_runs r join public.stage_top_grades t using (user_id, song, diff) where r.finished_at is not null and r.flag is null and r.void is null and r.score > 0
              and array_position(array['S', 'A', 'B', 'C', 'D'], t.grade) > array_position(array['S', 'A', 'B', 'C', 'D'], public.stage_grade(r.acc))) then raise exception 'stage_kinder_grades: grades'; end if;
  if has_function_privilege('anon', 'public.stage_my_rewards()', 'execute') or has_function_privilege('anon', 'public.stage_finish(uuid, int[], jsonb, int[])', 'execute') then raise exception 'stage_kinder_grades: anon'; end if;
end $$;

commit;
notify pgrst, 'reload schema';
