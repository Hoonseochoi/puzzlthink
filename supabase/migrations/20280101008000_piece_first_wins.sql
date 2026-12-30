-- 피스 for every game (owner 12/30: 「현재피스를 얻을수없는게임들은 피스를얻을수있게해줘 데일리챌린지도 1개씩줘 퍼즐스테이지도 A이상클리어시 1개」).
-- A game that has no counted 어려움 AI win pays one piece for the day's first win, at most the week's cap (5) per game, like
-- the 어려움 wins. A daily challenge pays one piece on each day it is finished. They are piece_grants rows (source
-- 'win:<game>' / 'day:<game>'), so only the running week changes: finished weeks have no such row and are frozen anyway.

alter table public.piece_grants drop constraint if exists piece_grants_source_check;
alter table public.piece_grants add constraint piece_grants_source_check
  check (source in ('prop_fast', 'prop_top', 'liar_win', 'liar_cit') or source ~ '^(win|day):[a-z0-9_]{1,40}$');

/** Which grant a finished game earns, or null. Practice, bought items and a flagged run earn none. */
create or replace function public.piece_win_source(p_game text, p_mode text, p_result text, p_detail jsonb)
returns text language sql immutable set search_path to 'public' as $$
  select case
    when p_result is distinct from 'win' or p_mode not in ('solo', 'ai') then null
    when coalesce(p_detail, '{}'::jsonb) ? 'items' or coalesce(p_detail ->> 'flag', '') <> '' or coalesce(p_detail ->> 'mode', '') in ('practice', 'free') then null
    when p_mode = 'ai' then case
      when p_game in ('russian_roulette', 'indian_poker', 'two_sided_poker') and coalesce(p_detail ->> 'difficulty', p_detail ->> 'level', '') = 'hard' then 'win:' || p_game
      when p_game in ('hit_stay', 'four_three') then 'win:' || p_game end
    when p_game = 'puzzle_cube' then case when p_detail ->> 'mode' = 'challenge' then 'day:' || p_game end
    when p_game in ('puzzle_half', 'ox_quiz') then case when p_detail ->> 'mode' = 'daily' then 'day:' || p_game end
    when p_game = 'puzzle_stage' then case when p_detail ->> 'rank' in ('S', 'A') then 'win:' || p_game end
    -- a run's score: about what the better half of the winning runs reach
    when p_game in ('equation_signal', 'equation_tower', 'gyulhap', 'hexagon', 'three_doors', 'nemo_count') then
      case when case when coalesce(p_detail ->> 'score', p_detail ->> 'correct') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then coalesce(p_detail ->> 'score', p_detail ->> 'correct')::numeric else 0 end
        >= case p_game when 'equation_signal' then 3 when 'equation_tower' then 15 when 'gyulhap' then 10 when 'hexagon' then 5 when 'three_doors' then 10 else 5 end
      then 'win:' || p_game end
    when p_game in ('slitherlink', 'hexslither', 'fog_slither', 'nonogram', 'starbattle', 'colorlink', 'binairo', 'lightup', 'kakuro', 'kenken',
      'hitori', 'masyu', 'nurikabe', 'onestroke', 'blockglass', 'blockstack', 'magicswap', 'sudoku', 'merge2048', 'puzzle_snug', 'parking', 'ice_delivery',
      'hidden_word', 'hidden_word_plus', 'mystery_sign') then 'win:' || p_game
  end
$$;

/** One piece from `p_source` today, unless today's or this week's are used up. */
create or replace function public.piece_give(p_user uuid, p_source text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_period integer := public.piece_period_of(now());
begin
  if p_user is null or p_source is null then return; end if;
  if p_source like 'win:%' and (select count(*) from public.piece_grants g where g.user_id = p_user and g.source = p_source and g.period = v_period) >= public.piece_period_cap(v_period) then return; end if;
  insert into public.piece_grants (user_id, source, day, amount, period)
  values (p_user, p_source, (now() at time zone 'Asia/Seoul')::date, 1, v_period)
  on conflict (user_id, source, day) do nothing;
end $$;
revoke all on function public.piece_give(uuid, text) from public, anon, authenticated;
revoke all on function public.piece_win_source(text, text, text, jsonb) from public, anon, authenticated;

/** A result is always saved, whatever happens to its piece. */
create or replace function public.piece_on_result()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.piece_give(new.user_id, public.piece_win_source(new.game, new.mode, new.result, new.detail));
  return null;
exception when others then
  raise warning 'piece_on_result: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_result() from public, anon, authenticated;
drop trigger if exists piece_on_result on public.game_results;
create trigger piece_on_result after insert on public.game_results for each row when (new.result = 'win' and new.mode in ('solo', 'ai')) execute function public.piece_on_result();

/** 퍼즐의 탑: a floor never cleared before. */
create or replace function public.piece_on_tower()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.piece_give(new.user_id, 'win:puzzle_tower');
  return null;
exception when others then
  raise warning 'piece_on_tower: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_tower() from public, anon, authenticated;
drop trigger if exists piece_on_tower_new on public.tower_progress;
drop trigger if exists piece_on_tower_up on public.tower_progress;
create trigger piece_on_tower_new after insert on public.tower_progress for each row when (new.best > 0) execute function public.piece_on_tower();
create trigger piece_on_tower_up after update of best on public.tower_progress for each row when (new.best > old.best) execute function public.piece_on_tower();

-- The race: a grant counts under its own game.
create or replace function public.piece_grant_game(p_source text)
returns text language sql immutable set search_path to 'public' as $$
  select case when p_source in ('liar_win', 'liar_cit') then 'hidden_word_liar' when p_source ~ '^(win|day):' then substr(p_source, 5) else 'proposition_go' end
$$;

CREATE OR REPLACE FUNCTION public.piece_race_rows(p_period integer, p_cut timestamp with time zone DEFAULT 'infinity'::timestamp with time zone)
 RETURNS TABLE(user_id uuid, pieces bigint, per_game jsonb, last_win timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with b as (
    select bb.starts, least(bb.ends, p_cut) as cut from public.piece_period_bounds(p_period) bb
  ), hard as (
    select r.user_id, r.game, r.played_at, row_number() over (partition by r.user_id, r.game order by r.played_at) as nth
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
      from public.piece_grants g, b where g.period = p_period and g.created_at < b.cut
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

-- The news: the new kinds only while they are fresh (the browser shows "+1" on the result screen).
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
    select jsonb_build_object('kind', g.source, 'id', g.id, 'day', g.day, 'amount', g.amount, 'rank', g.rank, 'at', g.created_at,
             'podium', case when g.source = 'prop_top' then (select coalesce(jsonb_agg(to_jsonb(z) order by z.rank), '[]'::jsonb) from public.prop_podium(g.day) z) end)
      from public.piece_grants g where g.user_id = auth.uid() and g.seen_at is null
       -- a day's first win is only worth a line right after the game
       and (g.source !~ '^(win|day):' or g.created_at > now() - interval '10 minutes')
  ) s;
$function$;
