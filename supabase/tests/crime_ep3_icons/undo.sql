-- Undo of 20280101002300_puzzle_crime_ep3_icons.sql, by hand, in one transaction: psql -1 -v ON_ERROR_STOP=1
-- It DELETES every pg-* icon granted (the migration's own backfill grants them again from the runs). Whoever wears one goes
-- back to their best 퍼즐 크라임 icon left, or to no choice (their newest icon, or their own plain stone).
CREATE OR REPLACE FUNCTION public.ms_grant_icons(p_user uuid, p_episode text DEFAULT 'ep1'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_any boolean; v_true boolean; v_grade text; v_pre text; v_star boolean := false; v_ends boolean := false; v_map boolean := false;
  v_endings int; v_side int;
begin
  v_pre := case p_episode when 'ep1' then 'pc' when 'ep2' then 'pm' end;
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

  perform public.ms_grant(p_user, v_pre || '-clear');
  if v_grade in ('C', 'B') then perform public.ms_grant(p_user, v_pre || '-' || lower(v_grade)); end if;
  if v_map then perform public.ms_grant(p_user, 'pm-map'); end if;
  if v_ends then perform public.ms_grant(p_user, 'pm-ends'); end if;
  if v_star then perform public.ms_grant(p_user, 'pm-star'); end if;
  if v_true then perform public.ms_grant(p_user, v_pre || '-true'); end if;
  if v_grade in ('A', 'S') then perform public.ms_grant(p_user, v_pre || '-' || lower(v_grade)); end if;
end $function$;
CREATE OR REPLACE FUNCTION public.refresh_ms_tops()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_place integer; v_uid uuid; v_ten uuid[]; v_ep text; v_pre text;
begin
  foreach v_ep in array array['ep1', 'ep2'] loop
    v_pre := case v_ep when 'ep1' then 'pc' else 'pm' end;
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
   where c.user_id = b.user_id and c.stone ~ '^p[cm]-r(1|2|3|10)$'
     and exists (select 1 from public.profile_icons x where x.user_id = c.user_id and x.icon = c.stone and x.revoked_at is not null);
end $function$;
update public.stone_choices c set stone = b.icon, updated_at = now()
  from (select distinct on (i.user_id) i.user_id, i.icon from public.profile_icons i
         where i.revoked_at is null and i.icon not like 'pg-%' and public.ms_icon_rank(i.icon) is not null
         order by i.user_id, public.ms_icon_rank(i.icon) desc) b
 where c.user_id = b.user_id and c.stone like 'pg-%';
delete from public.stone_choices where stone like 'pg-%';
delete from public.profile_icons where icon like 'pg-%';
CREATE OR REPLACE FUNCTION public.ms_icon_rank(p_icon text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select array_position(array['pc-clear', 'pm-clear', 'pc-c', 'pm-c', 'pm-map', 'pm-ends', 'pc-b', 'pm-b', 'pm-star',
                               'pc-true', 'pm-true', 'pc-a', 'pm-a', 'pc-s', 'pm-s',
                               'pc-r10', 'pm-r10', 'pc-r3', 'pm-r3', 'pc-r2', 'pm-r2', 'pc-r1', 'pm-r1'], p_icon);
$function$;
do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_grant(uuid, text)'::regprocedure);
  if position('(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'')' in d) = 0 then
    if position('(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'', ''pg-clear'', ''pg-c'', ''pg-lock'', ''pg-ends'')' in d) = 0 then raise exception 'unexpected ms_grant(uuid, text): %', d; end if;
    execute replace(d, '(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'', ''pg-clear'', ''pg-c'', ''pg-lock'', ''pg-ends'')', '(''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'')');
  end if;
  d := pg_get_functiondef('public.ms_result(public.ms_runs)'::regprocedure);
  if position('(case r.episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)' in d) = 0 then
    if position('(case r.episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)' in d) = 0 then raise exception 'unexpected ms_result(public.ms_runs): %', d; end if;
    execute replace(d, '(case r.episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)', '(case r.episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)');
  end if;
  d := pg_get_functiondef('public.ms_records(text)'::regprocedure);
  if position('(case p_episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)' in d) = 0 then
    if position('(case p_episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)' in d) = 0 then raise exception 'unexpected ms_records(text): %', d; end if;
    execute replace(d, '(case p_episode when ''ep2'' then ''pm-%'' when ''ep3'' then ''pg-%'' else ''pc-%'' end)', '(case p_episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)');
  end if;
end $$;
do $do$
declare c record; n int := 0;
begin
  for c in select conrelid, conname, pg_get_constraintdef(oid) as def from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') order by conname loop
    n := n + 1;
    if (position('|pg-(' in c.def) > 0) = false then continue; end if;
    execute format('alter table %s drop constraint %I, add constraint %I %s', c.conrelid::regclass, c.conname, c.conname, replace(c.def, '|pg-(clear|true|c|b|a|s|r1|r2|r3|r10|lock|full|ends)', ''));
  end loop;
  if n <> 2 then raise exception 'expected the two icon checks, found %', n; end if;
end $do$;
revoke all on function public.ms_icon_rank(text) from public, anon, authenticated;
revoke all on function public.ms_grant(uuid, text) from public, anon, authenticated;
revoke all on function public.ms_grant_icons(uuid, text) from public, anon, authenticated;
revoke all on function public.refresh_ms_tops() from public, anon, authenticated;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;
revoke all on function public.ms_records(text) from public;
grant execute on function public.ms_records(text) to anon, authenticated;

notify pgrst, 'reload schema';
