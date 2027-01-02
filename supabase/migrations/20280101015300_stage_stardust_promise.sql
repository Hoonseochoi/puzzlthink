-- PUZZLSTAGE: the rewards of the eighteenth album, Stardust Promise. A or better on its 어려움 (hard) gives the icon
-- st-stardust-promise and the skin art-stardust-promise. The tables and functions are those of 20280101005000_stage_icons.sql;
-- this only adds the album to the two icon CHECKs, to badge_rank() (73, like every album icon) and to stage_reward_rules.
-- The CHECKs and badge_rank are extended from their definitions at apply time, so ids from other migrations are kept.
-- Running this twice changes nothing, and running 005000 again after it does no harm.
--
-- The next album: copy this file, change `album`, and add its two rows. scripts/stage/check.ts reads the rows as written here.
--
-- WHEN: after 005000 and 015200, and BEFORE the deploy that has the album. Nobody can play it until then, so nothing shows, and nobody
-- misses a reward. Applied later instead, a grade made in between is kept, but the player gets both rewards only on the next
-- run there with A or better.
-- UNDO: delete from public.stage_reward_rules where song = 'stardust-promise';  (what members already have stays)
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101015300_stage_stardust_promise.sql
begin;
set local lock_timeout = '4s';
-- Members write stone_choices first and profile_icons after it, so take both here in that order, up front: taken the other way round this deadlocked once (01/02).
lock table public.stone_choices, public.profile_icons in access exclusive mode;

do $$
declare r record; def text; seen int := 0;
  album constant text := 'stardust-promise';
  icon constant text := 'st-' || album;
begin
  if to_regclass('public.stage_reward_rules') is null then raise exception '%: apply 20280101005000_stage_icons.sql first', album; end if;
  if not exists (select 1 from public.stage_reward_rules where song = 'rhapsody') then raise exception '%: apply 20280101015200_stage_rhapsody.sql first', album; end if;
  for r in select x.conrelid::regclass as tbl, x.conname, pg_get_constraintdef(x.oid) as def from pg_constraint x
            where x.conname in ('profile_icons_icon_check', 'stone_choices_stone_check') and x.connamespace = 'public'::regnamespace
  loop
    seen := seen + 1;
    if position('|' || icon || '|' in r.def) > 0 or position('|' || icon || ')$' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception '%: unexpected % definition: %', album, r.conname, r.def; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, replace(r.def, ')$''::text', '|' || icon || ')$''::text'));
  end loop;
  if seen <> 2 then raise exception '%: % icon CHECKs, not 2', album, seen; end if;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('''' || icon || '''' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception '%: unexpected badge_rank: %', album, def; end if;
    execute replace(def, '    else null end;', format('    when p_icon = %L then 73', icon) || chr(10) || '    else null end;');
  end if;
end $$;

insert into public.stage_reward_rules (reward, stones, song, stages, grade) values
  ('skin:art-stardust-promise', null, 'stardust-promise', null, 'A'),
  ('icon:st-stardust-promise', null, 'stardust-promise', null, 'A')
on conflict (reward) do update set stones = excluded.stones, song = excluded.song, stages = excluded.stages, grade = excluded.grade;

-- Checks (each raises if a step did not land).
do $$
declare c text; re text;
begin
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    select substring(pg_get_constraintdef(oid) from '''(\^.*\$)''') into re from pg_constraint where conname = c and connamespace = 'public'::regnamespace;
    if (select bool_and(i ~ re) from unnest(array['st-stardust-promise', 'st-rhapsody', 'st-bell-of-destiny', 'st-sunlight', 'st-golden-floor', 'st-blue-sky', 'st-clever-fool', 'st-only-you', 'st-the-duel', 'st-glass-violin', 'st-ride-the-light', 'st-knock-knock', 'st-stage-never-end', 'st-kings-gambit', 'st-5s', 'stage-composer', 'dev-founder']) i) is not true or 'st-stage' ~ re or 'st-stardust-promise2' ~ re then
      raise exception 'stardust-promise: % does not take the icons', c;
    end if;
  end loop;
  if public.badge_rank('st-stardust-promise') is distinct from 73 or public.badge_rank('st-kings-gambit') is distinct from 73 or public.badge_rank('st-5s') is distinct from 145 or public.badge_rank('st-x') is not null then
    raise exception 'stardust-promise: badge_rank';
  end if;
  if (select count(*) from public.stage_reward_rules where song = 'stardust-promise' and grade = 'A') <> 2 then raise exception 'stardust-promise: rules'; end if;
end $$;

commit;
