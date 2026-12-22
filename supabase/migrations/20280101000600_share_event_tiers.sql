-- 공유 이벤트, two rewards (owner, 12/22: "a급을 기본으로 주고 우수 게시글을 이거준다고 하자"):
--   ev-share-a 「소문 바둑알」 (A tier)  every verified claim (X oEmbed, Threads page, or the operator's approve)
--   ev-share   「입소문 바둑알」 (S tier) only 우수 게시글: the operator picks them with share_event_best()
-- On top of 20280101000500_share_event.sql (applied). The page side: src/lib/shareEvent.ts, src/components/ShareEvent.tsx,
-- src/components/ShareEventIcon.tsx (EvShareStone / EvShareAStone).
--
--  * grant_share_icon(uuid) now grants ev-share-a, so share_event_settle() and share_event_review() (which call it)
--    grant A without being redefined.
--  * share_event_claim() and share_event_state() look at ev-share-a (or ev-share) for "already has the reward", and the
--    state adds has_a / has_s.
--  * share_event_best(user) grants ev-share to a member whose claim is granted; it works after the event's end (the
--    picks may come after 1/4). Operator-only, like share_event_review.
--  * Deploy the frontend BEFORE applying this file: older pages do not know ev-share-a (they would draw a plain stone).
--
-- Apply by hand on the live DB:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101000600_share_event_tiers.sql
-- Undo: re-apply 20280101000500_share_event.sql's grant_share_icon / share_event_state / share_event_claim, drop
-- share_event_best(uuid), delete from profile_icons / stone_choices where the id is 'ev-share-a', and take
-- '|ev-share-a' out of both CHECK constraints.

-- ─── 1. Icon id ev-share-a ──────────────────────────────────────────────────────────────────────────────────────
-- Both CHECK constraints are extended from their LIVE definitions at apply time, and only if ev-share-a is not there.
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|ev-share-a' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'share_event_tiers: unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|ev-share-a)$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and pg_get_constraintdef(oid) like '%|ev-share-a)$%') <> 2 then
    raise exception 'share_event_tiers: icon id constraints were not extended';
  end if;
end $$;

-- ─── 2. Granting ────────────────────────────────────────────────────────────────────────────────────────────────
-- Grants an event icon (a revoked one comes back; seen = false so the "새 아이콘" popup shows it). It goes on at once
-- over a basic colour, an achievement badge or a lower event icon (S over A); a contest / #1 / 2048 / mission / tester
-- icon the member shows now stays on (and is saved as their choice).
create or replace function public.grant_share_event_icon(p_user uuid, p_icon text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_new boolean; v_cur text;
begin
  if p_user is null or p_icon not in ('ev-share-a', 'ev-share') then return false; end if;
  v_cur := public.effective_stone(p_user);
  insert into public.profile_icons as i (user_id, icon) values (p_user, p_icon)
  on conflict (user_id, icon) do update set revoked_at = null, granted_at = now(), seen = false
   where i.revoked_at is not null
  returning true into v_new;
  if coalesce(v_new, false) then
    insert into public.stone_choices (user_id, stone)
    values (p_user, case when v_cur is null or v_cur in ('black', 'white', 'red', 'blue') or public.badge_rank(v_cur) is not null
                              or (p_icon = 'ev-share' and v_cur = 'ev-share-a')
                         then p_icon else v_cur end)
    on conflict (user_id) do update set stone = excluded.stone, updated_at = now();
  end if;
  return coalesce(v_new, false);
end;
$$;

-- Every verified claim: the A icon (share_event_settle and share_event_review call this).
create or replace function public.grant_share_icon(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$ begin return public.grant_share_event_icon(p_user, 'ev-share-a'); end $$;

-- ─── 3. The page's state ────────────────────────────────────────────────────────────────────────────────────────
-- { status: none|checking|pending|granted|retry, reason, channel, seen, has_a, has_s, ended, ends_at }.
-- granted = the A icon (or the S icon) is held.
create or replace function public.share_event_state(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with h as (
    select exists (select 1 from public.profile_icons i where i.user_id = p_user and i.icon = 'ev-share-a' and i.revoked_at is null) as a,
           exists (select 1 from public.profile_icons i where i.user_id = p_user and i.icon = 'ev-share' and i.revoked_at is null) as s
  )
  select jsonb_build_object(
    'status', case when h.a or h.s then 'granted' else coalesce(c.status, 'none') end,
    'reason', c.reason,
    'channel', c.channel,
    'seen', exists (select 1 from public.share_event_seen s where s.user_id = p_user),
    'has_a', h.a,
    'has_s', h.s,
    'ended', now() > public.share_event_end(),
    'ends_at', public.share_event_end())
  from h left join public.share_event_claims c on c.user_id = p_user;
$$;

-- ─── 4. Claiming: "already has the reward" is now the A (or S) icon ────────────────────────────────────────────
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
  if exists (select 1 from public.profile_icons i where i.user_id = me and i.icon in ('ev-share-a', 'ev-share') and i.revoked_at is null) then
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

-- ─── 5. Operator: 우수 게시글 → the S icon (scripts/share-event/review.sh best <id>) ──────────────────────────────
-- Only for a member whose claim is granted (their post was verified). Works after the event's end.
create or replace function public.share_event_best(p_user uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.share_event_claims where user_id = p_user and status = 'granted') then return 'no granted claim'; end if;
  if exists (select 1 from public.profile_icons where user_id = p_user and icon = 'ev-share' and revoked_at is null) then return 'already S'; end if;
  perform public.grant_share_event_icon(p_user, 'ev-share');
  return 'granted S';
end;
$$;

-- ─── 6. Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.grant_share_event_icon(uuid, text) from public, anon, authenticated;
revoke all on function public.grant_share_icon(uuid) from public, anon, authenticated;
revoke all on function public.share_event_state(uuid) from public, anon, authenticated;
revoke all on function public.share_event_best(uuid) from public, anon, authenticated;
revoke all on function public.share_event_claim(text) from public, anon;
grant execute on function public.share_event_claim(text) to authenticated;
