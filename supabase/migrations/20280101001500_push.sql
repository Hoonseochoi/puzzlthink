-- Web push notifications.
--
-- How a push gets out:
--   1. Something happens: a map changes hands (a trigger on the six map tables), the day opens, a region war ends, or an
--      approved news text is sent by hand. Each puts one row per member in push_queue, only for a kind the member turned on.
--   2. push_tick() (pg_cron, every minute) plans the scheduled kinds and, when somebody is due, wakes the site's Worker
--      with one pg_net request (scripts/push/README.md).
--   3. The Worker calls push_claim(token): all of a member's waiting rows become ONE message. The rules are here, not in
--      the Worker: quiet hours, the daily cap, the gap between two messages, maps taken back in the meantime.
--   4. The Worker writes the text in each device's language, encrypts and sends it, and reports with push_done(token).
--
-- The master switch is push_config.sending: 'off' (the default), 'test' (only the test message of scripts/push/push.sh) or
-- 'on'. While it is not 'on' nothing is queued, claimed or sent. push_config.asks is the switch for the ask cards.
-- Every number (quiet hours, cap, gaps, how long the ask cards wait) is a row of push_config too: change it there, no deploy.
--
-- A push must never touch a takeover: the trigger does one small insert and swallows every error, and nothing in the
-- game's transaction talks to the network.
--
-- (ad) New-game news ('news') and word of the next 퍼즐 크라임 episode ('episode') are advertising (정보통신망법 제50조): two
-- kinds, each off until the member agrees to that very one, never merged with another kind or with each other, each consent
-- and withdrawal logged with its kind, time and wording in push_news_log. The 「광고성 정보 수신거부」 button on such a push
-- stops both, without signing in (push_stop 'ads'); they go only to devices that can show that button.

-- ── settings ─────────────────────────────────────────────────────────────────────────────────────────────────────────
create table public.push_config (key text primary key, value text not null, note text);
insert into public.push_config (key, value, note) values
  ('sending', 'off', 'master switch: off | test | on'),
  ('asks', 'off', 'ask cards and the settings row on the site: off | on'),
  ('asks_app', 'off', 'ask cards inside the Play app too (see docs/play-store/08-push.md before turning on): off | on'),
  ('vapid_public', '', 'VAPID public key (base64url), set by scripts/push/push.sh'),
  ('wake_url', '', 'the Worker address push_tick wakes'),
  ('quiet_from', '21', 'KST hour from which nothing is sent'),
  ('quiet_to', '8', 'KST hour from which sending starts again'),
  ('daily_cap', '2', 'messages per member per KST day, all kinds together'),
  ('gap_min', '180', 'minutes between two messages to one member'),
  ('gather_min', '10', 'minutes a taken map waits, so a run of takeovers becomes one message'),
  ('steal_keep_hours', '48', 'a taken map not sent by then is dropped'),
  ('daily_hour', '8', 'KST hour of the daily reminder'),
  ('closing_hour', '19', 'KST hour of the last-day region war notice'),
  ('news_month_cap', '2', 'texts of one ad kind (news, episode) in any 30 days'),
  ('news_contact', '', 'the sender''s phone number or address shown in every ad push (시행령 별표 6); nothing is sent while empty'),
  ('max_devices', '10', 'devices per member'),
  ('device_keep_days', '365', 'a device not seen this long is removed'),
  ('message_keep_days', '90', 'sent messages are kept this long (their id turns news off without signing in)'),
  ('renew_months', '23', 'news consent is confirmed again after this many months (the law: every 2 years)'),
  ('ask_waits', '3,7,14,30', 'days until the next ask after the 1st, 2nd, 3rd and every later 나중에'),
  ('ask_shown_rest', '1', 'days until the next ask when a card was left unanswered'),
  ('ask_after_yes', '3', 'days until another kind is asked about after 알림 받기'),
  ('ask_same_place', '30', 'days until the place that asked last may ask again');

-- ── who gets what, where ─────────────────────────────────────────────────────────────────────────────────────────────
-- null = never asked or never answered, false = turned off (that kind is not asked about again).
create table public.push_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  steal boolean, daily boolean, region boolean, news boolean, episode boolean,
  news_at timestamptz, episode_at timestamptz,                  -- the last yes or no to that ad kind
  news_checked_at timestamptz, episode_checked_at timestamptz,  -- the last time the consent was given or confirmed
  updated_at timestamptz not null default now()
);
create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique, p256dh text not null, auth text not null,
  locale text not null default 'ko' check (locale in ('ko', 'en')),
  actions boolean not null default false,  -- can show buttons in a notification (Safari can't): ads need their 수신거부 button
  platform text not null default 'other' check (platform in ('android', 'ios', 'desktop', 'app', 'other')),
  created_at timestamptz not null default now(), seen_at timestamptz not null default now()
);
create index push_devices_user on public.push_devices (user_id);
-- Proof of consent to advertising: who, yes or no, when, where, and the words on the screen.
create table public.push_news_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('news', 'episode')),
  action text not null check (action in ('agree', 'withdraw', 'renew')),
  at timestamptz not null default now(), place text, locale text, wording text
);
create index push_news_log_user on public.push_news_log (user_id, at);

-- ── what waits, and what went out ────────────────────────────────────────────────────────────────────────────────────
create table public.push_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null, kinds text[] not null, items jsonb not null,
  state text not null default 'claimed' check (state in ('claimed', 'sent', 'failed')),
  tries smallint not null default 1,
  created_at timestamptz not null, claimed_at timestamptz not null, sent_at timestamptz, opened_at timestamptz
);
create index push_messages_user on public.push_messages (user_id, day);
create index push_messages_claimed on public.push_messages (claimed_at) where state = 'claimed';
create table public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('steal', 'daily', 'region', 'news', 'episode', 'renew', 'renew_episode', 'test')),
  item jsonb not null, dedupe text not null,
  created_at timestamptz not null default now(), due_at timestamptz not null, expires_at timestamptz not null
);
create unique index push_queue_once on public.push_queue (user_id, dedupe);
create index push_queue_due on public.push_queue (due_at);
create table public.push_news (
  id bigint generated always as identity primary key,
  kind text not null default 'news' check (kind in ('news', 'episode')),
  episode text check ((kind = 'episode') = (episode is not null)),  -- 'ep3': which one opened
  title_ko text not null, body_ko text not null, title_en text not null, body_en text not null, path text not null,
  created_at timestamptz not null default now(), approved_at timestamptz, sent_at timestamptz, queued integer
);
-- Counts only: no member, no device.
create table public.push_stats_daily (
  day date not null, event text not null, place text not null, kind text not null, count integer not null default 0,
  primary key (day, event, place, kind)
);

alter table public.push_config enable row level security;
alter table public.push_prefs enable row level security;
alter table public.push_devices enable row level security;
alter table public.push_news_log enable row level security;
alter table public.push_messages enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_news enable row level security;
alter table public.push_stats_daily enable row level security;
-- No policies and no grants: every read and write goes through the functions below.
revoke all on public.push_config, public.push_prefs, public.push_devices, public.push_news_log, public.push_messages,
  public.push_queue, public.push_news, public.push_stats_daily from public, anon, authenticated;

-- ── small helpers ────────────────────────────────────────────────────────────────────────────────────────────────────
create function public.push_cfg(p_key text) returns text language sql stable security definer set search_path to 'public', 'pg_temp' as
$$ select value from public.push_config where key = p_key $$;
create function public.push_num(p_key text) returns integer language sql stable security definer set search_path to 'public', 'pg_temp' as
$$ select value::integer from public.push_config where key = p_key $$;
create function public.push_day(p_now timestamptz) returns date language sql immutable as
$$ select (p_now at time zone 'Asia/Seoul')::date $$;
/** The moment a KST day's hour begins. */
create function public.push_at(p_day date, p_hour integer) returns timestamptz language sql immutable as
$$ select (p_day::timestamp + make_interval(hours => p_hour)) at time zone 'Asia/Seoul' $$;
/** Outside the quiet hours (21:00 to 08:00 KST). */
create function public.push_awake(p_now timestamptz) returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as
$$ select p_now >= public.push_at(public.push_day(p_now), public.push_num('quiet_to'))
      and p_now < public.push_at(public.push_day(p_now), public.push_num('quiet_from')) $$;

create function public.push_stat(p_event text, p_place text, p_kind text, p_n integer default 1) returns void
language sql security definer set search_path to 'public', 'pg_temp' as $$
  insert into public.push_stats_daily as s (day, event, place, kind, count)
  values (public.push_day(now()), p_event, coalesce(p_place, '-'), coalesce(p_kind, '-'), p_n)
  on conflict (day, event, place, kind) do update set count = s.count + excluded.count
$$;

/** The push services browsers really use: an address anywhere else is refused, so the Worker can't be sent elsewhere. */
create function public.push_endpoint_ok(p text) returns boolean language sql immutable as $$
  select length(p) between 30 and 1000 and p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/[!-~]+$'
$$;

/** The Worker's token (made by scripts/push/push.sh, kept in Supabase Vault on this side). */
create function public.push_worker(p_token text) returns void language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if length(coalesce(p_token, '')) < 32 or not exists (
    select 1 from vault.decrypted_secrets s where s.name = 'push_token'
       and extensions.digest(s.decrypted_secret, 'sha256') = extensions.digest(p_token, 'sha256')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create function public.push_member() returns uuid language plpgsql stable as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sign_in' using errcode = '42501'; end if;
  return uid;
end $$;

/** Whether the member turned this kind on. */
create function public.push_wants(p_user uuid, p_kind text) returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select p_kind = 'test' or coalesce((select case p_kind when 'steal' then p.steal when 'daily' then p.daily when 'region' then p.region
                                         when 'news' then p.news when 'renew' then p.news
                                         when 'episode' then p.episode when 'renew_episode' then p.episode end
                       from public.push_prefs p where p.user_id = p_user), false)
$$;

/** One waiting row; the same thing twice is kept once. */
create function public.push_enqueue(p_user uuid, p_kind text, p_item jsonb, p_dedupe text, p_due timestamptz, p_expires timestamptz) returns void
language sql security definer set search_path to 'public', 'pg_temp' as $$
  insert into public.push_queue (user_id, kind, item, dedupe, due_at, expires_at)
  select p_user, p_kind, p_item, p_dedupe, p_due, p_expires where p_expires > p_due
  on conflict (user_id, dedupe) do update set item = excluded.item, expires_at = excluded.expires_at
$$;

-- ── 1. a map changed hands ───────────────────────────────────────────────────────────────────────────────────────────
-- Only a real takeover raises `takeovers` in the same update (each game's finish function), so an operator giving a map
-- back, an account deletion or a first claim never sends anything.
create function public.push_on_takeover() returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_game text; v_item jsonb; v_until timestamptz := now() + make_interval(hours => public.push_num('steal_keep_hours'));
begin
  if public.push_cfg('sending') is distinct from 'on' or not public.push_wants(old.holder, 'steal') then return null; end if;
  v_game := case tg_table_name when 'slither_challenges' then 'slitherlink' when 'fog_maps' then 'fog_slither' when 'parking_lots' then 'parking'
                               when 'snug_maps' then 'puzzle_snug' when 'ice_maps' then 'ice_delivery' else to_jsonb(new) ->> 'game' end;
  v_item := jsonb_build_object('t', 'steal', 'game', v_game, 'map', new.id::text);
  if tg_table_name in ('snug_maps', 'ice_maps') then
    v_item := v_item || jsonb_build_object('day', to_jsonb(new) ->> 'day', 'slot', (to_jsonb(new) ->> 'slot')::integer);
  end if;
  -- a delivery route is over with its day: no word about it afterwards
  if tg_table_name = 'ice_maps' then v_until := least(v_until, public.ice_close((to_jsonb(new) ->> 'day')::date)); end if;
  perform public.push_enqueue(old.holder, 'steal', v_item, 'steal:' || v_game || ':' || new.id::text,
                              now() + make_interval(mins => public.push_num('gather_min')), v_until);
  return null;
exception when others then
  raise warning 'push_on_takeover: %', sqlerrm;
  return null;
end $$;

do $$ declare t text;
begin
  foreach t in array array['logic_boards', 'slither_challenges', 'fog_maps', 'parking_lots', 'snug_maps', 'ice_maps'] loop
    execute format('create trigger push_takeover after update of holder on public.%I for each row
      when (old.holder is not null and new.holder is not null and new.holder is distinct from old.holder and new.takeovers > old.takeovers)
      execute function public.push_on_takeover()', t);
  end loop;
end $$;

/** Still somebody else's: a map the member took back while the message waited is not mentioned. */
create function public.push_still_lost(p_user uuid, p_game text, p_map text) returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(case p_game
    when 'slitherlink' then (select m.holder <> p_user from public.slither_challenges m where m.id = p_map)
    when 'fog_slither' then (select m.holder <> p_user from public.fog_maps m where m.id = p_map)
    when 'parking' then (select m.holder <> p_user from public.parking_lots m where m.id = p_map::integer)
    when 'puzzle_snug' then (select m.holder <> p_user from public.snug_maps m where m.id = p_map::integer)
    when 'ice_delivery' then (select m.holder <> p_user from public.ice_maps m where m.id = p_map::integer)
    else (select m.holder <> p_user from public.logic_boards m where m.id = p_map) end, false)
$$;

-- ── 2, 3. the scheduled kinds, and housekeeping ──────────────────────────────────────────────────────────────────────
/** Once per key: true the first time this value is marked. */
create function public.push_mark(p_key text, p_value text) returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  insert into public.push_config as c (key, value, note) values ('mark_' || p_key, p_value, 'last planned')
  on conflict (key) do update set value = excluded.value where c.value is distinct from excluded.value;
  return found;
end $$;

create function public.push_plan(p_now timestamptz) returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare d date := public.push_day(p_now); s public.rw_seasons; r record; v_end timestamptz := public.push_at(d, public.push_num('quiet_from'));
        v_last date;
begin
  -- the day's reminder: the daily game the member played last, and nobody who already played one today
  if p_now >= public.push_at(d, public.push_num('daily_hour')) and p_now < v_end and public.push_mark('daily', d::text) then
    for r in
      select p.user_id, coalesce(x.game, 'puzzle_cube') as game
        from public.push_prefs p
        left join lateral (
          select g.game, g.at from (
            select 'puzzle_cube' as game, max(c.shown_at) as at from public.cube_runs c where c.user_id = p.user_id
            union all select 'puzzle_snug', max(n.started_at) from public.snug_runs n where n.user_id = p.user_id
            union all select 'parking', max(k.started_at) from public.parking_runs k where k.user_id = p.user_id
            union all select 'ice_delivery', max(i.started_at) from public.ice_runs i where i.user_id = p.user_id) g
           where g.at is not null order by g.at desc limit 1) x on true
       where p.daily and (x.at is null or x.at < public.push_at(d, 0))
    loop
      perform public.push_enqueue(r.user_id, 'daily', jsonb_build_object('t', 'daily', 'game', r.game), 'daily', p_now, v_end);
    end loop;
  end if;

  -- 지역대전: the evening of its last day
  select * into s from public.rw_seasons where finalized_at is null and starts_at <= p_now and ends_at > p_now order by starts_at desc limit 1;
  if found then
    v_last := public.push_day(s.ends_at - interval '1 second');
    if p_now >= public.push_at(v_last, public.push_num('closing_hour')) and public.push_mark('closing', s.id::text) then
      insert into public.push_queue (user_id, kind, item, dedupe, due_at, expires_at)
      select p.user_id, 'region', jsonb_build_object('t', 'closing', 'season', s.id, 'hour', extract(hour from s.ends_at at time zone 'Asia/Seoul')::integer),
             'closing:' || s.id, p_now, least(s.ends_at, v_end)
        from public.push_prefs p where p.region and least(s.ends_at, v_end) > p_now
      on conflict (user_id, dedupe) do nothing;
    end if;
  end if;
  -- and its result, for those who joined it
  select * into s from public.rw_seasons where finalized_at > p_now - interval '24 hours' and finalized_at <= p_now order by finalized_at desc limit 1;
  if found and public.push_mark('result', s.id::text) then
    insert into public.push_queue (user_id, kind, item, dedupe, due_at, expires_at)
    select p.user_id, 'region', jsonb_build_object('t', 'result', 'season', s.id, 'place', t.place, 'team', t.team), 'result:' || s.id, p_now, p_now + interval '36 hours'
      from public.push_prefs p
      join public.rw_members m on m.season = s.id and m.user_id = p.user_id
      join public.rw_results t on t.season = s.id and t.team = m.team
     where p.region
    on conflict (user_id, dedupe) do nothing;
  end if;

  -- once a day: the two-year confirmation of each ad consent, and old rows
  if public.push_awake(p_now) and public.push_mark('care', d::text) then
    insert into public.push_queue (user_id, kind, item, dedupe, due_at, expires_at)
    select p.user_id, 'renew', jsonb_build_object('t', 'renew', 'kind', 'news', 'since', public.push_day(p.news_at)), 'renew', p_now, p_now + interval '7 days'
      from public.push_prefs p where p.news and p.news_checked_at < p_now - make_interval(months => public.push_num('renew_months'))
    union all
    select p.user_id, 'renew_episode', jsonb_build_object('t', 'renew', 'kind', 'episode', 'since', public.push_day(p.episode_at)), 'renew_episode', p_now, p_now + interval '7 days'
      from public.push_prefs p where p.episode and p.episode_checked_at < p_now - make_interval(months => public.push_num('renew_months'))
    on conflict (user_id, dedupe) do nothing;
    delete from public.push_queue where expires_at < p_now;
    delete from public.push_messages where created_at < p_now - make_interval(days => public.push_num('message_keep_days'));
    delete from public.push_devices where seen_at < p_now - make_interval(days => public.push_num('device_keep_days'));
  end if;
end $$;

-- ── who is due ───────────────────────────────────────────────────────────────────────────────────────────────────────
create function public.push_due(p_now timestamptz, p_limit integer) returns setof uuid
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select x.user_id
    from (select q.user_id, min(q.due_at) as due, bool_or(q.kind = 'test') as test
            from public.push_queue q
           where q.due_at <= p_now and q.expires_at > p_now
             and (q.kind = 'test' or public.push_cfg('sending') = 'on')
             and exists (select 1 from public.push_devices d where d.user_id = q.user_id)
           group by q.user_id) x
   where public.push_cfg('sending') in ('on', 'test') and public.push_awake(p_now)
     and (x.test or (
          (select count(*) from public.push_messages m where m.user_id = x.user_id and m.day = public.push_day(p_now) and m.state <> 'failed'
              and m.kinds <> array['test']) < public.push_num('daily_cap')
          and not exists (select 1 from public.push_messages m where m.user_id = x.user_id and m.state <> 'failed' and m.kinds <> array['test']
              and m.created_at > p_now - make_interval(mins => public.push_num('gap_min')))))
   order by x.due limit p_limit
$$;

/** Every minute (pg_cron). Costs a few index reads when there is nothing to do. */
create function public.push_tick(p_now timestamptz default now()) returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_url text := public.push_cfg('wake_url'); v_token text;
begin
  if coalesce(public.push_cfg('sending'), 'off') not in ('on', 'test') then return false; end if;
  if not pg_try_advisory_xact_lock(hashtext('push_tick')) then return false; end if;
  if public.push_cfg('sending') = 'on' then
    begin perform public.push_plan(p_now); exception when others then raise warning 'push_plan: %', sqlerrm; end;
  end if;
  if not public.push_awake(p_now) then return false; end if;
  if not exists (select 1 from public.push_due(p_now, 1))
     and not exists (select 1 from public.push_messages where state = 'claimed' and claimed_at < p_now - interval '5 minutes') then return false; end if;
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'push_token';
  if coalesce(v_url, '') = '' or v_token is null then return true; end if;
  perform net.http_post(url := v_url, body := '{}'::jsonb,
                        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_token), timeout_milliseconds := 10000);
  return true;
end $$;

-- ── the Worker's two calls ───────────────────────────────────────────────────────────────────────────────────────────
create function public.push_message_json(m public.push_messages, p_now timestamptz) returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select jsonb_build_object('m', m.id, 'kinds', to_jsonb(m.kinds), 'items', m.items,
    -- a phone that is off keeps the message only until the quiet hours begin
    'ttl', greatest(60, extract(epoch from public.push_at(public.push_day(p_now), public.push_num('quiet_from')) - p_now)::integer),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'e', d.endpoint, 'p', d.p256dh, 'a', d.auth, 'l', d.locale)), '[]'::jsonb)
                  from public.push_devices d where d.user_id = m.user_id and (d.actions or not m.kinds && array['news', 'episode'])))
$$;

create function public.push_claim_at(p_now timestamptz, p_limit integer) returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_out jsonb := '[]'::jsonb; u uuid; m public.push_messages; v_kinds text[]; v_items jsonb; v_mode text := public.push_cfg('sending');
begin
  if v_mode not in ('on', 'test') or not public.push_awake(p_now) then return v_out; end if;
  perform pg_advisory_xact_lock(hashtext('push_claim'));
  -- a Worker that stopped half way: once more (the same tag replaces the notification), then it is given up
  update public.push_messages set state = 'failed' where state = 'claimed' and claimed_at < p_now - interval '5 minutes' and (tries >= 2 or day <> public.push_day(p_now));
  for m in update public.push_messages set claimed_at = p_now, tries = tries + 1
            where id in (select id from public.push_messages where state = 'claimed' and claimed_at < p_now - interval '5 minutes'
                            and (v_mode = 'on' or kinds = array['test']) order by claimed_at limit p_limit)
          returning * loop
    v_out := v_out || jsonb_build_array(public.push_message_json(m, p_now));
  end loop;

  for u in select * from public.push_due(p_now, greatest(0, p_limit - jsonb_array_length(v_out))) loop
    -- turned off meanwhile, too late, or taken back
    delete from public.push_queue q where q.user_id = u and (q.expires_at <= p_now or not public.push_wants(u, q.kind)
       or (q.kind = 'steal' and not public.push_still_lost(u, q.item ->> 'game', q.item ->> 'map')));
    -- a test, an ad and the consent notice each go alone; everything else waiting becomes one message
    if exists (select 1 from public.push_queue q where q.user_id = u and q.kind = 'test' and q.due_at <= p_now) then v_kinds := array['test'];
    elsif v_mode <> 'on' then continue;
    elsif exists (select 1 from public.push_queue q where q.user_id = u and q.kind in ('steal', 'region', 'daily') and q.due_at <= p_now) then v_kinds := array['steal', 'region', 'daily'];
    else
      v_kinds := (select array[q.kind] from public.push_queue q where q.user_id = u and q.kind in ('renew', 'renew_episode', 'news', 'episode') and q.due_at <= p_now
                   order by q.kind not like 'renew%', q.due_at, q.id limit 1);
      if v_kinds is null then continue; end if;
    end if;
    if v_kinds && array['news', 'episode'] then  -- one text a message
      delete from public.push_queue q where q.id = (select x.id from public.push_queue x where x.user_id = u and x.kind = v_kinds[1] and x.due_at <= p_now order by x.due_at, x.id limit 1)
        returning jsonb_build_array(q.item) into v_items;
    else
      select jsonb_agg(q.item order by q.created_at desc, q.id desc), array_agg(distinct q.kind) into v_items, v_kinds
        from public.push_queue q where q.user_id = u and q.kind = any (v_kinds);
      delete from public.push_queue q where q.user_id = u and q.kind = any (v_kinds);
    end if;
    insert into public.push_messages (user_id, day, kinds, items, created_at, claimed_at)
    values (u, public.push_day(p_now), v_kinds, v_items, p_now, p_now) returning * into m;
    v_out := v_out || jsonb_build_array(public.push_message_json(m, p_now));
  end loop;
  return v_out;
end $$;

create function public.push_claim(p_token text, p_limit integer default 40) returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  perform public.push_worker(p_token);
  return public.push_claim_at(now(), least(greatest(coalesce(p_limit, 40), 1), 100));
end $$;

/** [{m: message, ok: at least one device took it, gone: [device ids the push service answered 404/410 for]}] */
create function public.push_done(p_token text, p_results jsonb) returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r jsonb; m public.push_messages; k text;
begin
  perform public.push_worker(p_token);
  for r in select * from jsonb_array_elements(p_results) loop
    delete from public.push_devices d using jsonb_array_elements_text(coalesce(r -> 'gone', '[]'::jsonb)) g where d.id = g::uuid;
    if not coalesce((r ->> 'ok')::boolean, false) then continue; end if;  -- tried again after five minutes, once
    update public.push_messages set state = 'sent', sent_at = now() where id = (r ->> 'm')::uuid and state = 'claimed' returning * into m;
    if not found then continue; end if;
    foreach k in array m.kinds loop perform public.push_stat('sent', null, k); end loop;
    if m.kinds && array['renew', 'renew_episode'] then
      k := case when 'renew' = any (m.kinds) then 'news' else 'episode' end;
      update public.push_prefs set news_checked_at = case k when 'news' then now() else news_checked_at end,
             episode_checked_at = case k when 'episode' then now() else episode_checked_at end where user_id = m.user_id;
      insert into public.push_news_log (user_id, kind, action, place) values (m.user_id, k, 'renew', 'push');
    end if;
  end loop;
end $$;

-- ── the member's own calls ───────────────────────────────────────────────────────────────────────────────────────────
/** What the site needs before it asks or shows the settings; nothing about anyone else. */
create function public.push_me(p_endpoint text default null) returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := public.push_member(); p public.push_prefs;
begin
  select * into p from public.push_prefs where user_id = uid;
  return jsonb_build_object(
    'asks', public.push_cfg('asks') = 'on', 'asksApp', public.push_cfg('asks_app') = 'on', 'key', public.push_cfg('vapid_public'),
    'waits', (select jsonb_agg(w::integer) from unnest(string_to_array(public.push_cfg('ask_waits'), ',')) w),
    'shownRest', public.push_num('ask_shown_rest'), 'afterYes', public.push_num('ask_after_yes'), 'samePlace', public.push_num('ask_same_place'),
    'cap', public.push_num('daily_cap'), 'quietFrom', public.push_num('quiet_from'), 'quietTo', public.push_num('quiet_to'), 'dailyHour', public.push_num('daily_hour'),
    'steal', p.steal, 'daily', p.daily, 'region', p.region, 'news', p.news, 'newsAt', p.news_at, 'episode', p.episode, 'episodeAt', p.episode_at,
    'here', p_endpoint is not null and exists (select 1 from public.push_devices d where d.endpoint = p_endpoint and d.user_id = uid),
    'devices', (select count(*)::integer from public.push_devices d where d.user_id = uid));
end $$;

/** Whether an episode of 퍼즐 크라임 after this one is open to the caller already (then nobody asks about the next one). Says
 *  true to anything odd, so the card stays away. */
create function public.push_later_episode(p_episode text) returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select case when coalesce(p_episode, '') !~ '^ep[0-9]{1,3}$' then true else exists (
    select 1 from public.ms_episode_cfg c
     where nullif(substring(c.episode from '^ep([0-9]{1,3})$'), '')::integer > substring(p_episode from '[0-9]+')::integer and public.ms_episode_open(c.episode)) end
$$;

/** This device, for this member. A browser that changed hands moves to the member signed in now. */
create function public.push_on(p_endpoint text, p_p256dh text, p_auth text, p_locale text, p_platform text, p_actions boolean) returns void
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := public.push_member();
begin
  if not public.rate_ok('push_on:' || uid, 60, interval '1 hour') then raise exception 'rate'; end if;
  if not public.push_endpoint_ok(p_endpoint) or coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'bad_subscription';
  end if;
  insert into public.push_devices as d (user_id, endpoint, p256dh, auth, locale, platform, actions)
  values (uid, p_endpoint, p_p256dh, p_auth, case when p_locale = 'en' then 'en' else 'ko' end,
          case when p_platform in ('android', 'ios', 'desktop', 'app') then p_platform else 'other' end, coalesce(p_actions, false))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, locale = excluded.locale,
     platform = excluded.platform, actions = excluded.actions, seen_at = now();
  delete from public.push_devices where user_id = uid and id not in
    (select id from public.push_devices where user_id = uid order by seen_at desc, created_at desc limit public.push_num('max_devices'));
end $$;

/** One switch. News and episode are advertising: the answer, its time, the place and the words shown are logged. */
create function public.push_set(p_kind text, p_on boolean, p_place text default null, p_locale text default null, p_wording text default null) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := public.push_member();
begin
  perform public.push_set_for(uid, p_kind, p_on, p_place, p_locale, p_wording);
  return public.push_me();
end $$;

create function public.push_set_for(p_user uuid, p_kind text, p_on boolean, p_place text, p_locale text, p_wording text) returns boolean
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_was boolean; v_place text := case when coalesce(p_place, '') ~ '^[a-z-]{1,24}$' then p_place else 'other' end;
begin
  if p_kind not in ('steal', 'daily', 'region', 'news', 'episode') or p_on is null then raise exception 'kind'; end if;
  insert into public.push_prefs (user_id) values (p_user) on conflict (user_id) do nothing;
  select case p_kind when 'steal' then steal when 'daily' then daily when 'region' then region when 'news' then news else episode end into v_was
    from public.push_prefs where user_id = p_user for update;
  if v_was is not distinct from p_on then return false; end if;
  update public.push_prefs set
    steal = case when p_kind = 'steal' then p_on else steal end, daily = case when p_kind = 'daily' then p_on else daily end,
    region = case when p_kind = 'region' then p_on else region end, news = case when p_kind = 'news' then p_on else news end,
    episode = case when p_kind = 'episode' then p_on else episode end,
    news_at = case when p_kind = 'news' then now() else news_at end,
    news_checked_at = case when p_kind = 'news' then (case when p_on then now() end) else news_checked_at end,
    episode_at = case when p_kind = 'episode' then now() else episode_at end,
    episode_checked_at = case when p_kind = 'episode' then (case when p_on then now() end) else episode_checked_at end, updated_at = now()
   where user_id = p_user;
  if p_kind in ('news', 'episode') and (p_on or v_was) then
    insert into public.push_news_log (user_id, kind, action, place, locale, wording)
    values (p_user, p_kind, case when p_on then 'agree' else 'withdraw' end, v_place, left(p_locale, 5), left(p_wording, 600));
  end if;
  if not p_on then
    delete from public.push_queue where user_id = p_user and (kind = p_kind or (p_kind = 'news' and kind = 'renew') or (p_kind = 'episode' and kind = 'renew_episode'));
    -- everything off: the devices are not needed any more
    delete from public.push_devices d using public.push_prefs p where d.user_id = p_user and p.user_id = p_user
       and not (coalesce(p.steal, false) or coalesce(p.daily, false) or coalesce(p.region, false) or coalesce(p.news, false) or coalesce(p.episode, false));
  end if;
  if p_on or v_was then perform public.push_stat(case when p_on then 'on' else 'off' end, v_place, p_kind); end if;
  return true;
end $$;

-- ── calls that work signed out ───────────────────────────────────────────────────────────────────────────────────────
-- The key is something only this device has: the id of a message it received, or its push address. It can only turn off.
create function public.push_key_user(p_key text) returns uuid language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce((select d.user_id from public.push_devices d where d.endpoint = p_key),
                  (select m.user_id from public.push_messages m where p_key ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' and m.id::text = p_key))
$$;
/** Which kinds are on, for the settings page of a device that is signed out. */
create function public.push_peek(p_key text) returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select jsonb_build_object('steal', coalesce(p.steal, false), 'daily', coalesce(p.daily, false), 'region', coalesce(p.region, false), 'news', coalesce(p.news, false), 'episode', coalesce(p.episode, false))
    from public.push_prefs p where p.user_id = public.push_key_user(p_key)
$$;
/** Turns one kind off, or 'ads' (both ad kinds: the 수신거부 button on either), or 'all'. The answer carries the time, for the confirmation on screen. */
create function public.push_stop(p_key text, p_kind text, p_place text default 'push', p_locale text default null) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := public.push_key_user(p_key); k text;
begin
  if u is null then return jsonb_build_object('ok', false); end if;
  if p_kind not in ('steal', 'daily', 'region', 'news', 'episode', 'ads', 'all') then raise exception 'kind'; end if;
  foreach k in array case p_kind when 'all' then array['steal', 'daily', 'region', 'news', 'episode'] when 'ads' then array['news', 'episode'] else array[p_kind] end loop
    if p_kind not in ('ads', 'all') or public.push_wants(u, k) then perform public.push_set_for(u, k, false, p_place, p_locale, null); end if;
  end loop;
  return jsonb_build_object('ok', true, 'kind', p_kind, 'at', now());
end $$;
/** Signing out: this device gets nothing more. */
create function public.push_drop(p_endpoint text) returns void language sql security definer set search_path to 'public', 'pg_temp' as
$$ delete from public.push_devices where endpoint = p_endpoint $$;
/** The browser renewed its subscription (pushsubscriptionchange). */
create function public.push_swap(p_old text, p_endpoint text, p_p256dh text, p_auth text) returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not public.push_endpoint_ok(p_endpoint) or coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{22}$'
     or exists (select 1 from public.push_devices where endpoint = p_endpoint) then return false; end if;
  update public.push_devices set endpoint = p_endpoint, p256dh = p_p256dh, auth = p_auth, seen_at = now() where endpoint = p_old;
  return found;
end $$;
/** A notification was tapped: counted once per message. */
create function public.push_opened(p_msg uuid) returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_kinds text[]; k text;
begin
  update public.push_messages set opened_at = now() where id = p_msg and opened_at is null returning kinds into v_kinds;
  if not found then return; end if;
  foreach k in array v_kinds loop perform public.push_stat('opened', null, k); end loop;
end $$;
/** What happened to an ask card, by place and kind. Counts only. */
create function public.push_count(p_event text, p_place text, p_kind text) returns void language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if p_event not in ('shown', 'yes', 'later', 'refused', 'dismissed', 'failed', 'howto') or coalesce(p_place, '') !~ '^[a-z-]{1,24}$'
     or p_kind not in ('steal', 'daily', 'region', 'news', 'episode') then return; end if;
  if not public.rate_ok(public.rate_ip_key('push'), 120, interval '1 hour') then return; end if;
  if p_event = 'shown' and p_place not in ('map-taken', 'my-maps', 'cube-done', 'maps-done', 'region-try', 'new-done', 'episode-done') then return; end if;
  perform public.push_stat(p_event, p_place, p_kind);
end $$;

-- ── 4. the ads, by hand (scripts/push/news.sh) ─────────────────────────────────────────────────────────────────
create function public.push_news_send(p_id bigint, p_now timestamptz default now()) returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare n public.push_news; v_n integer;
begin
  select * into n from public.push_news where id = p_id for update;
  if not found then raise exception 'no such news'; end if;
  if n.approved_at is null then raise exception 'not approved by the owner yet'; end if;
  if n.sent_at is not null then raise exception 'already sent at %', n.sent_at; end if;
  if public.push_cfg('sending') <> 'on' then raise exception 'sending is off'; end if;
  if public.push_cfg('news_contact') = '' then raise exception 'news_contact is empty: the law asks for the sender''s phone number or address'; end if;
  if (select count(*) from public.push_news where kind = n.kind and sent_at > p_now - interval '30 days') >= public.push_num('news_month_cap') then
    raise exception 'news_month_cap reached: % in the last 30 days', public.push_num('news_month_cap');
  end if;
  -- a next episode is news only once every member can play it
  if n.kind = 'episode' and not (exists (select 1 from public.ms_episode_cfg c where c.episode = n.episode and c.access = 'series')
      and exists (select 1 from public.puzzle_crime_cfg c where c.id and (c.open_to_all or c.open_to_members))) then
    raise exception '% is not open to every member yet', n.episode;
  end if;
  insert into public.push_queue (user_id, kind, item, dedupe, due_at, expires_at)
  select p.user_id, n.kind, jsonb_build_object('t', 'news', 'kind', n.kind, 'id', n.id, 'ko', jsonb_build_array(n.title_ko, n.body_ko), 'en', jsonb_build_array(n.title_en, n.body_en), 'path', n.path, 'contact', public.push_cfg('news_contact')),
         'news:' || n.id, p_now, p_now + interval '3 days'
    from public.push_prefs p
   where public.push_wants(p.user_id, n.kind) and exists (select 1 from public.push_devices d where d.user_id = p.user_id and d.actions)
     -- not to those who played it early
     and (n.kind <> 'episode' or not exists (select 1 from public.ms_runs r where r.user_id = p.user_id and r.episode = n.episode))
  on conflict (user_id, dedupe) do nothing;
  get diagnostics v_n = row_count;
  update public.push_news set sent_at = p_now, queued = v_n where id = n.id;
  return v_n;
end $$;

-- ── grants ───────────────────────────────────────────────────────────────────────────────────────────────────────────
do $$ declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'push\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.push_me(text), public.push_later_episode(text), public.push_on(text, text, text, text, text, boolean), public.push_set(text, boolean, text, text, text) to authenticated;
grant execute on function public.push_peek(text), public.push_stop(text, text, text, text), public.push_drop(text), public.push_swap(text, text, text, text),
  public.push_opened(uuid), public.push_count(text, text, text), public.push_claim(text, integer), public.push_done(text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
