-- Rate limits for public write RPCs, a name filter for free-text names and titles, and generated default
-- nicknames (a new member no longer shows up under their Google name).
--
-- Limits are far above normal play. Members are counted per account, guests per client IP (Cloudflare's
-- cf-connecting-ip, stored only as a hash in a row that expires within two windows). Without that header (local
-- stacks) the IP limits are skipped. Counters skip quietly when over; actions a player takes raise
-- 'rate_limited' (or return {error: 'rate'}) so the page can say so.

-- ── 1. Fixed-window counters ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.rate_buckets (
  key text not null,
  bucket bigint not null,
  n integer not null default 0,
  expires_at timestamptz not null,
  primary key (key, bucket)
);
alter table public.rate_buckets enable row level security; -- no policies: only the functions below touch it
revoke all on table public.rate_buckets from public, anon, authenticated;
create index if not exists rate_buckets_expires on public.rate_buckets (expires_at);

-- Counts one call under p_key; true while the count in the current window is at most p_max. A null key is never
-- limited (no IP known).
create or replace function public.rate_ok(p_key text, p_max integer, p_window interval)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  secs bigint := greatest(1, extract(epoch from p_window)::bigint);
  b bigint := floor(extract(epoch from clock_timestamp()) / secs)::bigint;
  used integer;
begin
  if p_key is null then return true; end if;
  insert into public.rate_buckets as r (key, bucket, n, expires_at)
  values (p_key, b, 1, to_timestamp((b + 2) * secs))
  on conflict (key, bucket) do update set n = r.n + 1
  returning r.n into used;
  if random() < 0.005 then delete from public.rate_buckets where expires_at < now(); end if;
  return used <= p_max;
end $$;

-- The caller's IP as Cloudflare saw it (the API is only reachable through Cloudflare, which sets this header).
create or replace function public.rate_client_ip()
returns text
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select nullif(btrim((nullif(current_setting('request.headers', true), '')::json) ->> 'cf-connecting-ip'), '');
$$;

-- '<scope>:ip:<hash>' for the caller's IP, or null when it is not known.
create or replace function public.rate_ip_key(p_scope text)
returns text
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select case when ip is null then null else p_scope || ':ip:' || md5(ip) end from (select public.rate_client_ip() as ip) x;
$$;

-- ── 2. Names: the lounge word filter plus names only staff may use ──────────────────────────────────────
-- Staff and brand names, checked on the name with spaces and symbols taken out ("운 영 자", "PUZZL.THINK").
-- Latin words only as whole words, so "badminton" is fine.
create or replace function public.name_reserved(p_name text)
returns boolean
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  select public.lounge_norm(p_name) ~ '(운영자|운영진|운영팀|관리자|어드민|개발자|스태프|퍼띵|퍼즐띵크|퍼즐씽크|puzzl?e?think)'
      or lower(normalize(coalesce(p_name, ''), NFKC)) ~ '(^|[^a-z])(admin|administrator|moderator|staff|official|operator)([^a-z]|$)';
$$;

-- Null when the name (or title) may be shown; otherwise why not: 'not_allowed' (word filter) or 'reserved'.
create or replace function public.name_problem(p_name text, p_uid uuid default null)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when public.lounge_check(p_name) is not null then 'not_allowed'
    when public.name_reserved(p_name) and not exists (select 1 from public.lounge_staff s where s.user_id = p_uid) then 'reserved'
  end;
$$;

-- A member's display name: their profile nickname, or null.
create or replace function public.member_nick(p_uid uuid)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select nullif(left(btrim(p.nickname), 16), '') from public.profiles p where p.id = p_uid;
$$;

-- ── 3. Generated default nicknames ("불쌍한 고양이47"), the same words as the nickname prompt ────────────
create or replace function public.gen_nickname()
returns text
language plpgsql
volatile
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  adj text[] := array['불쌍한', '배고픈', '졸린', '용감한', '수줍은', '심심한', '똑똑한', '느긋한', '수상한', '행복한', '엉뚱한', '날쌘'];
  ani text[] := array['고양이', '강아지', '판다', '수달', '너구리', '펭귄', '햄스터', '여우', '부엉이', '거북이', '코알라', '다람쥐'];
  n text;
begin
  for i in 1..12 loop
    n := adj[1 + floor(random() * 12)::int] || ' ' || ani[1 + floor(random() * 12)::int]
         || (case when i <= 6 then 10 + floor(random() * 90)::int else 1000 + floor(random() * 9000)::int end)::text;
    if not exists (select 1 from public.profiles where lower(btrim(nickname)) = lower(n)) then return n; end if;
  end loop;
  return n;
end $$;

-- New members start with a generated nickname (nickname_set stays false, so the nickname prompt still opens).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.profiles (id, email, full_name, nickname, avatar_url, last_seen_at)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    public.gen_nickname(),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    now()
  ) on conflict (id) do nothing;
  return new;
end; $$;

create or replace function public.touch_profile(p_full_name text default null, p_avatar_url text default null)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    insert into public.profiles (id, email, full_name, nickname, avatar_url, last_seen_at)
    select u.id, u.email, coalesce(p_full_name, u.raw_user_meta_data->>'full_name'), public.gen_nickname(), p_avatar_url, now()
      from auth.users u where u.id = auth.uid()
    on conflict (id) do nothing;
  end if;
  update public.profiles
     set full_name = coalesce(p_full_name, full_name),
         avatar_url = coalesce(p_avatar_url, avatar_url),
         last_seen_at = now()
   where id = auth.uid();
end; $$;

-- Nicknames: staff and brand names are refused like filtered words (same error, same message on the page).
create or replace function public.update_profile(p_nickname text, p_show_in_hall boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  wanted text := nullif(left(btrim(coalesce(p_nickname, '')), 16), '');
begin
  if auth.uid() is null then return; end if;
  if wanted is not null and public.name_problem(wanted, auth.uid()) is not null then
    raise exception 'nickname_not_allowed';
  end if;
  if wanted is not null and exists (
    select 1 from public.profiles where lower(btrim(nickname)) = lower(wanted) and id <> auth.uid()
  ) then
    raise exception 'nickname_taken';
  end if;
  update public.profiles
     set nickname = coalesce(wanted, nickname),
         nickname_set = nickname_set or wanted is not null,
         show_in_hall = coalesce(p_show_in_hall, show_in_hall)
   where id = auth.uid();
end; $$;

-- ── 4. 네모 세기 도전장: members post under their nickname, guests' names are filtered; per-user/IP caps ──
create or replace function public.nemo_duel_create(p_seed bigint, p_difficulty text, p_count integer, p_name text, p_correct integer, p_ms integer)
returns text
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  new_id text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  me uuid := auth.uid();
  v_name text := coalesce(public.member_nick(me), btrim(p_name));
begin
  if p_difficulty not in ('easy', 'normal', 'hard') or p_count not between 1 and 30 or not public.nemo_run_ok(p_count, p_correct, p_ms, v_name) then
    raise exception 'invalid';
  end if;
  if public.name_problem(v_name, me) is not null then raise exception 'name_not_allowed'; end if;
  if me is not null then
    if not public.rate_ok('duel:u:' || me, 5, interval '10 minutes') or not public.rate_ok('duel_day:u:' || me, 30, interval '1 day') then
      raise exception 'rate_limited';
    end if;
  elsif not public.rate_ok(public.rate_ip_key('duel'), 5, interval '10 minutes') or not public.rate_ok(public.rate_ip_key('duel_day'), 30, interval '1 day') then
    raise exception 'rate_limited';
  end if;
  insert into public.nemo_duels (id, seed, difficulty, count, creator) values (new_id, p_seed, p_difficulty, p_count, v_name);
  insert into public.nemo_duel_runs (duel_id, name, user_id, correct, ms) values (new_id, v_name, me, p_correct, p_ms);
  return new_id;
end; $$;

create or replace function public.nemo_duel_submit(p_id text, p_name text, p_correct integer, p_ms integer)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  d public.nemo_duels;
  me uuid := auth.uid();
  v_name text := coalesce(public.member_nick(me), btrim(p_name));
begin
  select * into d from public.nemo_duels where id = p_id;
  if not found or not public.nemo_run_ok(d.count, p_correct, p_ms, v_name) then raise exception 'invalid'; end if;
  if public.name_problem(v_name, me) is not null then v_name := 'Guest'; end if;
  if not public.rate_ok(coalesce('duel_run:u:' || me, public.rate_ip_key('duel_run')), 60, interval '1 hour') then
    raise exception 'rate_limited';
  end if;
  insert into public.nemo_duel_runs (duel_id, name, user_id, correct, ms) values (p_id, v_name, me, p_correct, p_ms);
  return (select count(*) + 1 from public.nemo_duel_runs r where r.duel_id = p_id and (r.correct > p_correct or (r.correct = p_correct and r.ms < p_ms)))::int;
end; $$;

-- The challenge page and its share image: a creator name the filter refuses is not drawn.
create or replace function public.nemo_duel_get(p_id text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select jsonb_build_object(
    'id', d.id, 'seed', d.seed, 'difficulty', d.difficulty, 'count', d.count,
    'creator', case when public.lounge_check(d.creator) is null then d.creator else 'Guest' end, 'created_at', d.created_at,
    'creator_run', (select jsonb_build_object('correct', r.correct, 'ms', r.ms) from public.nemo_duel_runs r where r.duel_id = d.id order by r.id limit 1),
    'total', (select count(*) from public.nemo_duel_runs r where r.duel_id = d.id),
    'runs', coalesce((select jsonb_agg(x) from (
      select r.name, r.correct, r.ms from public.nemo_duel_runs r where r.duel_id = d.id order by r.correct desc, r.ms asc, r.id limit 20) x), '[]'::jsonb))
  from public.nemo_duels d where d.id = p_id;
$$;

-- ── 5. Bug reports: per member and per guest IP, guests with their own site-wide budget ─────────────────
create or replace function public.submit_bug_report(p_game text, p_category text, p_message text, p_contact_email text default null, p_page_url text default null, p_user_agent text default null, p_screen text default null, p_locale text default null)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare me uuid := auth.uid();
begin
  if length(btrim(coalesce(p_message, ''))) < 5 then return false; end if;
  if me is not null then
    if not public.rate_ok('bug:u:' || me, 10, interval '1 hour') or not public.rate_ok('bug_day:u:' || me, 30, interval '1 day') then
      raise exception 'rate_limited';
    end if;
    if (select count(*) from public.bug_reports where created_at > now() - interval '1 minute' and user_id is not null) >= 20 then return false; end if;
  else
    if not public.rate_ok(public.rate_ip_key('bug'), 3, interval '1 hour') then raise exception 'rate_limited'; end if;
    if (select count(*) from public.bug_reports where created_at > now() - interval '1 hour' and user_id is null) >= 10 then return false; end if;
  end if;
  insert into public.bug_reports (game, category, message, contact_email, page_url, user_agent, screen, locale, user_id)
  values (
    left(coalesce(p_game, 'unknown'), 40), left(coalesce(p_category, 'other'), 40), left(btrim(p_message), 4000),
    nullif(left(btrim(coalesce(p_contact_email, '')), 200), ''), left(p_page_url, 500), left(p_user_agent, 500),
    left(p_screen, 40), left(p_locale, 10), me
  );
  return true;
end; $$;

-- ── 6. Counters (stats only): per-IP caps, over them the call is simply not counted ─────────────────────
create or replace function public.record_visit(p_increment boolean default true)
returns table(today bigint, total bigint)
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_day date := (now() at time zone 'Asia/Seoul')::date;
begin
  perform public.rank_snapshot_ensure();
  if p_increment and public.rate_ok(public.rate_ip_key('visit'), 300, interval '1 hour') then
    insert into public.daily_visits (day, count) values (v_day, 1)
    on conflict (day) do update set count = public.daily_visits.count + 1;
  end if;
  return query
    select coalesce((select d.count from public.daily_visits d where d.day = v_day), 0)::bigint,
           coalesce((select sum(d.count) from public.daily_visits d), 0)::bigint;
end; $$;

create or replace function public.online_ping(p_id text)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $_$
declare n integer;
begin
  if p_id is null or length(p_id) < 8 or length(p_id) > 64 or p_id !~ '^[A-Za-z0-9-]+$' then
    return null;
  end if;
  -- A tab pings every 120 s (30 an hour); 1,200 an hour is about 40 tabs behind one IP.
  if public.rate_ok(public.rate_ip_key('online'), 1200, interval '1 hour') then
    insert into public.online_heartbeats (id, last_seen) values (p_id, now())
    on conflict (id) do update set last_seen = excluded.last_seen;
  end if;
  if random() < 0.02 then
    delete from public.online_heartbeats where last_seen < now() - interval '10 minutes';
  end if;
  select count(*) into n from public.online_heartbeats where last_seen > now() - interval '240 seconds';
  return n;
end; $_$;

create or replace function public.count_play(p_game text, p_mode text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if p_game not in ('proposition_go', 'wallgo', 'janggi', 'heavy13', 'sudoku', 'russian_roulette', 'russian_janggi', 'blind_gomoku', 'laser_janggi', 'nemo_count', 'black_white', 'black_white_2', 'piggy_bank', 'hexagon', 'gyulhap', 'indian_poker', 'slitherlink', 'wallgo2', 'nine_mens_morris', 'flip_omok', 'monorail', 'two_sided_poker', 'masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'four_three', 'magicswap', 'merge2048', 'point_omok', 'hit_stay', 'mine_oblivion', 'time_auction', 'sniper_holdem', 'card_janggi', 'color_link_duel', 'gradation', 'equation_signal', 'equation_tower', 'hidden_word', 'hidden_word_plus')
     or p_mode not in ('ai', 'friend', 'solo') then
    return;
  end if;
  if not public.rate_ok(public.rate_ip_key('play'), 600, interval '1 hour') then return; end if;
  insert into public.game_plays_daily (day, game, mode, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_game, p_mode, 1)
  on conflict (day, game, mode) do update set count = public.game_plays_daily.count + 1;
end; $$;

create or replace function public.count_ad_event(p_campaign text, p_place text, p_event text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $_$
begin
  if p_campaign !~ '^[a-z0-9_]{1,32}$' or p_place !~ '^[a-z_]{1,16}$' or p_event not in ('impression', 'click', 'dismiss') then return; end if;
  if not public.rate_ok(public.rate_ip_key('ad_' || p_event), case when p_event = 'impression' then 600 else 60 end, interval '1 hour') then return; end if;
  insert into public.ad_events_daily (day, campaign, place, event, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_campaign, p_place, p_event, 1)
  on conflict (day, campaign, place, event) do update set count = public.ad_events_daily.count + 1;
end; $_$;

create or replace function public.count_app_event(p_event text, p_platform text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if p_event not in ('shown_top', 'shown_game', 'click', 'accepted', 'installed', 'open') then return; end if;
  if not public.rate_ok(public.rate_ip_key('app_event'), 300, interval '1 hour') then return; end if;
  insert into public.app_events_daily (day, event, platform, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_event, case when p_platform in ('android', 'ios', 'desktop') then p_platform else 'other' end, 1)
  on conflict (day, event, platform) do update set count = public.app_events_daily.count + 1;
end; $$;

create or replace function public.count_support_click(p_place text, p_page text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $_$
begin
  if p_place !~ '^[a-z_]{1,24}$' then return; end if;
  if not public.rate_ok(public.rate_ip_key('support'), 60, interval '1 hour') then return; end if;
  insert into public.support_clicks_daily (day, place, page, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_place, left(coalesce(regexp_replace(p_page, '[^a-z0-9/_-]', '', 'g'), ''), 40), 1)
  on conflict (day, place, page) do update set count = public.support_clicks_daily.count + 1;
end; $_$;

-- ── 7. Open rooms: listed under the host's nickname, titles filtered, at most 3 live rooms per member ─────
alter table public.open_rooms add column if not exists host_uid uuid;
create index if not exists open_rooms_host_uid on public.open_rooms (host_uid, updated_at);

create or replace function public.open_room_put(p_game text, p_code text, p_token text, p_variant integer, p_host text, p_players integer, p_capacity integer, p_title text default ''::text, p_app text default null::text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $_$
declare
  me uuid := auth.uid();
  v_host text;
  v_title text := left(btrim(coalesce(p_title, '')), 30);
begin
  if me is null then return; end if;
  if p_game !~ '^[a-zA-Z0-9]{2,24}$' or p_code !~ '^[a-z0-9]{4,6}$' or length(p_token) not between 8 and 64 then return; end if;
  if p_game = any (public.open_room_app_only()) and p_app is distinct from 'play' then return; end if;
  -- The list shows the member's nickname, whatever the page sent.
  v_host := coalesce(public.member_nick(me), nullif(left(btrim(p_host), 16), ''), '?');
  if public.name_problem(v_host, me) is not null then v_host := 'Player'; end if;
  if v_title <> '' and public.name_problem(v_title, me) is not null then raise exception 'room_title_not_allowed'; end if;
  if not exists (select 1 from public.open_rooms where game = p_game and code = p_code and token = p_token) then
    -- A new listing: a member keeps at most 3 rooms listed at once and opens at most 30 an hour.
    if (select count(*) from public.open_rooms
         where host_uid = me and updated_at > now() - interval '90 seconds' and not (game = p_game and code = p_code)) >= 3
       or not public.rate_ok('open_room:u:' || me, 30, interval '1 hour') then
      raise exception 'rate_limited';
    end if;
  end if;
  delete from public.open_rooms where updated_at < now() - interval '10 minutes';
  insert into public.open_rooms (game, code, token, variant, host, players, capacity, title, updated_at, host_uid)
  values (p_game, p_code, p_token, greatest(0, least(p_variant, 9)), v_host,
          greatest(1, least(p_players, 12)), greatest(1, least(p_capacity, 12)), v_title, now(), me)
  on conflict (game, code) do update
    set token = excluded.token, variant = excluded.variant, host = excluded.host, players = excluded.players, capacity = excluded.capacity,
        title = excluded.title, updated_at = now(), host_uid = excluded.host_uid
    where public.open_rooms.token = excluded.token or public.open_rooms.updated_at < now() - interval '45 seconds';
end; $_$;

-- ── 8. 히든 워드: 라이어 friend rooms: 10 an hour per member; guests' names filtered ────────────────────
create or replace function public.hwl_create(p_key text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare c text;
begin
  if auth.uid() is null then return jsonb_build_object('error', 'login'); end if;
  if p_key is null or length(p_key) < 16 then return jsonb_build_object('error', 'invalid'); end if;
  if not public.rate_ok('hwl_create:u:' || auth.uid(), 10, interval '1 hour') then return jsonb_build_object('error', 'rate'); end if;
  delete from public.hwl_rooms where touched_at < now() - interval '6 hours';
  c := public.hwl_new_code();
  insert into public.hwl_rooms (code, kind, host_seat) values (c, 'friend', 0);
  insert into public.hwl_members (code, seat, uid, name, key_hash) values (c, 0, auth.uid(), public.hwl_nick(p_name), md5(p_key));
  return jsonb_build_object('code', c, 'seat', 0);
end $$;

-- Members appear under their nickname; a guest's typed name is used only if the filter lets it through.
create or replace function public.hwl_nick(p_name text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select left(coalesce(nullif(btrim(p.nickname), ''),
                       case when public.name_problem(btrim(p_name), auth.uid()) is null then nullif(btrim(p_name), '') end,
                       'Player'), 16)
    from (select 1) one left join public.profiles p on p.id = auth.uid();
$$;

-- ── Grants: helpers are internal; the RPCs keep the callers they had ────────────────────────────────────
revoke all on function public.rate_ok(text, integer, interval) from public, anon, authenticated;
revoke all on function public.rate_client_ip() from public, anon, authenticated;
revoke all on function public.rate_ip_key(text) from public, anon, authenticated;
revoke all on function public.name_reserved(text) from public, anon, authenticated;
revoke all on function public.name_problem(text, uuid) from public, anon, authenticated;
revoke all on function public.member_nick(uuid) from public, anon, authenticated;
revoke all on function public.gen_nickname() from public, anon, authenticated;
grant execute on function public.rate_ok(text, integer, interval), public.rate_client_ip(), public.rate_ip_key(text),
  public.name_reserved(text), public.name_problem(text, uuid), public.member_nick(uuid), public.gen_nickname() to service_role;

revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to service_role;

revoke all on function public.touch_profile(text, text) from public, anon;
grant execute on function public.touch_profile(text, text) to authenticated, service_role;
revoke all on function public.update_profile(text, boolean) from public, anon;
grant execute on function public.update_profile(text, boolean) to authenticated, service_role;

revoke all on function public.nemo_duel_create(bigint, text, integer, text, integer, integer) from public;
grant execute on function public.nemo_duel_create(bigint, text, integer, text, integer, integer) to anon, authenticated, service_role;
revoke all on function public.nemo_duel_submit(text, text, integer, integer) from public;
grant execute on function public.nemo_duel_submit(text, text, integer, integer) to anon, authenticated, service_role;
revoke all on function public.nemo_duel_get(text) from public;
grant execute on function public.nemo_duel_get(text) to anon, authenticated, service_role;
revoke all on function public.submit_bug_report(text, text, text, text, text, text, text, text) from public;
grant execute on function public.submit_bug_report(text, text, text, text, text, text, text, text) to anon, authenticated, service_role;

revoke all on function public.open_room_put(text, text, text, integer, text, integer, integer, text, text) from public, anon;
grant execute on function public.open_room_put(text, text, text, integer, text, integer, integer, text, text) to authenticated, service_role;
revoke all on function public.hwl_create(text, text) from public, anon;
grant execute on function public.hwl_create(text, text) to authenticated, service_role;
revoke all on function public.hwl_nick(text) from public, anon, authenticated;
grant execute on function public.hwl_nick(text) to service_role;

revoke all on function public.record_visit(boolean) from public;
grant execute on function public.record_visit(boolean) to anon, authenticated, service_role;
revoke all on function public.online_ping(text) from public;
grant execute on function public.online_ping(text) to anon, authenticated, service_role;
revoke all on function public.count_play(text, text) from public;
grant execute on function public.count_play(text, text) to anon, authenticated, service_role;
revoke all on function public.count_ad_event(text, text, text) from public;
grant execute on function public.count_ad_event(text, text, text) to anon, authenticated, service_role;
revoke all on function public.count_app_event(text, text) from public;
grant execute on function public.count_app_event(text, text) to anon, authenticated, service_role;
revoke all on function public.count_support_click(text, text) from public;
grant execute on function public.count_support_click(text, text) to anon, authenticated, service_role;
