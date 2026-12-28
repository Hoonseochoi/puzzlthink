-- PUZZLSTAGE clear icons (st-*): the icon ids, their rank, and the one function that gives them.
-- Drawn in src/components/puzzleStage/StageIcons.tsx; the rules are the 'icon' rows of src/lib/stage/rewards.ts and
-- scripts/stage/check.ts compares them with stage_icon_rules below.
--
--  * stage_grant_icons(player, song, diff, stones, grade) gives every icon one finished run earns and returns the new ones.
--    It trusts its arguments, so only the ranking's own security definer function may call it, after it has verified the
--    run, with the stones and the grade the SERVER worked out (never the ones a browser sent). No player can call it.
--  * grant_badge() puts the icon on only over a plain colour or a lower badge; seen = false opens the 새 아이콘 popup.
--  * The icon CHECKs are extended from their definitions at apply time, so ids from other migrations are kept whichever
--    file runs first. Running this twice changes nothing.
--  * A new album: a new migration with the same steps for its st-<album id> and one more stage_icon_rules row.
--
-- Deploy the frontend BEFORE applying this file: older pages draw an unknown icon as a plain stone.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101005000_stage_icons.sql
begin;

do $$
declare r record; def text; c text;
  ids constant text := 'st-(debut|5b|5a|5s|orange-summer|velocity-of-hammer|our-galaxy)';
begin
  for r in select x.conrelid::regclass as tbl, x.conname, pg_get_constraintdef(x.oid) as def from pg_constraint x
            where x.conname in ('profile_icons_icon_check', 'stone_choices_stone_check') and x.connamespace = 'public'::regnamespace
  loop
    if position('|' || ids in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'stage_icons: unexpected % definition: %', r.conname, r.def; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, replace(r.def, ')$''::text', '|' || ids || ')$''::text'));
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if (select bool_and(i ~ re) and not 'st-5' ~ re and not 'st-debut2' ~ re and 'dev-founder' ~ re
          from (select substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') as re) q,
               unnest(array['st-debut', 'st-5b', 'st-5a', 'st-5s', 'st-orange-summer', 'st-velocity-of-hammer', 'st-our-galaxy']) i
         group by re) is not true then
      raise exception 'stage_icons: % does not take the icons', c;
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('st-5s' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'stage_icons: unexpected badge_rank: %', def; end if;
    execute replace(def, '    else null end;',
      '    when p_icon = ''st-5s'' then 145' || chr(10) ||
      '    when p_icon = ''st-5a'' then 96' || chr(10) ||
      '    when p_icon = ''st-5b'' then 75' || chr(10) ||
      '    when p_icon in (''st-orange-summer'', ''st-velocity-of-hammer'', ''st-our-galaxy'') then 73' || chr(10) ||
      '    when p_icon = ''st-debut'' then 52' || chr(10) ||
      '    else null end;');
  end if;
end $$;

-- What each icon asks for: a chart of at least this many stones, or this album's 어려움; and at least this grade.
create table if not exists public.stage_icon_rules (
  icon text primary key,
  stones integer check (stones between 1 and 5),
  song text,
  grade text not null check (grade in ('S', 'A', 'B', 'C')),
  check ((stones is null) <> (song is null))
);
alter table public.stage_icon_rules enable row level security;
revoke all on table public.stage_icon_rules from public, anon, authenticated;
insert into public.stage_icon_rules (icon, stones, song, grade) values
  ('st-debut', 2, null, 'B'),
  ('st-5b', 5, null, 'B'),
  ('st-5a', 5, null, 'A'),
  ('st-5s', 5, null, 'S'),
  ('st-orange-summer', null, 'orange-summer', 'A'),
  ('st-velocity-of-hammer', null, 'velocity-of-hammer', 'A'),
  ('st-our-galaxy', null, 'our-galaxy', 'A')
on conflict (icon) do update set stones = excluded.stones, song = excluded.song, grade = excluded.grade;

create or replace function public.stage_grant_icons(p_user uuid, p_song text, p_diff text, p_rating integer, p_grade text)
returns text[]
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b text; got text[] := '{}'; place constant integer := array_position(array['S', 'A', 'B', 'C'], p_grade);
begin
  if p_user is null or place is null then return got; end if;   -- D gives nothing
  for b in
    select r.icon from public.stage_icon_rules r
     where place <= array_position(array['S', 'A', 'B', 'C'], r.grade)
       and case when r.song is null then p_rating >= r.stones else p_song = r.song and p_diff = 'hard' end
     order by public.badge_rank(r.icon)
  loop
    begin
      if public.grant_badge(p_user, b) then got := got || b; end if;
    exception when others then raise warning 'stage icon %: %', b, sqlerrm;   -- an icon never stops a result
    end;
  end loop;
  return got;
end $$;
revoke all on function public.stage_grant_icons(uuid, text, text, integer, text) from public, anon, authenticated;

-- Checks (each raises if a step did not land).
do $$
declare who text;
begin
  if public.badge_rank('st-5s') <> 145 or public.badge_rank('st-our-galaxy') <> 73 or public.badge_rank('st-x') is not null then raise exception 'stage_icons: badge_rank'; end if;
  if exists (select 1 from public.stage_icon_rules where public.badge_rank(icon) is null) then raise exception 'stage_icons: a rule without a rank'; end if;
  foreach who in array array['anon', 'authenticated'] loop
    if has_function_privilege(who, 'public.stage_grant_icons(uuid, text, text, integer, text)', 'execute') then raise exception 'stage_icons: % can call stage_grant_icons', who; end if;
    if has_table_privilege(who, 'public.stage_icon_rules', 'select, insert, update, delete') then raise exception 'stage_icons: % can reach stage_icon_rules', who; end if;
  end loop;
end $$;

commit;

notify pgrst, 'reload schema';
