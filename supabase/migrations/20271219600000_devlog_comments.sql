-- 개발 노트 comments: a members-only comment thread under every /devlog article. Additive; touches no existing table.
-- The rules are the 라운지 ones (20271123020000_lounge_chat.sql), checked here, never in the browser:
--   1. Reading is public (anon too). Writing needs a signed-in member. A player under a 라운지 chat ban (lounge_bans)
--      cannot comment either.
--   2. Text: 1–500 characters, through lounge_check (the lounge_words list: swearing and sexual words with the same
--      spacing/symbol/초성 tricks, plus phone numbers, e-mail, messenger ids, resident numbers and links other than
--      puzzlthink.com). Operators (lounge_staff) may post links, like in the lounge.
--   3. Limits (operators exempt, like the lounge): 15 s between comments, 5 per 10 minutes and 30 a day per member,
--      60 tries an hour; the same text again within a day is refused ('repeat').
--   4. Members delete their own comments; operators can delete any.
--   5. Reports: once per comment per member. A comment reported by 3 different members is hidden. When 3 different
--      members have reported someone within an hour, that member also gets the lounge's 10-minute chat ban (it covers
--      the lounge and these comments), exactly as lounge_report does.
-- No nickname, e-mail or IP is stored: the nickname is read at read time (member_nick, through the nickname filter).
-- The list never returns a user id; 'mine' and 'staff' are booleans.
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes). Needs 20271123020000_lounge_chat
-- (lounge_check, lounge_bans, lounge_staff, lounge_norm) and 20271212500000_rate_limits_and_names (rate_ok,
-- member_nick, name_problem).
--
-- Admin (postgres on supabase-db, no grant):
--   select id, slug, body, created_at from public.devlog_comments order by created_at desc limit 50;
--   select public.devlog_comment_hide(<id>);          -- hide
--   select public.devlog_comment_hide(<id>, false);   -- show again

create table if not exists public.devlog_comments (
  id bigint generated always as identity primary key,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  norm text not null default '',            -- squashed form of the body, for the repeat check
  hidden boolean not null default false,    -- by reports or by an operator; kept for the record
  created_at timestamptz not null default now()
);
create index if not exists devlog_comments_slug_idx on public.devlog_comments (slug, id desc) where not hidden;
create index if not exists devlog_comments_user_idx on public.devlog_comments (user_id, created_at desc);
alter table public.devlog_comments enable row level security; -- no policies: everything goes through the functions below
revoke all on table public.devlog_comments from public, anon, authenticated;

create table if not exists public.devlog_comment_reports (
  comment_id bigint not null references public.devlog_comments (id) on delete cascade,
  reporter uuid not null references auth.users (id) on delete cascade,
  reported_user uuid references auth.users (id) on delete set null,
  counted boolean not null default false, -- already led to a ban
  created_at timestamptz not null default now(),
  primary key (comment_id, reporter)
);
create index if not exists devlog_comment_reports_user on public.devlog_comment_reports (reported_user, created_at desc);
alter table public.devlog_comment_reports enable row level security;
revoke all on table public.devlog_comment_reports from public, anon, authenticated;

-- Public list ------------------------------------------------------------------------------------------------------
-- Oldest first, p_limit (1–100) at a time, after comment id p_after (0 = from the start).
-- Returns {count, items: [{id, nickname, staff, body, at, mine}], me: {member, banned_until}}.
create or replace function public.devlog_comment_list(p_slug text, p_limit integer default 50, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select c.* from public.devlog_comments c where c.slug = p_slug and not c.hidden
  ), page as (
    select l.id, l.user_id, l.body, l.created_at, public.member_nick(l.user_id) as nick
      from live l
     where l.id > coalesce(p_after, 0)
     order by l.id
     limit least(greatest(coalesce(p_limit, 50), 1), 100)
  )
  select jsonb_build_object(
    'count', (select count(*) from live),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nickname', case when p.nick is null or public.name_problem(p.nick, p.user_id) is not null then null else p.nick end,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = p.user_id),
        'body', p.body,
        'at', (extract(epoch from p.created_at) * 1000)::bigint,
        'mine', coalesce(p.user_id = auth.uid(), false)) order by p.id) from page p), '[]'::jsonb),
    'me', jsonb_build_object(
        'member', auth.uid() is not null,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = auth.uid()),
        'banned_until', (select b.until from public.lounge_bans b where b.user_id = auth.uid() and b.until > now())));
$$;
revoke all on function public.devlog_comment_list(text, integer, bigint) from public;
grant execute on function public.devlog_comment_list(text, integer, bigint) to anon, authenticated;

-- Post ---------------------------------------------------------------------------------------------------------------
-- Returns {ok: true, id} or {ok: false, reason, wait_ms?, until?}.
-- reason: login | slug | empty | long | banned | fast | rate | repeat | profanity | sexual | phone | rrn | email | contact | link
create or replace function public.devlog_comment_post(p_slug text, p_body text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_body text := btrim(regexp_replace(coalesce(p_body, ''), '[\s​‌‍﻿]+', ' ', 'g'));
  v_norm text;
  v_staff boolean;
  ban timestamptz;
  last_at timestamptz;
  bad text;
  new_id bigint;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{0,63}$' then return jsonb_build_object('ok', false, 'reason', 'slug'); end if;
  if v_body = '' then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if char_length(v_body) > 500 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;

  perform pg_advisory_xact_lock(hashtext('devlog-comment:' || me::text)); -- one post at a time per member

  select until into ban from public.lounge_bans where user_id = me and until > now();
  if ban is not null then return jsonb_build_object('ok', false, 'reason', 'banned', 'until', ban); end if;

  v_staff := exists (select 1 from public.lounge_staff where user_id = me);
  if not v_staff then
    if not public.rate_ok('devlog_c_try:' || me::text, 60, interval '1 hour') then
      return jsonb_build_object('ok', false, 'reason', 'rate');
    end if;
    select max(created_at) into last_at from public.devlog_comments where user_id = me;
    if last_at is not null and now() - last_at < interval '15 seconds' then
      return jsonb_build_object('ok', false, 'reason', 'fast', 'wait_ms', ceil(extract(epoch from (last_at + interval '15 seconds' - now())) * 1000)::int);
    end if;
  end if;

  bad := public.lounge_check(v_body, v_staff);
  if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;

  v_norm := regexp_replace(public.lounge_norm(v_body), '(.)\1+', '\1', 'g');
  if not v_staff then
    if exists (select 1 from public.devlog_comments c where c.user_id = me and c.created_at > now() - interval '1 day' and c.norm = v_norm) then
      return jsonb_build_object('ok', false, 'reason', 'repeat');
    end if;
    if not public.rate_ok('devlog_c:' || me::text, 5, interval '10 minutes') or not public.rate_ok('devlog_c_day:' || me::text, 30, interval '1 day') then
      return jsonb_build_object('ok', false, 'reason', 'rate');
    end if;
  end if;

  insert into public.devlog_comments (slug, user_id, body, norm) values (p_slug, me, v_body, v_norm) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end; $$;
revoke all on function public.devlog_comment_post(text, text) from public, anon;
grant execute on function public.devlog_comment_post(text, text) to authenticated;

-- Delete: your own comment, or any comment for an operator. Returns {ok} or {ok: false, reason: login | gone | forbidden}.
create or replace function public.devlog_comment_delete(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  owner uuid;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select user_id into owner from public.devlog_comments where id = p_id;
  if owner is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if owner <> me and not exists (select 1 from public.lounge_staff where user_id = me) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  delete from public.devlog_comments where id = p_id;
  return jsonb_build_object('ok', true);
end; $$;
revoke all on function public.devlog_comment_delete(bigint) from public, anon;
grant execute on function public.devlog_comment_delete(bigint) to authenticated;

-- Report (once per comment per member). Returns {ok, hidden?, banned?} or {ok: false, reason: login | gone | self | rate}.
create or replace function public.devlog_comment_report(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  c public.devlog_comments;
  n_comment int;
  n_user int;
  did_hide boolean := false;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into c from public.devlog_comments where id = p_id and not hidden;
  if c.id is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if c.user_id = me then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if exists (select 1 from public.lounge_staff where user_id = c.user_id) then return jsonb_build_object('ok', true); end if;
  if not public.rate_ok('devlog_report:' || me::text, 20, interval '1 hour') then return jsonb_build_object('ok', false, 'reason', 'rate'); end if;
  perform pg_advisory_xact_lock(hashtext('devlog-report:' || c.user_id::text));
  insert into public.devlog_comment_reports (comment_id, reporter, reported_user) values (c.id, me, c.user_id)
    on conflict (comment_id, reporter) do nothing;

  select count(*) into n_comment from public.devlog_comment_reports where comment_id = c.id;
  if n_comment >= 3 then
    update public.devlog_comments set hidden = true where id = c.id;
    did_hide := true;
  end if;

  -- The lounge rule: 3 different reporters against one member within an hour → 10-minute chat ban, their reported comments hidden.
  select count(distinct reporter) into n_user from public.devlog_comment_reports
   where reported_user = c.user_id and not counted and created_at > now() - interval '1 hour';
  if n_user >= 3 then
    insert into public.lounge_bans (user_id, until, reason) values (c.user_id, now() + interval '10 minutes', 'reports')
      on conflict (user_id) do update set until = greatest(public.lounge_bans.until, excluded.until),
                                          reason = case when public.lounge_bans.until > excluded.until then public.lounge_bans.reason else 'reports' end,
                                          created_at = now();
    update public.devlog_comments set hidden = true
     where id in (select comment_id from public.devlog_comment_reports where reported_user = c.user_id and not counted);
    update public.devlog_comment_reports set counted = true where reported_user = c.user_id and not counted;
    return jsonb_build_object('ok', true, 'hidden', true, 'banned', true);
  end if;
  return jsonb_build_object('ok', true, 'hidden', did_hide);
end; $$;
revoke all on function public.devlog_comment_report(bigint) from public, anon;
grant execute on function public.devlog_comment_report(bigint) to authenticated;

-- Admin: hide (or show again) one comment. No grant: postgres only.
create or replace function public.devlog_comment_hide(p_id bigint, p_hidden boolean default true)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.devlog_comments set hidden = coalesce(p_hidden, true) where id = p_id;
  return found;
end; $$;
revoke all on function public.devlog_comment_hide(bigint, boolean) from public, anon, authenticated;

-- Rollback:
--   drop function if exists public.devlog_comment_hide(bigint, boolean);
--   drop function if exists public.devlog_comment_report(bigint);
--   drop function if exists public.devlog_comment_delete(bigint);
--   drop function if exists public.devlog_comment_post(text, text);
--   drop function if exists public.devlog_comment_list(text, integer, bigint);
--   drop table if exists public.devlog_comment_reports;
--   drop table if exists public.devlog_comments;
