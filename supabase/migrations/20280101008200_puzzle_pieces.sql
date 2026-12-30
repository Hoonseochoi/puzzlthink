-- 퍼즐피스 and caps by the day (owner 12/30: 「퍼즐류도 피스한개씩주자 클리어시 게임당 하루5개까지 / 대전류는 게임당 어려움클리어
-- 하루10개제한」, 「퍼즐피스는 일반피스 1.2개, 안개슬리더 1010은 2개씩」, 「하루최대5개씩 소급지급」). Puzzles and solo games pay
-- their own coin, one per clear, 5 a day per game; 피스 stay with the matches against the AI: every 어려움 win, 10 a day per
-- game, no weekly cap from 7W (12/30, the running week) on. 6W and before keep their caps, so finished weeks do not move.

create table if not exists public.puzzle_pieces (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  game text not null check (game ~ '^[a-z0-9_]{1,40}$'),
  nth smallint not null check (nth between 1 and 99),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  primary key (user_id, day, game, nth)
);
create index if not exists puzzle_pieces_day on public.puzzle_pieces (day);
alter table public.puzzle_pieces enable row level security;
revoke all on table public.puzzle_pieces from public, anon, authenticated;

/** 피스 a game pays: per week up to 6W, per KST day from 7W on (piece_cap_day). */
create or replace function public.piece_period_cap(p_period integer)
returns integer language sql immutable set search_path to 'public' as $$
  select case when p_period <= 1 then 30 when p_period <= 6 then 5 else 10 end
$$;

/** The day a win's cap counts in; null while the cap was for the whole week. */
create or replace function public.piece_cap_day(p_period integer, p_at timestamptz)
returns date language sql immutable set search_path to 'public' as $$
  select case when p_period >= 7 then (p_at at time zone 'Asia/Seoul')::date end
$$;

/** How many a day one source pays: 10 for a 어려움 AI win, 5 for a clear, 1 for a daily challenge. */
create or replace function public.piece_grant_cap(p_source text)
returns integer language sql immutable set search_path to 'public' as $$
  select case when p_source in ('win:russian_roulette', 'win:indian_poker', 'win:two_sided_poker') then 10
              when p_source in ('puz:puzzle_half', 'puz:ox_quiz', 'puz:puzzle_cube') then 1 else 5 end
$$;

/** What a finished game earns, or null: 'win:<game>' = a 피스, 'puz:<game>' = a 퍼즐피스. Practice, bought items and a flagged run earn none. */
create or replace function public.piece_win_source(p_game text, p_mode text, p_result text, p_detail jsonb)
returns text language sql immutable set search_path to 'public' as $$
  select case
    when p_result is distinct from 'win' or p_mode not in ('solo', 'ai') then null
    when coalesce(p_detail, '{}'::jsonb) ? 'items' or coalesce(p_detail ->> 'flag', '') <> '' or coalesce(p_detail ->> 'mode', '') in ('practice', 'free') then null
    when p_mode = 'ai' then case
      when p_game in ('russian_roulette', 'indian_poker', 'two_sided_poker') and coalesce(p_detail ->> 'difficulty', p_detail ->> 'level', '') = 'hard' then 'win:' || p_game
      when p_game in ('hit_stay', 'four_three') then 'win:' || p_game end
    when p_game = 'puzzle_cube' then case when p_detail ->> 'mode' = 'challenge' then 'puz:' || p_game end
    when p_game in ('puzzle_half', 'ox_quiz') then case when p_detail ->> 'mode' = 'daily' then 'puz:' || p_game end
    when p_game = 'puzzle_stage' then case when p_detail ->> 'rank' in ('S', 'A') then 'puz:' || p_game end
    -- a run's score: about what the better half of the winning runs reach
    when p_game in ('equation_signal', 'equation_tower', 'gyulhap', 'hexagon', 'three_doors', 'nemo_count') then
      case when case when coalesce(p_detail ->> 'score', p_detail ->> 'correct') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then coalesce(p_detail ->> 'score', p_detail ->> 'correct')::numeric else 0 end
        >= case p_game when 'equation_signal' then 3 when 'equation_tower' then 15 when 'gyulhap' then 10 when 'hexagon' then 5 when 'three_doors' then 10 else 5 end
      then 'puz:' || p_game end
    when p_game in ('slitherlink', 'hexslither', 'fog_slither', 'nonogram', 'starbattle', 'colorlink', 'binairo', 'lightup', 'kakuro', 'kenken',
      'hitori', 'masyu', 'nurikabe', 'onestroke', 'blockglass', 'blockstack', 'magicswap', 'sudoku', 'merge2048', 'puzzle_snug', 'parking', 'ice_delivery',
      'hidden_word', 'hidden_word_plus', 'mystery_sign') then 'puz:' || p_game
  end
$$;

-- The day's second, third… 피스 of a game is its own row: 'win:<game>#2', 'win:<game>#3'…
alter table public.piece_grants drop constraint if exists piece_grants_source_check;
alter table public.piece_grants add constraint piece_grants_source_check
  check (source in ('prop_fast', 'prop_top', 'liar_win', 'liar_cit') or source ~ '^(win|day):[a-z0-9_]{1,40}(#[0-9]{1,2})?$');
create or replace function public.piece_grant_game(p_source text)
returns text language sql immutable set search_path to 'public' as $$
  select case when p_source in ('liar_win', 'liar_cit') then 'hidden_word_liar' when p_source ~ '^(win|day):' then substr(split_part(p_source, '#', 1), 5) else 'proposition_go' end
$$;

-- 명제 바둑 is a puzzle too: from 7W its rewards are 퍼즐피스 (kept here with their rank and popup; earlier weeks stay as they were paid).
alter table public.piece_grants add column if not exists puzzle boolean not null default false;
update public.piece_grants set puzzle = true where period >= 7 and source in ('prop_fast', 'prop_top') and not puzzle;
CREATE OR REPLACE FUNCTION public.prop_runs_reward()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.result = 'clear' and old.result is distinct from 'clear' and new.flag is null
     and new.ms is not null and new.ms + new.penalty_ms <= public.prop_fast_ms() then
    insert into public.piece_grants (user_id, source, day, amount, period, puzzle)
    values (new.user_id, 'prop_fast', new.day, 1, public.piece_period_of(now()), true)
    on conflict (user_id, source, day) do nothing;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.prop_settle_podium(p_now timestamp with time zone DEFAULT now())
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d date;
begin
  for d in select pd.day from public.prop_days pd
            where (pd.day + 1)::timestamp at time zone 'Asia/Seoul' + interval '11 minutes' <= p_now
              and pd.day >= (p_now at time zone 'Asia/Seoul')::date - 7
              and not exists (select 1 from public.prop_podium_paid q where q.day = pd.day)
            order by pd.day loop
    insert into public.piece_grants (user_id, source, day, amount, rank, period, created_at, puzzle)
    select x.user_id, 'prop_top', d, 5, x.rnk, public.piece_period_of(p_now), p_now, true
      from public.prop_rank_rows(d) x where x.rnk <= 3
    on conflict (user_id, source, day) do nothing;
    insert into public.prop_podium_paid (day) values (d) on conflict do nothing;
  end loop;
end $function$;

/** 퍼즐피스 of one clear: two for a 안개 슬리더 of 10×10 (or an older, larger map). */
create or replace function public.puzzle_piece_amount(p_game text, p_detail jsonb)
returns integer language sql immutable set search_path to 'public' as $$
  select case when p_game = 'fog_slither' and p_detail ->> 'n' ~ '^[1-9][0-9]$' then 2 else 1 end
$$;

/** One 피스, or p_n 퍼즐피스 (a row each), from `p_source`, unless today's are used up. */
drop function if exists public.piece_give(uuid, text);
create or replace function public.piece_give(p_user uuid, p_source text, p_n integer default 1)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_day date := (now() at time zone 'Asia/Seoul')::date; v_n integer;
begin
  if p_user is null or p_source is null then return; end if;
  if p_source like 'puz:%' then
    select count(*) into v_n from public.puzzle_pieces z where z.user_id = p_user and z.day = v_day and z.game = substr(p_source, 5);
    insert into public.puzzle_pieces (user_id, day, game, nth)
    select p_user, v_day, substr(p_source, 5), i from generate_series(v_n + 1, least(v_n + p_n, public.piece_grant_cap(p_source))) i on conflict do nothing;
    return;
  end if;
  select count(*) into v_n from public.piece_grants g where g.user_id = p_user and g.day = v_day and split_part(g.source, '#', 1) = p_source;
  if v_n >= public.piece_grant_cap(p_source) then return; end if;
  insert into public.piece_grants (user_id, source, day, amount, period)
  values (p_user, p_source || case when v_n > 0 then '#' || (v_n + 1) else '' end, v_day, 1, public.piece_period_of(now()))
  on conflict (user_id, source, day) do nothing;
end $$;
revoke all on function public.piece_give(uuid, text, integer) from public, anon, authenticated;

/** A result is always saved, whatever happens to its piece. */
create or replace function public.piece_on_result()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.piece_give(new.user_id, public.piece_win_source(new.game, new.mode, new.result, new.detail), public.puzzle_piece_amount(new.game, new.detail));
  return null;
exception when others then
  raise warning 'piece_on_result: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_result() from public, anon, authenticated;

/** 퍼즐의 탑: a floor never cleared before. */
create or replace function public.piece_on_tower()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.piece_give(new.user_id, 'puz:puzzle_tower');
  return null;
exception when others then
  raise warning 'piece_on_tower: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_tower() from public, anon, authenticated;

-- Every clear so far is paid too, under the same rules and the same 5 a day per game (voided and flagged runs are not); the
-- 피스 that puzzles paid for a few hours on 12/30 are among those clears, so those rows go.
delete from public.piece_grants g where g.source ~ '^(win|day):' and g.source not in ('win:russian_roulette', 'win:indian_poker', 'win:two_sided_poker', 'win:hit_stay', 'win:four_three');
with wins as (
  select r.user_id, r.game, r.played_at as at, public.piece_win_source(r.game, r.mode, r.result, r.detail) as src, public.puzzle_piece_amount(r.game, r.detail) as n
    from public.game_results r where r.user_id is not null and r.mode = 'solo' and r.result = 'win' and not (r.detail ? 'voided')
  union all
  select a.user_id, 'puzzle_tower', min(a.finished_at), 'puz:puzzle_tower', 1
    from public.tower_attempts a where a.result = 'win' and a.finished_at is not null and coalesce(a.flag, '') = '' group by a.user_id, a.floor
), pieces as (
  select w.user_id, w.game, w.at, w.src, (w.at at time zone 'Asia/Seoul')::date as day,
         row_number() over (partition by w.user_id, w.game, (w.at at time zone 'Asia/Seoul')::date order by w.at, i) as nth
    from wins w cross join lateral generate_series(1, w.n) i where w.src like 'puz:%'
)
insert into public.puzzle_pieces (user_id, day, game, nth, created_at, seen_at)
select p.user_id, p.day, p.game, p.nth, p.at, now() from pieces p
 where p.nth <= public.piece_grant_cap(p.src) and exists (select 1 from auth.users u where u.id = p.user_id)
on conflict do nothing;

-- The race and the balance as they were, their cap counted by the day from 7W on.
CREATE OR REPLACE FUNCTION public.piece_race_rows(p_period integer, p_cut timestamp with time zone DEFAULT 'infinity'::timestamp with time zone)
 RETURNS TABLE(user_id uuid, pieces bigint, per_game jsonb, last_win timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with b as (
    select bb.starts, least(bb.ends, p_cut) as cut from public.piece_period_bounds(p_period) bb
  ), hard as (
    select r.user_id, r.game, r.played_at, row_number() over (partition by r.user_id, r.game, public.piece_cap_day(p_period, r.played_at) order by r.played_at) as nth
      from public.game_results r, b
     where r.mode = 'ai' and r.result = 'win'
       and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
       and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker')
       and r.played_at >= b.starts and r.played_at < b.cut
  ), per as (
    select h.user_id, h.game, count(*)::bigint as n, max(h.played_at) as last_at
      from hard h where h.nth <= public.piece_period_cap(p_period) group by h.user_id, h.game
    union all
    select g.user_id, public.piece_grant_game(g.source), sum(g.amount)::bigint, max(g.created_at)
      from public.piece_grants g, b where g.period = p_period and not g.puzzle and g.created_at < b.cut
     group by g.user_id, public.piece_grant_game(g.source)
  ), earned as (
    select p.user_id, sum(p.n)::bigint as n, jsonb_object_agg(p.game, p.n) as per_game, max(p.last_at) as last_at
      from (select q.user_id, q.game, sum(q.n)::bigint as n, max(q.last_at) as last_at from per q group by q.user_id, q.game) p
     group by p.user_id
  ), spent as (
    select x.user_id, sum(x.amount - x.from_tokens)::bigint as n
      from public.piece_spends x, b where x.spent_at >= b.starts and x.spent_at < b.cut group by x.user_id
  )
  select e.user_id, e.n - coalesce(s.n, 0), e.per_game, e.last_at
    from earned e left join spent s on s.user_id = e.user_id;
$function$;

CREATE OR REPLACE FUNCTION public.piece_period_pieces(p_user uuid, p_period integer, p_cut timestamp with time zone DEFAULT 'infinity'::timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with b as (select bb.starts, least(bb.ends, p_cut) as cut from public.piece_period_bounds(p_period) bb)
  select ((select coalesce(sum(least(t.n, public.piece_period_cap(p_period))), 0) from (
            select count(*) as n from public.game_results r, b
             where r.user_id = p_user and r.mode = 'ai' and r.result = 'win'
               and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
               and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker')
               and r.played_at >= b.starts and r.played_at < b.cut
             group by r.game, public.piece_cap_day(p_period, r.played_at)) t)
        + (select coalesce(sum(g.amount), 0) from public.piece_grants g, b where g.user_id = p_user and g.period = p_period and not g.puzzle and g.created_at < b.cut)
        - (select coalesce(sum(x.amount - x.from_tokens), 0) from public.piece_spends x, b
            where x.user_id = p_user and x.spent_at >= b.starts and x.spent_at < b.cut))::int;
$function$;

-- The news with "today's 3rd of 10".
CREATE OR REPLACE FUNCTION public.my_piece_news()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(n order by n ->> 'at'), '[]'::jsonb) from (
    select jsonb_build_object('kind', 'exchange', 'id', max(t.period), 'period', min(t.period), 'periods', jsonb_agg(t.period order by t.period),
             'amount', sum(t.amount), 'at', max(t.created_at)) as n
      from public.piece_token_grants t
     where t.user_id = auth.uid() and t.seen_at is null   -- rows exist only once tokens have begun
    having count(*) > 0
    union all
    select jsonb_build_object('kind', split_part(g.source, '#', 1), 'nth', coalesce(nullif(split_part(g.source, '#', 2), '')::int, 1),
             'cap', public.piece_grant_cap(split_part(g.source, '#', 1)), 'id', g.id, 'day', g.day, 'amount', g.amount, 'puzzle', g.puzzle, 'rank', g.rank, 'at', g.created_at,
             'podium', case when g.source = 'prop_top' then (select coalesce(jsonb_agg(to_jsonb(z) order by z.rank), '[]'::jsonb) from public.prop_podium(g.day) z) end)
      from public.piece_grants g where g.user_id = auth.uid() and g.seen_at is null
       -- a win's piece is only worth a line right after the game
       and (g.source !~ '^(win|day):' or g.created_at > now() - interval '10 minutes')
  ) s;
$function$;

/** 퍼즐피스 by member: one week of the race calendar, or every day so far (null). */
create or replace function public.puzzle_piece_rows(p_period integer default null)
returns table(user_id uuid, pieces bigint, per_game jsonb, last_win timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select g.user_id, sum(g.n)::bigint, jsonb_object_agg(g.game, g.n), max(g.last_at)
    from (select z.user_id, z.game, count(*)::bigint as n, max(z.created_at) as last_at
            from public.puzzle_pieces z
           where p_period is null or (select z.created_at >= b.starts and z.created_at < b.ends from public.piece_period_bounds(p_period) b)
           group by z.user_id, z.game
          union all
          select r.user_id, 'proposition_go', sum(r.amount)::bigint, max(r.created_at)
            from public.piece_grants r where r.puzzle and (p_period is null or r.period = p_period) group by r.user_id) g
   group by g.user_id
$$;
revoke all on function public.puzzle_piece_rows(integer) from public, anon, authenticated;

/** The 퍼즐피스 board: the top p_limit of a week (or of all time, null), and my own row when I am further down. */
create or replace function public.puzzle_piece_ranking(p_period integer default null, p_limit integer default 50)
returns table(rank integer, nickname text, pieces bigint, per_game jsonb, last_win timestamptz, is_me boolean)
language sql stable security definer set search_path to 'public' as $$
  with ranked as (
    select t.*, coalesce(nullif(p.nickname, ''), 'Player') as name, row_number() over (order by t.pieces desc, t.last_win, t.user_id)::int as rn
      from public.puzzle_piece_rows(p_period) t join public.profiles p on p.id = t.user_id
     where p.show_in_hall
  )
  select r.rn, r.name, r.pieces, r.per_game, r.last_win, coalesce(r.user_id = auth.uid(), false)
    from ranked r
   where r.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or r.user_id = auth.uid()
   order by r.rn
$$;
revoke all on function public.puzzle_piece_ranking(integer, integer) from public;
grant execute on function public.puzzle_piece_ranking(integer, integer) to anon, authenticated;

/** The 퍼즐피스 I have just earned, told once: the result screen shows "+1 · 오늘 3/5". */
create or replace function public.take_puzzle_piece_news()
returns jsonb language sql volatile security definer set search_path to 'public' as $$
  with u as (
    update public.puzzle_pieces z set seen_at = now() where z.user_id = auth.uid() and z.seen_at is null returning z.game, z.nth, z.created_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('game', f.game, 'n', f.n, 'nth', f.nth, 'cap', public.piece_grant_cap('puz:' || f.game))), '[]'::jsonb)
    from (select u.game, count(*)::int as n, max(u.nth) as nth from u where u.created_at > now() - interval '10 minutes' group by u.game) f
$$;
revoke all on function public.take_puzzle_piece_news() from public, anon;
grant execute on function public.take_puzzle_piece_news() to authenticated;

/** One game's line on its own page: my 퍼즐피스 from it today, and all I have. */
create or replace function public.my_puzzle_pieces(p_game text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('today', count(*) filter (where z.game = p_game and z.day = (now() at time zone 'Asia/Seoul')::date), 'total', count(*))
    from (select p.game, p.day from public.puzzle_pieces p where p.user_id = auth.uid()
          union all select 'proposition_go', g.day from public.piece_grants g where g.user_id = auth.uid() and g.puzzle and g.source = 'prop_fast') z
$$;
revoke all on function public.my_puzzle_pieces(text) from public, anon;
grant execute on function public.my_puzzle_pieces(text) to authenticated;

-- 누적 종합: a 퍼즐피스 counts 1.2 points (a 피스 1, a 블랙피스 1.5).
alter table public.piece_totals add column if not exists puzzle_pieces integer not null default 0 check (puzzle_pieces >= 0);
alter table public.piece_totals alter column score set expression as (pieces + puzzle_pieces * 1.2 + black_pieces * 1.5);

create or replace function public.piece_totals_refresh() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n integer;
begin
  lock table public.piece_totals in share row exclusive mode; -- readers go on with the last sums
  create temp table piece_totals_next on commit drop as
    select s.user_id, sum(s.a)::int as pieces, sum(s.z)::int as puzzle_pieces, sum(s.b)::int as black_pieces, max(s.last_win) as last_win
      from (select a.user_id, a.total as a, 0 as z, 0 as b, a.last_win from public.piece_alltime_rows() a
            union all select z.user_id, 0, z.pieces, 0, z.last_win from public.puzzle_piece_rows() z
            union all select b.user_id, 0, 0, b.total, b.last_win from public.black_piece_alltime_rows() b) s
      join public.profiles p on p.id = s.user_id
     group by s.user_id having sum(s.a) + sum(s.z) + sum(s.b) > 0;
  delete from public.piece_totals t where not exists (select 1 from piece_totals_next x where x.user_id = t.user_id);
  insert into public.piece_totals (user_id, pieces, puzzle_pieces, black_pieces, last_win) select x.user_id, x.pieces, x.puzzle_pieces, x.black_pieces, x.last_win from piece_totals_next x
  on conflict (user_id) do update set pieces = excluded.pieces, puzzle_pieces = excluded.puzzle_pieces, black_pieces = excluded.black_pieces, last_win = excluded.last_win
   where (piece_totals.pieces, piece_totals.puzzle_pieces, piece_totals.black_pieces, piece_totals.last_win) is distinct from (excluded.pieces, excluded.puzzle_pieces, excluded.black_pieces, excluded.last_win);
  get diagnostics n = row_count;
  drop table piece_totals_next;
  return n;
end $$;
revoke all on function public.piece_totals_refresh() from public, anon, authenticated;

drop function if exists public.total_piece_ranking(integer);
create function public.total_piece_ranking(p_limit integer default 50)
returns table(rank integer, nickname text, pieces integer, puzzle_pieces integer, black_pieces integer, score numeric, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with ranked as (
    select t.*, coalesce(nullif(p.nickname, ''), 'Player') as name,
           row_number() over (order by t.score desc, t.last_win, t.user_id)::int as rn
      from public.piece_totals t join public.profiles p on p.id = t.user_id
     where p.show_in_hall
  )
  select r.rn, r.name, r.pieces, r.puzzle_pieces, r.black_pieces, r.score, coalesce(r.user_id = auth.uid(), false)
    from ranked r
   where r.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or r.user_id = auth.uid()
   order by r.rn;
$$;
revoke all on function public.total_piece_ranking(integer) from public;
grant execute on function public.total_piece_ranking(integer) to anon, authenticated;
select public.piece_totals_refresh();
