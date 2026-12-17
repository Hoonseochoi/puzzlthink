-- 퍼즐의 탑 rewards. Apply after 20271227100500_puzzle_tower.sql, and after the frontend that knows the tw-* ids is
-- deployed (older pages show an unknown icon id as a plain stone).
--
--   tw-10 … tw-100   one profile icon per 10 floors cleared (src/components/puzzleTower/TowerIcons.tsx). Badges: kept for
--                    good, and grant_badge() switches one on only over a plain colour or a lower badge; with no saved
--                    choice effective_stone() shows the best owned icon. badge_rank: 55 + 1.5 × floor (tw-10 70 … tw-100
--                    205, the highest badge).
--   borders          one tier per 5 floors (5F → 1 … 100F → 20), drawn around the avatar wherever it shows
--                    (src/components/puzzleTower/TowerBorder.tsx). Nothing is stored: the tier is the highest cleared
--                    floor / 5, read by tower_border_names() once per page. A player can switch theirs off
--                    (tower_set_border).
--
-- Changes to existing objects, patched from their LIVE definitions (each raises if the text it expects is missing):
--   CHECK profile_icons_icon_check / stone_choices_stone_check   + tw-(10|20|…|100)
--   badge_rank()                                                  + tw-*
-- Replaced: tower_reward() (a stub in 20271227100300). New: tower_border_names(), tower_set_border().
-- One transaction, idempotent. Rollback at the end.
begin;

do $$
declare
  c record;
  def text;
  ids constant text := 'tw-(10|20|30|40|50|60|70|80|90|100)';
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('^tw-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon ~ ''^tw-(10|20|30|40|50|60|70|80|90|100)$'' then 55 + (substr(p_icon, 4)::int * 3) / 2' || chr(10) ||
      '    else null end;');
    execute def;
  end if;

  -- Self-check.
  if public.badge_rank('tw-10') <> 70 or public.badge_rank('tw-100') <> 205 or public.badge_rank('tw-15') is not null then
    raise exception 'puzzle_tower_rewards: badge_rank';
  end if;
end $$;

-- A cleared floor's reward: the icon at every 10th floor (returned so the page can celebrate it).
create or replace function public.tower_reward(p_user uuid, p_floor int) returns text
language plpgsql security definer set search_path = public as $$
declare icon text;
begin
  if p_floor % 10 <> 0 or p_floor < 10 or p_floor > 100 then return null; end if;
  icon := 'tw-' || p_floor;
  begin
    perform public.grant_badge(p_user, icon);
  exception when others then return null; -- never in the way of the clear
  end;
  return icon;
end $$;
revoke all on function public.tower_reward(uuid, int) from public, anon, authenticated;

-- Nicknames with a border, for every avatar on the page (fetched once per page load, like supporter_names).
create or replace function public.tower_border_names()
returns table (nickname text, tier int)
language sql stable security definer set search_path = public as $$
  select btrim(pr.nickname), (least(x.best, 100) / 5)::int
    from public.tower_progress x join public.profiles pr on pr.id = x.user_id
   where x.best >= 5 and not x.border_off and nullif(btrim(pr.nickname), '') is not null
   order by x.best desc, x.reached_at
   limit 5000
$$;

create or replace function public.tower_set_border(p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  update public.tower_progress set border_off = not coalesce(p_on, true) where user_id = auth.uid();
  return found;
end $$;

revoke all on function public.tower_border_names(), public.tower_set_border(boolean) from public, anon;
grant execute on function public.tower_border_names() to anon, authenticated;
grant execute on function public.tower_set_border(boolean) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback (deletes the tw-* icons people earned; check first):
--   begin;
--   create or replace function public.tower_reward(p_user uuid, p_floor int) returns text language plpgsql security definer
--     set search_path = public as $f$ begin return null; end $f$;
--   drop function if exists public.tower_border_names(); drop function if exists public.tower_set_border(boolean);
--   delete from public.stone_choices where stone like 'tw-%'; -- back to the best owned icon (effective_stone)
--   delete from public.profile_icons where icon like 'tw-%';
--   -- badge_rank: re-create it without the "tw-" line; CHECKs: replace '|tw-(10|20|30|40|50|60|70|80|90|100)' with ''.
--   commit;
