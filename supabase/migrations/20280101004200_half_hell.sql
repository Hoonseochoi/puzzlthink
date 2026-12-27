-- 퍼즐하프: painted shapes, HELL shapes inside solo, the icon hf-radiant (찬란한 반반), and the news of a new batch of shapes.
--
-- 1. half_shapes.art = painted parts of a shape (shapeArt.ts readArt), handed out with it; skins may name a filling.
-- 2. HELL (half_hell_shapes, half_hell_tries): a few monsters of their own, never in 오늘의 하프 nor in the normal pile, not in its
--    count or ranking. A member picks one; the server turns it by a random angle and hands it out: that is the try. 'hell_tries'
--    (3 unless set) tries a day (KST), one a shape a day, one cut each. A try left open can be cut for a day after it was opened.
--    The turn is made on whole numbers (half_spin), so the page and the server measure the same outline.
--    50.0 : 50.0 (half_tol) gives hf-radiant, by the rules of solo: not under 'min_cut_ms', not to a member who is void there.
--    'hell_off' = 1 closes it. half_hell_watch(near) shows how members cut there; half_solo_void(user) takes a member out.
-- 3. News: members with 100 solo clears are told once that shapes arrived: 'news_after' = the last id before the batch,
--    'news_until' (yyyymmdd) = the last day of telling, 'news_show' = ids to show a glimpse of. half_solo.news_seen keeps who knows.
-- 4. Icon CHECKs and badge_rank are patched from the LIVE definitions (the migration stops if they are not what it expects).
--
-- Not applied automatically: run by hand on supabase-db, before or after the frontend (either works without the other). The
-- private seed (shapes, days, settings) goes in AFTER the frontend. Running it twice changes nothing.
-- Undo: 'hell_off' = 1 and delete 'news_until'; to remove it all drop the half_hell* and half_news* functions and tables.
begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. shapes with painted parts
alter table public.half_shapes add column if not exists art text;
alter table public.half_shapes drop constraint if exists half_shapes_art_check;
alter table public.half_shapes add constraint half_shapes_art_check check (art ~ '^[#~*@][-0-9a-f #~*@;|.]*$' and length(art) < 40000);
alter table public.half_shapes drop constraint if exists half_shapes_skin_check;
alter table public.half_shapes add constraint half_shapes_skin_check check (skin ~ '^[a-z]+/[a-z]+(/[a-z]?(/[a-z]+)?)?$');   -- stuff/tone/x or temper/filling

create or replace function public.half_shape_view(s public.half_shapes, p_idx integer) returns jsonb language sql immutable as $$
  select jsonb_build_object('idx', p_idx, 'ko', s.ko, 'en', s.en, 'level', s.level, 'skin', s.skin, 'rings', s.rings, 'art', s.art)
$$;

do $$
declare def text := pg_get_constraintdef((select oid from pg_constraint where conrelid = 'public.half_config'::regclass and conname = 'half_config_key_check'));
begin
  if position('hell_tries' in def) = 0 then
    if position('''solo_off''::text' in def) = 0 then raise exception 'half_hell: unexpected half_config_key_check: %', def; end if;
    alter table public.half_config drop constraint half_config_key_check;
    execute 'alter table public.half_config add constraint half_config_key_check ' ||
      replace(def, '''solo_off''::text', '''solo_off''::text, ''hell_tries''::text, ''hell_off''::text, ''news_after''::text, ''news_until''::text, ''news_show''::text');
  end if;
end $$;

-- ------------------------------------------------------------------ 2. HELL
create table if not exists public.half_hell_shapes (
  id smallint primary key,
  ko text not null,
  en text not null,
  skin text not null check (skin ~ '^[a-z]+/[a-z]+(/[a-z]?(/[a-z]+)?)?$'),
  rings text not null check (rings ~ '^[0-9]+( [0-9]+)+(\|[0-9]+( [0-9]+)+)*$'),   -- inside a circle round the middle of the stage, so that any turn fits
  art text check (art ~ '^[#~*@][-0-9a-f #~*@;|.]*$' and length(art) < 40000)
);
create table if not exists public.half_hell_tries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.half_solo(user_id) on delete cascade,
  day date not null,                                              -- KST day it was opened
  shape_id smallint not null references public.half_hell_shapes(id),
  turn int not null check (turn between 0 and 3599),              -- tenths of a degree
  opened_at timestamptz not null,
  ax int, ay int, bx int, by int,
  tool text check (tool in ('swipe', 'line')),
  share int check (share between 0 and 100000),
  err int check (err between 0 and 50000),
  ms int,
  cut_at timestamptz,
  unique (user_id, day, shape_id)
);
create index if not exists half_hell_best on public.half_hell_tries (user_id, shape_id, err) where cut_at is not null;
create index if not exists half_hell_close on public.half_hell_tries (err) where cut_at is not null;
alter table public.half_solo add column if not exists news_seen int;   -- the 'news_after' of the last news read
alter table public.half_hell_shapes enable row level security;
alter table public.half_hell_tries enable row level security;
revoke all on table public.half_hell_shapes, public.half_hell_tries from public, anon, authenticated;

-- "x y x y|x y …" turned about the middle of the stage, on whole numbers.
create or replace function public.half_spin(p text, p_turn integer) returns text language plpgsql immutable as $$
declare w float8 := p_turn * pi() / 1800; cs float8 := cos(w); sn float8 := sin(w); ring text; a float8[]; o text[]; done text[] := '{}'; i int;
begin
  foreach ring in array string_to_array(p, '|') loop
    a := string_to_array(ring, ' ')::float8[]; o := '{}'; i := 1;
    while i < array_length(a, 1) loop
      o := o || (round(5000 + (a[i] - 5000) * cs - (a[i + 1] - 5000) * sn))::int::text || (round(5000 + (a[i] - 5000) * sn + (a[i + 1] - 5000) * cs))::int::text;
      i := i + 2;
    end loop;
    done := done || array_to_string(o, ' ');
  end loop;
  return array_to_string(done, '|');
end $$;
-- The painted parts with it: "colour rings;colour rings;@x y r".
create or replace function public.half_spin_art(p text, p_turn integer) returns text language sql immutable set search_path = public as $$
  select string_agg(case when q.part like '@%' then '@' || public.half_spin(split_part(substr(q.part, 2), ' ', 1) || ' ' || split_part(q.part, ' ', 2), p_turn) || ' ' || split_part(q.part, ' ', 3)
                         else split_part(q.part, ' ', 1) || ' ' || public.half_spin(substr(q.part, strpos(q.part, ' ') + 1), p_turn) end, ';' order by q.i)
    from unnest(string_to_array(p, ';')) with ordinality q(part, i)
$$;

create or replace function public.half_hell_on() returns boolean language sql stable security definer set search_path = public as $$
  select public.half_solo_open() and exists (select 1 from public.half_hell_shapes) and not exists (select 1 from public.half_config c where c.key = 'hell_off' and btrim(c.value) = '1')
$$;
create or replace function public.half_hell_max() returns integer language sql stable security definer set search_path = public as $$
  select coalesce((select btrim(c.value)::int from public.half_config c where c.key = 'hell_tries' and btrim(c.value) ~ '^[0-9]{1,2}$'), 3)
$$;
-- Where a member is in HELL: tries left today, and for every shape touched the best cut, how often, and today's try.
create or replace function public.half_hell_state(p_user uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('tries', public.half_hell_max(), 'tol', public.half_tol(), 'resets', public.half_ms(public.half_close(public.half_today())), 'now', public.half_ms(public.half_now()),
    'left', case when p_user is null then null else greatest(0, public.half_hell_max() - (select count(*)::int from public.half_hell_tries t where t.user_id = p_user and t.day = public.half_today())) end,
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', q.shape_id, 'n', q.n, 'best', q.best, 'today', q.today) order by q.shape_id), '[]'::jsonb)
               from (select t.shape_id, (count(t.cut_at))::int as n, min(t.err) as best,
                            max(case when t.day = public.half_today() then case when t.cut_at is null then 'open' else 'cut' end end) as today
                       from public.half_hell_tries t where t.user_id = p_user group by t.shape_id) q))
$$;

-- The pictures (they never change, so the page asks once), and the state.
create or replace function public.half_hell_list() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.rate_ok(public.rate_ip_key('half_hell_list'), 300, interval '1 hour') then raise exception 'rate'; end if;
  if not public.half_hell_on() then return '[]'::jsonb; end if;
  return (select jsonb_agg(jsonb_build_object('id', h.id, 'ko', h.ko, 'en', h.en, 'skin', h.skin, 'rings', h.rings, 'art', h.art) order by h.id) from public.half_hell_shapes h);
end $$;
create or replace function public.half_hell() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.rate_ok(public.rate_ip_key('half'), 600, interval '1 hour') then raise exception 'rate'; end if;
  return jsonb_build_object('open', public.half_hell_on(), 'shapes', (select count(*)::int from public.half_hell_shapes)) || public.half_hell_state(auth.uid());
end $$;

-- Opens a shape: this spends the try. The same shape again on the same day gives the same try back while it is not cut.
create or replace function public.half_hell_take(p_shape integer) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := public.half_member(); h public.half_hell_shapes; r public.half_hell_tries; now_ timestamptz := public.half_now(); today_ date := public.half_today();
begin
  if not public.rate_ok(public.rate_ip_key('half'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.half_hell_on() then raise exception 'not_ready'; end if;
  select * into h from public.half_hell_shapes where id = p_shape;
  if not found then raise exception 'not_found'; end if;
  insert into public.half_solo (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from public.half_solo where user_id = uid for update;   -- one at a time for each member
  select * into r from public.half_hell_tries t where t.user_id = uid and t.day = today_ and t.shape_id = h.id;
  if found and r.cut_at is not null then raise exception 'closed'; end if;
  if r.id is null then
    if (select count(*) from public.half_hell_tries t where t.user_id = uid and t.day = today_) >= public.half_hell_max() then raise exception 'closed'; end if;
    insert into public.half_hell_tries (user_id, day, shape_id, turn, opened_at) values (uid, today_, h.id, floor(random() * 3600)::int, now_) returning * into r;
  end if;
  return public.half_hell_state(uid) || jsonb_build_object('try', r.id, 'shape', jsonb_build_object('idx', h.id, 'ko', h.ko, 'en', h.en, 'level', 3, 'skin', h.skin,
    'rings', public.half_spin(h.rings, r.turn), 'art', public.half_spin_art(h.art, r.turn)));
end $$;

-- The one cut of a try. Sent twice (a bad line), the second gets the answer of the first.
create or replace function public.half_hell_cut(p_try uuid, p_cut integer[], p_tool text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); s public.half_solo; r public.half_hell_tries; now_ timestamptz := public.half_now(); v_share int; v_was int; badges text[] := '{}';
begin
  if not public.rate_ok(public.rate_ip_key('half_solo'), 2400, interval '1 hour') then raise exception 'rate'; end if;
  select * into s from public.half_solo where user_id = uid for update;
  select * into r from public.half_hell_tries where id = p_try and user_id = uid for update;
  if r.id is null then raise exception 'not_found'; end if;
  select min(t.err) into v_was from public.half_hell_tries t where t.user_id = uid and t.shape_id = r.shape_id and t.cut_at is not null and t.id <> r.id;
  if r.cut_at is null then
    if not public.half_hell_on() or r.opened_at < now_ - interval '1 day' then raise exception 'closed'; end if;
    if p_cut is null or coalesce(array_length(p_cut, 1), 0) <> 4 or array_position(p_cut, null) is not null
       or exists (select 1 from unnest(p_cut) v where v < -10000 or v > 20000) then raise exception 'cut'; end if;
    if (p_cut[3] - p_cut[1])::float8 ^ 2 + (p_cut[4] - p_cut[2])::float8 ^ 2 < 1000000 then raise exception 'cut'; end if;
    select public.half_split(public.half_spin(h.rings, r.turn), p_cut[1], p_cut[2], p_cut[3], p_cut[4]) into v_share from public.half_hell_shapes h where h.id = r.shape_id;
    if v_share < 50 or v_share > 99950 then return jsonb_build_object('ok', false, 'why', 'miss'); end if;
    update public.half_hell_tries set ax = p_cut[1], ay = p_cut[2], bx = p_cut[3], by = p_cut[4], tool = case when p_tool = 'line' then 'line' else 'swipe' end, share = v_share, err = abs(v_share - 50000),
           ms = least(2000000000, greatest(0, extract(epoch from now_ - r.opened_at) * 1000))::int, cut_at = now_ where id = r.id returning * into r;
    if r.err < public.half_tol() and not s.void then
      begin
        if r.ms >= public.half_cfg('min_cut_ms') and public.grant_badge(uid, 'hf-radiant') then badges := badges || 'hf-radiant'::text; end if;
      exception when others then raise warning 'half hell badge: %', sqlerrm;   -- an icon never stops the cut
      end;
    end if;
  end if;
  return public.half_hell_state(uid) || jsonb_build_object('ok', true, 'share', r.share, 'err', r.err, 'exact', r.err < public.half_tol(), 'was', v_was, 'badges', to_jsonb(badges));
end $$;

-- For a look (operator only): how each member cuts in HELL. near = cuts with an error under p_near.
create or replace function public.half_hell_watch(p_near integer) returns table (user_id uuid, nickname text, cuts integer, exact integer, near integer, median_err integer, best integer, median_ms integer, fastest integer, lines integer, first_cut timestamptz, last_cut timestamptz, solo_acc integer, void boolean)
language sql stable security definer set search_path = public as $$
  select t.user_id, public.half_nick(t.user_id), count(*)::int, (count(*) filter (where t.err < public.half_tol()))::int, (count(*) filter (where t.err < p_near))::int,
         (percentile_cont(0.5) within group (order by t.err))::int, min(t.err), (percentile_cont(0.5) within group (order by t.ms))::int, min(t.ms), (count(*) filter (where t.tool = 'line'))::int,
         min(t.cut_at), max(t.cut_at), public.half_mean_acc(s.sum_err, s.cuts), s.void
    from public.half_hell_tries t join public.half_solo s on s.user_id = t.user_id where t.cut_at is not null
   group by t.user_id, s.sum_err, s.cuts, s.void order by 4 desc, 6
$$;

-- ------------------------------------------------------------------ 3. the news of new shapes
create or replace function public.half_news() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v_after int; v_until text; v_show text; n int;
begin
  if uid is null then return null; end if;
  select btrim(c.value)::int into v_after from public.half_config c where c.key = 'news_after' and btrim(c.value) ~ '^[0-9]{1,6}$';
  select btrim(c.value) into v_until from public.half_config c where c.key = 'news_until' and btrim(c.value) ~ '^[0-9]{8}$';
  select c.value into v_show from public.half_config c where c.key = 'news_show';
  if v_after is null or v_until is null or to_char(public.half_today(), 'YYYYMMDD') > v_until or not public.half_solo_open() then return null; end if;
  if not exists (select 1 from public.half_solo s where s.user_id = uid and s.cleared >= 100 and s.news_seen is distinct from v_after) then return null; end if;
  select count(*)::int into n from public.half_shapes s where s.id > v_after;
  if n = 0 then return null; end if;
  return jsonb_build_object('n', n, 'hell', case when public.half_hell_on() then (select count(*)::int from public.half_hell_shapes) else 0 end,
    'shapes', (select coalesce(jsonb_agg(public.half_shape_view(s, s.id)), '[]'::jsonb) from public.half_shapes s where s.id::text = any (regexp_split_to_array(btrim(coalesce(v_show, '')), '[ ,]+'))));
end $$;
create or replace function public.half_news_read() returns void language sql security definer set search_path = public as $$
  update public.half_solo set news_seen = (select btrim(c.value)::int from public.half_config c where c.key = 'news_after' and btrim(c.value) ~ '^[0-9]{1,6}$') where user_id = auth.uid()
$$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like 'half\_hell%' or p.proname like 'half\_news%' or p.proname like 'half\_spin%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.half_hell(), public.half_hell_list() to anon, authenticated;
grant execute on function public.half_hell_take(integer), public.half_hell_cut(uuid, integer[], text), public.half_news(), public.half_news_read() to authenticated;

-- ------------------------------------------------------------------ 4. the icon
do $$
declare rec record; def text; was constant text := 'hf-(clear|first|exact)'; ids constant text := 'hf-(clear|first|exact|radiant)'; anchor constant text := '    when p_icon = ''hf-exact'' then 98';
begin
  for rec in select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as d from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    if position(ids in rec.d) > 0 then continue; end if;
    if position(was in rec.d) = 0 then raise exception 'half_hell: unexpected % definition: %', rec.conname, rec.d; end if;
    execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
    execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, replace(rec.d, was, ids));
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('hf-radiant' in def) = 0 then
    if position(anchor in def) = 0 then raise exception 'half_hell: unexpected badge_rank: %', def; end if;
    execute replace(def, anchor, '    when p_icon = ''hf-radiant'' then 140' || chr(10) || anchor);
  end if;
end $$;

-- Checks (each raises when something did not land).
do $$
declare c text; sq constant text := '2000 2000 8000 2000 8000 6000 2000 6000'; k int;
begin
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if (select bool_and(i ~ re) is not true or 'hf-x' ~ re from unnest(array['hf-clear', 'hf-first', 'hf-exact', 'hf-radiant']) i,
               lateral (select substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') as re) q group by re) then raise exception 'half_hell: % does not take hf-radiant', c; end if;
  end loop;
  if public.badge_rank('hf-radiant') <= public.badge_rank('hf-exact') or public.badge_rank('hf-exact') <> 98 then raise exception 'half_hell: badge_rank'; end if;
  if public.half_spin(sq, 0) <> sq or public.half_spin(sq, 900) <> '8000 2000 8000 8000 4000 8000 4000 2000' or public.half_spin_art('#aabbcc ' || sq || ';@2000 2000 700', 900) <> '#aabbcc 8000 2000 8000 8000 4000 8000 4000 2000;@8000 2000 700'
    then raise exception 'half_hell: spin'; end if;
  for k in 0 .. 35 loop if abs(public.half_split(public.half_spin(sq, k * 100), 5000, 5000, 5000 + round(4000 * cos(k * pi() / 18))::int, 5000 + round(4000 * sin(k * pi() / 18))::int) - 50000) < 20000 then raise exception 'half_hell: areas'; end if; end loop;
end $$;

notify pgrst, 'reload schema';
commit;
