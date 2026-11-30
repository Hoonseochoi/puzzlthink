-- 퍼즐 크라임: one door per episode, so a new episode can ship while it is being tested and then open in steps,
-- without a deploy. Owner, 11/30: "배포시엔 테스트중으로 후원자우선 태그 달고 후원자랑 나만 열어" — EP.2 starts with
-- its supporters and the owner only; EP.1 reviewers and then every member come later, when the owner decides.
--
--   ms_episode_cfg            one row per episode that has its own door. No row = the series door, puzzle_crime_open()
--                             (so EP.1 keeps exactly the door it has today). EP.2 ('ep2') starts at 'supporters'.
--   ms_early_access           extra early-access members, by hand (testers): (episode, user_id).
--   ms_episode_open(episode)  may the caller play this episode? Each stage lets in everyone of the stages before it.
--                               off         the maker (dev-founder icon) only
--                               supporters  + supporters (a row in supporter_covers), EP.1's first door
--                               early       + a row in ms_early_access, or a visible EP.1 review
--                                           (select user_id from ms_reviews where episode = 'ep1' and not hidden: read
--                                           live, so nothing has to be copied; a review hidden later stops counting)
--                               series      puzzle_crime_open() (today: every signed-in member)
--   Nobody can start a run before the episode's private seed is in (ms_start answers 'episode').
--   ms_get / ms_start         ask ms_episode_open(the run's episode) instead of puzzle_crime_open(); patched from their
--                             LIVE definitions, nothing else changes. Refusal is the same 'puzzle_crime_locked' error.
--   ms_runs.ending CHECK      + normal2 · bad2 · bad3 · bad4 (EP.2 has seven endings; the ids say nothing of the story).
--
-- Move EP.2 along with one statement each (and the episode's `stage` in src/lib/puzzleCrime.ts for its tags):
--   update public.ms_episode_cfg set access = 'early',  updated_at = now() where episode = 'ep2';   -- + EP.1 reviewers
--   update public.ms_episode_cfg set access = 'series', updated_at = now() where episode = 'ep2';   -- every member
--   update public.ms_episode_cfg set access = 'off',    updated_at = now() where episode = 'ep2';   -- back to the maker
-- Add a tester:
--   insert into public.ms_early_access (episode, user_id, note) values ('ep2', '<uuid>', 'tester') on conflict do nothing;
--
-- Order: after 20271215700000_missing_study_reviews.sql (ms_reviews) and 20271215600000_puzzle_crime_members_open.sql.
-- Idempotent. Rollback at the end.

-- 1. Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.ms_episode_cfg (
  episode text primary key,
  access text not null default 'off' check (access in ('off', 'supporters', 'early', 'series')),
  updated_at timestamptz not null default now()
);
alter table public.ms_episode_cfg enable row level security;   -- definer functions only
revoke all on public.ms_episode_cfg from public, anon, authenticated;
insert into public.ms_episode_cfg (episode, access) values ('ep2', 'supporters') on conflict (episode) do nothing;
-- (a cfg table made by an earlier draft of this file: widen its CHECK)
alter table public.ms_episode_cfg drop constraint if exists ms_episode_cfg_access_check;
alter table public.ms_episode_cfg add constraint ms_episode_cfg_access_check check (access in ('off', 'supporters', 'early', 'series'));

create table if not exists public.ms_early_access (
  episode text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  primary key (episode, user_id)
);
alter table public.ms_early_access enable row level security;
revoke all on public.ms_early_access from public, anon, authenticated;

-- 2. The door ───────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_episode_open(p_episode text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select case coalesce((select c.access from public.ms_episode_cfg c where c.episode = p_episode), 'series')
    when 'series' then public.puzzle_crime_open()
    else auth.uid() is not null and (
           exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)
        or ((select c.access from public.ms_episode_cfg c where c.episode = p_episode) in ('supporters', 'early')
            and exists (select 1 from public.supporter_covers s where s.user_id = auth.uid()))
        or ((select c.access from public.ms_episode_cfg c where c.episode = p_episode) = 'early' and (
               exists (select 1 from public.ms_early_access a where a.episode = p_episode and a.user_id = auth.uid())
            or exists (select 1 from public.ms_reviews v where v.episode = 'ep1' and v.user_id = auth.uid() and not v.hidden))))
  end;
$$;
revoke all on function public.ms_episode_open(text) from public;
grant execute on function public.ms_episode_open(text) to anon, authenticated;

-- 3. ms_get / ms_start: the run's own episode decides (from the live definitions) ─────────────────────────────────
create or replace function public.ms_get(p_run uuid)
returns public.ms_runs language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; uid uuid := auth.uid();
begin
  if not public.ms_episode_open(coalesce((select x.episode from public.ms_runs x where x.id = p_run), 'ep1')) then
    raise exception 'puzzle_crime_locked' using errcode = 'P0001';
  end if;
  select * into r from public.ms_runs where id = p_run for update;
  if not found then return null; end if;
  if r.user_id is not null and r.user_id is distinct from uid then return null; end if;
  if r.user_id is null and uid is not null and r.finished_at is null then
    update public.ms_runs set user_id = uid where id = p_run returning * into r;
  end if;
  -- Active time: the gap since the last call, at most 2 minutes (a phone left on the table does not count).
  if r.finished_at is null then
    update public.ms_runs
       set active_ms = active_ms + least(greatest(extract(epoch from now() - last_at) * 1000, 0), 120000)::bigint, last_at = now()
     where id = p_run returning * into r;
  end if;
  return r;
end $$;
revoke all on function public.ms_get(uuid) from public, anon, authenticated;

create or replace function public.ms_start(p_episode text default 'ep1', p_fresh boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid := auth.uid(); r public.ms_runs; e public.ms_episodes;
begin
  if not public.ms_episode_open(p_episode) then raise exception 'puzzle_crime_locked' using errcode = 'P0001'; end if;
  select * into e from public.ms_episodes where id = p_episode;
  if not found then return jsonb_build_object('error', 'episode'); end if;
  if uid is not null and not p_fresh then
    select * into r from public.ms_runs where user_id = uid and episode = p_episode and finished_at is null order by started_at desc limit 1;
    if found then return public.ms_view(public.ms_get(r.id)); end if;
  end if;
  insert into public.ms_runs (episode, user_id, tokens) values (p_episode, uid, e.start_tokens) returning * into r;
  return public.ms_view(r);
end $$;
revoke all on function public.ms_start(text, boolean) from public;
grant execute on function public.ms_start(text, boolean) to anon, authenticated;

-- 4. Endings: room for EP.2's seven ──────────────────────────────────────────────────────────────────────────────────
alter table public.ms_runs drop constraint if exists ms_runs_ending_check;
alter table public.ms_runs add constraint ms_runs_ending_check
  check (ending in ('true', 'normal', 'normal2', 'bad', 'bad2', 'bad3', 'bad4', 'suicide', 'lost'));

notify pgrst, 'reload schema';

-- Rollback (EP.2 runs must be gone first, or the old CHECK fails on their endings):
--   alter table public.ms_runs drop constraint if exists ms_runs_ending_check;
--   alter table public.ms_runs add constraint ms_runs_ending_check check (ending in ('true', 'normal', 'bad', 'suicide', 'lost'));
--   ms_get / ms_start: re-run their definitions from 20271213000000_missing_study.sql (puzzle_crime_open() first line)
--   drop function if exists public.ms_episode_open(text);
--   drop table if exists public.ms_early_access, public.ms_episode_cfg;
