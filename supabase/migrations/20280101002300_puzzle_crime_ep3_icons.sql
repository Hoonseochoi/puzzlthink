-- 퍼즐 크라임 EP.3 「퍼즐대회 살인사건」: its own profile icons (pg-*), beside EP.1's pc-* and EP.2's pm-*.
-- Extends 20271217000000_puzzle_crime_ep2_icons.sql; every step can be run again.
--   pg-clear  finished, any ending, any run · pg-true  a TRUE END (not a skipped run)
--   pg-c / b / a / s  the grade of the ranked (first) run (ms_grade decides; whatever it can give works here)
--   pg-r1 / r2 / r3 / r10  the place on EP.3's board, only while it is held (refresh_ms_tops, every 5 minutes)
--   pg-lock  the four-stage puzzle lock without a hint, in one run · pg-full  every lock solved in one run
--   pg-ends  every ending seen
-- Apply by hand in one transaction: psql -1 -v ON_ERROR_STOP=1. The browser code goes out first or together: an older page
-- draws an unknown icon as a plain stone. Undo: supabase/tests/crime_ep3_icons/undo.sql

-- ─── 0. only on top of the functions this was written against ─────────────────────────────────────────────────────
do $$
declare f record; d text;
begin
  for f in select * from (values ('ms_icon_rank(text)', 'f0859c432b54ec1151a8eab9690effd4'), ('ms_grant_icons(uuid, text)', '7534bea545b5d68dd8447367aeeb677c'),
                                 ('refresh_ms_tops()', '4eef4576375d9bcbabdd0f5774507037')) v(sig, was) loop
    d := pg_get_functiondef(('public.' || f.sig)::regprocedure);
    if position('pg-' in d) = 0 and position('''pg''' in d) = 0 and md5(d) <> f.was then raise exception 'public.% has changed since this was written: %', f.sig, d; end if;
  end loop;
end $$;

-- ─── 1. the icon ids both tables allow ────────────────────────────────────────────────────────────────────────────
do $do$
declare c record; n int := 0;
begin
  for c in select conrelid, conname, pg_get_constraintdef(oid) as def from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') order by conname loop
    n := n + 1;
    if (position('|pg-(' in c.def) > 0) = true then continue; end if;
    if position(')$''::text' in c.def) = 0 then raise exception 'unexpected %: %', c.conname, c.def; end if;
    execute format('alter table %s drop constraint %I, add constraint %I %s', c.conrelid::regclass, c.conname, c.conname, regexp_replace(c.def, '\)\$''::text', '|pg-(clear|true|c|b|a|s|r1|r2|r3|r10|lock|full|ends))$''::text'));
  end loop;
  if n <> 2 then raise exception 'expected the two icon checks, found %', n; end if;
end $do$;

-- ─── 2. the order of the sets: each step of EP.3 right above the same step of EP.2 ────────────────────────────────
CREATE OR REPLACE FUNCTION public.ms_icon_rank(p_icon text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select array_position(array[
    'pc-clear', 'pm-clear', 'pg-clear', 'pc-c', 'pm-c', 'pg-c', 'pm-map', 'pm-ends', 'pg-lock', 'pg-ends',
    'pc-b', 'pm-b', 'pg-b', 'pm-star', 'pg-full', 'pc-true', 'pm-true', 'pg-true', 'pc-a', 'pm-a', 'pg-a', 'pc-s', 'pm-s', 'pg-s',
    'pc-r10', 'pm-r10', 'pg-r10', 'pc-r3', 'pm-r3', 'pg-r3', 'pc-r2', 'pm-r2', 'pg-r2', 'pc-r1', 'pm-r1', 'pg-r1'], p_icon);
$function$;

-- ─── 3. who gets what ─────────────────────────────────────────────────────────────────────────────────────────────
-- EP.1 and EP.2 as before; EP.3 the same steps with three badges of its own.
CREATE OR REPLACE FUNCTION public.ms_grant_icons(p_user uuid, p_episode text DEFAULT 'ep1'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_any boolean; v_true boolean; v_grade text; v_pre text; v_star boolean := false; v_ends boolean := false; v_map boolean := false;
  v_lock boolean := false; v_full boolean := false; v_four constant text[] := array['a1-lock1', 'a1-lock2', 'a1-lock3', 'a1-lock4'];
  v_endings int; v_side int;
begin
  v_pre := case p_episode when 'ep1' then 'pc' when 'ep2' then 'pm' when 'ep3' then 'pg' end;
  if p_user is null or v_pre is null then return; end if;
  select bool_or(true), bool_or(x.ending = 'true' and not x.skipped) into v_any, v_true
    from public.ms_runs x
   where x.user_id = p_user and x.episode = p_episode and x.finished_at is not null and x.ending is not null;
  if not coalesce(v_any, false) then return; end if;
  -- the grade of the ranked (first) run; the best one should there ever be more than one
  select g into v_grade
    from (select coalesce(x.grade, public.ms_grade(x) ->> 'grade') as g
            from public.ms_runs x
           where x.user_id = p_user and x.episode = p_episode and x.ranked and x.finished_at is not null) s
   where g in ('S', 'A', 'B', 'C')
   order by position(g in 'SABC') limit 1;

  if p_episode = 'ep2' then
    -- the star box opened in a finished run
    select exists (select 1 from public.ms_runs x where x.user_id = p_user and x.episode = 'ep2' and x.finished_at is not null
                    and 'starbox' = any (x.solved)) into v_star;
    -- every ending seen (finished, not skipped runs)
    select count(*) into v_endings from public.ms_episodes e, jsonb_object_keys(e.endings) k where e.id = 'ep2';
    select v_endings > 0 and count(distinct x.ending) >= v_endings into v_ends
      from public.ms_runs x where x.user_id = p_user and x.episode = 'ep2' and x.finished_at is not null and x.ending is not null and not x.skipped;
    -- every side line of the relationship map met in one finished run
    select count(*) into v_side from public.ms_episodes e, jsonb_array_elements(coalesce(e.links, '[]'::jsonb)) k
     where e.id = 'ep2' and coalesce((k ->> 'side')::boolean, false);
    select v_side > 0 and exists (select 1 from public.ms_runs x where x.user_id = p_user and x.episode = 'ep2' and x.finished_at is not null
              and (select count(*) from jsonb_array_elements(public.ms_links(x)) l where coalesce((l ->> 'side')::boolean, false)) >= v_side)
      into v_map;
  end if;

  if p_episode = 'ep3' then
    -- the four stages of the puzzle lock solved in one finished run: no hint on any of them, none handed over (parts)
    select exists (select 1 from public.ms_runs x where x.user_id = p_user and x.episode = 'ep3' and x.finished_at is not null and not x.skipped
                    and v_four <@ x.solved and not (v_four && x.parts)
                    and not exists (select 1 from unnest(v_four) l where coalesce(x.hints -> l, '0'::jsonb) <> '0'::jsonb)) into v_lock;
    -- every lock of the episode solved in one finished run, none handed over ('report' is the ending itself, never in solved)
    select exists (select 1 from public.ms_locks l where l.episode = 'ep3' and l.id <> 'report')
       and exists (select 1 from public.ms_runs x where x.user_id = p_user and x.episode = 'ep3' and x.finished_at is not null and not x.skipped
                    and cardinality(x.parts) = 0
                    and not exists (select 1 from public.ms_locks l where l.episode = 'ep3' and l.id <> 'report' and not l.id = any (x.solved))) into v_full;
    -- every ending seen (finished, not skipped runs)
    select count(*) into v_endings from public.ms_episodes e, jsonb_object_keys(e.endings) k where e.id = 'ep3';
    select v_endings > 0 and count(distinct x.ending) >= v_endings into v_ends
      from public.ms_runs x where x.user_id = p_user and x.episode = 'ep3' and x.finished_at is not null and x.ending is not null and not x.skipped;
  end if;

  perform public.ms_grant(p_user, v_pre || '-clear');
  if v_grade in ('C', 'B') then perform public.ms_grant(p_user, v_pre || '-' || lower(v_grade)); end if;
  if v_map then perform public.ms_grant(p_user, 'pm-map'); end if;
  if v_lock then perform public.ms_grant(p_user, 'pg-lock'); end if;
  if v_ends then perform public.ms_grant(p_user, v_pre || '-ends'); end if;
  if v_star then perform public.ms_grant(p_user, 'pm-star'); end if;
  if v_full then perform public.ms_grant(p_user, 'pg-full'); end if;
  if v_true then perform public.ms_grant(p_user, v_pre || '-true'); end if;
  if v_grade in ('A', 'S') then perform public.ms_grant(p_user, v_pre || '-' || lower(v_grade)); end if;
end $function$;

-- ─── 4. the ranking places of the three boards ────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.refresh_ms_tops()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_place integer; v_uid uuid; v_ten uuid[]; v_ep text; v_pre text;
begin
  foreach v_ep in array array['ep1', 'ep2', 'ep3'] loop
    v_pre := case v_ep when 'ep1' then 'pc' when 'ep2' then 'pm' else 'pg' end;
    for v_place in 1..3 loop
      v_uid := null;
      select t.user_id into v_uid from public.ms_rank_rows(v_ep) t where t.rn = v_place;
      update public.profile_icons set revoked_at = now()
       where icon = v_pre || '-r' || v_place and revoked_at is null and user_id is distinct from v_uid;
      if v_uid is not null then perform public.ms_grant(v_uid, v_pre || '-r' || v_place); end if;
    end loop;
    select coalesce(array_agg(t.user_id), '{}') into v_ten from public.ms_rank_rows(v_ep) t where t.rn between 4 and 10;
    update public.profile_icons set revoked_at = now()
     where icon = v_pre || '-r10' and revoked_at is null and not (user_id = any (v_ten));
    foreach v_uid in array v_ten loop perform public.ms_grant(v_uid, v_pre || '-r10'); end loop;
  end loop;
  -- whoever wore a place they just lost now wears their best icon left in the sets (not just the newest one)
  update public.stone_choices c set stone = b.icon, updated_at = now()
    from (select distinct on (i.user_id) i.user_id, i.icon from public.profile_icons i
           where i.revoked_at is null and public.ms_icon_rank(i.icon) is not null
           order by i.user_id, public.ms_icon_rank(i.icon) desc) b
   where c.user_id = b.user_id and c.stone ~ '^p[cmg]-r(1|2|3|10)$'
     and exists (select 1 from public.profile_icons x where x.user_id = c.user_id and x.icon = c.stone and x.revoked_at is not null);
end $function$;

-- ─── 5. ms_grant: EP.3's common icons only take the place of a plain stone or of these sets; ms_result / ms_records: the episode's own set ──
do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_grant(uuid, text)'::regprocedure);
  if position('(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'', ''pg-clear'', ''pg-c'', ''pg-lock'', ''pg-ends'')' in d) = 0 then
    if position('(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'')' in d) = 0 then raise exception 'unexpected ms_grant(uuid, text): %', d; end if;
    execute replace(d, '(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'')', '(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'', ''pg-clear'', ''pg-c'', ''pg-lock'', ''pg-ends'')');
  end if;
  d := pg_get_functiondef('public.ms_result(public.ms_runs)'::regprocedure);
  if position('(case r.episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)' in d) = 0 then
    if position('(case r.episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)' in d) = 0 then raise exception 'unexpected ms_result(public.ms_runs): %', d; end if;
    execute replace(d, '(case r.episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)', '(case r.episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)');
  end if;
  d := pg_get_functiondef('public.ms_records(text)'::regprocedure);
  if position('(case p_episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)' in d) = 0 then
    if position('(case p_episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)' in d) = 0 then raise exception 'unexpected ms_records(text): %', d; end if;
    execute replace(d, '(case p_episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)', '(case p_episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)');
  end if;
end $$;

revoke all on function public.ms_icon_rank(text) from public, anon, authenticated;
revoke all on function public.ms_grant(uuid, text) from public, anon, authenticated;
revoke all on function public.ms_grant_icons(uuid, text) from public, anon, authenticated;
revoke all on function public.refresh_ms_tops() from public, anon, authenticated;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;
revoke all on function public.ms_records(text) from public;
grant execute on function public.ms_records(text) to anon, authenticated;

-- ─── 6. EP.3 runs already finished, then the places ───────────────────────────────────────────────────────────────
select public.ms_grant_icons(u.user_id, 'ep3')
  from (select distinct x.user_id from public.ms_runs x
         where x.user_id is not null and x.episode = 'ep3' and x.finished_at is not null and x.ending is not null) u;
select public.refresh_ms_tops();

notify pgrst, 'reload schema';
