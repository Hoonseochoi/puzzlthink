-- 퍼즐 크라임 player reviews: a star rating (1–5) and up to 200 characters, asked for at the ending and shown on the
-- episode's intro page (/missing-study) and, compactly, on /puzzle-crime. Reviews are public (anon may read); writing
-- needs a signed-in member with a finished run.
--
--   ms_reviews                 one row per member per episode (upsert). user_id, episode, stars, body, spoiler, hidden
--                              and timestamps only: no nickname, email or IP (house rule). Nickname and stone are read
--                              at read time.
--   ms_review_list(ep, n, o)   public: average, count, star histogram and a page of reviews, newest first. Each row has
--                              the member's current nickname (passed through the nickname filter), stars, text,
--                              spoiler flag, date and whether it is mine. Never a user id or the review id.
--   ms_review_mine(ep)         the caller: member?, eligible (a finished run of this episode), their review if any.
--   ms_review_save(ep, s, b, spoiler)
--                              members with at least one finished run (ms_runs.finished_at) only. The text goes through
--                              the 라운지 filter (lounge_check: swearing, sexual words, phone numbers, e-mail, messenger
--                              ids, links other than puzzlthink.com, resident numbers). Limits: 5 saves a day
--                              (UTC day window) and 30 tries an hour per member; a player under a 라운지 chat ban cannot
--                              post either. Editing keeps the admin's hidden flag.
--   ms_review_hide(id, hidden) admin only (no EXECUTE grant: run as postgres on supabase-db). Find the id with
--                                select id, stars, body, created_at from public.ms_reviews order by created_at desc;
--                              then:  select public.ms_review_hide(<id>);         -- hide
--                                     select public.ms_review_hide(<id>, false);  -- show again
--
-- EP.2 early access (owner, 11/29: 「후기를 남겨 주시면 EP.2 얼리 액세스를 얻을 수 있어요!」): every member with a review
-- that is not hidden is a candidate. Nothing extra is stored; list them when EP.2 opens (as postgres):
--   select r.user_id, p.nickname, r.stars, r.created_at
--     from public.ms_reviews r left join public.profiles p on p.id = r.user_id
--    where r.episode = 'ep1' and not r.hidden order by r.created_at;
-- (ms_reviews_list_idx covers episode + not hidden.)
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes). Needs 20271212500000_rate_limits_and_names
-- (rate_ok, name_problem) and 20271123020000_lounge_chat (lounge_check, lounge_bans).

create table if not exists public.ms_reviews (
  id bigint generated always as identity unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  episode text not null references public.ms_episodes (id),
  stars smallint not null check (stars between 1 and 5),
  body text not null default '' check (char_length(body) <= 200),
  spoiler boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, episode)
);
create index if not exists ms_reviews_list_idx on public.ms_reviews (episode, created_at desc) where not hidden;
alter table public.ms_reviews enable row level security; -- no policies: everything goes through the functions below
revoke all on table public.ms_reviews from public, anon, authenticated;

-- Public list --------------------------------------------------------------------------------------------------------
create or replace function public.ms_review_list(p_episode text, p_limit integer default 10, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select r.* from public.ms_reviews r where r.episode = p_episode and not r.hidden
  ), page as (
    select l.stars, l.body, l.spoiler, l.created_at, l.user_id,
           public.member_nick(l.user_id) as nick
      from live l
     order by l.created_at desc, l.id desc
     limit least(greatest(coalesce(p_limit, 10), 1), 30) offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
    'count', (select count(*) from live),
    'avg', (select round(avg(stars)::numeric, 2) from live),
    'dist', jsonb_build_array((select count(*) from live where stars = 5), (select count(*) from live where stars = 4),
                              (select count(*) from live where stars = 3), (select count(*) from live where stars = 2),
                              (select count(*) from live where stars = 1)),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'nickname', case when p.nick is null or public.name_problem(p.nick, p.user_id) is not null then '탐정' else p.nick end,
        'stars', p.stars, 'body', p.body, 'spoiler', p.spoiler,
        'at', (extract(epoch from p.created_at) * 1000)::bigint,
        'mine', coalesce(p.user_id = auth.uid(), false)) order by p.created_at desc) from page p), '[]'::jsonb));
$$;
revoke all on function public.ms_review_list(text, integer, integer) from public;
grant execute on function public.ms_review_list(text, integer, integer) to anon, authenticated;

-- The caller's own review and whether they may write one --------------------------------------------------------------
create or replace function public.ms_review_mine(p_episode text)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select case when auth.uid() is null then jsonb_build_object('member', false, 'eligible', false, 'review', null)
  else jsonb_build_object(
    'member', true,
    'eligible', exists (select 1 from public.ms_runs r where r.user_id = auth.uid() and r.episode = p_episode and r.finished_at is not null),
    'review', (select jsonb_build_object('stars', v.stars, 'body', v.body, 'spoiler', v.spoiler, 'hidden', v.hidden,
                                         'at', (extract(epoch from v.created_at) * 1000)::bigint)
                 from public.ms_reviews v where v.user_id = auth.uid() and v.episode = p_episode))
  end;
$$;
revoke all on function public.ms_review_mine(text) from public;
grant execute on function public.ms_review_mine(text) to anon, authenticated;

-- Write / edit -----------------------------------------------------------------------------------------------------
-- Returns {ok: true} or {ok: false, reason}. reason: login | run | stars | long | rate | banned
--   | profanity | sexual | phone | rrn | email | contact | link (from lounge_check)
create or replace function public.ms_review_save(p_episode text, p_stars integer, p_body text, p_spoiler boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_body text := btrim(regexp_replace(coalesce(p_body, ''), '[\s​‌‍﻿]+', ' ', 'g'));
  bad text;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then return jsonb_build_object('ok', false, 'reason', 'stars'); end if;
  if char_length(v_body) > 200 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;
  if not exists (select 1 from public.ms_runs r where r.user_id = me and r.episode = p_episode and r.finished_at is not null) then
    return jsonb_build_object('ok', false, 'reason', 'run');
  end if;
  if exists (select 1 from public.lounge_bans b where b.user_id = me and b.until > now()) then
    return jsonb_build_object('ok', false, 'reason', 'banned');
  end if;
  if not public.rate_ok('ms_review_try:' || me::text, 30, interval '1 hour') then
    return jsonb_build_object('ok', false, 'reason', 'rate');
  end if;
  if v_body <> '' then
    bad := public.lounge_check(v_body, false);
    if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;
  end if;
  if not public.rate_ok('ms_review_save:' || me::text, 5, interval '1 day') then
    return jsonb_build_object('ok', false, 'reason', 'rate');
  end if;
  insert into public.ms_reviews (user_id, episode, stars, body, spoiler)
  values (me, p_episode, p_stars, v_body, coalesce(p_spoiler, false))
  on conflict (user_id, episode) do update
    set stars = excluded.stars, body = excluded.body, spoiler = excluded.spoiler, updated_at = now();
  return jsonb_build_object('ok', true);
end; $$;
revoke all on function public.ms_review_save(text, integer, text, boolean) from public, anon;
grant execute on function public.ms_review_save(text, integer, text, boolean) to authenticated;

-- Admin: hide (or show again) one review. No grant: postgres only.
create or replace function public.ms_review_hide(p_id bigint, p_hidden boolean default true)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.ms_reviews set hidden = coalesce(p_hidden, true) where id = p_id;
  return found;
end; $$;
revoke all on function public.ms_review_hide(bigint, boolean) from public, anon, authenticated;

-- Rollback:
--   drop function if exists public.ms_review_hide(bigint, boolean);
--   drop function if exists public.ms_review_save(text, integer, text, boolean);
--   drop function if exists public.ms_review_mine(text);
--   drop function if exists public.ms_review_list(text, integer, integer);
--   drop table if exists public.ms_reviews;
