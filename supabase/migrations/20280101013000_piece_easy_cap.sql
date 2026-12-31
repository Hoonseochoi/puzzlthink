-- 어려움 AI 피스: the matches most players win pay up to 3 a day instead of 10 (owner 12/31), from 2027-01-01 00:00 KST.
-- Pieces earned before that moment, and every finished week, stay exactly as they are (checked below).

begin isolation level repeatable read;

-- Which 어려움 wins are in the 3-a-day group: a whole game, or only its tables of three and more.
create or replace function public.piece_easy_win(p_game text, p_detail jsonb)
returns boolean language sql immutable set search_path to 'public' as $$
  select p_game in ('piggy_bank', 'gold_silver_bronze', 'russian_roulette', 'time_auction', 'nine_mens_morris', 'two_sided_poker', 'monorail', 'mine_oblivion', 'black_white')
      or (p_game in ('sniper_holdem', 'wallgo', 'wallgo2') and coalesce(p_detail ->> 'players', '2') <> '2')
$$;
create or replace function public.piece_easy_from() returns timestamptz language sql immutable set search_path to 'public' as $$ select timestamptz '2027-01-01 00:00:00+09' $$;
create or replace function public.piece_easy_cap() returns integer language sql immutable set search_path to 'public' as $$ select 3 $$;

-- The games paid through piece_grants: their cap on a given day.
create or replace function public.piece_grant_cap_on(p_source text, p_day date)
returns integer language sql immutable set search_path to 'public' as $$
  select case when p_source like 'win:%' and public.piece_grant_cap(p_source) = 10 and public.piece_easy_win(substr(p_source, 5), null)
                and p_day >= (public.piece_easy_from() at time zone 'Asia/Seoul')::date then public.piece_easy_cap()
              else public.piece_grant_cap(p_source) end
$$;

create temp table easy_cap_before on commit drop as
  select 'race' as k, w::text || ':' || md5(coalesce(string_agg(t::text, '|' order by t.user_id), '')) as h from generate_series(1, public.piece_period_of(now())) w left join lateral public.piece_race_rows(w) t on true group by w
  union all select 'bal', md5(coalesce(string_agg(p.id::text || ':' || public.piece_balance(p.id), '|' order by p.id), '')) from public.profiles p
  union all select 'final', md5(coalesce(string_agg(f::text, '|' order by f.week, f.rank), '')) from public.piece_race_final f;

create or replace function public.piece_race_rows(p_period integer, p_cut timestamp with time zone default 'infinity'::timestamp with time zone)
returns table(user_id uuid, pieces bigint, per_game jsonb, last_win timestamp with time zone)
language sql stable security definer set search_path to 'public' as $function$
  with b as (
    select bb.starts, least(bb.ends, p_cut) as cut from public.piece_period_bounds(p_period) bb
  ), won as (
    select r.user_id, r.game, r.played_at, r.id, public.piece_cap_day(p_period, r.played_at) as day,
           r.played_at >= public.piece_easy_from() and public.piece_easy_win(r.game, r.detail) as easy
      from public.game_results r, b
     where r.mode = 'ai' and r.result = 'win'
       and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
       and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker')
       and r.played_at >= b.starts and r.played_at < b.cut
  ), kept as (
    select w.*, row_number() over (partition by w.user_id, w.game, w.day, w.easy order by w.played_at, w.id) as enth from won w
  ), hard as (
    select k.user_id, k.game, k.played_at, row_number() over (partition by k.user_id, k.game, k.day order by k.played_at, k.id) as nth
      from kept k where not k.easy or k.enth <= public.piece_easy_cap()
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

create or replace function public.piece_period_pieces(p_user uuid, p_period integer, p_cut timestamp with time zone default 'infinity'::timestamp with time zone)
returns integer language sql stable security definer set search_path to 'public' as $function$
  with b as (select bb.starts, least(bb.ends, p_cut) as cut from public.piece_period_bounds(p_period) bb)
  select ((select coalesce(sum(least(t.n + least(t.easy, public.piece_easy_cap()), public.piece_period_cap(p_period))), 0) from (
            select count(*) filter (where not e.easy) as n, count(*) filter (where e.easy) as easy from (
              select r.game, public.piece_cap_day(p_period, r.played_at) as day, r.played_at >= public.piece_easy_from() and public.piece_easy_win(r.game, r.detail) as easy
                from public.game_results r, b
               where r.user_id = p_user and r.mode = 'ai' and r.result = 'win'
                 and coalesce(r.detail ->> 'difficulty', r.detail ->> 'level', '') = 'hard' and not (r.detail ? 'items')
                 and r.game not in ('russian_roulette', 'indian_poker', 'two_sided_poker')
                 and r.played_at >= b.starts and r.played_at < b.cut) e
             group by e.game, e.day) t)
        + (select coalesce(sum(g.amount), 0) from public.piece_grants g, b where g.user_id = p_user and g.period = p_period and not g.puzzle and g.created_at < b.cut)
        - (select coalesce(sum(x.amount - x.from_tokens), 0) from public.piece_spends x, b
            where x.user_id = p_user and x.spent_at >= b.starts and x.spent_at < b.cut))::int;
$function$;

-- piece_give and my_piece_news: only the cap they read changes.
do $$
declare f text; d text;
begin
  foreach f in array array['public.piece_give(uuid,text,integer)', 'public.my_piece_news()'] loop
    d := pg_get_functiondef(f::regprocedure);
    if f like '%piece_give%' then
      if position('if v_n >= public.piece_grant_cap(p_source) then return' in d) = 0 then raise exception 'piece_give is not the version this was written for'; end if;
      d := replace(d, 'if v_n >= public.piece_grant_cap(p_source) then return', 'if v_n >= public.piece_grant_cap_on(p_source, v_day) then return');
    else
      if position('public.piece_grant_cap(split_part(g.source, ''#'', 1))' in d) = 0 then raise exception 'my_piece_news is not the version this was written for'; end if;
      d := replace(d, 'public.piece_grant_cap(split_part(g.source, ''#'', 1))', 'public.piece_grant_cap_on(split_part(g.source, ''#'', 1), g.day)');
    end if;
    execute d;
  end loop;
end $$;

-- Nothing anyone has now may move.
do $$
begin
  if exists (
    (select 'race' as k, w::text || ':' || md5(coalesce(string_agg(t::text, '|' order by t.user_id), '')) as h from generate_series(1, public.piece_period_of(now())) w left join lateral public.piece_race_rows(w) t on true group by w
     union all select 'bal', md5(coalesce(string_agg(p.id::text || ':' || public.piece_balance(p.id), '|' order by p.id), '')) from public.profiles p
     union all select 'final', md5(coalesce(string_agg(f::text, '|' order by f.week, f.rank), '')) from public.piece_race_final f)
    except select b.k, b.h from easy_cap_before b) then
    raise exception 'pieces already earned would change';
  end if;
end $$;
commit;
