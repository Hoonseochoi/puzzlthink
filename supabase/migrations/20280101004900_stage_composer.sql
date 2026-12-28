-- 「작곡가」 / "Composer" (stage-composer): the profile icon for a member whose own song plays in PUZZLSTAGE.
-- Drawn in src/components/puzzleStage/ComposerIcon.tsx. Nobody earns it by playing: the operator gives it to one account
-- at a time with scripts/stage/composer.sh, after the song is in the game.
--
--  * The icon id CHECKs are extended from their definitions at apply time, so ids added by any other migration (the
--    PUZZLSTAGE clear icons are made separately) are kept whichever file runs first. Running this twice changes nothing.
--  * grant_composer() goes through grant_icon(): the icon is put on at once (never over dev-*), and seen = false opens
--    the 새 아이콘 popup on the member's next visit.
--
-- Deploy the frontend BEFORE applying this file: older pages do not know stage-composer (they draw a plain stone).
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101004900_stage_composer.sql
begin;

do $$
declare r record; c text;
begin
  for r in select x.conrelid::regclass as tbl, x.conname, pg_get_constraintdef(x.oid) as def from pg_constraint x
            where x.conname in ('profile_icons_icon_check', 'stone_choices_stone_check') and x.connamespace = 'public'::regnamespace
  loop
    if position('|stage-composer' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'stage_composer: unexpected % definition: %', r.conname, r.def; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, replace(r.def, ')$''::text', '|stage-composer)$''::text'));
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if (select 'stage-composer' ~ re and 'dev-founder' ~ re and not 'stage-composer2' ~ re from
         (select substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') as re) q) is not true then
      raise exception 'stage_composer: % does not take the icon', c;
    end if;
  end loop;
end $$;

-- Operator only (run as postgres): give the icon to the player with this nickname. False when they already have it.
create or replace function public.grant_composer(p_nickname text)
returns boolean
language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid; n integer;
begin
  select count(*) into n from public.profiles where nickname = btrim(p_nickname);
  if n = 0 then raise exception 'no player with nickname %', p_nickname; end if;
  if n > 1 then raise exception 'more than one player with nickname %', p_nickname; end if;
  select id into uid from public.profiles where nickname = btrim(p_nickname);
  return public.grant_icon(uid, 'stage-composer');
end; $$;
revoke all on function public.grant_composer(text) from public, anon, authenticated;

commit;
