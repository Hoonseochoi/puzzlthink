-- Article footer (공유하기 · 하트 · 댓글) under every reading article: 개발 노트, 퍼즐의 게임이론, game guides, 보드게임 백과,
-- 두뇌 서바이벌 shows and show games, and later sections such as 스도쿠 연구소. Additive: one new column + index on
-- devlog_comments, one new table, new functions, and the two devlog list/post functions re-pointed at the new ones.
-- UI: src/components/article/ArticleEngage.tsx (section + slug). Share needs nothing here.
--
-- 1. Comments: the 개발 노트 comments (20271219600000_devlog_comments.sql) for any (section, slug).
--    The table keeps its first name, devlog_comments; it gains `section` (default 'devlog', so every existing comment
--    stays where it is, with the same id, reports and hidden flag). Same rules, unchanged and enforced here:
--    members only, lounge bans, lounge_check word/personal-info filter, 15 s / 5 per 10 min / 30 a day / 60 tries an
--    hour (operators exempt), the same text within a day refused, own delete, operator delete, 3 reports hide, 3
--    reporters within an hour → the lounge's 10-minute ban. The limits count across all sections together.
--    Delete, report and hide work by comment id and are the existing devlog_comment_delete / _report / _hide.
--    No nickname, e-mail or IP stored; the list returns no user id (as before).
--    devlog_comment_list / devlog_comment_post keep their signatures and now call the section versions with 'devlog',
--    so pages built before this change keep working (and a devlog list no longer shows another section's comments
--    whose slug happens to match).
-- 2. Hearts: one per member per article, or one per guest device. A guest sends a random token it keeps in
--    localStorage; only its sha256 is stored. A member who hearted as a guest on this device has that heart turned into
--    their member heart when they press it again (no double count). Public count. No IP is read or stored.
--    Limits: 30 presses per 10 minutes per member or device; guests may add at most 200 hearts per article per hour
--    and 3,000 across the site per hour (only new guest hearts count against those two).
--
-- section: '^[a-z][a-z0-9-]{1,23}$' (devlog, game-theory, guide, board-games, show, show-game, lab-sudoku, …).
-- slug:    '^[a-z0-9][a-z0-9-]{0,63}$' (a show game is '<show>--<game>').
-- New sections need no migration.
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes). Needs 20271219600000_devlog_comments
-- (and through it 20271123020000_lounge_chat and 20271212500000_rate_limits_and_names).
--
-- Admin (postgres on supabase-db, no grant):
--   select id, section, slug, body, created_at from public.devlog_comments order by created_at desc limit 50;
--   select public.devlog_comment_hide(<id>);          -- hide (any section)
--   select section, slug, count(*) from public.article_hearts group by 1, 2 order by 3 desc limit 30;

-- ── 1. Comments ─────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.devlog_comments add column if not exists section text not null default 'devlog';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'devlog_comments_section_check' and conrelid = 'public.devlog_comments'::regclass) then
    alter table public.devlog_comments add constraint devlog_comments_section_check check (section ~ '^[a-z][a-z0-9-]{1,23}$');
  end if;
end $$;
create index if not exists devlog_comments_section_slug_idx on public.devlog_comments (section, slug, id desc) where not hidden;

-- Public list. Oldest first, p_limit (1–100) at a time, after comment id p_after (0 = from the start).
-- Returns {count, items: [{id, nickname, staff, body, at, mine}], me: {member, staff, banned_until}} (as devlog).
create or replace function public.article_comment_list(p_section text, p_slug text, p_limit integer default 50, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select c.* from public.devlog_comments c where c.section = p_section and c.slug = p_slug and not c.hidden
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
revoke all on function public.article_comment_list(text, text, integer, bigint) from public;
grant execute on function public.article_comment_list(text, text, integer, bigint) to anon, authenticated;

-- Post. Returns {ok: true, id} or {ok: false, reason, wait_ms?, until?}.
-- reason: login | section | slug | empty | long | banned | fast | rate | repeat | profanity | sexual | phone | rrn | email | contact | link
create or replace function public.article_comment_post(p_section text, p_slug text, p_body text)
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
  if p_section is null or p_section !~ '^[a-z][a-z0-9-]{1,23}$' then return jsonb_build_object('ok', false, 'reason', 'section'); end if;
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{0,63}$' then return jsonb_build_object('ok', false, 'reason', 'slug'); end if;
  if v_body = '' then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if char_length(v_body) > 500 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;

  perform pg_advisory_xact_lock(hashtext('devlog-comment:' || me::text)); -- one post at a time per member, every section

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

  insert into public.devlog_comments (section, slug, user_id, body, norm) values (p_section, p_slug, me, v_body, v_norm) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end; $$;
revoke all on function public.article_comment_post(text, text, text) from public, anon;
grant execute on function public.article_comment_post(text, text, text) to authenticated;

-- The devlog functions, same signatures and grants, now the 'devlog' section of the above.
create or replace function public.devlog_comment_list(p_slug text, p_limit integer default 50, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select public.article_comment_list('devlog', p_slug, p_limit, p_after);
$$;
create or replace function public.devlog_comment_post(p_slug text, p_body text)
returns jsonb language sql security definer set search_path = public, pg_temp as $$
  select public.article_comment_post('devlog', p_slug, p_body);
$$;
revoke all on function public.devlog_comment_list(text, integer, bigint) from public;
grant execute on function public.devlog_comment_list(text, integer, bigint) to anon, authenticated;
revoke all on function public.devlog_comment_post(text, text) from public, anon;
grant execute on function public.devlog_comment_post(text, text) to authenticated;

-- ── 2. Hearts ───────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.article_hearts (
  id bigint generated always as identity primary key,
  section text not null check (section ~ '^[a-z][a-z0-9-]{1,23}$'),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  user_id uuid references auth.users (id) on delete cascade,  -- a member's heart
  device text check (device ~ '^[0-9a-f]{64}$'),             -- a guest's heart: sha256 of the device token
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (device is null))
);
create unique index if not exists article_hearts_member_uq on public.article_hearts (section, slug, user_id) where user_id is not null;
create unique index if not exists article_hearts_device_uq on public.article_hearts (section, slug, device) where device is not null;
create index if not exists article_hearts_article_idx on public.article_hearts (section, slug);
alter table public.article_hearts enable row level security; -- no policies: only the functions below
revoke all on table public.article_hearts from public, anon, authenticated;

-- The stored form of a guest token, or null when the token is missing or malformed.
create or replace function public.article_heart_device(p_device text)
returns text language sql immutable set search_path = public, pg_temp as $$
  select case when p_device ~ '^[A-Za-z0-9_-]{32,64}$' then encode(sha256(convert_to(p_device, 'UTF8')), 'hex') end;
$$;
revoke all on function public.article_heart_device(text) from public, anon, authenticated;

-- Count and whether the caller (member, else this device) has hearted. Returns {count, mine}.
create or replace function public.article_heart_get(p_section text, p_slug text, p_device text default null)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with d as (select public.article_heart_device(p_device) as h)
  select jsonb_build_object(
    'count', (select count(*) from public.article_hearts a where a.section = p_section and a.slug = p_slug),
    'mine', exists (select 1 from public.article_hearts a, d
                     where a.section = p_section and a.slug = p_slug
                       and ((auth.uid() is not null and a.user_id = auth.uid()) or (d.h is not null and a.device = d.h))));
$$;
revoke all on function public.article_heart_get(text, text, text) from public;
grant execute on function public.article_heart_get(text, text, text) to anon, authenticated;

-- Set the caller's heart on or off (idempotent). Returns {ok: true, on, count} or {ok: false, reason}.
-- reason: section | slug | device (a guest without a valid token) | rate | busy (guest caps reached)
create or replace function public.article_heart_set(p_section text, p_slug text, p_on boolean, p_device text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  dh text := public.article_heart_device(p_device);
  who text;
  had_member boolean;
  had_device boolean;
begin
  if p_section is null or p_section !~ '^[a-z][a-z0-9-]{1,23}$' then return jsonb_build_object('ok', false, 'reason', 'section'); end if;
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{0,63}$' then return jsonb_build_object('ok', false, 'reason', 'slug'); end if;
  if me is null and dh is null then return jsonb_build_object('ok', false, 'reason', 'device'); end if;

  who := case when me is not null then 'u:' || me::text else 'd:' || dh end;
  if not public.rate_ok('heart:' || who, 30, interval '10 minutes') then return jsonb_build_object('ok', false, 'reason', 'rate'); end if;
  perform pg_advisory_xact_lock(hashtext('article-heart:' || who || ':' || p_section || ':' || p_slug));

  had_member := me is not null and exists (select 1 from public.article_hearts where section = p_section and slug = p_slug and user_id = me);
  had_device := dh is not null and exists (select 1 from public.article_hearts where section = p_section and slug = p_slug and device = dh);

  if coalesce(p_on, true) then
    if me is not null then
      -- a guest heart from this device becomes the member's heart
      if had_device then delete from public.article_hearts where section = p_section and slug = p_slug and device = dh; end if;
      insert into public.article_hearts (section, slug, user_id) values (p_section, p_slug, me) on conflict do nothing;
    elsif not had_device then
      if not public.rate_ok('heart_guest:' || p_section || ':' || p_slug, 200, interval '1 hour')
         or not public.rate_ok('heart_guest_all', 3000, interval '1 hour') then
        return jsonb_build_object('ok', false, 'reason', 'busy');
      end if;
      insert into public.article_hearts (section, slug, device) values (p_section, p_slug, dh) on conflict do nothing;
    end if;
  else
    delete from public.article_hearts
     where section = p_section and slug = p_slug
       and ((me is not null and user_id = me) or (dh is not null and device = dh));
  end if;

  return jsonb_build_object('ok', true, 'on', coalesce(p_on, true),
    'count', (select count(*) from public.article_hearts where section = p_section and slug = p_slug));
end; $$;
revoke all on function public.article_heart_set(text, text, boolean, text) from public;
grant execute on function public.article_heart_set(text, text, boolean, text) to anon, authenticated;

-- Rollback (the devlog functions go back to their 20271219600000 bodies: re-run that file's two function blocks):
--   drop function if exists public.article_heart_set(text, text, boolean, text);
--   drop function if exists public.article_heart_get(text, text, text);
--   drop function if exists public.article_heart_device(text);
--   drop table if exists public.article_hearts;
--   (re-create devlog_comment_list / devlog_comment_post from 20271219600000_devlog_comments.sql)
--   drop function if exists public.article_comment_post(text, text, text);
--   drop function if exists public.article_comment_list(text, text, integer, bigint);
--   -- only once no other section has comments: delete from public.devlog_comments where section <> 'devlog';
--   drop index if exists public.devlog_comments_section_slug_idx;
--   alter table public.devlog_comments drop column if exists section;
