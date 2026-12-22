-- 공유 이벤트: a member introduces PUZZLTHINK on Threads or X tagging @puzzlthink, pastes the post's link, and gets the
-- event-only profile icon ev-share 「입소문 바둑알」 (src/components/ShareEventIcon.tsx). The page side is
-- src/components/ShareEvent.tsx (popup, claim step, home strip) and src/lib/shareEvent.ts.
--
--  * Event window: share_event_end() is the one place the end lives here (2027-01-04 23:59:59 KST; the page's copy is
--    SHARE_EVENT_END in src/lib/shareEvent.ts). Claims after it are refused; icons already granted stay, and a claim
--    made before it is still settled or approved afterwards.
--  * Checking a post happens in the database through pg_net (already installed; no Worker secret involved), so the
--    browser can never grant itself the icon:
--      X        publish.x.com/oembed (public, no key) gives the post's HTML. The text before </p> (the post body, not the
--               author line) must hold @puzzlthink as a whole handle, case-insensitive → granted at once.
--      Threads  the post page itself: its og:description is the post's full text when og:url names the same post
--               (true for 40 of 40 public posts sampled on 2026-12-22). @puzzlthink in it → granted at once. A page
--               without the post's text (media-only posts, private accounts, a login wall, a fetch error) → pending
--               for the operator: scripts/share-event/review.sh.
--    A post that is there but has no tag, or is gone (404), → retry: the member can paste another link.
--    The fetch is queued by share_event_claim(); share_event_me() (polled by the page) or the review script reads the
--    answer from net._http_response and settles the claim. No answer within 90 s → pending.
--  * Limits: one icon per member; a post can back one member's claim at a time (unique post_key while checking,
--    pending or granted); per member 8 claims an hour, per IP 30, all members 600 (the pg_net queue's guard).
--  * Tables have RLS on and no grants: only these functions touch them. Account deletion removes the rows through the
--    ON DELETE CASCADE foreign keys (delete_account_data deletes the auth.users row).
--  * Deploy the frontend BEFORE applying this file: older pages do not know ev-share (they would draw a plain stone).
--
-- Apply by hand on the live DB:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101000500_share_event.sql
-- Undo: drop the functions and both tables, delete from profile_icons / stone_choices where the id is 'ev-share', and
-- take '|ev-share' out of both CHECK constraints.

-- ─── 1. Tables ──────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.share_event_claims (
  user_id uuid primary key references auth.users (id) on delete cascade,
  channel text not null check (channel in ('x', 'threads')),
  post_key text not null,                 -- 'x:<status id>' / 'threads:<post code>'
  post_url text not null,                 -- the link as checked (canonical form), for the operator
  status text not null check (status in ('checking', 'pending', 'granted', 'retry')),
  reason text,                            -- retry: no_tag / not_found / operator; pending: no_text / fetch / timeout
  request_id bigint,                      -- the pg_net request being waited for
  hops smallint not null default 0,       -- redirects followed (Threads: a renamed handle)
  claimed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz                 -- set when the operator decided
);
create unique index if not exists share_event_claims_post on public.share_event_claims (post_key)
  where status in ('checking', 'pending', 'granted');
create index if not exists share_event_claims_open on public.share_event_claims (status) where status in ('checking', 'pending');
alter table public.share_event_claims enable row level security;
revoke all on public.share_event_claims from public, anon, authenticated;

-- The popup was seen (closed or acted on) by this member; guests keep the same flag in localStorage.
create table if not exists public.share_event_seen (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.share_event_seen enable row level security;
revoke all on public.share_event_seen from public, anon, authenticated;

-- ─── 2. Icon id ev-share ────────────────────────────────────────────────────────────────────────────────────────
-- Both CHECK constraints are extended from their LIVE definitions at apply time (ids added by any other migration are
-- kept), and only if ev-share is not there yet.
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|ev-share' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'share_event: unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|ev-share)$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and pg_get_constraintdef(oid) like '%|ev-share)$%') <> 2 then
    raise exception 'share_event: icon id constraints were not extended';
  end if;
end $$;

-- ─── 3. Helpers ─────────────────────────────────────────────────────────────────────────────────────────────────
-- The event's end. The one constant on this side. plpgsql on purpose: a SQL function would be inlined into callers'
-- cached plans, so a later create or replace (moving the end) would not reach sessions that already ran a claim.
create or replace function public.share_event_end()
returns timestamptz
language plpgsql
stable
as $$ begin return timestamptz '2027-01-04 23:59:59+09'; end $$;

-- Grants ev-share (like grant_tester_icon: a revoked one comes back; seen = false so the "새 아이콘" popup shows it).
-- It goes on at once over a basic colour or an achievement badge; a contest / #1 / 2048 / mission / tester icon the
-- member shows now stays on (and is saved as their choice). They can switch in 기록실 any time.
create or replace function public.grant_share_icon(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_new boolean; v_cur text;
begin
  if p_user is null then return false; end if;
  v_cur := public.effective_stone(p_user);
  insert into public.profile_icons as i (user_id, icon) values (p_user, 'ev-share')
  on conflict (user_id, icon) do update set revoked_at = null, granted_at = now(), seen = false
   where i.revoked_at is not null
  returning true into v_new;
  if coalesce(v_new, false) then
    insert into public.stone_choices (user_id, stone)
    values (p_user, case when v_cur is null or v_cur in ('black', 'white', 'red', 'blue') or public.badge_rank(v_cur) is not null
                         then 'ev-share' else v_cur end)
    on conflict (user_id) do update set stone = excluded.stone, updated_at = now();
  end if;
  return coalesce(v_new, false);
end;
$$;

-- @puzzlthink as a whole handle (not @puzzlthink_fan), any case. HTML-escaped @ is decoded first.
create or replace function public.share_event_has_tag(p_text text)
returns boolean
language sql
immutable
as $$
  select coalesce(replace(replace(replace(p_text, '&#064;', '@'), '&#x40;', '@'), '&#64;', '@')
                  ~* '(^|[^a-z0-9_.])@puzzlthink([^a-z0-9_]|$)', false);
$$;

-- A pasted link → {channel, key, url (canonical, what we fetch), handle} or null.
--   X:       x.com / twitter.com (www., mobile.) /<handle or i or i/web>/status/<digits>
--   Threads: threads.com / threads.net (www.) /@<handle>/post/<code>
create or replace function public.share_event_parse(p_url text)
returns jsonb
language plpgsql
immutable
as $$
declare u text := btrim(coalesce(p_url, '')); m text[];
begin
  if length(u) > 400 then return null; end if;
  if u !~* '^https?://' then u := 'https://' || u; end if;
  m := regexp_match(u, '^https?://(?:www\.|mobile\.)?(?:x|twitter)\.com/(?:[A-Za-z0-9_]{1,15}|i|i/web)/status(?:es)?/([0-9]{5,25})(?:[/?#].*)?$', 'i');
  if m is not null then
    return jsonb_build_object('channel', 'x', 'key', 'x:' || m[1], 'url', 'https://x.com/i/status/' || m[1]);
  end if;
  m := regexp_match(u, '^https?://(?:www\.)?threads\.(?:com|net)/@([A-Za-z0-9._]{1,30})/post/([A-Za-z0-9_-]{5,20})(?:[/?#].*)?$', 'i');
  if m is not null then
    return jsonb_build_object('channel', 'threads', 'key', 'threads:' || m[2],
      'url', 'https://www.threads.com/@' || lower(m[1]) || '/post/' || m[2], 'code', m[2]);
  end if;
  return null;
end;
$$;

-- Queues the fetch for a claim's link. The User-Agent names the site honestly; Threads serves its page meta to it.
create or replace function public.share_event_fetch(p_channel text, p_url text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare v_headers constant jsonb := jsonb_build_object('User-Agent', 'PUZZLTHINK-share-check/1.0 (+https://puzzlthink.com)');
begin
  if p_channel = 'x' then
    return net.http_get('https://publish.x.com/oembed',
      jsonb_build_object('url', p_url, 'omit_script', '1', 'dnt', 'true'), v_headers, 8000);
  end if;
  return net.http_get(p_url, '{}'::jsonb, v_headers || jsonb_build_object('Accept-Language', 'ko,en;q=0.8'), 8000);
end;
$$;

-- What a fetched answer says: 'granted', 'retry:<reason>', 'pending:<reason>' or 'follow:<url>' (one redirect).
-- Kept apart from the claim so the test file can feed it real answers.
create or replace function public.share_event_judge(p_channel text, p_code text, p_status integer, p_body text, p_headers jsonb)
returns text
language plpgsql
immutable
as $$
declare v_html text; v_og text; v_ogurl text; v_desc text; v_loc text;
begin
  if p_status is null then return 'pending:fetch'; end if;
  if p_channel = 'x' then
    if p_status in (404, 403) then return 'retry:not_found'; end if;
    if p_status <> 200 then return 'pending:fetch'; end if;
    begin
      v_html := (p_body::jsonb) ->> 'html';
    exception when others then
      return 'pending:fetch';
    end;
    if v_html is null then return 'pending:fetch'; end if;
    -- the post body only: the author line ("— name (@handle) date") follows the first </p>
    v_html := split_part(v_html, '</p>', 1);
    return case when public.share_event_has_tag(v_html) then 'granted' else 'retry:no_tag' end;
  end if;
  -- Threads
  if p_status in (301, 302, 303, 307, 308) then
    v_loc := coalesce(p_headers ->> 'Location', p_headers ->> 'location');
    if v_loc ~ ('^https://www\.threads\.com/@[A-Za-z0-9._]{1,30}/post/' || p_code || '/?$') then return 'follow:' || v_loc; end if;
    return 'pending:fetch';
  end if;
  if p_status = 404 then return 'retry:not_found'; end if;
  if p_status <> 200 or p_body is null then return 'pending:fetch'; end if;
  v_og := (regexp_match(p_body, '<meta property="og:description" content="([^"]*)"'))[1];
  v_ogurl := (regexp_match(p_body, '<meta property="og:url" content="([^"]*)"'))[1];
  v_desc := (regexp_match(p_body, '<meta name="description" content="([^"]*)"'))[1];
  -- Only a page about this very post counts (a login wall or a generic page has no og:url naming it).
  if v_ogurl is null or position('/post/' || p_code in v_ogurl) = 0 then return 'pending:no_text'; end if;
  if public.share_event_has_tag(v_og) or public.share_event_has_tag(v_desc) then return 'granted'; end if;
  if v_og is not null then return 'retry:no_tag'; end if;
  return 'pending:no_text'; -- no og:description (media posts): the short description may have cut the tag off
end;
$$;

-- Settles a member's 'checking' claim from its pg_net answer, if the answer is in.
create or replace function public.share_event_settle(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare c public.share_event_claims; r record; v text; v_code text;
begin
  select * into c from public.share_event_claims where user_id = p_user and status = 'checking' for update;
  if not found then return; end if;
  if c.request_id is null then
    update public.share_event_claims set status = 'pending', reason = 'fetch', updated_at = now() where user_id = p_user;
    return;
  end if;
  select status_code, content, headers, timed_out, error_msg into r from net._http_response where id = c.request_id;
  if not found then
    if c.updated_at < now() - interval '90 seconds' then
      update public.share_event_claims set status = 'pending', reason = 'timeout', request_id = null, updated_at = now() where user_id = p_user;
    end if;
    return;
  end if;
  v_code := split_part(c.post_key, ':', 2);
  v := public.share_event_judge(c.channel, v_code, case when coalesce(r.timed_out, false) or r.error_msg is not null then null else r.status_code end,
                                r.content, r.headers);
  if v like 'follow:%' then
    if c.hops >= 1 then v := 'pending:fetch';
    else
      update public.share_event_claims set request_id = public.share_event_fetch(c.channel, substr(v, 8)), hops = hops + 1, updated_at = now()
       where user_id = p_user;
      return;
    end if;
  end if;
  if v = 'granted' then
    perform public.grant_share_icon(p_user);
    update public.share_event_claims set status = 'granted', reason = null, request_id = null, updated_at = now() where user_id = p_user;
  else
    update public.share_event_claims set status = split_part(v, ':', 1), reason = split_part(v, ':', 2), request_id = null, updated_at = now()
     where user_id = p_user;
  end if;
end;
$$;

-- The caller's state, for the page: { status: none|checking|pending|granted|retry, reason, channel, seen, has_icon,
-- ended, ends_at }. Settles a claim whose answer has come in.
create or replace function public.share_event_state(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'status', case when exists (select 1 from public.profile_icons i where i.user_id = p_user and i.icon = 'ev-share' and i.revoked_at is null)
                   then 'granted' else coalesce(c.status, 'none') end,
    'reason', c.reason,
    'channel', c.channel,
    'seen', exists (select 1 from public.share_event_seen s where s.user_id = p_user),
    'ended', now() > public.share_event_end(),
    'ends_at', public.share_event_end())
  from (select 1) one left join public.share_event_claims c on c.user_id = p_user;
$$;

-- ─── 4. Member RPCs ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.share_event_me()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  perform public.share_event_settle(me);
  return public.share_event_state(me);
end;
$$;

create or replace function public.share_event_mark_seen()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  insert into public.share_event_seen (user_id) values (me) on conflict (user_id) do nothing;
  return true;
end;
$$;

-- Claims the icon with a post link. Returns share_event_state(), or { error: ended | invalid | taken | busy | rate }.
create or replace function public.share_event_claim(p_url text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid(); p jsonb; c public.share_event_claims;
begin
  if me is null then raise exception 'not signed in'; end if;
  insert into public.share_event_seen (user_id) values (me) on conflict (user_id) do nothing;
  perform public.share_event_settle(me);
  if exists (select 1 from public.profile_icons i where i.user_id = me and i.icon = 'ev-share' and i.revoked_at is null) then
    return public.share_event_state(me);
  end if;
  if now() > public.share_event_end() then return jsonb_build_object('error', 'ended'); end if;
  select * into c from public.share_event_claims where user_id = me;
  if found and c.status in ('checking', 'pending') then return jsonb_build_object('error', 'busy'); end if;
  p := public.share_event_parse(p_url);
  if p is null then return jsonb_build_object('error', 'invalid'); end if;
  if exists (select 1 from public.share_event_claims o where o.post_key = p ->> 'key' and o.user_id <> me
               and o.status in ('checking', 'pending', 'granted')) then
    return jsonb_build_object('error', 'taken');
  end if;
  if not public.rate_ok('share_claim:u:' || me, 8, interval '1 hour')
     or not public.rate_ok(public.rate_ip_key('share_claim'), 30, interval '1 hour')
     or not public.rate_ok('share_claim:all', 600, interval '1 hour') then
    return jsonb_build_object('error', 'rate');
  end if;
  begin
    insert into public.share_event_claims as k (user_id, channel, post_key, post_url, status, reason, request_id, hops, claimed_at, updated_at, reviewed_at)
    values (me, p ->> 'channel', p ->> 'key', p ->> 'url', 'checking', null, public.share_event_fetch(p ->> 'channel', p ->> 'url'), 0, now(), now(), null)
    on conflict (user_id) do update set channel = excluded.channel, post_key = excluded.post_key, post_url = excluded.post_url,
      status = 'checking', reason = null, request_id = excluded.request_id, hops = 0, claimed_at = now(), updated_at = now(), reviewed_at = null;
  exception when unique_violation then
    return jsonb_build_object('error', 'taken'); -- another member claimed the same post a moment ago
  end;
  return public.share_event_state(me);
end;
$$;

-- ─── 5. Operator (scripts/share-event/review.sh; psql as postgres only) ────────────────────────────────────────
-- Settles every claim still waiting on a fetch; returns how many were looked at.
create or replace function public.share_event_settle_all()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare r record; n integer := 0;
begin
  for r in select user_id from public.share_event_claims where status = 'checking' loop
    perform public.share_event_settle(r.user_id); n := n + 1;
  end loop;
  return n;
end;
$$;

-- Approve (grant the icon) or reject (the member is asked to check again) a claim. Works after the event's end too.
create or replace function public.share_event_review(p_user uuid, p_ok boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare c public.share_event_claims;
begin
  select * into c from public.share_event_claims where user_id = p_user for update;
  if not found then return 'no claim'; end if;
  if p_ok then
    perform public.grant_share_icon(p_user);
    update public.share_event_claims set status = 'granted', reason = null, request_id = null, reviewed_at = now(), updated_at = now() where user_id = p_user;
    return 'granted';
  end if;
  update public.share_event_claims set status = 'retry', reason = 'operator', request_id = null, reviewed_at = now(), updated_at = now() where user_id = p_user;
  return 'rejected';
end;
$$;

-- ─── 6. Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.share_event_end() from public, anon, authenticated;
revoke all on function public.grant_share_icon(uuid) from public, anon, authenticated;
revoke all on function public.share_event_has_tag(text) from public, anon, authenticated;
revoke all on function public.share_event_parse(text) from public, anon, authenticated;
revoke all on function public.share_event_fetch(text, text) from public, anon, authenticated;
revoke all on function public.share_event_judge(text, text, integer, text, jsonb) from public, anon, authenticated;
revoke all on function public.share_event_settle(uuid) from public, anon, authenticated;
revoke all on function public.share_event_state(uuid) from public, anon, authenticated;
revoke all on function public.share_event_settle_all() from public, anon, authenticated;
revoke all on function public.share_event_review(uuid, boolean) from public, anon, authenticated;
revoke all on function public.share_event_me() from public, anon;
revoke all on function public.share_event_mark_seen() from public, anon;
revoke all on function public.share_event_claim(text) from public, anon;
grant execute on function public.share_event_me() to authenticated;
grant execute on function public.share_event_mark_seen() to authenticated;
grant execute on function public.share_event_claim(text) to authenticated;
