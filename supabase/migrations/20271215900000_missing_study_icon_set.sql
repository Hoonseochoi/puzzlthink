-- 퍼즐 크라임 EP.1 (missing_study): the detective icon set — clear, grade and ranking icons.
--
--   사건 (any finished run, replays count; kept for good)
--     pc-clear  수사 종결       finished EP.1 at all, whatever the ending (new)
--     pc-true   진실의 탐정      reached the TRUE END (from 20271215500000; only its display name changes)
--   탐정 등급 (the grade of the member's first finished run, the ranked one; kept for good, one per member)
--     pc-c 수습 탐정 · C   pc-b 탐정 · B   pc-a 베테랑 탐정 · A   (new)   pc-s 명탐정 · S (from 20271215500000)
--     A replay already knows the answers, so it never earns a grade icon (the same rule pc-s and the ranking use).
--   랭킹 (ms_ranking order: members' first finished run, score ↓, time ↑, show_in_hall; held while the place is)
--     pc-r1 / pc-r2 / pc-r3  1위 / 2위 / 3위,   pc-r10  4~10위
--     refresh_ms_tops() moves them like the 오픈 대전 top three (refresh_open_tops): revoked from whoever lost the
--     place, granted to whoever holds it. Runs every 5 minutes from icon_tick (pg_cron job icon-tick).
--
-- Grants go through ms_grant(): grant_icon's rules ("새 아이콘" popup, a newly earned icon is equipped), except that a
-- new 퍼즐 크라임 icon never replaces a better one of the set, and pc-clear / pc-c only replace a plain colour. When one
-- finish earns several, they are granted least prestigious first: clear → C/B → TRUE → A/S.
--
-- Changes:
--   CHECK constraints profile_icons_icon_check / stone_choices_stone_check: + pc-(clear|c|b|a|r1|r2|r3|r10)
--   ms_icon_rank(icon)              new, internal: the set's order
--   ms_grant(user, icon)            new, internal: grant_icon for this set (see above)
--   ms_grant_icons(user, episode)   new, internal: grants every clear/grade icon the member's runs qualify for
--   ms_runs_icons_trg()             redefined: calls ms_grant_icons; an error there never blocks finishing a run
--   ms_rank_rows(episode)           new, internal: (user_id, rn) in ms_ranking's order
--   refresh_ms_tops()               new, internal: moves pc-r1/r2/r3/r10; a member who lost one wears their best left
--   icon_tick()                     patched from its LIVE definition: + refresh_ms_tops() (guarded)
--   ms_result / ms_records          patched from their LIVE definitions: 'icons' lists every pc-* icon
-- No new table, no browser-called function (ms_records keeps its grants).
--
-- Order: after 20271215500000_missing_study_rewards.sql. Deploy the browser code first or together: older pages draw
-- the new ids as a plain stone. Idempotent. Backfills members whose finished runs already qualify. Rollback at the end.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271215900000_missing_study_icon_set.sql

begin;

-- ─── 1. icon id CHECK constraints ─────────────────────────────────────────────────────────────────────────────────
-- Extended from their LIVE definitions (ids added by any other migration are kept), only once.
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|pc-(clear|c|b|a|r1|r2|r3|r10)' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|pc-(clear|c|b|a|r1|r2|r3|r10))$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and connamespace = 'public'::regnamespace and pg_get_constraintdef(oid) like '%|pc-(clear|c|b|a|r1|r2|r3|r10))$%') <> 2 then
    raise exception 'icon id constraints were not extended';
  end if;
end $$;

-- ─── 2. granting ──────────────────────────────────────────────────────────────────────────────────────────────────
-- The set's order, least to most prestigious; null for any other icon.
create or replace function public.ms_icon_rank(p_icon text)
returns integer language sql immutable set search_path to 'public'
as $$
  select array_position(array['pc-clear', 'pc-c', 'pc-b', 'pc-true', 'pc-a', 'pc-s', 'pc-r10', 'pc-r3', 'pc-r2', 'pc-r1'], p_icon);
$$;
revoke all on function public.ms_icon_rank(text) from public, anon, authenticated;

-- ms_grant: grant_icon's rules (a revoked icon comes back as new, a newly earned one is equipped, never over the
-- developer icon), plus two for this set, so a new icon never makes the stone worse:
--   · over another 퍼즐 크라임 icon, only when it ranks higher (clear < C < B < TRUE < A < S < TOP 10 < 3 < 2 < 1);
--   · pc-clear and pc-c, the common ones (every finish earns one), only over a plain colour, no saved choice or a
--     lower icon of this set, like grant_badge: a C never takes the place of someone's crown.
-- True when the icon is new.
create or replace function public.ms_grant(p_user uuid, p_icon text)
returns boolean language plpgsql security definer set search_path to 'public'
as $$
declare v_new boolean; v_cur text;
begin
  if p_user is null or public.ms_icon_rank(p_icon) is null then return false; end if;
  v_cur := public.effective_stone(p_user);
  insert into public.profile_icons as i (user_id, icon) values (p_user, p_icon)
  on conflict (user_id, icon) do update set revoked_at = null, granted_at = now(), seen = false
   where i.revoked_at is not null
  returning true into v_new;
  if coalesce(v_new, false)
     and coalesce(v_cur, '') !~ '^dev-'
     and (p_icon not in ('pc-clear', 'pc-c') or v_cur is null or v_cur in ('black', 'white', 'red', 'blue') or public.ms_icon_rank(v_cur) is not null)
     and coalesce(public.ms_icon_rank(v_cur), 0) < public.ms_icon_rank(p_icon) then
    insert into public.stone_choices (user_id, stone) values (p_user, p_icon)
    on conflict (user_id) do update set stone = excluded.stone, updated_at = now();
  end if;
  return coalesce(v_new, false);
end $$;
revoke all on function public.ms_grant(uuid, text) from public, anon, authenticated;

-- ms_grant_icons: the clear and grade icons a member's runs qualify for. An icon already held is left alone, so
-- calling this after every finish only adds what is new. Least prestigious first.
create or replace function public.ms_grant_icons(p_user uuid, p_episode text default 'ep1')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_any boolean; v_true boolean; v_grade text;
begin
  if p_user is null or p_episode is distinct from 'ep1' then return; end if;
  select bool_or(true), bool_or(x.ending = 'true') into v_any, v_true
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

  perform public.ms_grant(p_user, 'pc-clear');
  if v_grade in ('C', 'B') then perform public.ms_grant(p_user, 'pc-' || lower(v_grade)); end if;
  if v_true then perform public.ms_grant(p_user, 'pc-true'); end if;
  if v_grade in ('A', 'S') then perform public.ms_grant(p_user, 'pc-' || lower(v_grade)); end if;
end $$;
revoke all on function public.ms_grant_icons(uuid, text) from public, anon, authenticated;

-- ─── 3. on finish ─────────────────────────────────────────────────────────────────────────────────────────────────
-- The trigger itself (ms_runs_icons, AFTER UPDATE OF finished_at when it goes non-null) is unchanged; it sees the
-- finished row, and the grade the BEFORE trigger stored on it.
create or replace function public.ms_runs_icons_trg()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.user_id is not null then
    begin
      perform public.ms_grant_icons(new.user_id, new.episode);
    exception when others then
      raise warning 'ms_grant_icons(%): %', new.id, sqlerrm; -- never block finishing the run
    end;
  end if;
  return null;
end $$;
revoke all on function public.ms_runs_icons_trg() from public, anon, authenticated;

-- ─── 4. the ranking places ────────────────────────────────────────────────────────────────────────────────────────
-- Exactly ms_ranking's order (keep the two in step): members' ranked run, show_in_hall, score ↓, time ↑, first finished.
create or replace function public.ms_rank_rows(p_episode text default 'ep1')
returns table (user_id uuid, rn integer)
language sql stable security definer set search_path to 'public'
as $$
  select r.user_id,
         row_number() over (order by r.score desc, r.active_ms + r.penalty_ms asc, r.finished_at asc)::int
    from public.ms_runs r join public.profiles p on p.id = r.user_id
   where r.episode = p_episode and r.ranked and coalesce(p.show_in_hall, true);
$$;
revoke all on function public.ms_rank_rows(text) from public, anon, authenticated;

-- Move the four icons to whoever holds each place now (one place icon per member: 4th–10th share pc-r10).
create or replace function public.refresh_ms_tops()
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_place integer; v_uid uuid; v_ten uuid[];
begin
  for v_place in 1..3 loop
    v_uid := null;
    select t.user_id into v_uid from public.ms_rank_rows('ep1') t where t.rn = v_place;
    update public.profile_icons set revoked_at = now()
     where icon = 'pc-r' || v_place and revoked_at is null and user_id is distinct from v_uid;
    if v_uid is not null then perform public.ms_grant(v_uid, 'pc-r' || v_place); end if;
  end loop;
  select coalesce(array_agg(t.user_id), '{}') into v_ten from public.ms_rank_rows('ep1') t where t.rn between 4 and 10;
  update public.profile_icons set revoked_at = now()
   where icon = 'pc-r10' and revoked_at is null and not (user_id = any (v_ten));
  foreach v_uid in array v_ten loop perform public.ms_grant(v_uid, 'pc-r10'); end loop;
  -- whoever wore a place they just lost now wears their best icon left in the set (not just the newest one)
  update public.stone_choices c set stone = b.icon, updated_at = now()
    from (select distinct on (i.user_id) i.user_id, i.icon from public.profile_icons i
           where i.revoked_at is null and public.ms_icon_rank(i.icon) is not null
           order by i.user_id, public.ms_icon_rank(i.icon) desc) b
   where c.user_id = b.user_id and c.stone ~ '^pc-r(1|2|3|10)$'
     and exists (select 1 from public.profile_icons x where x.user_id = c.user_id and x.icon = c.stone and x.revoked_at is not null);
end $$;
revoke all on function public.refresh_ms_tops() from public, anon, authenticated;

-- icon_tick: + refresh_ms_tops, patched into the LIVE definition (other sessions' additions are kept), only once.
-- Guarded so a failure here never stops the crowns and contest weeks of the same tick.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.icon_tick()'::regprocedure);
  if position('refresh_ms_tops' in d) > 0 then return; end if;
  if position('perform public.refresh_open_tops();' in d) = 0 then raise exception 'unexpected icon_tick: %', d; end if;
  d := replace(d, 'perform public.refresh_open_tops();', 'perform public.refresh_open_tops();' || E'\n'
    || '  begin perform public.refresh_ms_tops(); exception when others then raise warning ''refresh_ms_tops: %'', sqlerrm; end;');
  execute d;
  if position('refresh_ms_tops' in pg_get_functiondef('public.icon_tick()'::regprocedure)) = 0 then raise exception 'icon_tick was not patched'; end if;
end $$;
revoke all on function public.icon_tick() from public, anon, authenticated;

-- ─── 5. ms_result / ms_records list every 퍼즐 크라임 icon ───────────────────────────────────────────────────────
-- Patched into the LIVE definitions (the icons filter only), only once.
do $$
declare f text; d text;
begin
  foreach f in array array['public.ms_result(public.ms_runs)', 'public.ms_records(text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('i.icon like ''pc-%''' in d) > 0 then continue; end if;
    if position('i.icon in (''pc-true'', ''pc-s'')' in d) = 0 then raise exception 'unexpected %: %', f, d; end if;
    execute replace(d, 'i.icon in (''pc-true'', ''pc-s'')', 'i.icon like ''pc-%''');
  end loop;
end $$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;
revoke all on function public.ms_records(text) from public;
grant execute on function public.ms_records(text) to anon, authenticated;

-- ─── 6. backfill ──────────────────────────────────────────────────────────────────────────────────────────────────
-- Every member with a finished EP.1 run: the clear, grade and TRUE icons they already earned; then the places.
select public.ms_grant_icons(u.user_id, 'ep1')
  from (select distinct x.user_id from public.ms_runs x
         where x.user_id is not null and x.episode = 'ep1' and x.finished_at is not null and x.ending is not null) u;
select public.refresh_ms_tops();

commit;

notify pgrst, 'reload schema';

-- Rollback (icons already granted stay; drop them by hand if wanted):
--   in icon_tick, remove the refresh_ms_tops line (re-create it from pg_get_functiondef without it)
--   re-run section 6 "on finish" of 20271215500000_missing_study_rewards.sql (ms_runs_icons_trg)
--   drop function if exists public.refresh_ms_tops(); drop function if exists public.ms_rank_rows(text);
--   drop function if exists public.ms_grant_icons(uuid, text); drop function if exists public.ms_grant(uuid, text);
--   drop function if exists public.ms_icon_rank(text);
--   ms_result / ms_records: replace i.icon like 'pc-%' with i.icon in ('pc-true', 'pc-s') in their definitions
--   (the pc-(clear|…) CHECK alternatives can stay: they allow, never require)
