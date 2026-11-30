-- 퍼즐 크라임 EP.2 (퍼즐 저택): its own icon set, pm-*, in the mansion's look (keys, the clock, the chairman's
-- puzzles), granted the way EP.1's pc-* set is (20271215900000_missing_study_icon_set.sql).
--
--   사건 (any finished run, replays count; kept for good)
--     pm-clear   finished EP.2, any ending                 pm-true   reached the TRUE END (not a skipped run)
--   등급 (the grade of the member's first finished run, the ranked one; kept for good, one per member)
--     pm-c · pm-b · pm-a · pm-s                            (EP.2's grade rules: ms_grade, 20271216700000)
--   랭킹 (EP.2's own board: ms_rank_rows('ep2'); held while the place is, moved every 5 minutes by refresh_ms_tops)
--     pm-r1 · pm-r2 · pm-r3 · pm-r10 (4th–10th)
--   보너스 배지 (kept for good)
--     pm-star    opened the star box in a finished run      pm-ends   has seen every one of EP.2's endings
--     pm-map     every side line of the relationship map met in one finished run
--
-- One prestige order for both sets (ms_icon_rank): each EP.2 icon sits just above its EP.1 counterpart, the badges
-- low, so a new icon never replaces a better one of either set. The EP.1 icons keep their order among themselves,
-- so everything EP.1 grants or moves is decided exactly as before. pm-clear, pm-c and the badges pm-map / pm-ends are
-- "common" (like pc-clear / pc-c): equipped only over a plain colour, no choice, or a lower icon of the two sets.
--
-- Changes (each patched or rebuilt from its LIVE definition):
--   CHECK constraints profile_icons_icon_check / stone_choices_stone_check: + pm-(clear|true|c|b|a|s|r1|r2|r3|r10|star|ends|map)
--   ms_icon_rank(icon)              + the pm-* icons, interleaved
--   ms_grant(user, icon)            the common list + pm-clear, pm-c, pm-map, pm-ends
--   ms_grant_icons(user, episode)   ep1 exactly as before; ep2 grants pm-* (+ the three badges)
--   refresh_ms_tops()               moves the pc-r* places on EP.1's board (as before) and the pm-r* places on EP.2's
--   ms_result / ms_records          'icons' lists the episode's own set (pc-* for EP.1, pm-* for EP.2)
-- icon_tick already calls refresh_ms_tops (unchanged). No new table, no browser-called function.
--
-- Order: after 20271216900000_puzzle_crime_report_picks_skip.sql. Deploy the browser code first or together: older
-- pages draw a pm-* id as a plain stone. Idempotent. Backfills EP.2 runs already finished. Rollback at the end.

begin;

-- ─── 1. icon id CHECK constraints (from their LIVE definitions, only once) ──────────────────────────────────────────
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|pm-(clear|true|c|b|a|s|r1|r2|r3|r10|star|ends|map)' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|pm-(clear|true|c|b|a|s|r1|r2|r3|r10|star|ends|map))$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and connamespace = 'public'::regnamespace and pg_get_constraintdef(oid) like '%|pm-(clear|true|c|b|a|s|r1|r2|r3|r10|star|ends|map))$%') <> 2 then
    raise exception 'icon id constraints were not extended';
  end if;
end $$;

-- ─── 2. one prestige order for both sets ──────────────────────────────────────────────────────────────────────────
create or replace function public.ms_icon_rank(p_icon text)
returns integer language sql immutable set search_path to 'public'
as $$
  select array_position(array['pc-clear', 'pm-clear', 'pc-c', 'pm-c', 'pm-map', 'pm-ends', 'pc-b', 'pm-b', 'pm-star',
                               'pc-true', 'pm-true', 'pc-a', 'pm-a', 'pc-s', 'pm-s',
                               'pc-r10', 'pm-r10', 'pc-r3', 'pm-r3', 'pc-r2', 'pm-r2', 'pc-r1', 'pm-r1'], p_icon);
$$;
revoke all on function public.ms_icon_rank(text) from public, anon, authenticated;

-- ms_grant: the common icons, equipped only over a colour / no choice / a lower icon of the sets (patched, once)
do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_grant(uuid,text)'::regprocedure);
  if position('''pm-clear''' in d) > 0 then return; end if;
  if position('p_icon not in (''pc-clear'', ''pc-c'')' in d) = 0 then raise exception 'unexpected ms_grant: %', d; end if;
  execute replace(d, 'p_icon not in (''pc-clear'', ''pc-c'')', 'p_icon not in (''pc-clear'', ''pc-c'', ''pm-clear'', ''pm-c'', ''pm-map'', ''pm-ends'')');
end $$;
revoke all on function public.ms_grant(uuid, text) from public, anon, authenticated;

-- ─── 3. what a member's runs earn ─────────────────────────────────────────────────────────────────────────────────
-- EP.1: the live definition's logic, unchanged. EP.2: the same for its pm-* set, plus the three badges. An icon
-- already held is left alone (ms_grant), so calling this after every finish only adds what is new. Least prestigious
-- first.
create or replace function public.ms_grant_icons(p_user uuid, p_episode text default 'ep1')
returns void language plpgsql security definer set search_path to 'public'
as $$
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
end $$;
revoke all on function public.ms_grant_icons(uuid, text) from public, anon, authenticated;

-- ─── 4. the ranking places of both boards ─────────────────────────────────────────────────────────────────────────
-- EP.1's pc-r* exactly as before, then EP.2's pm-r* the same way on its own board.
create or replace function public.refresh_ms_tops()
returns void language plpgsql security definer set search_path to 'public'
as $$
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
end $$;
revoke all on function public.refresh_ms_tops() from public, anon, authenticated;

-- ─── 5. ms_result / ms_records: the episode's own set (patched, once) ─────────────────────────────────────────────
do $$
declare d text;
begin
  d := pg_get_functiondef('public.ms_result(public.ms_runs)'::regprocedure);
  if position('''pm-%''' in d) = 0 then
    if position('i.icon like ''pc-%''' in d) = 0 then raise exception 'unexpected ms_result: %', d; end if;
    execute replace(d, 'i.icon like ''pc-%''', 'i.icon like (case r.episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)');
  end if;
  d := pg_get_functiondef('public.ms_records(text)'::regprocedure);
  if position('''pm-%''' in d) = 0 then
    if position('i.icon like ''pc-%''' in d) = 0 then raise exception 'unexpected ms_records: %', d; end if;
    execute replace(d, 'i.icon like ''pc-%''', 'i.icon like (case p_episode when ''ep2'' then ''pm-%'' else ''pc-%'' end)');
  end if;
end $$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;
revoke all on function public.ms_records(text) from public;
grant execute on function public.ms_records(text) to anon, authenticated;

-- ─── 6. backfill: EP.2 runs already finished, then the places ─────────────────────────────────────────────────────
select public.ms_grant_icons(u.user_id, 'ep2')
  from (select distinct x.user_id from public.ms_runs x
         where x.user_id is not null and x.episode = 'ep2' and x.finished_at is not null and x.ending is not null) u;
select public.refresh_ms_tops();

commit;

notify pgrst, 'reload schema';

-- Rollback (pm-* icons already granted stay; drop them by hand if wanted):
--   re-run sections 2 and 4 of 20271215900000_missing_study_icon_set.sql (ms_icon_rank, refresh_ms_tops),
--   ms_grant_icons from 20271216900000_puzzle_crime_report_picks_skip.sql, and in ms_grant drop the pm-* entries of
--   the common list; ms_result / ms_records: replace the case expression with 'pc-%'.
--   (the pm-(…) CHECK alternatives can stay: they allow, never require)
