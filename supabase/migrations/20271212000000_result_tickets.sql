-- Server-side result validation.
--
-- A game result is saved by report_game_result(ticket, …): the ticket comes from start_game_ticket() when the game
-- page opens (or when the previous game of that game was saved, or explicitly when a run starts), is the caller's,
-- is used once, and must be old enough for the game. The server sets played_at, keeps only known detail keys
-- (bounded size), and marks item-assisted games itself. The result row takes the ticket's id.
--
-- Safe to apply before the new client is live: the old direct insert keeps working while
-- result_flags.legacy_insert is true (it now gets a server played_at and a size cap).
-- After the new client is deployed and old tabs have had time to reload:
--   update public.result_flags set legacy_insert = false;      -- instant, reversible
-- and later apply 20271212000100_result_tickets_close.sql (drops the insert policy and the table grants).
--
-- Also here:
--   claim_icon_2048 gives nothing without a saved valid run (the icons arrive with the saved run).
--   히든 워드 AI games started signed out are bound to the browser that started them (p_key), like hw_open_*.

begin;

-- ---------------------------------------------------------------------------------------------------------------
-- Flag for the grace window
create table if not exists public.result_flags (
  id boolean primary key default true check (id),
  legacy_insert boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.result_flags (id) values (true) on conflict do nothing;
alter table public.result_flags enable row level security;
revoke all on public.result_flags from public, anon, authenticated;

create or replace function public.results_legacy_open()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select legacy_insert from public.result_flags where id), false);
$$;

-- Direct inserts from the browser roles (not from SECURITY DEFINER functions, which run as their owner):
-- refused once the flag is off; until then the server sets played_at and caps the size.
create or replace function public.results_direct_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    if not public.results_legacy_open() then
      raise exception 'results are saved through report_game_result' using errcode = '42501';
    end if;
    new.played_at := now();
    if octet_length(coalesce(new.detail, '{}'::jsonb)::text) > 131072 then
      raise exception 'detail too large' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists results_direct_guard on public.game_results;
create trigger results_direct_guard before insert on public.game_results
  for each row execute function public.results_direct_guard();

-- ---------------------------------------------------------------------------------------------------------------
-- Tickets
create table if not exists public.game_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,  -- null: issued signed out, then bound by client_key
  client_key uuid,
  game text not null check (game ~ '^[a-z0-9_]{2,40}$'),
  mode text check (mode in ('ai', 'friend', 'solo')),
  level text check (length(level) <= 16),
  issued_at timestamptz not null default now(),
  used_at timestamptz,
  check (user_id is not null or client_key is not null)
);
create index if not exists game_tickets_user_idx on public.game_tickets (user_id, issued_at);
create index if not exists game_tickets_issued_idx on public.game_tickets (issued_at);
alter table public.game_tickets enable row level security;  -- no policies: functions only
revoke all on public.game_tickets from public, anon, authenticated;

-- Seconds that must pass between a ticket and its result. Set well under the fastest real games of the last
-- 60 days (gaps between a player's results, per game and level).
create or replace function public.result_floor_seconds(p_game text, p_mode text, p_result text, p_detail jsonb)
returns integer language sql immutable set search_path = public as $$
  select case
    when p_mode = 'solo' then case
      when p_game = 'gyulhap' and p_detail ->> 'mode' = 'challenge10' then 590
      when p_game = 'gyulhap' and p_detail ->> 'mode' = 'challenge5' then 290
      when p_game in ('hexagon', 'equation_signal', 'equation_tower') and p_detail ->> 'mode' = 'challenge' then 30
      when p_game = 'nemo_count' and p_detail ->> 'mode' is null then 20
      when p_game = 'sudoku' and p_result = 'win' then 5
      else 1 end
    when p_mode = 'ai' and p_result = 'win' and coalesce(p_detail ->> 'difficulty', p_detail ->> 'level', '') in ('hard', 'hell') then
      case when p_game in ('janggi', 'russian_janggi', 'monorail', 'indian_poker') then 5 else 10 end
    else 2 end;
$$;

-- Known detail keys only, scalars short, arrays/objects only where a game sends them. `replay` only for a hell clear.
create or replace function public.result_detail_clean(p_game text, p_mode text, p_result text, p_detail jsonb)
returns jsonb language plpgsql immutable set search_path = public as $$
declare
  out jsonb := '{}'::jsonb; k text; v jsonb; t text;
  scalar_keys constant text[] := array[
    'against','ai','answers','attempted','avgMs','blasts','board','chips','colors','correct','day','difficulty',
    'durationMs','ending','exits','fastestMs','first','flips','format','found','gaveUp','gid','guesses','hands','hint',
    'hints','humans','items','kind','left','level','max','minus','minutes','mission','mistakes','mode','moves','ms',
    'mustChange','open','opp','opponent','out','overtime','ownBlasts','par','peeksUsed','penalty','perfect','persona',
    'pieces','place','players','problems','rank','reason','resign','resigned','role','round','rounds','rules','score',
    'seconds','sets','size','skipped','solved','source','stoneHints','style','through','tier','timeMs','tokens',
    'total','treasures','turnSec','turns','voided','wrong'];
  array_keys constant text[] := array['vs','fives','endings','wins','opponents','scores'];
begin
  if p_detail is null or jsonb_typeof(p_detail) <> 'object' then return out; end if;
  for k, v in select * from jsonb_each(p_detail) loop
    t := jsonb_typeof(v);
    if k = any (scalar_keys) then
      if t in ('number', 'boolean', 'null') or (t = 'string' and length(v #>> '{}') <= 64) then out := out || jsonb_build_object(k, v); end if;
    elsif k = 'vs' then
      if t = 'array' and jsonb_array_length(v) <= 8
         and not exists (select 1 from jsonb_array_elements(v) e where jsonb_typeof(e) <> 'string'
                           or (e #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
        out := out || jsonb_build_object(k, v);
      end if;
    elsif k = any (array_keys) then
      if t = 'array' and jsonb_array_length(v) <= 16 and octet_length(v::text) <= 512 then out := out || jsonb_build_object(k, v); end if;
    elsif k = 'itemUse' then
      if t = 'object' and octet_length(v::text) <= 512 then out := out || jsonb_build_object(k, v); end if;
    elsif k = 'replay' then
      if t in ('array', 'object') and public.is_hell_clear(p_game, p_mode, p_result, p_detail) then out := out || jsonb_build_object(k, v); end if;
    end if;
  end loop;
  return out;
end $$;

-- A ticket for one game. Signed out: bound to the caller's client key (the result is saved after signing in).
-- Returns null when refused (too many tickets).
create or replace function public.start_game_ticket(p_game text, p_mode text default null, p_level text default null, p_key uuid default null)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); tid uuid;
begin
  if p_game is null or p_game !~ '^[a-z0-9_]{2,40}$' then return null; end if;
  if p_mode is not null and p_mode not in ('ai', 'friend', 'solo') then return null; end if;
  if p_level is not null and length(p_level) > 16 then return null; end if;
  if uid is null and p_key is null then return null; end if;
  if uid is not null then
    if (select count(*) from public.game_tickets where user_id = uid and issued_at > now() - interval '1 hour') >= 300 then return null; end if;
  else
    if (select count(*) from public.game_tickets where user_id is null and client_key = p_key and issued_at > now() - interval '1 hour') >= 300
       or (select count(*) from public.game_tickets where user_id is null and issued_at > now() - interval '1 minute') >= 600 then
      return null;
    end if;
  end if;
  if random() < 0.01 then
    delete from public.game_tickets where issued_at < now() - interval '14 days' or (used_at is not null and used_at < now() - interval '2 days');
  end if;
  insert into public.game_tickets (user_id, client_key, game, mode, level)
  values (uid, case when uid is null then p_key end, p_game, p_mode, p_level)
  returning id into tid;
  return tid;
end $$;

-- Saves one finished game for the signed-in caller. Returns {ok: true} or {error: …}; nothing is saved on an error,
-- and the ticket stays unused unless it was spent.
create or replace function public.report_game_result(p_ticket uuid, p_game text, p_mode text, p_result text, p_detail jsonb default '{}'::jsonb, p_key uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t public.game_tickets; d jsonb; lv text; elapsed numeric; n integer;
begin
  if uid is null then return jsonb_build_object('error', 'login'); end if;
  if p_mode not in ('ai', 'friend', 'solo') or p_result not in ('win', 'loss', 'draw') then return jsonb_build_object('error', 'invalid'); end if;
  if p_detail is not null and octet_length(p_detail::text) > 131072 then return jsonb_build_object('error', 'size'); end if;
  select * into t from public.game_tickets
   where id = p_ticket and used_at is null and issued_at > now() - interval '14 days'
     and (user_id = uid or (user_id is null and p_key is not null and client_key = p_key))
   for update;
  if not found then return jsonb_build_object('error', 'ticket'); end if;
  if t.game <> p_game or (t.mode is not null and t.mode <> p_mode) then return jsonb_build_object('error', 'ticket'); end if;

  d := public.result_detail_clean(p_game, p_mode, p_result, coalesce(p_detail, '{}'::jsonb));
  lv := coalesce(d ->> 'difficulty', d ->> 'level');
  if t.level is not null and lv is distinct from t.level then return jsonb_build_object('error', 'level'); end if;
  if octet_length(d::text) > (case when d ? 'replay' then 131072 else 4096 end) then return jsonb_build_object('error', 'size'); end if;

  elapsed := extract(epoch from now() - t.issued_at);
  if elapsed < public.result_floor_seconds(p_game, p_mode, p_result, d) then return jsonb_build_object('error', 'fast'); end if;
  -- A run's own length can't be longer than the time since its ticket (2048's speed check reads it).
  if (d ->> 'durationMs') ~ '^[0-9]{1,12}$' and (d ->> 'durationMs')::numeric > elapsed * 1000 then
    d := d || jsonb_build_object('durationMs', floor(elapsed * 1000)::bigint);
  end if;
  -- Items bought during this game (since its ticket, or for this match id) mark it, whatever the browser sent.
  select count(*) into n from public.item_uses u
   where u.user_id = uid and u.game = p_game and (u.used_at >= t.issued_at or (d ->> 'gid' is not null and u.match = d ->> 'gid'));
  if n > 0 then d := d || jsonb_build_object('items', greatest(n, coalesce(case when (d ->> 'items') ~ '^[0-9]{1,4}$' then (d ->> 'items')::int end, 0))); end if;

  update public.game_tickets set used_at = now(), user_id = uid where id = t.id;
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
  values (t.id, uid, p_game, p_mode, p_result, d, now());
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.results_legacy_open() from public;
grant execute on function public.results_legacy_open() to anon, authenticated;  -- read by the insert trigger as the inserting role
revoke all on function public.results_direct_guard(), public.result_floor_seconds(text, text, text, jsonb),
  public.result_detail_clean(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.start_game_ticket(text, text, text, uuid), public.report_game_result(uuid, text, text, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.start_game_ticket(text, text, text, uuid) to anon, authenticated;
grant execute on function public.report_game_result(uuid, text, text, text, jsonb, uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 2048 icons: nothing without a saved, valid run (the saved run's trigger grants them).
create or replace function public.claim_icon_2048(p_max integer default 2048)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_saved integer;
begin
  if auth.uid() is null or p_max is null or p_max < 2048 or p_max > 131072 then return false; end if;
  select max((r.detail ->> 'max')::int) into v_saved
    from public.game_results r
   where r.user_id = auth.uid() and r.game = 'merge2048' and (r.detail ->> 'max') ~ '^[0-9]{1,7}$'
     and not (r.detail ? 'voided') and public.m2_run_ok(r.detail);
  if v_saved is null or v_saved < 2048 then return false; end if;
  return public.grant_icons_2048(auth.uid(), least(p_max, v_saved));
end $$;
revoke all on function public.claim_icon_2048(integer) from public, anon;
grant execute on function public.claim_icon_2048(integer) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 히든 워드 AI: a game started signed out belongs to the browser key that started it.
alter table public.hw_games add column if not exists client_key uuid;

-- A signed-out game's key matches (games from before keys: only while the grace flag is on).
create or replace function public.hw_key_ok(p_stored uuid, p_given uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case when p_stored is null then public.results_legacy_open() else p_given is not null and p_given = p_stored end;
$$;
revoke all on function public.hw_key_ok(uuid, uuid) from public, anon, authenticated;

drop function if exists public.hw_start(text);
create or replace function public.hw_start(p_level text default 'basic', p_key uuid default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare lv text := public.hw_level(p_level); d jsonb; s jsonb; gid uuid;
begin
  -- 히든 워드 확장판 is for signed-in members
  if lv = 'plus' and auth.uid() is null then return jsonb_build_object('error', 'login'); end if;
  delete from public.hw_games where updated_at < now() - interval '2 days';
  d := public.hw_deal(lv);
  if d is null then return jsonb_build_object('error', 'unavailable'); end if;
  s := jsonb_build_object('phase', 'envelope', 'level', lv, 'envelopes', d -> 'envelopes', 'hand', '[]'::jsonb,
    'first', case when random() < 0.5 then 'set' else 'guess' end, 'round', 1, 'turnNo', 0,
    'me', 0, 'ai', 0, 'history', '[]'::jsonb, 'deadline', null, 'seed', floor(random() * 1000000)::int);
  insert into public.hw_games (user_id, state, client_key) values (auth.uid(), s, p_key) returning id into gid;
  return public.hw_view(gid, s);
end $$;

drop function if exists public.hw_state(uuid);
create or replace function public.hw_state(p_game uuid, p_key uuid default null)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select public.hw_view(g.id, g.state) from public.hw_games g
   where g.id = p_game and (g.user_id = auth.uid() or (g.user_id is null and public.hw_key_ok(g.client_key, p_key)));
$$;

drop function if exists public.hw_act(uuid, jsonb);
CREATE OR REPLACE FUNCTION public.hw_act(p_game uuid, p_action jsonb, p_key uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  g public.hw_games; s jsonb; t jsonb; kind text := p_action ->> 't'; phase text; lv text; cfg jsonb;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  mult int; stage int; w text; ws text[]; sc numeric; late boolean; closed boolean; ok boolean;
  hand jsonb; clues jsonb; banned text[]; used text[]; sims jsonb; n int;
begin
  select * into g from public.hw_games where id = p_game for update;
  if not found or (g.user_id is not null and g.user_id is distinct from auth.uid())
     or (g.user_id is null and not public.hw_key_ok(g.client_key, p_key)) then
    return jsonb_build_object('error', 'missing');
  end if;
  s := g.state; t := s -> 't'; phase := s ->> 'phase'; mult := (s ->> 'round')::int; stage := (t ->> 'stage')::int;
  lv := public.hw_level(s ->> 'level'); cfg := public.hw_level_cfg(lv);
  late := (s ->> 'deadline') is not null and now_ms > (s ->> 'deadline')::bigint + 3000;

  if phase = 'envelope' and kind = 'envelope' then
    hand := s -> 'envelopes' -> (p_action ->> 'i')::int;
    if hand is null then return public.hw_view(g.id, s); end if;
    s := s || jsonb_build_object('hand', hand, 'envelope', (p_action ->> 'i')::int, 'aiWords', public.hw_ai_words(lv, hand));
    s := public.hw_begin_turn(s, now_ms);
    perform public.count_play(case lv when 'plus' then 'hidden_word_plus' else 'hidden_word' end, 'ai');

  elsif phase = 'pick' and kind = 'pick' then
    w := p_action ->> 'word';
    if not (s -> 'hand' ? w) then return public.hw_view(g.id, s); end if;
    s := s || jsonb_build_object('hand', (s -> 'hand') - w, 'phase', 'hint', 'deadline', now_ms + (cfg ->> 'hintSecs')::int * 1000,
      't', t || jsonb_build_object('word', w));

  elsif phase = 'hint' and kind in ('hint', 'timeout') then
    if kind = 'timeout' and now_ms < (s ->> 'deadline')::bigint - 1500 then return public.hw_view(g.id, s); end if;
    closed := false;
    if kind = 'hint' and not late then
      w := normalize(btrim(coalesce(p_action ->> 'word', '')), NFC);
      if w !~ '^[가-힣]{1,8}$' then perform public.hw_log_refusal(g.id, s, w, 'invalid', 'hint'); return public.hw_view(g.id, s) || jsonb_build_object('error', 'invalid'); end if;
      if w = t ->> 'word' then perform public.hw_log_refusal(g.id, s, w, 'secret', 'hint'); return public.hw_view(g.id, s) || jsonb_build_object('error', 'secret'); end if;
      if exists (select 1 from jsonb_array_elements(t -> 'hints') h where h ->> 'w' = w)
         or exists (select 1 from jsonb_array_elements(t -> 'guesses') x where x -> 'w' ? w) then
        perform public.hw_log_refusal(g.id, s, w, 'duplicate', 'hint');
        return public.hw_view(g.id, s) || jsonb_build_object('error', 'duplicate');
      end if;
      sc := public.hw_score(t ->> 'word', w);
      if sc is null then perform public.hw_log_refusal(g.id, s, w, 'unknown', 'hint'); return public.hw_view(g.id, s) || jsonb_build_object('error', 'unknown'); end if;
      t := jsonb_set(t, '{hints}', (t -> 'hints') || jsonb_build_object('w', w, 's', sc, 'stage', stage, 'by', 'me'));
      closed := sc >= (cfg ->> 'cut')::numeric;
      select count(*) into n from jsonb_array_elements(t -> 'hints') h where (h ->> 'stage')::int = stage and h ->> 'by' = 'me';
    end if;
    if kind = 'hint' and not late and not closed and n < (cfg ->> 'maxHints')::int then
      s := s || jsonb_build_object('t', t);   -- the hint phase goes on
    else
      if not closed then   -- out of hints or time: the closest unused word of the list is revealed
        select h.word, h.score into w, sc from public.hw_hints h
         where h.target = t ->> 'word' and not exists (select 1 from jsonb_array_elements(t -> 'hints') x where x ->> 'w' = h.word)
           and not exists (select 1 from jsonb_array_elements(t -> 'guesses') x where x -> 'w' ? h.word)
         order by h.score desc, h.word limit 1;
        if w is not null then
          t := jsonb_set(t, '{hints}', (t -> 'hints') || jsonb_build_object('w', w, 's', sc, 'stage', stage, 'by', 'reveal'));
        end if;
      end if;
      -- the AI answers: every hint so far, and its own wrong answers with their shown %
      select coalesce(jsonb_agg(jsonb_build_object('w', h ->> 'w', 's', h -> 's')), '[]'::jsonb) into clues from jsonb_array_elements(t -> 'hints') h;
      select coalesce(array_agg(x.w), '{}') into banned from jsonb_array_elements(t -> 'guesses') gs, jsonb_array_elements_text(gs -> 'w') x(w);
      select clues || coalesce(jsonb_agg(jsonb_build_object('w', b, 's', public.hw_score(t ->> 'word', b))), '[]'::jsonb) into clues from unnest(banned) b;
      -- a word given as a hint cannot be the hidden word: the AI never answers one
      ws := public.hw_ai_guess(clues, banned || array(select h ->> 'w' from jsonb_array_elements(t -> 'hints') h), (s ->> 'seed')::int, (t ->> 'chance')::boolean and stage >= 2, lv);
      ok := (t ->> 'word') = any (ws);
      select jsonb_agg(public.hw_score(t ->> 'word', x)) into sims from unnest(ws) x;
      t := jsonb_set(t, '{guesses}', (t -> 'guesses') || jsonb_build_object('w', to_jsonb(ws), 's', sims, 'stage', stage, 'by', 'ai', 'ok', ok));
      if array_length(ws, 1) > 1 then t := t || jsonb_build_object('chance', false); end if;
      if ok then
        n := (cfg -> 'guessPoints' ->> (stage - 1))::int * mult;
        t := t || jsonb_build_object('ai', (t ->> 'ai')::int + n, 'solved', stage);
        s := s || jsonb_build_object('ai', (s ->> 'ai')::int + n, 'phase', 'turnEnd', 'deadline', null, 't', t);
      else
        n := (cfg -> 'setPoints' ->> (stage - 1))::int * mult;
        t := t || jsonb_build_object('me', (t ->> 'me')::int + n);
        s := s || jsonb_build_object('me', (s ->> 'me')::int + n);
        if stage >= (cfg ->> 'stages')::int then
          s := s || jsonb_build_object('phase', 'turnEnd', 'deadline', null, 't', t || jsonb_build_object('solved', 0));
        else
          s := s || jsonb_build_object('deadline', now_ms + (cfg ->> 'hintSecs')::int * 1000 + 6000, 't', t || jsonb_build_object('stage', stage + 1));
        end if;
      end if;
    end if;

  elsif phase = 'guess' and kind in ('guess', 'timeout') then
    if kind = 'timeout' and now_ms < (s ->> 'deadline')::bigint - 1500 then return public.hw_view(g.id, s); end if;
    ws := '{}';
    if kind = 'guess' and not late then
      select coalesce(array_agg(normalize(btrim(x), NFC)), '{}') into ws from jsonb_array_elements_text(coalesce(p_action -> 'words', '[]'::jsonb)) x;
      n := coalesce(array_length(ws, 1), 0);
      if n < 1 or n > 2 or (n = 2 and (not (t ->> 'chance')::boolean or ws[1] = ws[2])) then return public.hw_view(g.id, s) || jsonb_build_object('error', 'invalid'); end if;
      foreach w in array ws loop
        if w !~ '^[가-힣]{1,8}$' then perform public.hw_log_refusal(g.id, s, w, 'invalid', 'answer'); return public.hw_view(g.id, s) || jsonb_build_object('error', 'invalid', 'word', w); end if;
        if exists (select 1 from jsonb_array_elements(t -> 'guesses') x where x -> 'w' ? w)
           or exists (select 1 from jsonb_array_elements(t -> 'hints') h where h ->> 'w' = w) then   -- a hint is never the answer
          perform public.hw_log_refusal(g.id, s, w, 'duplicate', 'answer');
          return public.hw_view(g.id, s) || jsonb_build_object('error', 'duplicate', 'word', w);
        end if;
        if not exists (select 1 from public.hw_vocab v where v.word = w) then perform public.hw_log_refusal(g.id, s, w, 'unknown', 'answer'); return public.hw_view(g.id, s) || jsonb_build_object('error', 'unknown', 'word', w); end if;
      end loop;
      if n = 2 then   -- the second answer costs one 피스 (signed-in players with a piece left)
        if auth.uid() is null or public.piece_balance(auth.uid()) < 1 then return public.hw_view(g.id, s) || jsonb_build_object('error', 'nopiece'); end if;
        insert into public.piece_spends (user_id, reason, ref) values (auth.uid(), 'hidden_word', g.id);
      end if;
    end if;
    ok := (t ->> 'word') = any (ws);
    select coalesce(jsonb_agg(public.hw_score(t ->> 'word', x)), '[]'::jsonb) into sims from unnest(ws) x;
    t := jsonb_set(t, '{guesses}', (t -> 'guesses') || jsonb_build_object('w', to_jsonb(ws), 's', sims, 'stage', stage, 'by', 'me', 'ok', ok));
    if array_length(ws, 1) > 1 then t := t || jsonb_build_object('chance', false); end if;
    if ok then
      n := (cfg -> 'guessPoints' ->> (stage - 1))::int * mult;
      t := t || jsonb_build_object('me', (t ->> 'me')::int + n, 'solved', stage);
      s := s || jsonb_build_object('me', (s ->> 'me')::int + n, 'phase', 'turnEnd', 'deadline', null, 't', t);
    else
      n := (cfg -> 'setPoints' ->> (stage - 1))::int * mult;
      t := t || jsonb_build_object('ai', (t ->> 'ai')::int + n);
      s := s || jsonb_build_object('ai', (s ->> 'ai')::int + n);
      if stage >= (cfg ->> 'stages')::int then
        s := s || jsonb_build_object('phase', 'turnEnd', 'deadline', null, 't', t || jsonb_build_object('solved', 0));
      else
        -- every word already on the board: the hints and both sides' answers (MORA used to repeat the player's answer)
        select coalesce(array_agg(h ->> 'w'), '{}') into used from jsonb_array_elements(t -> 'hints') h;
        select used || coalesce(array_agg(x.w), '{}') into used from jsonb_array_elements(t -> 'guesses') gs, jsonb_array_elements_text(gs -> 'w') x(w);
        t := t || jsonb_build_object('stage', stage + 1, 'hints', (t -> 'hints') || public.hw_ai_hints(t ->> 'word', stage + 1, used));
        s := s || jsonb_build_object('deadline', now_ms + (cfg ->> 'guessSecs')::int * 1000 + 6000, 't', t);
      end if;
    end if;

  elsif phase = 'turnEnd' and kind = 'next' then
    s := s || jsonb_build_object('history', (s -> 'history') || (t || jsonb_build_object('round', mult)));
    if (s ->> 'turnNo')::int = 0 then
      s := public.hw_begin_turn(s || jsonb_build_object('turnNo', 1), now_ms);
    elsif mult = 1 then
      s := public.hw_begin_turn(s || jsonb_build_object('round', 2, 'turnNo', 0), now_ms);
    else
      s := (s - 't') || jsonb_build_object('phase', 'over', 'deadline', null);
      -- a match started signed out counts for whoever finishes it signed in
      if exists (select 1 from public.profiles p where p.id = coalesce(g.user_id, auth.uid())) then
        insert into public.hw_results (game_id, user_id, points, ai_points, level) values (g.id, coalesce(g.user_id, auth.uid()), (s ->> 'me')::int, (s ->> 'ai')::int, lv)
        on conflict do nothing;
        insert into public.game_results (id, user_id, game, mode, result, detail)
        values (g.id, coalesce(g.user_id, auth.uid()), case lv when 'plus' then 'hidden_word_plus' else 'hidden_word' end, 'solo',
                case when (s ->> 'me')::int > (s ->> 'ai')::int then 'win' when (s ->> 'me')::int < (s ->> 'ai')::int then 'loss' else 'draw' end,
                jsonb_build_object('mode', 'match', 'level', lv, 'score', (s ->> 'me')::int, 'ai', (s ->> 'ai')::int))
        on conflict do nothing;
        s := s || jsonb_build_object('recorded', true);
      end if;
    end if;

  else
    return public.hw_view(g.id, s);
  end if;

  update public.hw_games set state = s, updated_at = now() where id = g.id;
  return public.hw_view(g.id, s);
end $function$;

revoke all on function public.hw_start(text, uuid), public.hw_state(uuid, uuid), public.hw_act(uuid, jsonb, uuid) from public;
grant execute on function public.hw_start(text, uuid), public.hw_state(uuid, uuid), public.hw_act(uuid, jsonb, uuid) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
