-- 3개의 문: 「지옥의 네잎클로버」 (td-curse), the icon for bad luck. "악운도 운이에요!"
--
-- Earned by td_curse_streak() ranked runs in a row that meet the 헬 바둑알 behind the very first door (rooms = 0,
-- end 'hell'). Counting back from the newest ranked run of the player:
--   * rooms = 0 and end 'hell'  counts;
--   * rooms = 0 and end 'left'  is skipped (neither counts nor breaks: leaving at the first door proves nothing);
--   * any run with rooms > 0    breaks the streak (however it ended).
-- Unranked runs (signed out, or past the daily cap) are not looked at. Odds: (1/3)^td_curse_streak() = 1 in 243 at 5.
-- The page reads the streak length from td_pick ('curseNeed'), so changing td_curse_streak() changes the rule and the
-- result screen; the icon texts take it from TD_CURSE_STREAK in src/lib/threeDoors.ts (change both together).
--
-- 1. td_curse_streak(), td_curse_count(user): the rule above.
-- 2. td_pick (re-created from 20271228110000_three_doors.sql): a ranked run that ends in room 1 returns the streak
--    ('curse', 'curseNeed', 'curseHave') and at the full streak grants td-curse. 'badge' is now only set when the icon
--    is new to the player (it was set every time a run passed room 5 / 10 / 15 / 20, so the "획득!" toast repeated).
-- 3. Shared lists, patched from the live definitions (order-independent, running twice changes nothing):
--    profile_icons_icon_check / stone_choices_stone_check (td-(5|10|15|20) → td-(5|10|15|20|curse)) and badge_rank()
--    (td-curse 86: between td-10 78 and td-15 96, as 1 in 243 lies between 1 in 58 and 1 in 438).
--
-- Trial: scripts/three-doors/trial-curse.sql (begin … rollback, in ms_test, after the three_doors file).

-- ------------------------------------------------------------------ 1. the rule
create or replace function public.td_curse_streak() returns int language sql immutable as $$ select 5 $$;

-- The player's current streak of first-door 헬 endings (0 … td_curse_streak()).
create or replace function public.td_curse_count(p_user uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  with recent as (
    select rooms, row_number() over (order by started_at desc) as i
      from (select rooms, started_at from public.td_runs
             where user_id = p_user and ranked and finished_at is not null
               and not (end_reason = 'left' and rooms = 0)
             order by started_at desc
             limit public.td_curse_streak()) t
  )
  select count(*)::int from recent where i < coalesce((select min(i) from recent where rooms > 0), 2147483647)
$$;
revoke all on function public.td_curse_count(uuid) from public, anon, authenticated;

-- ------------------------------------------------------------------ 2. td_pick
create or replace function public.td_pick(p_run uuid, p_door int, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.td_runs; hell int; since int; pass boolean; badge text; v_icon text; had boolean;
        curse jsonb := '{}'::jsonb; streak int;
begin
  r := public.td_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  if r.finished_at is not null then return public.td_view(r) || jsonb_build_object('error', 'over'); end if;
  if p_door is null or p_door not in (0, 1, 2) then return jsonb_build_object('error', 'door'); end if;
  since := (extract(epoch from clock_timestamp() - r.last_at) * 1000)::int;
  if since < public.td_gap_ms() then
    return jsonb_build_object('error', 'too_fast', 'wait', public.td_gap_ms() - since);
  end if;
  hell := floor(random() * 3)::int;
  pass := p_door <> hell;
  update public.td_runs
     set picks = case when jsonb_array_length(picks) < 2000
                      then picks || jsonb_build_array(jsonb_build_array(p_door, hell, (extract(epoch from clock_timestamp() - started_at) * 1000)::bigint))
                      else picks end,
         rooms = rooms + case when pass then 1 else 0 end,
         reached_at = case when pass then clock_timestamp() else reached_at end,
         last_at = clock_timestamp()
   where id = r.id returning * into r;
  if not pass then r := public.td_end(r, 'hell'); end if;
  -- the icon this pick earns, on a ranked run: a lucky one at room 5 / 10 / 15 / 20, or 지옥의 네잎클로버 at the full
  -- streak of first-door endings (never blocks the pick)
  if r.ranked and r.user_id is not null then
    begin
      if pass and r.rooms in (5, 10, 15, 20) then
        v_icon := 'td-' || r.rooms;
      elsif not pass and r.rooms = 0 then
        streak := public.td_curse_count(r.user_id);
        if streak >= public.td_curse_streak() then v_icon := 'td-curse'; end if;
        curse := jsonb_build_object('curse', streak, 'curseNeed', public.td_curse_streak(),
          'curseHave', exists (select 1 from public.profile_icons pi where pi.user_id = r.user_id and pi.icon = 'td-curse' and pi.revoked_at is null));
      end if;
      if v_icon is not null then
        had := exists (select 1 from public.profile_icons pi where pi.user_id = r.user_id and pi.icon = v_icon and pi.revoked_at is null);
        perform public.grant_badge(r.user_id, v_icon);
        if not had then badge := v_icon; end if;
      end if;
    exception when others then badge := null;
    end;
  end if;
  return public.td_view(r) || jsonb_build_object('pass', pass, 'door', p_door, 'hell', hell, 'badge', badge) || curse;
end $$;

-- ------------------------------------------------------------------ 3. shared lists
do $$
declare
  c record;
  def text;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('td-(5|10|15|20|curse)' in def) = 0 then
      if position('td-(5|10|15|20)' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, 'td-(5|10|15|20)', 'td-(5|10|15|20|curse)');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('td-curse' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''td-curse'' then 86' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

notify pgrst, 'reload schema';

-- Rollback: re-run td_pick from 20271228110000_three_doors.sql, drop td_curse_count / td_curse_streak, delete
-- stone_choices / profile_icons rows with 'td-curse', re-create badge_rank without its td-curse line and replace
-- 'td-(5|10|15|20|curse)' with 'td-(5|10|15|20)' in both CHECKs (same DO block).
