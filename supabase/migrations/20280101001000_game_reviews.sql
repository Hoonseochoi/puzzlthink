-- 게임 리뷰: stars (1–5) and up to 300 characters on every game, asked for on the result screens and readable on the
-- game pages (owner, 12/23). Each review shows its author's own record in that game, worked out here from saved results.
-- Additive: two new tables and new functions; no existing table or function is touched.
--
--   game_reviews          one row per member per game (records id, the same ids as game_results.game). No nickname,
--                         e-mail or IP: the nickname, icon and record are read when the list is read.
--   game_review_reports   one row per review per reporter.
--
--   game_review_list(game, limit, before)
--                         public. {count, avg, dist: [5★…1★], items: [{id, nickname, staff, stone, stars, body, at, mine,
--                         hidden, record}], next, me: {member, staff, can_write, banned_until, review}}. Newest first,
--                         `next` is the id to pass as p_before for the next page (null = no more). Never a user id.
--                         Operators (lounge_staff) also get hidden reviews in items, marked; they never count in the average.
--   game_review_save(game, stars, body)
--                         members with at least one saved result of that game. One review each: saving again edits it.
--                         Text goes through the 라운지 filter (lounge_check); a member under a 라운지 chat ban cannot write.
--                         미스터리 사인 takes stars only (a review could give its hidden rule away); the table refuses text too.
--                         reason: login | game | stars | long | notext | banned | play | rate | profanity | sexual | phone
--                                 | rrn | email | contact | link
--   game_review_delete(game)   the caller's own review. A hidden one leaves an emptied row behind, so writing again does
--                         not bring a reported review back into the open.
--   game_review_report(id)     once per member per review; three different members hide it. Operators' reviews are exempt.
--   game_review_hide(id, hidden)   operators only (lounge_staff). Showing one again clears its reports.
--   game_review_record(user, game)   internal: {kind, plays, wins, best}. kind 'versus' (wins and losses), 'clears'
--                         (puzzles) or 'plays' (score runs). best {t: ms | score | rooms | mins, v, level?} only where the
--                         game already ranks one, from the same rows as its ranking (never a flagged or voided run).
--                         A member who turned 「명예의 전당에 표시」 off keeps their record to themselves (record null for others).
--
-- A new game needs nothing here: an id without a case below shows its plays (add it to a list for wins, clears or a best).
--
-- Account deletion: both tables follow auth.users (on delete cascade), so delete_account_data needs no change.
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes). Needs 20271123020000_lounge_chat
-- (lounge_check, lounge_bans, lounge_staff) and 20271212500000_rate_limits_and_names (rate_ok, member_nick, name_problem).
--
-- Admin (postgres on supabase-db):
--   select id, game, stars, body, hidden, created_at from public.game_reviews where not removed order by id desc limit 50;
--   update public.game_reviews set hidden = true where id = <id>;
--
-- Rollback (the site shows no reviews once the functions are gone; the pages keep working):
--   drop function if exists public.game_review_hide(bigint, boolean);
--   drop function if exists public.game_review_report(bigint);
--   drop function if exists public.game_review_delete(text);
--   drop function if exists public.game_review_save(text, integer, text);
--   drop function if exists public.game_review_list(text, integer, bigint);
--   drop function if exists public.game_review_record(uuid, text);
--   drop table if exists public.game_review_reports;
--   drop table if exists public.game_reviews;

create table if not exists public.game_reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  game text not null check (game ~ '^[a-z][a-z0-9_]{1,31}$'),
  stars smallint not null check (stars between 1 and 5),
  body text not null default '' check (char_length(body) <= 300),
  hidden boolean not null default false,   -- by reports or by an operator
  removed boolean not null default false,  -- deleted by its author while hidden (text wiped)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game),
  constraint game_reviews_stars_only check (game <> 'mystery_sign' or body = '')
);
create index if not exists game_reviews_list_idx on public.game_reviews (game, id desc) include (stars) where not hidden and not removed;
alter table public.game_reviews enable row level security; -- no policies: everything goes through the functions below
revoke all on table public.game_reviews from public, anon, authenticated;

create table if not exists public.game_review_reports (
  review_id bigint not null references public.game_reviews (id) on delete cascade,
  reporter uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, reporter)
);
create index if not exists game_review_reports_reporter on public.game_review_reports (reporter);
alter table public.game_review_reports enable row level security;
revoke all on table public.game_review_reports from public, anon, authenticated;

-- One member's record in one game ----------------------------------------------------------------------------------
create or replace function public.game_review_record(p_user uuid, p_game text)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  n_plays integer;
  n_wins integer;
  v_kind text := 'plays';
  v bigint;
  v_type text := 'score';
  v_level text;
begin
  select count(*)::int, (count(*) filter (where r.result = 'win'))::int into n_plays, n_wins
    from public.game_results r where r.user_id = p_user and r.game = p_game;

  if p_game in ('wallgo', 'wallgo2', 'janggi', 'russian_janggi', 'laser_janggi', 'card_janggi', 'heavy13', 'russian_roulette',
                'blind_gomoku', 'flip_omok', 'point_omok', 'three_story_omok', 'four_three', 'nine_mens_morris', 'monorail',
                'black_white', 'black_white_2', 'piggy_bank', 'indian_poker', 'two_sided_poker', 'sniper_holdem',
                'choice_holdem', 'hit_stay', 'time_auction', 'mine_oblivion', 'gold_silver_bronze', 'color_link_duel',
                'gradation', 'hidden_word_liar') then
    v_kind := 'versus';

  elsif p_game in ('hidden_word', 'hidden_word_plus') then
    v_kind := 'versus';
    select max(h.points) into v from public.hw_results h
     where h.user_id = p_user and h.level = case p_game when 'hidden_word_plus' then 'plus' else 'basic' end;

  elsif p_game = 'sudoku' then
    v_kind := 'clears'; -- ranked by clears; its times come from the browser

  elsif p_game = 'slitherlink' then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.ms) into v from public.slither_runs r
     where r.user_id = p_user and r.kind in ('new', 'beat') and r.result = 'clear' and r.flag is null;

  elsif p_game in ('masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack',
                   'blockglass', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro') then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.ms) into v from public.logic_runs r
     where r.user_id = p_user and r.game = p_game and r.result = 'clear' and r.flag is null;

  elsif p_game = 'fog_slither' then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.score_ms) into v from public.fog_runs r
     where r.user_id = p_user and r.mode = 'map' and r.result = 'clear' and r.flag is null;

  elsif p_game = 'puzzle_snug' then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.ms) into v from public.snug_runs r
     where r.user_id = p_user and r.result = 'clear' and r.flag is null;

  elsif p_game = 'puzzle_cube' then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.ms) into v from public.cube_runs r
     where r.user_id = p_user and r.ended = 'solved' and r.flag is null and not r.void;

  elsif p_game = 'proposition_go' then
    v_kind := 'clears'; v_type := 'ms';
    select min(r.ms + r.penalty_ms) into v from public.prop_runs r
     where r.user_id = p_user and r.result = 'clear' and r.flag is null;

  elsif p_game = 'parking' then
    v_kind := 'clears'; v_type := 'mins'; -- boards cleared in the fewest possible moves (parking_solo_rows)
    select count(*) into v from public.parking_solo_best x join public.parking_solo_boards s on s.no = x.no
     where x.user_id = p_user and x.moves <= s.min_moves;

  elsif p_game = 'three_doors' then
    v_type := 'rooms';
    select t.rooms into v from public.td_runs t
      join public.game_results g on g.id = t.id and g.game = 'three_doors'
     where t.user_id = p_user and t.recorded and t.rooms > 0 and not (g.detail ? 'voided')
     order by t.rooms desc limit 1;

  elsif p_game = 'mystery_sign' then
    select max(case when r.detail ->> 'score' ~ '^[0-9]{1,3}$' then (r.detail ->> 'score')::int end) into v
      from public.game_results r join public.msn_runs m on m.id = r.id and m.finished_at is not null
     where r.user_id = p_user and r.game = p_game and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and not (r.detail ? 'voided');

  elsif p_game in ('gyulhap', 'hexagon', 'equation_signal', 'equation_tower') then
    select max(case when r.detail ->> 'score' ~ '^[0-9]{1,6}$' then (r.detail ->> 'score')::int end) into v
      from public.game_results r
     where r.user_id = p_user and r.game = p_game and r.mode = 'solo'
       and r.detail ->> 'mode' = case p_game when 'gyulhap' then 'challenge10' else 'challenge' end
       and (p_game <> 'equation_tower' or coalesce(r.detail ->> 'level', 'hard') = 'hard')
       and not (r.detail ? 'voided');

  elsif p_game = 'merge2048' then
    -- the same limits as the ranking (challenge_rows 'merge2048')
    select max(case when r.detail ->> 'score' ~ '^[0-9]{1,9}$' and r.detail ->> 'moves' ~ '^[0-9]{1,7}$'
                     and (r.detail ->> 'score')::bigint <= 64 * ((r.detail ->> 'moves')::bigint + 2)
                    then (r.detail ->> 'score')::bigint end) into v
      from public.game_results r
     where r.user_id = p_user and r.game = p_game and r.mode = 'solo' and r.detail ->> 'mode' = 'endless'
       and not (r.detail ? 'voided') and public.m2_run_ok(r.detail);

  elsif p_game = 'nemo_count' then
    -- the hardest level with a score
    select x.n, x.level into v, v_level from (
      select r.detail ->> 'difficulty' as level,
             max(case when r.detail ->> 'correct' ~ '^[0-9]{1,6}$' then (r.detail ->> 'correct')::int end) as n
        from public.game_results r
       where r.user_id = p_user and r.game = p_game and r.mode = 'solo'
         and r.detail ->> 'difficulty' in ('hard', 'normal', 'easy') and not (r.detail ? 'voided')
       group by 1) x
     where x.n > 0 order by array_position(array['hard', 'normal', 'easy'], x.level) limit 1;
  end if;

  return jsonb_build_object('kind', v_kind, 'plays', n_plays, 'wins', n_wins,
    'best', case when v > 0 then jsonb_strip_nulls(jsonb_build_object('t', v_type, 'v', v, 'level', v_level)) end);
end; $$;
revoke all on function public.game_review_record(uuid, text) from public, anon, authenticated;

-- Public list --------------------------------------------------------------------------------------------------------
create or replace function public.game_review_list(p_game text, p_limit integer default 10, p_before bigint default null)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  v_staff boolean := uid is not null and exists (select 1 from public.lounge_staff s where s.user_id = uid);
  lim integer := least(greatest(coalesce(p_limit, 10), 1), 20);
  head jsonb;
  items jsonb;
  last_id bigint;
  n integer;
begin
  select jsonb_build_object('count', count(*), 'avg', round(avg(r.stars), 2),
           'dist', jsonb_build_array(count(*) filter (where r.stars = 5), count(*) filter (where r.stars = 4), count(*) filter (where r.stars = 3),
                                     count(*) filter (where r.stars = 2), count(*) filter (where r.stars = 1)))
    into head from public.game_reviews r where r.game = p_game and not r.hidden and not r.removed;

  -- The nickname filter and the record run for this page's rows only.
  with page as materialized (
    select r.id, r.user_id, r.stars, r.body, r.hidden, r.created_at
      from public.game_reviews r
     where r.game = p_game and not r.removed and (v_staff or not r.hidden) and (p_before is null or r.id < p_before)
     order by r.id desc limit lim
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id,
           'nickname', case when public.name_problem(pr.nick, p.user_id) is null then pr.nick end,
           'staff', exists (select 1 from public.lounge_staff s where s.user_id = p.user_id),
           'stone', public.effective_stone(p.user_id),
           'stars', p.stars, 'body', p.body,
           'at', (extract(epoch from p.created_at) * 1000)::bigint,
           'mine', coalesce(p.user_id = uid, false),
           'hidden', p.hidden,
           'record', case when pr.show_in_hall or p.user_id = uid then public.game_review_record(p.user_id, p_game) end
         ) order by p.id desc), '[]'::jsonb), min(p.id), count(*)::int
    into items, last_id, n
    from page p left join lateral (select public.member_nick(p.user_id) as nick, f.show_in_hall from public.profiles f where f.id = p.user_id) pr on true;

  return head || jsonb_build_object(
    'items', items,
    'next', case when n = lim and exists (select 1 from public.game_reviews r
                     where r.game = p_game and not r.removed and (v_staff or not r.hidden) and r.id < last_id) then last_id end,
    'me', jsonb_build_object(
      'member', uid is not null,
      'staff', v_staff,
      'can_write', uid is not null and exists (select 1 from public.game_results g where g.user_id = uid and g.game = p_game),
      'banned_until', (select b.until from public.lounge_bans b where b.user_id = uid and b.until > now()),
      'review', (select jsonb_build_object('id', r.id, 'stars', r.stars, 'body', r.body, 'hidden', r.hidden,
                                           'at', (extract(epoch from r.created_at) * 1000)::bigint)
                   from public.game_reviews r where r.user_id = uid and r.game = p_game and not r.removed)));
end; $$;
revoke all on function public.game_review_list(text, integer, bigint) from public;
grant execute on function public.game_review_list(text, integer, bigint) to anon, authenticated;

-- Write / edit -----------------------------------------------------------------------------------------------------
create or replace function public.game_review_save(p_game text, p_stars integer, p_body text default '')
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_body text;
  bad text;
  new_id bigint;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_game is null or p_game !~ '^[a-z][a-z0-9_]{1,31}$' then return jsonb_build_object('ok', false, 'reason', 'game'); end if;
  if p_stars is null or p_stars not between 1 and 5 then return jsonb_build_object('ok', false, 'reason', 'stars'); end if;
  if char_length(coalesce(p_body, '')) > 3000 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;
  v_body := btrim(regexp_replace(coalesce(p_body, ''), '[\s\u200b\u200c\u200d\ufeff]+', ' ', 'g'));
  if char_length(v_body) > 300 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;
  if p_game = 'mystery_sign' and v_body <> '' then return jsonb_build_object('ok', false, 'reason', 'notext'); end if;
  if exists (select 1 from public.lounge_bans b where b.user_id = me and b.until > now()) then
    return jsonb_build_object('ok', false, 'reason', 'banned');
  end if;
  if not exists (select 1 from public.game_results g where g.user_id = me and g.game = p_game) then
    return jsonb_build_object('ok', false, 'reason', 'play');
  end if;
  if not public.rate_ok('game_review_try:' || me::text, 40, interval '1 hour') then
    return jsonb_build_object('ok', false, 'reason', 'rate');
  end if;
  if v_body <> '' then
    bad := public.lounge_check(v_body, false);
    if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;
  end if;
  if not public.rate_ok('game_review_save:' || me::text || ':' || p_game, 6, interval '1 day')
     or not public.rate_ok('game_review_day:' || me::text, 40, interval '1 day') then
    return jsonb_build_object('ok', false, 'reason', 'rate');
  end if;
  insert into public.game_reviews as r (user_id, game, stars, body) values (me, p_game, p_stars, v_body)
  on conflict (user_id, game) do update
    set stars = excluded.stars, body = excluded.body, removed = false, updated_at = now(),
        created_at = case when r.removed then now() else r.created_at end
  returning r.id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end; $$;
revoke all on function public.game_review_save(text, integer, text) from public, anon;
grant execute on function public.game_review_save(text, integer, text) to authenticated;

-- Delete your own --------------------------------------------------------------------------------------------------
create or replace function public.game_review_delete(p_game text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  delete from public.game_reviews where user_id = me and game = p_game and not hidden and not removed;
  if found then return jsonb_build_object('ok', true); end if;
  update public.game_reviews set body = '', removed = true, updated_at = now() where user_id = me and game = p_game and hidden and not removed;
  if found then return jsonb_build_object('ok', true); end if;
  return jsonb_build_object('ok', false, 'reason', 'gone');
end; $$;
revoke all on function public.game_review_delete(text) from public, anon;
grant execute on function public.game_review_delete(text) to authenticated;

-- Report ------------------------------------------------------------------------------------------------------------
-- Returns {ok, hidden} or {ok: false, reason: login | gone | self | rate}.
create or replace function public.game_review_report(p_id bigint)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  r public.game_reviews;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into r from public.game_reviews where id = p_id and not hidden and not removed for update; -- one report at a time per review
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if r.user_id = me then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if not public.rate_ok('game_review_report:' || me::text, 20, interval '1 hour') then return jsonb_build_object('ok', false, 'reason', 'rate'); end if;
  if exists (select 1 from public.lounge_staff s where s.user_id = r.user_id) then return jsonb_build_object('ok', true, 'hidden', false); end if;
  insert into public.game_review_reports (review_id, reporter) values (r.id, me) on conflict do nothing;
  if (select count(*) from public.game_review_reports x where x.review_id = r.id) >= 3 then
    update public.game_reviews set hidden = true where id = r.id;
    return jsonb_build_object('ok', true, 'hidden', true);
  end if;
  return jsonb_build_object('ok', true, 'hidden', false);
end; $$;
revoke all on function public.game_review_report(bigint) from public, anon;
grant execute on function public.game_review_report(bigint) to authenticated;

-- Operators: hide a review, or show it again ------------------------------------------------------------------------
create or replace function public.game_review_hide(p_id bigint, p_hidden boolean default true)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if not exists (select 1 from public.lounge_staff s where s.user_id = auth.uid()) then return jsonb_build_object('ok', false, 'reason', 'forbidden'); end if;
  update public.game_reviews set hidden = coalesce(p_hidden, true) where id = p_id and not removed;
  if not found then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if not coalesce(p_hidden, true) then delete from public.game_review_reports where review_id = p_id; end if;
  return jsonb_build_object('ok', true);
end; $$;
revoke all on function public.game_review_hide(bigint, boolean) from public, anon;
grant execute on function public.game_review_hide(bigint, boolean) to authenticated;
