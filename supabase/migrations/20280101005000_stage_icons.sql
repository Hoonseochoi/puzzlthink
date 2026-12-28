-- PUZZLSTAGE rewards on the server: the clear icons (st-*), who earned which reward and when, and the best grades a member has.
-- The icons are drawn in src/components/puzzleStage/StageIcons.tsx. The rules are src/lib/stage/rewards.ts, and
-- scripts/stage/check.ts compares every one of them with stage_reward_rules below.
--
--  * stage_grant_rewards(player, song, diff, stones, grade) is called once for EVERY finished run that passed the ranking's
--    checks, also when it is not the player's best score: a lower score can have the better grade. It keeps the best grade
--    of each stage, writes down each reward the first time it is earned, gives the icons, and returns what is new
--    ('skin:royal', 'icon:st-5s').
--    It trusts its arguments, so only the ranking's own security definer function may call it, with the stones and the grade
--    the SERVER worked out (never the ones a browser sent). No player can call it.
--  * stage_reward_earners(reward, from, limit): 획득한 사람들, the first one first. Nickname, stone and time only. Leaves out
--    members who are banned, withdrew, or hid themselves from rankings (show_in_hall).
--  * stage_my_rewards(): the signed-in member's own best grades and rewards.
--  * grant_badge() puts an icon on only over a plain colour or a lower badge; seen = false opens the 새 아이콘 popup.
--  * Both tables go with the account (foreign key, on delete cascade).
--  * The icon CHECKs are extended from their definitions at apply time, so ids from other migrations are kept whichever
--    file runs first. Running this twice changes nothing.
--  * A new album: a new migration with the same steps for its st-<album id>, and its two stage_reward_rules rows (icon, skin).
--    Players who already have the grade get them on their next run.
--
-- Deploy the frontend BEFORE applying this file: older pages draw an unknown icon as a plain stone.
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101005000_stage_icons.sql
begin;

do $$
declare r record; def text; c text;
  ids constant text := 'st-(debut|5b|5a|5s|orange-summer|velocity-of-hammer|our-galaxy|puzzle-panic|kings-gambit)';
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
               unnest(array['st-debut', 'st-5b', 'st-5a', 'st-5s', 'st-orange-summer', 'st-velocity-of-hammer', 'st-our-galaxy', 'st-puzzle-panic', 'st-kings-gambit']) i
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
      '    when p_icon in (''st-orange-summer'', ''st-velocity-of-hammer'', ''st-our-galaxy'', ''st-puzzle-panic'', ''st-kings-gambit'') then 73' || chr(10) ||
      '    when p_icon = ''st-debut'' then 52' || chr(10) ||
      '    else null end;');
  end if;
end $$;

-- What each reward asks for, one of three: a chart of at least this many stones, this album's 어려움, or this many
-- different stages (album × difficulty); and at least this grade there.
create table if not exists public.stage_reward_rules (
  reward text primary key check (reward ~ '^(skin|note|pad|icon):[a-z0-9-]+$'),
  stones integer check (stones between 1 and 5),
  song text,
  stages integer check (stages > 0),
  grade text not null check (grade in ('S', 'A', 'B', 'C')),
  check (num_nonnulls(stones, song, stages) = 1)
);
insert into public.stage_reward_rules (reward, stones, song, stages, grade) values
  ('note:puzzle', 2, null, null, 'B'),
  ('icon:st-debut', 2, null, null, 'B'),
  ('pad:goban', 2, null, null, 'A'),
  ('note:face', 3, null, null, 'B'),
  ('pad:piano', 3, null, null, 'A'),
  ('skin:starry', 3, null, null, 'S'),
  ('skin:aurora', null, null, 6, 'B'),
  ('pad:drum', 4, null, null, 'B'),
  ('note:lp', 4, null, null, 'A'),
  ('skin:city', 4, null, null, 'S'),
  ('note:gem', 5, null, null, 'B'),
  ('icon:st-5b', 5, null, null, 'B'),
  ('skin:crystal', 5, null, null, 'A'),
  ('pad:wave', 5, null, null, 'A'),
  ('icon:st-5a', 5, null, null, 'A'),
  ('skin:royal', 5, null, null, 'S'),
  ('note:royal', 5, null, null, 'S'),
  ('pad:royal', 5, null, null, 'S'),
  ('icon:st-5s', 5, null, null, 'S'),
  ('skin:art-orange-summer', null, 'orange-summer', null, 'A'),
  ('icon:st-orange-summer', null, 'orange-summer', null, 'A'),
  ('skin:art-velocity-of-hammer', null, 'velocity-of-hammer', null, 'A'),
  ('icon:st-velocity-of-hammer', null, 'velocity-of-hammer', null, 'A'),
  ('skin:art-our-galaxy', null, 'our-galaxy', null, 'A'),
  ('icon:st-our-galaxy', null, 'our-galaxy', null, 'A'),
  ('skin:art-puzzle-panic', null, 'puzzle-panic', null, 'A'),
  ('icon:st-puzzle-panic', null, 'puzzle-panic', null, 'A'),
  ('skin:art-kings-gambit', null, 'kings-gambit', null, 'A'),
  ('icon:st-kings-gambit', null, 'kings-gambit', null, 'A')
on conflict (reward) do update set stones = excluded.stones, song = excluded.song, stages = excluded.stages, grade = excluded.grade;

-- The best grade of each stage a member played, from verified runs. Kept apart from the ranking's best score.
create table if not exists public.stage_top_grades (
  user_id uuid not null references auth.users (id) on delete cascade,
  song text not null,
  diff text not null check (diff in ('easy', 'normal', 'hard')),
  grade text not null check (grade in ('S', 'A', 'B', 'C', 'D')),
  got_at timestamptz not null default now(),
  primary key (user_id, song, diff)
);
-- One row per member and reward: the first time it was earned.
create table if not exists public.stage_reward_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  reward text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, reward)
);
create index if not exists stage_reward_log_first on public.stage_reward_log (reward, earned_at, user_id);
alter table public.stage_reward_rules enable row level security;
alter table public.stage_top_grades enable row level security;
alter table public.stage_reward_log enable row level security;
revoke all on table public.stage_reward_rules, public.stage_top_grades, public.stage_reward_log from public, anon, authenticated;

create or replace function public.stage_grant_rewards(p_user uuid, p_song text, p_diff text, p_rating integer, p_grade text)
returns text[]
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r record; got text[] := '{}'; grades constant text[] := array['S', 'A', 'B', 'C', 'D']; place constant integer := array_position(grades, p_grade);
begin
  if p_user is null or p_song is null or place is null or p_diff is null or p_diff not in ('easy', 'normal', 'hard') then return got; end if;
  insert into public.stage_top_grades as t (user_id, song, diff, grade) values (p_user, p_song, p_diff, p_grade)
  on conflict (user_id, song, diff) do update set grade = excluded.grade, got_at = excluded.got_at
    where array_position(grades, excluded.grade) < array_position(grades, t.grade);
  for r in
    select u.reward from public.stage_reward_rules u
     where not exists (select 1 from public.stage_reward_log l where l.user_id = p_user and l.reward = u.reward)
       and case when u.stages is not null then
                  (select count(*) from public.stage_top_grades t where t.user_id = p_user and array_position(grades, t.grade) <= array_position(grades, u.grade)) >= u.stages
                when place > array_position(grades, u.grade) then false
                when u.song is not null then p_song = u.song and p_diff = 'hard'
                else p_rating >= u.stones end
     order by public.badge_rank(substr(u.reward, 6)) nulls first, u.reward   -- icons last, the best one at the end: it is the one put on
  loop
    begin
      insert into public.stage_reward_log (user_id, reward) values (p_user, r.reward) on conflict do nothing;
      if found then
        if r.reward like 'icon:%' then perform public.grant_badge(p_user, substr(r.reward, 6)); end if;
        got := got || r.reward;
      end if;
    exception when others then raise warning 'stage reward %: %', r.reward, sqlerrm;   -- a reward never stops a result; the next run tries again
    end;
  end loop;
  return got;
end $$;
revoke all on function public.stage_grant_rewards(uuid, text, text, integer, text) from public, anon, authenticated;

create or replace function public.stage_reward_earners(p_reward text, p_from integer default 0, p_limit integer default 20)
returns table (nickname text, stone text, earned_at timestamptz, total integer)
language sql stable security definer set search_path = public, pg_temp as $$
  with shown as materialized (
    select l.user_id, l.earned_at, p.nickname, (count(*) over ())::integer as total
      from public.stage_reward_log l
      join public.profiles p on p.id = l.user_id and p.show_in_hall
      join auth.users u on u.id = l.user_id and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now())
     where l.reward = p_reward
       and not exists (select 1 from public.account_withdrawals w where w.user_id = l.user_id)
       and (p_reward not like 'icon:%' or exists (select 1 from public.profile_icons i where i.user_id = l.user_id and i.icon = substr(p_reward, 6) and i.revoked_at is null))
     order by l.earned_at, l.user_id
     offset greatest(coalesce(p_from, 0), 0) limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )
  select coalesce(nullif(s.nickname, ''), 'Player'), public.effective_stone(s.user_id), s.earned_at, s.total
    from shown s order by s.earned_at, s.user_id;
$$;
revoke all on function public.stage_reward_earners(text, integer, integer) from public;
grant execute on function public.stage_reward_earners(text, integer, integer) to anon, authenticated;

create or replace function public.stage_my_rewards()
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'wins', coalesce((select jsonb_agg(jsonb_build_object('song', t.song, 'diff', t.diff, 'grade', t.grade)) from public.stage_top_grades t where t.user_id = auth.uid()), '[]'::jsonb),
    'rewards', coalesce((select jsonb_agg(l.reward order by l.earned_at, l.reward) from public.stage_reward_log l where l.user_id = auth.uid()
      and (l.reward not like 'icon:%' or exists (select 1 from public.profile_icons i where i.user_id = l.user_id and i.icon = substr(l.reward, 6) and i.revoked_at is null))), '[]'::jsonb));
$$;
revoke all on function public.stage_my_rewards() from public, anon;
grant execute on function public.stage_my_rewards() to authenticated;

-- Checks (each raises if a step did not land).
do $$
declare who text; tbl text;
begin
  if public.badge_rank('st-5s') <> 145 or public.badge_rank('st-kings-gambit') <> 73 or public.badge_rank('st-x') is not null then raise exception 'stage_icons: badge_rank'; end if;
  if exists (select 1 from public.stage_reward_rules where reward like 'icon:%' and public.badge_rank(substr(reward, 6)) is null) then raise exception 'stage_icons: an icon without a rank'; end if;
  foreach who in array array['anon', 'authenticated'] loop
    if has_function_privilege(who, 'public.stage_grant_rewards(uuid, text, text, integer, text)', 'execute') then raise exception 'stage_icons: % can call stage_grant_rewards', who; end if;
    foreach tbl in array array['stage_reward_rules', 'stage_top_grades', 'stage_reward_log'] loop
      if has_table_privilege(who, 'public.' || tbl, 'select, insert, update, delete') then raise exception 'stage_icons: % can reach %', who, tbl; end if;
    end loop;
  end loop;
  if has_function_privilege('anon', 'public.stage_my_rewards()', 'execute') then raise exception 'stage_icons: anon can call stage_my_rewards'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
