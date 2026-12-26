-- 취업띵크 (/job): how many people sign in because of it. Counts per day (KST), sign-in button and step:
--   shown → tapped → signed in (a new member, or one coming back) → print page opened / PDF downloaded.
-- Counts only: no user, no address kept (rate limits go through rate_ok, whose rows expire). A browser tab counts each
-- step of a button once.
--
-- Its own table and not promo_events_daily: that one is read whole by the home and trailer numbers, its sources cannot
-- have '_', and new / returning must be decided here and not by the page.
--
-- Sources: the sign-in buttons of the section, the same names as profiles.signup_source (src/lib/signupSource.ts):
--   job_print, job_pdf          the sheet behind 「A4로 인쇄하기」 and 「PDF 내려받기」
--   job_mock_start              the link on a mock's start card
--   job_mock_result             the link on a mock's result
--   job_records                 the link in 기록실
--   job_other                   any other button while on a /job page (header, menu, comments); 'shown' is not counted
--   job_member                  not a button: prints and downloads by someone who was signed in already
--
-- signup_source itself has no CHECK and no list on the server, so the new names need nothing there.
-- Not applied automatically: run by hand on supabase-db. The page works without it (the calls fail quietly).
-- Safe to run again. Rollback: drop function job_login_count, job_login_funnel; drop table job_login_daily.

begin;
set local lock_timeout = '4s';

create table if not exists public.job_login_daily (
  day date not null,
  source text not null check (source in ('job_print', 'job_pdf', 'job_mock_start', 'job_mock_result', 'job_records', 'job_other', 'job_member')),
  event text not null check (event in ('shown', 'tapped', 'signed_in_new', 'signed_in_returning', 'printed', 'downloaded')),
  count integer not null default 0,
  primary key (day, source, event)
);
alter table public.job_login_daily enable row level security;
revoke all on table public.job_login_daily from public, anon, authenticated;

-- Adds one. The page sends 'signed_in'; new or returning is decided here from the account: on a first sign-in the
-- account and the sign-in are made within the same few minutes. Anything unknown is ignored.
create or replace function public.job_login_count(p_event text, p_source text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); ev text := p_event;
begin
  if p_source is null or p_source not in ('job_print', 'job_pdf', 'job_mock_start', 'job_mock_result', 'job_records', 'job_other', 'job_member') then return; end if;
  if ev in ('shown', 'tapped') then
    if p_source = 'job_member' then return; end if;
    if not public.rate_ok(public.rate_ip_key('job_login'), 200, interval '1 hour') then return; end if;
  elsif ev in ('signed_in', 'printed', 'downloaded') then
    if uid is null or (ev = 'signed_in' and p_source = 'job_member') then return; end if;
    if not public.rate_ok('job_login:' || uid::text, 40, interval '1 hour') then return; end if;
    if ev = 'signed_in' then
      select case when coalesce(u.last_sign_in_at, u.created_at) < u.created_at + interval '5 minutes' and u.created_at > now() - interval '30 minutes'
                  then 'signed_in_new' else 'signed_in_returning' end into ev from auth.users u where u.id = uid;
      if ev is null then return; end if;
    end if;
  else return; end if;
  insert into public.job_login_daily as d (day, source, event, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_source, ev, 1)
  on conflict (day, source, event) do update set count = d.count + 1;
end $$;
revoke all on function public.job_login_count(text, text) from public;
grant execute on function public.job_login_count(text, text) to anon, authenticated;

-- For the morning report (service role only): the last p_days days, today included. p_days = 2 is yesterday and today.
create or replace function public.job_login_funnel(p_days integer default 7)
returns table (day date, source text, shown integer, tapped integer, signed_in_new integer, signed_in_returning integer, printed integer, downloaded integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select d.day, d.source,
         coalesce(sum(d.count) filter (where d.event = 'shown'), 0)::int,
         coalesce(sum(d.count) filter (where d.event = 'tapped'), 0)::int,
         coalesce(sum(d.count) filter (where d.event = 'signed_in_new'), 0)::int,
         coalesce(sum(d.count) filter (where d.event = 'signed_in_returning'), 0)::int,
         coalesce(sum(d.count) filter (where d.event = 'printed'), 0)::int,
         coalesce(sum(d.count) filter (where d.event = 'downloaded'), 0)::int
    from public.job_login_daily d
   where d.day > (now() at time zone 'Asia/Seoul')::date - greatest(p_days, 1)
   group by d.day, d.source order by d.day desc, d.source;
$$;
revoke all on function public.job_login_funnel(integer) from public, anon, authenticated;
grant execute on function public.job_login_funnel(integer) to service_role;

notify pgrst, 'reload schema';
commit;
