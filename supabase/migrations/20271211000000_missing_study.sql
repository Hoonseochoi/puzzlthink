-- 「사라진 퍼즐 작가의 서재」 (missing_study): a single-player mystery / escape episode, PUZZLTHINK ORIGINAL.
--
-- The browser ships the study, the puzzle boards and the lock prompts (src/lib/missingStudy/episode1.ts) but no answer.
-- Everything behind a lock lives here: the answers, what each lock reveals (the phone's apps, the hidden album, the
-- secure folder, the parking and map records), the three hint tiers, the report's key and the endings.
--
--   ms_episodes   one row per episode: start tokens, report key, endings, bonus clue ids
--   ms_locks      one row per lock: kind, accepted answers (normalised), locks it needs first, reveal, hints ①②③
--   ms_runs       one row per playthrough, guests included (user_id null). The run id is the guest's key (kept in
--                 localStorage); a member's run belongs to auth.uid(). Tokens, hints, wrong codes, active time,
--                 the report and the score are all kept here. No nickname / email / IP (house rule).
--
--   ms_start(episode, fresh)              a member resumes their unfinished run unless fresh; otherwise a new run
--   ms_state(run)                         the run, every reveal it has earned and every hint it bought (resume)
--   ms_try(run, lock, code)               checks a code: ok → +1 token and the reveal; wrong → +30 s penalty
--   ms_found(run, clue)                   a hidden bonus clue: +1 token, once
--   ms_hint(run, target, tier, pay)       tier ① 1 · ② 2 · ③ 3 tokens, in order; pay 'piece' covers a shortfall with
--                                         피스 (1 piece = 1 token, members only) through the live spend_currency()
--   ms_ping(run)                          adds active time (each gap counts at most 2 minutes)
--   ms_report(run, culprit, motive, place, drawer)   the 신고: ending, score, time; once per run
--   ms_ranking(episode, limit)            members' first finished run each: score ↓, time ↑
--
-- Score = ending (TRUE 1000 · NORMAL 600 · BAD 200) + 200 for the bonus (who forced the drawer) + 50 per unused
-- token. Time = active time + penalties. Only a member's first finished run is ranked.
--
-- Order: after 20271202000000_item_spends.sql (spend_currency). Idempotent: re-running re-seeds the episode rows and
-- keeps every run. Rollback at the end.

-- 1. Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.ms_episodes (
  id text primary key,
  start_tokens integer not null default 2 check (start_tokens >= 0),
  key jsonb not null,
  endings jsonb not null,
  bonus_clues text[] not null default '{}'
);
alter table public.ms_episodes enable row level security;   -- definer functions only

create table if not exists public.ms_locks (
  episode text not null references public.ms_episodes (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('digits', 'word', 'colors', 'slither', 'report')),
  answers text[] not null default '{}',
  requires text[] not null default '{}',
  reveal jsonb not null default '{}'::jsonb,
  hints jsonb not null default '[]'::jsonb,
  primary key (episode, id)
);
alter table public.ms_locks enable row level security;

create table if not exists public.ms_runs (
  id uuid primary key default gen_random_uuid(),
  episode text not null references public.ms_episodes (id),
  user_id uuid references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  active_ms bigint not null default 0,
  penalty_ms bigint not null default 0,
  tokens integer not null default 0 check (tokens >= 0),
  bought integer not null default 0,          -- tokens paid with 피스 (spent at once, never counted in the score)
  solved text[] not null default '{}',
  found_clues text[] not null default '{}',  -- bonus clues found
  hints jsonb not null default '{}'::jsonb,   -- { target: highest tier bought }
  wrongs jsonb not null default '{}'::jsonb,  -- { lock: wrong codes }
  wrong_at timestamptz,
  finished_at timestamptz,
  ending text check (ending in ('true', 'normal', 'bad')),
  bonus boolean,
  answers jsonb,
  score integer,
  ranked boolean not null default false
);
create index if not exists ms_runs_user_idx on public.ms_runs (user_id, episode, started_at desc);
create index if not exists ms_runs_rank_idx on public.ms_runs (episode, score desc, (active_ms + penalty_ms)) where ranked;
alter table public.ms_runs enable row level security;

-- 2. Helpers (internal) ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_norm(p_kind text, p_code text)
returns text language sql immutable as $$
  select case p_kind
    when 'digits' then regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g')
    when 'colors' then regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g')
    when 'slither' then regexp_replace(coalesce(p_code, ''), '[^01]', '', 'g')
    else lower(regexp_replace(coalesce(p_code, ''), '[[:space:][:punct:]·~]', '', 'g'))
  end;
$$;

-- The run, locked for this call. A member's run answers only to that member; a guest run to whoever holds its id.
-- A guest who signs in mid-game takes the run over (it can then be ranked).
create or replace function public.ms_get(p_run uuid)
returns public.ms_runs language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; uid uuid := auth.uid();
begin
  select * into r from public.ms_runs where id = p_run for update;
  if not found then return null; end if;
  if r.user_id is not null and r.user_id is distinct from uid then return null; end if;
  if r.user_id is null and uid is not null and r.finished_at is null then
    update public.ms_runs set user_id = uid where id = p_run returning * into r;
  end if;
  -- Active time: the gap since the last call, at most 2 minutes (a phone left on the table does not count).
  if r.finished_at is null then
    update public.ms_runs
       set active_ms = active_ms + least(greatest(extract(epoch from now() - last_at) * 1000, 0), 120000)::bigint, last_at = now()
     where id = p_run returning * into r;
  end if;
  return r;
end $$;
revoke all on function public.ms_get(uuid) from public, anon, authenticated;

-- Hint texts bought so far, per target: { target: [tier1, tier2, …] }.
create or replace function public.ms_hint_texts(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_object_agg(h.key, (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, least((h.value)::int, 3)) i)), '{}'::jsonb)
    from jsonb_each_text(r.hints) h join public.ms_locks l on l.episode = r.episode and l.id = h.key;
$$;
revoke all on function public.ms_hint_texts(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_result(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'ending', r.ending, 'bonus', r.bonus, 'score', r.score, 'time_ms', r.active_ms + r.penalty_ms,
    'tokens', r.tokens, 'ranked', r.ranked, 'answers', r.answers,
    'script', e.endings -> r.ending,
    'bonus_script', case when r.bonus and r.ending = 'true' then e.endings -> 'true' -> 'bonus' else null end,
    'rank', case when r.ranked then (select count(*) + 1 from public.ms_runs x where x.episode = r.episode and x.ranked and
      (x.score > r.score or (x.score = r.score and x.active_ms + x.penalty_ms < r.active_ms + r.penalty_ms))) else null end)
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_view(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'run', r.id, 'episode', r.episode, 'member', r.user_id is not null,
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

-- 3. Play ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_start(p_episode text default 'ep1', p_fresh boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid := auth.uid(); r public.ms_runs; e public.ms_episodes;
begin
  select * into e from public.ms_episodes where id = p_episode;
  if not found then return jsonb_build_object('error', 'episode'); end if;
  if uid is not null and not p_fresh then
    select * into r from public.ms_runs where user_id = uid and episode = p_episode and finished_at is null order by started_at desc limit 1;
    if found then return public.ms_view(public.ms_get(r.id)); end if;
  end if;
  insert into public.ms_runs (episode, user_id, tokens) values (p_episode, uid, e.start_tokens) returning * into r;
  return public.ms_view(r);
end $$;

create or replace function public.ms_state(p_run uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run);
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  return public.ms_view(r);
end $$;

create or replace function public.ms_ping(p_run uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run);
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  return jsonb_build_object('active_ms', r.active_ms, 'penalty_ms', r.penalty_ms);
end $$;

-- Answers { ok, error?, reveal?, tokens, penalty_ms, wrongs }. error: run | lock | locked | done | slow.
create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind <> 'report';
  if not found then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not (l.requires <@ r.solved) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  -- One wrong code at a time (no machine-gun guessing): a second within 1.5 s is refused, uncounted.
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  code := public.ms_norm(l.kind, p_code);
  if code <> '' and exists (select 1 from unnest(l.answers) a where public.ms_norm(l.kind, a) = code) then
    update public.ms_runs set solved = array_append(solved, p_lock), tokens = tokens + 1 where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  n := coalesce((r.wrongs ->> p_lock)::int, 0) + 1;
  update public.ms_runs set penalty_ms = penalty_ms + 30000, wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
end $$;

-- A hidden bonus clue (episode.bonus_clues): +1 token the first time. Needs the study open.
create or replace function public.ms_found(p_run uuid, p_clue text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  if r.finished_at is not null or not (p_clue = any (e.bonus_clues)) or not ('door' = any (r.solved)) then
    return jsonb_build_object('ok', false, 'tokens', r.tokens);
  end if;
  if p_clue = any (r.found_clues) then return jsonb_build_object('ok', true, 'again', true, 'tokens', r.tokens); end if;
  update public.ms_runs set found_clues = array_append(found_clues, p_clue), tokens = tokens + 1 where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'tokens', r.tokens);
end $$;

-- Buys hint tier p_tier (1–3) for a lock or 'report'. Tiers go in order; a tier already bought is free.
-- p_pay 'piece': when tokens fall short, the rest is paid in 피스 (members), 1 piece per token.
-- Answers { ok, error?, texts: [..], tokens, pieces? }. error: run | target | order | tokens | signin | funds | done.
create or replace function public.ms_hint(p_run uuid, p_target text, p_tier integer, p_pay text default 'token')
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); l public.ms_locks;
  have integer; cost integer; short integer; left_n integer := null;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_target;
  if not found or p_tier is null or p_tier < 1 or p_tier > 3 then return jsonb_build_object('ok', false, 'error', 'target'); end if;
  have := coalesce((r.hints ->> p_target)::int, 0);
  if p_tier <= have then
    return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, have) i), 'tokens', r.tokens);
  end if;
  if p_tier <> have + 1 then return jsonb_build_object('ok', false, 'error', 'order'); end if;
  cost := p_tier;
  if r.tokens >= cost then
    update public.ms_runs set tokens = tokens - cost, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  else
    if coalesce(p_pay, 'token') <> 'piece' then return jsonb_build_object('ok', false, 'error', 'tokens', 'tokens', r.tokens); end if;
    if r.user_id is null or auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin', 'tokens', r.tokens); end if;
    short := cost - r.tokens;
    left_n := public.spend_currency(r.user_id, 'piece', short, 'missing_study', 'hint:' || p_target || ':' || p_tier, r.id);
    if left_n < 0 then return jsonb_build_object('ok', false, 'error', 'funds', 'tokens', r.tokens); end if;
    update public.ms_runs set tokens = 0, bought = bought + short, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, p_tier) i), 'tokens', r.tokens, 'pieces', left_n);
end $$;

-- The 신고. Needs the phone open. Once per run: a second call returns the first result.
create or replace function public.ms_report(p_run uuid, p_culprit text, p_motive text, p_place text, p_drawer text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; v_ending text; v_bonus boolean; v_score integer; v_first boolean;
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  if r.finished_at is not null then return public.ms_result(r); end if;
  if not ('phone' = any (r.solved)) then return jsonb_build_object('error', 'locked'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  v_ending := case
    when p_culprit is distinct from e.key ->> 'culprit' then 'bad'
    when p_place is distinct from e.key ->> 'place' or p_motive is distinct from e.key ->> 'motive' then 'normal'
    else 'true' end;
  v_bonus := p_drawer is not distinct from e.key ->> 'drawer';
  v_score := case v_ending when 'true' then 1000 when 'normal' then 600 else 200 end + case when v_bonus then 200 else 0 end + 50 * r.tokens;
  v_first := r.user_id is not null and not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode and x.ranked);
  update public.ms_runs set finished_at = now(), ending = v_ending, bonus = v_bonus, score = v_score, ranked = v_first,
         answers = jsonb_build_object('culprit', p_culprit, 'motive', p_motive, 'place', p_place, 'drawer', p_drawer)
   where id = r.id returning * into r;
  return public.ms_result(r);
end $$;

create or replace function public.ms_ranking(p_episode text default 'ep1', p_limit integer default 20)
returns table (rank integer, nickname text, avatar_url text, score integer, time_ms bigint, ending text, is_me boolean)
language sql stable security definer set search_path to 'public'
as $$
  with ranked as (
    select r.user_id, r.score, r.active_ms + r.penalty_ms as t, r.ending,
           row_number() over (order by r.score desc, r.active_ms + r.penalty_ms asc, r.finished_at asc)::int as rn
      from public.ms_runs r join public.profiles p on p.id = r.user_id
     where r.episode = p_episode and r.ranked and coalesce(p.show_in_hall, true)
  )
  select k.rn, coalesce(nullif(btrim(p.nickname), ''), 'Player'), p.avatar_url, k.score, k.t, k.ending, k.user_id = auth.uid()
    from ranked k join public.profiles p on p.id = k.user_id
   where k.rn <= least(greatest(p_limit, 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;

revoke all on function public.ms_start(text, boolean) from public;
revoke all on function public.ms_state(uuid) from public;
revoke all on function public.ms_ping(uuid) from public;
revoke all on function public.ms_try(uuid, text, text) from public;
revoke all on function public.ms_found(uuid, text) from public;
revoke all on function public.ms_hint(uuid, text, integer, text) from public;
revoke all on function public.ms_report(uuid, text, text, text, text) from public;
revoke all on function public.ms_ranking(text, integer) from public;
grant execute on function public.ms_start(text, boolean) to anon, authenticated;
grant execute on function public.ms_state(uuid) to anon, authenticated;
grant execute on function public.ms_ping(uuid) to anon, authenticated;
grant execute on function public.ms_try(uuid, text, text) to anon, authenticated;
grant execute on function public.ms_found(uuid, text) to anon, authenticated;
grant execute on function public.ms_hint(uuid, text, integer, text) to anon, authenticated;
grant execute on function public.ms_report(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.ms_ranking(text, integer) to anon, authenticated;

-- 4. Seed (generated: node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/build-sql.ts) ──
-- BEGIN SEED
insert into public.ms_episodes (id, start_tokens, key, endings, bonus_clues) values
  ('ep1', 2, $ms${"culprit":"no","motive":"royalty","place":"seaside","drawer":"jaemin"}$ms$::jsonb, $ms${"true":{"id":"true","title":"마지막 퍼즐","sub":"TRUE END","scenes":[{"bg":"night","cast":[{"id":"no","expr":"nervous"}],"lines":[{"text":"당신의 신고를 받은 경찰이 새벽 바닷길을 달렸다."},{"text":"해송리 해변 공영주차장. 회색 왜건 \"고래\"가 그대로 서 있었다."},{"who":"no","text":"…저는 그냥, 선생님이 산책을 나가셨다고…"},{"text":"그의 주머니에서 고래 모양 나무 열쇠고리가 떨어졌다."}]},{"bg":"seaside","cast":[{"id":"doha","expr":"smile"}],"lines":[{"text":"바다 집 안방. 문은 밖에서 잠겨 있었고, 작가는 담요를 두르고 창가에 앉아 있었다."},{"who":"doha","text":"역시. 당신이라면 열 거라고 했잖아요."},{"who":"doha","text":"노 씨… 아니, 만석 씨. 6년 동안 이름 한 번 제대로 불러 준 적이 없었군요."},{"text":"관리인 노만석은 인세 통장 횡령과 감금 혐의로 체포되었다."}]},{"bg":"dawn","cast":[{"id":"doha","expr":"smile"}],"lines":[{"text":"『마지막 퍼즐』은 예정대로 11월 17일에 나왔다."},{"who":"doha","text":"100번 문제는 비워 두었어요. 이 퍼즐집의 마지막 문제는 당신이 푼 이 사건이에요."},{"text":"책날개에는 새 이름이 하나 더 실렸다. 공동 출제 강하늘."}]}],"bonus":{"bg":"study","cast":[{"id":"jaemin","expr":"sad"},{"id":"doha","expr":"smile"}],"lines":[{"who":"jaemin","text":"삼촌… 서랍, 제가 그랬어요. 돈이 급해서. 죄송해요."},{"who":"doha","text":"알고 있었다. 문자 아직 안 읽었지? 오늘 아침에 오라고 했잖니."},{"text":"재민은 그제야 \"1\"이 떠 있던 메시지를 읽었다. 둘은 서재에서 오래 이야기했다."}]}},"normal":{"id":"normal","title":"늦은 구조","sub":"NORMAL END","scenes":[{"bg":"police","cast":[{"id":"no","expr":"nervous"}],"lines":[{"text":"노 씨는 체포되었다. 하지만 그는 작가가 어디 있는지 끝내 말하지 않았다."},{"text":"경찰은 뒷산과 공항, 편의점 근처를 이틀 동안 뒤졌다."}]},{"bg":"seaside","cast":[{"id":"doha","expr":"sad"}],"lines":[{"text":"사흘째 되던 날, 해송리 주민이 바다 집 창문을 두드리는 소리를 들었다."},{"who":"doha","text":"조금 늦었지만… 와 줘서 고마워요."},{"text":"작가는 지쳤지만 무사했다. 『마지막 퍼즐』의 출간은 한 달 미뤄졌다."},{"text":"어디였는지, 휴대폰 속 단서를 다시 맞춰 보면 더 빨리 갈 수 있었을지도 모른다."}]}]},"bad":{"id":"bad","title":"닫힌 서재","sub":"BAD END","scenes":[{"bg":"police","cast":[{"id":"jaemin","expr":"shock"}],"lines":[{"text":"당신의 신고로 경찰은 엉뚱한 사람을 불러 조사했다."},{"who":"jaemin","text":"서랍은 제가 그랬어요! 근데 삼촌은… 정말 몰라요!"},{"text":"모두의 눈이 그쪽을 향한 사이, 아무도 보지 않던 사람이 있었다."}]},{"bg":"study","cast":[],"lines":[{"text":"다음 날 아침, 관리인 노 씨가 사라졌다. 책상 위에는 열쇠 꾸러미만 남아 있었다."},{"text":"서재 문은 다시 닫혔다. 작가의 마지막 퍼즐은 아직 풀리지 않았다."},{"text":"다시 서재로 돌아가, 아무도 눈여겨보지 않은 사람을 떠올려 보세요."}]}]}}$ms$::jsonb, array['torn-page', 'receipt']::text[])
on conflict (id) do update set start_tokens = excluded.start_tokens, key = excluded.key, endings = excluded.endings, bonus_clues = excluded.bonus_clues;
insert into public.ms_locks (episode, id, kind, answers, requires, reveal, hints) values
  ('ep1', 'door', 'digits', array['1112']::text[], array[]::text[], $ms${"toast":"딸깍. 서재 문이 열렸다."}$ms$::jsonb, $ms$["편지 봉투의 소인(우체국 도장)을 보세요.","편지를 부친 날짜가 비밀번호예요. 월과 일을 두 자리씩.","1112"]$ms$::jsonb),
  ('ep1', 'lockbox', 'digits', array['0611']::text[], array['door']::text[], $ms${"toast":"금고 안에 휴대폰과 쪽지가 있다.","grant":["pattern-note"]}$ms$::jsonb, $ms$["책장 금고 뚜껑의 글귀와 벽걸이 달력을 함께 보세요.","달력을 넘겨 ♥ 표시가 있는 달을 찾으세요. 월일 네 자리.","0611"]$ms$::jsonb),
  ('ep1', 'phone', 'slither', array['001110110110100010100101101000010101000010001001010010000101110100000101110010000110']::text[], array['lockbox']::text[], $ms${"toast":"잠금 해제. 작가의 휴대폰이다.","clues":[{"id":"c-bank-sms","kind":"sms","title":"솔빛은행 출금 알림","about":["no","doha"],"meta":"문자 · 매달 25일","summary":"6년째 매달 \"노○○\"에게 120만 원이 빠져나간다.","rows":[["09/25","노○○ 1,200,000원 이체"],["10/25","노○○ 1,200,000원 이체"],["11/11","[솔빛은행] 2020~2026 거래내역 발급 완료"]],"lines":["인세가 들어오는 통장에서 빠져나간 돈."]},{"id":"c-memo-check","kind":"memo","title":"\"통장 확인할 것\"","about":["doha"],"meta":"메모 · 11/02, 11/06, 11/10","summary":"같은 메모를 세 번 썼다. 작가는 뭔가 이상하다는 걸 알았다.","lines":["11/02 통장 확인할 것","11/06 통장 확인할 것!!","11/10 통장 확인할 것. 이번엔 꼭. 은행 가서 직접."]},{"id":"c-deleted","kind":"chat","title":"노 씨와의 대화: 삭제된 메시지","about":["no","doha"],"meta":"톡톡 · 11/13 20:30","summary":"작가가 보낸 메시지가 지워져 있다. 그 뒤로 노 씨의 답만 남았다.","chat":[{"from":"me","t":"20:30","deleted":true},{"from":"no","t":"20:41","text":"네 선생님. 푹 주무세요."}]},{"id":"c-unread-jaemin","kind":"chat","title":"읽지 않은 \"1\"","about":["jaemin","doha"],"meta":"톡톡 · 11/13 22:30","summary":"작가는 재민을 도우려 했다. 재민은 아직 읽지 않았다.","chat":[{"from":"me","t":"22:30","text":"재민아, 내일 아침에 들러라. 네 빚 이야기, 같이 방법을 찾아보자.","unread":true}]},{"id":"c-jaemin-debt","kind":"chat","title":"재민의 부탁","about":["jaemin"],"meta":"톡톡 · 11/09","summary":"\"이번 달만 좀 도와주세요.\" 재민은 돈이 급했다.","chat":[{"from":"jaemin","t":"11/09","text":"삼촌 이번 달만 좀… 진짜 마지막이에요."},{"from":"me","t":"11/09","text":"돈보다 네 얘기를 먼저 듣고 싶구나."}]},{"id":"c-jaemin-story","kind":"feed","title":"재민의 스토리","about":["jaemin"],"art":"convenience","meta":"피드 · 11/14 00:05","summary":"자정, 하루편의점 솔밭점. \"택시 기다리는 중.\"","lines":["삼촌네 앞 편의점. 오늘 최악. 택시 기다리는 중 🥲"]},{"id":"c-taxi","kind":"taxi","title":"택시 가족 결제 기록","about":["jaemin"],"meta":"택시 앱","summary":"재민은 22:58에 도착해 00:24에 택시로 떠났다.","rows":[["11/13 22:31 → 22:58","솔밭역 → 윤도하 작가 댁 · 윤재민"],["11/14 00:24 → 00:51","하루편의점 솔밭점 → 재민 집 · 윤재민"]]},{"id":"c-mikyung-contract","kind":"chat","title":"편집장과의 계약 다툼","about":["mikyung"],"meta":"톡톡 · 11/10","summary":"\"원고를 넘기셔야 계약이 됩니다.\" 둘은 크게 다퉜다.","chat":[{"from":"mikyung","t":"11/10","text":"선생님, 마지막 문제 원고 이번 주까지예요. 안 주시면 계약 다시 봐야 해요."},{"from":"me","t":"11/10","text":"마지막 문제는 내가 정할 때 정하겠네."}]},{"id":"c-mikyung-airport","kind":"feed","title":"편집장의 공항 라운지","about":["mikyung"],"art":"lounge","meta":"톡톡 00:35 · 피드 00:40","summary":"00:35 \"공항이에요.\" 00:40 라운지 사진. 01:30 비행기.","lines":["톡톡 00:35 \"공항이에요. 도서전 다녀와서 계약 얘기 마저 해요.\"","피드 00:40 \"새벽 비행기 ✈️ 교정지는 기내에서.\"","도서전 출장 · 01:30 출발편"]},{"id":"c-haneul-credit","kind":"chat","title":"제자의 부탁","about":["haneul"],"meta":"톡톡 · 11/08","summary":"\"제 이름도 넣어 주시면 안 될까요?\" 하늘은 서운했다.","chat":[{"from":"haneul","t":"11/08","text":"선생님, 이번 책엔 제 이름도 공동 출제로 넣어 주시면 안 될까요?"},{"from":"me","t":"11/08","text":"출간 전에 꼭 이야기하자. 약속하마."}]},{"id":"c-haneul-live","kind":"feed","title":"제자의 새벽 라이브","about":["haneul"],"art":"live","meta":"피드 · 01:00~03:10","summary":"01:00부터 03:10까지 집에서 퍼즐 출제 라이브. 시청 312명.","lines":["다시보기 01:00 ~ 03:10 · 시청 312명","\"새벽 출제 라이브 — 선생님 몰래 만드는 퍼즐 ㅎㅎ\""]},{"id":"c-group-walk","kind":"chat","title":"\"산책 나가시는 걸 봤습니다\"","about":["no"],"meta":"톡톡 출간팀 · 11/14 09:12","summary":"깜빡깜빡 소문은 노 씨의 말에서 시작됐다.","chat":[{"from":"no","t":"09:12","text":"아침 6시에 산책 나가시는 걸 제가 봤습니다. 요즘 깜빡깜빡하셨으니… 걱정입니다."},{"from":"mikyung","t":"09:15","text":"네? 선생님이요?"}]},{"id":"c-health-zero","kind":"health","title":"11/14 아침 걸음 수 0","about":["doha","no"],"meta":"헬스 · 손목 밴드","summary":"매일 아침 3천 보를 걷던 사람이 그날 아침엔 0보.","bars":[0,0,6,4,0,0,0,0,0,0,0,0],"barLabels":["0시","","2시","","4시","","6시","","8시","","10시",""],"mark":6,"lines":["밴드 착용 중 · 01:52 깨어남 · 06:00~09:00 걸음 0","\"06:00 산책 나가심\"(관리 일지)과 맞지 않는다."]},{"id":"c-health-checkup","kind":"health","title":"인지 검사 결과: 정상","about":["doha"],"meta":"헬스 · 11/05 병원","summary":"\"요즘 깜빡깜빡\"은 사실이 아니었다. 그래서 다 적어 둔 것뿐.","lines":["11/05 정기 검진 · 기억력 검사 정상 범위","작가 메모: \"까먹을까 봐 적는 게 아니라, 적으니까 안 까먹는 거다.\""]},{"id":"c-feed-background","kind":"feed","title":"언제나 뒤에 서 있던 사람","about":["no"],"art":"contest-2024","meta":"피드 · 2019, 2024 행사 사진","summary":"모든 행사 사진 뒤편에 노 씨가 있다. 아무도 그를 보지 않았다.","lines":["2019 출간 기념회, 2024 퍼즐 대회 시상식.","사진마다 같은 사람이 같은 자리에: 뒤편, 문 옆."]},{"id":"c-feed-key","kind":"feed","title":"차 키를 든 노 씨","about":["no"],"art":"signing-2022","meta":"피드 · 2022 사인회","summary":"고래 열쇠고리 차 키를 든 노 씨, 뒤로 작가의 차 \"37가 3478\".","lines":["\"사인회 끝! 우리 고래(차)도 수고했어\"","차 번호판: 37가 3478","노 씨 손에 고래 모양 나무 열쇠고리."]}],"phone":{"owner":"윤도하","chats":[{"id":"team","title":"『마지막 퍼즐』 출간팀","faces":["mikyung","haneul"],"group":true,"last":"선생님 연락 되시는 분…","lastT":"11/15","badge":23,"msgs":[{"from":"mikyung","t":"11/12 10:02","text":"표지 시안 최종이에요. 고래 그림 좋다고 하셨던 걸로."},{"from":"haneul","t":"11/12 10:05","text":"와 예뻐요! 선생님 사모님 생각나요."},{"from":"me","t":"11/12 10:40","text":"좋군. 윤희가 봤으면 좋아했겠어."},{"from":"no","t":"11/12 11:00","text":"선생님 내일 저녁은 생선으로 준비하겠습니다."},{"from":"sys","t":"11/14","text":"11월 14일 금요일"},{"from":"no","t":"09:12","text":"아침 6시에 산책 나가시는 걸 제가 봤습니다. 요즘 깜빡깜빡하셨으니… 걱정입니다.","clue":"c-group-walk"},{"from":"mikyung","t":"09:15","text":"네? 선생님이요? 저 지금 도서전이라 바로 못 가요 ㅠ"},{"from":"haneul","t":"09:20","text":"선생님 산책은 늘 밴드 차고 7시 전에 돌아오시는데…"},{"from":"no","t":"09:24","text":"경찰에 신고했습니다. 너무 걱정 마세요."},{"from":"mikyung","t":"11/15 08:01","text":"선생님 연락 되시는 분…"}]},{"id":"no","title":"노 씨","faces":["no"],"last":"네 선생님. 푹 주무세요.","lastT":"11/13","msgs":[{"from":"no","t":"11/11 18:10","text":"선생님 저녁 드셨어요? 은행 일은 제가 보고 오겠습니다."},{"from":"me","t":"11/11 18:30","text":"아니, 이번엔 내가 직접 보겠네."},{"from":"sys","t":"11/13","text":"11월 13일 목요일"},{"from":"me","t":"20:30","deleted":true,"clue":"c-deleted"},{"from":"no","t":"20:41","text":"네 선생님. 푹 주무세요."}]},{"id":"jaemin","title":"재민이","faces":["jaemin"],"last":"재민아, 내일 아침에 들러라…","lastT":"11/13","msgs":[{"from":"jaemin","t":"11/09 23:11","text":"삼촌 이번 달만 좀… 진짜 마지막이에요.","clue":"c-jaemin-debt"},{"from":"me","t":"11/09 23:40","text":"돈보다 네 얘기를 먼저 듣고 싶구나."},{"from":"sys","t":"11/13","text":"11월 13일 목요일"},{"from":"me","t":"22:30","text":"재민아, 내일 아침에 들러라. 네 빚 이야기, 같이 방법을 찾아보자.","unread":true,"clue":"c-unread-jaemin"}]},{"id":"mikyung","title":"서미경 편집장","faces":["mikyung"],"last":"공항이에요. 도서전 다녀와서…","lastT":"11/14","msgs":[{"from":"mikyung","t":"11/10 15:00","text":"선생님, 마지막 문제 원고 이번 주까지예요. 안 주시면 계약 다시 봐야 해요.","clue":"c-mikyung-contract"},{"from":"me","t":"11/10 15:30","text":"마지막 문제는 내가 정할 때 정하겠네."},{"from":"mikyung","t":"11/10 15:31","text":"선생님!!"},{"from":"mikyung","t":"11/14 00:35","text":"공항이에요. 도서전 다녀와서 계약 얘기 마저 해요. 화내서 죄송해요.","clue":"c-mikyung-airport"}]},{"id":"haneul","title":"하늘이","faces":["haneul"],"last":"라이브 다시보기 보내드려요!","lastT":"11/14","msgs":[{"from":"haneul","t":"11/08 20:00","text":"선생님, 이번 책엔 제 이름도 공동 출제로 넣어 주시면 안 될까요?","clue":"c-haneul-credit"},{"from":"me","t":"11/08 20:30","text":"출간 전에 꼭 이야기하자. 약속하마."},{"from":"haneul","t":"11/14 03:15","text":"라이브 다시보기 보내드려요! 선생님 퍼즐 따라 만들어 봤어요 ㅎㅎ"}]}],"feed":{"me":{"name":"doha.puzzle","bio":"퍼즐 만드는 할아버지 · 『도하의 퍼즐』 1~11권"},"stories":[{"id":"s-jaemin","who":"jaemin","t":"11/14 00:05","art":"convenience","text":"삼촌네 앞 편의점. 오늘 최악. 택시 기다리는 중 🥲","clue":"c-jaemin-story"},{"id":"s-mikyung","who":"mikyung","t":"11/14 00:40","art":"lounge","text":"새벽 비행기 ✈️ 교정지는 기내에서.","clue":"c-mikyung-airport"},{"id":"s-haneul","who":"haneul","t":"11/14 01:00","art":"live","text":"LIVE 다시보기 · 새벽 출제 라이브","clue":"c-haneul-live"}],"posts":[{"id":"p-live","who":"haneul","t":"11/14 01:00","art":"live","kind":"live","live":{"from":"01:00","to":"03:10","viewers":312},"caption":"새벽 출제 라이브 — 선생님 몰래 만드는 퍼즐 ㅎㅎ (집에서)","likes":88,"clue":"c-haneul-live"},{"id":"p-lounge","who":"mikyung","t":"11/14 00:40","art":"lounge","caption":"새벽 비행기 ✈️ 교정지는 기내에서. #도서전","likes":41,"place":"공항 라운지","clue":"c-mikyung-airport"},{"id":"p-2024","who":"doha","t":"2024.05","art":"contest-2024","caption":"전국 퍼즐 대회 시상식. 올해도 아이들이 나보다 빠르다.","likes":214,"clue":"c-feed-background"},{"id":"p-2022","who":"doha","t":"2022.09","art":"signing-2022","caption":"사인회 끝! 우리 고래(차)도 수고했어 🐋","likes":187,"clue":"c-feed-key"},{"id":"p-2019","who":"doha","t":"2019.03","art":"launch-2019","caption":"『도하의 퍼즐 8』 출간 기념회. 와 주신 분들 고맙습니다.","likes":302,"clue":"c-feed-background"}]},"sms":[{"id":"bank","from":"솔빛은행","preview":"[솔빛은행] 거래내역 발급 완료","t":"11/11","msgs":[{"t":"09/25 10:00","text":"[솔빛은행] 윤도하님 인세통장 → 노○○ 1,200,000원 자동이체 완료","clue":"c-bank-sms"},{"t":"10/25 10:00","text":"[솔빛은행] 윤도하님 인세통장 → 노○○ 1,200,000원 자동이체 완료","clue":"c-bank-sms"},{"t":"11/11 14:20","text":"[솔빛은행] 요청하신 2020~2026 거래내역서 발급이 완료되었습니다.","clue":"c-bank-sms"},{"t":"11/13 17:00","text":"[솔빛은행] 11/14(금) 10:00 창구 상담 예약이 확인되었습니다."}]},{"id":"hospital","from":"솔밭내과","preview":"검진 결과 안내","t":"11/05","msgs":[{"t":"11/05 16:00","text":"[솔밭내과] 윤도하님 정기 검진 결과: 기억력 검사 정상 범위입니다. 다음 검진 5월.","clue":"c-health-checkup"}]},{"id":"parking","from":"바로주차","preview":"[바로주차] 입차 알림","t":"11/14","msgs":[{"t":"11/14 03:21","text":"[바로주차] 37가 34** 입차가 확인되었습니다. 자세한 내용은 앱에서 확인하세요."}]}],"photos":[{"id":"ph-cover","art":"puzzle-cover","caption":"『마지막 퍼즐』 표지 시안","t":"11/12"},{"id":"ph-manu","art":"manuscript","caption":"99번까지 완성. 100번은 아직.","t":"11/10"},{"id":"ph-cat","art":"cat","caption":"옆집 고양이가 또 왔다","t":"10/30"},{"id":"ph-note","art":"desk-note","caption":"중요한 건 캡처해서 보안 폴더에","t":"10/02"}],"memos":[{"id":"m-check","title":"통장 확인할 것","t":"11/10","pinned":true,"clue":"c-memo-check","body":["11/02 통장 확인할 것","11/06 통장 확인할 것!!","11/10 통장 확인할 것. 이번엔 꼭. 은행 가서 직접."]},{"id":"m-album","title":"앨범 비번","t":"11/03","puzzle":"nonogram","body":["숨긴 앨범 비번. 잊을까 봐 그림으로 그려 둔다.","칸을 칠하면 숫자 네 개가 보인다."]},{"id":"m-vault","title":"보안 폴더","t":"10/02","body":["중요한 대화는 캡처해서 보안 폴더에. (요즘 다들 내가 깜빡한다고 하니)","보안 폴더 암호: 선 퍼즐을 풀고, 짧은 선부터 색을 차례로."]},{"id":"m-walk","title":"아침 산책","t":"09/01","body":["매일 06:30 뒷산 한 바퀴, 밴드 차고. 3천 보.","비 오면 서재에서 스트레칭."]},{"id":"m-last","title":"마지막 문제","t":"11/12","body":["100번 문제는 독자에게 맡길까.","내가 사라지면 — 그것이 마지막 퍼즐이 되겠지."]}],"health":{"days":[{"d":"11/10","steps":3210},{"d":"11/11","steps":2980},{"d":"11/12","steps":3405},{"d":"11/13","steps":3122},{"d":"11/14","steps":10}],"hours":[0,0,6,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"notes":[{"t":"11/13 23:10","text":"수면 시작"},{"t":"11/14 01:52","text":"깨어남 · 심박수 상승"},{"t":"11/14 02:00~03:20","text":"걸음 10 · 대부분 앉아 있음"},{"t":"11/14 06:00~09:00","text":"걸음 0 · 밴드 착용 중","clue":"c-health-zero"}]},"taxi":[{"t":"11/13 22:31 → 22:58","rider":"윤재민 (가족 결제)","from":"솔밭역","to":"윤도하 작가 댁","fare":"14,200원","clue":"c-taxi"},{"t":"11/14 00:24 → 00:51","rider":"윤재민 (가족 결제)","from":"하루편의점 솔밭점","to":"재민 집 (은하동)","fare":"17,900원","clue":"c-taxi"},{"t":"11/05 15:10 → 15:22","rider":"윤도하","from":"작가 댁","to":"솔밭내과","fare":"6,300원"}]}}$ms$::jsonb, $ms$["금고 속 쪽지가 규칙이에요. 숫자는 그 칸을 둘러싼 선의 개수.","0이 있는 칸 둘레에는 선이 없고, 3은 세 변에 선이 있어요. 모서리의 3부터 그어 보세요.","맨 위 줄 가운데 두 칸(2, 2) 위를 지나 오른쪽 위 3을 감싸고, 왼쪽 위 3은 왼쪽과 위를 감싸요. 하나로 이어진 고리 하나가 되면 열려요."]$ms$::jsonb),
  ('ep1', 'map', 'word', array['윤희', '한윤희', '윤희씨', '아내', '한윤희씨']::text[], array['phone']::text[], $ms${"toast":"위치 기록이 열렸다.","clues":[{"id":"c-map-last","kind":"map","title":"위치 기록의 마지막 점","about":["doha"],"meta":"지도 · 11/03","summary":"해마다 아내 기일에 가는 곳: 해송리 바다 집.","rows":[["11/03","해송리 바다 집 — \"윤희 기일. 올해도 왔어.\""],["11/05","솔밭내과"],["11/11","솔빛은행 솔밭지점"]],"lines":["이 휴대폰이 마지막으로 멀리 간 곳."]}],"map":{"clue":"c-map-last","points":[{"t":"10/20","place":"나무출판사","note":"『마지막 퍼즐』 표지 회의","x":34,"y":30},{"t":"11/03","place":"해송리 바다 집","note":"윤희 기일. 올해도 왔어.","x":82,"y":70,"last":true},{"t":"11/05","place":"솔밭내과","note":"정기 검진","x":30,"y":52},{"t":"11/11","place":"솔빛은행 솔밭지점","note":"거래내역서 발급","x":26,"y":44}]}}$ms$::jsonb, $ms$["서재의 액자 아래 글씨를 떠올려 보세요.","작가가 가장 사랑한 사람은 아내예요. 그 이름 두 글자.","윤희"]$ms$::jsonb),
  ('ep1', 'parking', 'digits', array['3478']::text[], array['phone']::text[], $ms${"toast":"바로주차 로그인 완료.","clues":[{"id":"c-parking","kind":"parking","title":"새벽 2시에 나간 차","about":["doha","no"],"meta":"바로주차 · 37가 3478","summary":"11/14 02:03 집에서 출차 → 03:21 해송리 해변 공영주차장 입차.","rows":[["11/14 02:03","출차 · 윤도하 작가 댁 차고"],["11/14 03:21","입차 · 해송리 해변 공영주차장"],["지금","주차 중 · 61시간째"]],"stamp":"02:03"}],"parking":{"car":"37가 3478 · 회색 왜건 \"고래\"","clue":"c-parking","events":[{"t":"11/14 02:03","kind":"out","lot":"윤도하 작가 댁 차고","note":"등록 차량 출차"},{"t":"11/14 03:21","kind":"in","lot":"해송리 해변 공영주차장","note":"자동 결제 등록"},{"t":"지금","kind":"now","lot":"해송리 해변 공영주차장","note":"주차 중 · 61시간째"}]}}$ms$::jsonb, $ms$["피드의 옛 행사 사진 중 차가 나온 사진이 있어요.","2022 사인회 사진의 번호판 뒤 네 자리.","3478"]$ms$::jsonb),
  ('ep1', 'album', 'digits', array['1103']::text[], array['phone']::text[], $ms${"toast":"숨긴 앨범이 열렸다.","clues":[{"id":"c-album-house","kind":"photo","title":"해송리 바다 집","about":["doha","yunhee"],"art":"seaside-couple","meta":"숨긴 앨범","summary":"아내와 살던 바닷가 집. 지금은 아무도 살지 않는다. 열쇠는 노 씨가 관리한다.","lines":["\"해송리 바다 집. 윤희와 처음 산 우리 집.\"","\"집 열쇠는 노 씨에게 맡겨 두었다. 가끔 환기해 달라고.\""]}],"album":[{"id":"a-house","art":"seaside-house","caption":"해송리 바다 집. 윤희와 처음 산 우리 집.","t":"1987","clue":"c-album-house"},{"id":"a-couple","art":"seaside-couple","caption":"바다 집 마루에서. 윤희가 고래 노래를 흥얼거렸다.","t":"2019","clue":"c-album-house"},{"id":"a-memorial","art":"seaside-memorial","caption":"11/03 윤희 기일. 집 열쇠는 노 씨에게 맡겨 두었다. 가끔 환기해 달라고.","t":"11/03","clue":"c-album-house"}]}$ms$::jsonb, $ms$["메모 앱의 「앨범 비번」 메모를 여세요.","노노그램을 풀면 숫자 네 개(위 두 개, 아래 두 개)가 나와요. 위에서 아래, 왼쪽에서 오른쪽.","1103"]$ms$::jsonb),
  ('ep1', 'vault', 'colors', array['15234']::text[], array['phone']::text[], $ms${"toast":"보안 폴더가 열렸다.","clues":[{"id":"c-vault-capture","kind":"chat","title":"캡처: 지워진 메시지","about":["no","doha"],"meta":"보안 폴더 · 11/13 20:31 캡처","summary":"지워진 메시지는 이것이었다. \"내일 같이 은행에 가세.\"","chat":[{"from":"me","t":"20:30","text":"노 씨, 내일 같이 은행에 가세. 할 이야기가 있네."}],"lines":["캡처 1분 뒤, 누군가 이 메시지를 지웠다."]},{"id":"c-vault-bank","kind":"sms","title":"거래내역서 스캔","about":["no","doha"],"meta":"보안 폴더 · 11/11","summary":"6년간 72번, 8,640만 원. 받는 사람: 노만석.","rows":[["2020.12 ~ 2026.10","매달 25일 1,200,000원"],["받는 사람","노만석 (솔빛은행)"],["합계","72회 · 86,400,000원"]],"lines":["작가의 연필 글씨: \"11/11. 믿었는데. 내일 같이 은행에 가서, 스스로 말할 기회를 주자.\""]}],"vault":[{"id":"v-capture","art":"chat-capture","title":"캡처 11/13 20:31","t":"11/13","clue":"c-vault-capture","text":["노 씨, 내일 같이 은행에 가세. 할 이야기가 있네."]},{"id":"v-bank","art":"bank-scan","title":"거래내역서 2020~2026","t":"11/11","clue":"c-vault-bank","text":["받는 사람: 노만석","72회 · 86,400,000원","\"믿었는데. 스스로 말할 기회를 주자.\""]}]}$ms$::jsonb, $ms$["메모 앱의 「보안 폴더」 메모가 읽는 법이에요.","선 퍼즐을 다 이으면 선마다 칸 수가 표시돼요. 짧은 선부터 색을 누르세요.","빨강 → 보라 → 파랑 → 노랑 → 초록"]$ms$::jsonb),
  ('ep1', 'report', 'report', array[]::text[], array['phone']::text[], '{}'::jsonb, $ms$["알리바이가 확실한 사람부터 지워 보세요: 공항, 라이브, 택시.","그날 아침 걸음 수와 관리 일지, 차 키를 가진 사람, 새벽 2시에 나간 차를 맞춰 보세요.","범인 노 씨 · 동기 인세 통장 횡령 · 장소 해송리 바다 집 (보너스: 서랍은 윤재민)"]$ms$::jsonb)
on conflict (episode, id) do update set kind = excluded.kind, answers = excluded.answers, requires = excluded.requires, reveal = excluded.reveal, hints = excluded.hints;
-- END SEED

notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_ranking(text, integer), public.ms_report(uuid, text, text, text, text),
--     public.ms_hint(uuid, text, integer, text), public.ms_found(uuid, text), public.ms_try(uuid, text, text),
--     public.ms_ping(uuid), public.ms_state(uuid), public.ms_start(text, boolean), public.ms_result(public.ms_runs),
--     public.ms_view(public.ms_runs), public.ms_hint_texts(public.ms_runs), public.ms_get(uuid), public.ms_norm(text, text);
--   drop table if exists public.ms_runs, public.ms_locks, public.ms_episodes;
--   (piece_spends rows with reason 'missing_study:hint:%' stay: they are real spends.)
