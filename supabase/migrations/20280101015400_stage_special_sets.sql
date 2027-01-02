-- PUZZLSTAGE: the four special sets (별무리, 백자, 용암, 프리즘 다이아). A set is notes, pads and digits; it opens by the number of albums
-- with A or better on 어려움 (hard): 1, 3, 5, 10.
--
-- The page opens a set by itself from the player's grades, so nothing waits for this file. It is for 획득한 사람들 (who has it): this adds
-- the new kind of condition (column `hard`) to stage_reward_rules, teaches stage_grant_rewards to read it, adds the twelve rows, and
-- writes down the members whose grades already reach them, with the day the last needed album got its grade.
-- No icon here: no CHECK on icons, no badge_rank, no popup. Albums' own files still work unchanged (their rows leave `hard` empty).
-- Running this twice changes nothing.
--
-- WHEN: after 20280101005000_stage_icons.sql; any time around the deploy. Until then the list of a set says that nobody has it yet.
-- UNDO: delete from public.stage_reward_log where reward in (select reward from public.stage_reward_rules where hard is not null);
--       delete from public.stage_reward_rules where hard is not null;   (the column and the function can stay)
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101015400_stage_special_sets.sql
begin;
set local lock_timeout = '4s';

do $$
declare c record;
begin
  if to_regclass('public.stage_reward_rules') is null then raise exception 'special sets: apply 20280101005000_stage_icons.sql first'; end if;
  alter table public.stage_reward_rules add column if not exists hard integer check (hard > 0);
  for c in select conname, pg_get_constraintdef(oid) as def from pg_constraint where conrelid = 'public.stage_reward_rules'::regclass and contype = 'c' loop
    if position('num_nonnulls' in c.def) > 0 and position('hard' in c.def) = 0 then execute format('alter table public.stage_reward_rules drop constraint %I', c.conname);
    elsif position('(skin|note|pad|icon)' in c.def) > 0 then execute format('alter table public.stage_reward_rules drop constraint %I', c.conname);
    end if;
  end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.stage_reward_rules'::regclass and conname = 'stage_reward_rules_one_need') then
    alter table public.stage_reward_rules add constraint stage_reward_rules_one_need check (num_nonnulls(stones, song, stages, hard) = 1);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.stage_reward_rules'::regclass and conname = 'stage_reward_rules_slot') then
    alter table public.stage_reward_rules add constraint stage_reward_rules_slot check (reward ~ '^(skin|note|pad|count|icon):[a-z0-9-]+$');
  end if;
end $$;

-- From its definition at apply time, so a later change to the rest of it is kept.
do $$
declare def text := pg_get_functiondef('public.stage_grant_rewards(uuid, text, text, integer, text)'::regprocedure); spot constant text := 'when place > array_position(grades, u.grade) then false';
begin
  if position('u.hard' in def) > 0 then return; end if;
  if position(spot in def) = 0 then raise exception 'special sets: unexpected stage_grant_rewards: %', def; end if;
  execute replace(def, spot, 'when u.hard is not null then
                  (select count(*) from public.stage_top_grades t where t.user_id = p_user and t.diff = ''hard'' and array_position(grades, t.grade) <= array_position(grades, u.grade)) >= u.hard
                ' || spot);
end $$;

insert into public.stage_reward_rules (reward, hard, grade) values
  ('note:star', 1, 'A'),
  ('pad:star', 1, 'A'),
  ('count:star', 1, 'A'),
  ('note:porcelain', 3, 'A'),
  ('pad:porcelain', 3, 'A'),
  ('count:porcelain', 3, 'A'),
  ('note:lava', 5, 'A'),
  ('pad:lava', 5, 'A'),
  ('count:lava', 5, 'A'),
  ('note:prism', 10, 'A'),
  ('pad:prism', 10, 'A'),
  ('count:prism', 10, 'A')
on conflict (reward) do update set stones = null, song = null, stages = null, hard = excluded.hard, grade = excluded.grade;

insert into public.stage_reward_log (user_id, reward, earned_at)
select g.user_id, u.reward, g.got_at
  from (select t.user_id, t.got_at, row_number() over (partition by t.user_id order by t.got_at, t.song) as nth
          from public.stage_top_grades t where t.diff = 'hard' and t.grade in ('S', 'A')) g
  join public.stage_reward_rules u on u.hard = g.nth and u.grade = 'A'
on conflict do nothing;

-- Checks (each raises if a step did not land).
do $$
begin
  if (select count(*) from public.stage_reward_rules where hard is not null and grade = 'A') <> 12 then raise exception 'special sets: rules'; end if;
  if position('u.hard' in pg_get_functiondef('public.stage_grant_rewards(uuid, text, text, integer, text)'::regprocedure)) = 0 then raise exception 'special sets: grant'; end if;
  if has_function_privilege('anon', 'public.stage_grant_rewards(uuid, text, text, integer, text)', 'execute') or has_function_privilege('authenticated', 'public.stage_grant_rewards(uuid, text, text, integer, text)', 'execute') then raise exception 'special sets: grant is open'; end if;
  if exists (select 1 from (select user_id, count(*) as n from public.stage_top_grades where diff = 'hard' and grade in ('S', 'A') group by user_id) g
               join public.stage_reward_rules u on u.hard <= g.n
              where not exists (select 1 from public.stage_reward_log l where l.user_id = g.user_id and l.reward = u.reward)) then raise exception 'special sets: someone was left out'; end if;
end $$;

commit;
