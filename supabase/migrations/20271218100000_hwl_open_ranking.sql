-- 히든 워드: 라이어 — one 공개방 ranking everywhere (owner 12/01: "랭킹이 비어 있잖아. 오픈방 랭킹으로 세워").
--
-- Why it looked empty: the /ranking page, the 기록실 명예의 전당 card and the home card's 1위 read the AI Hall of
-- Fame, and 라이어 has no AI games, so those spots stayed blank. The page's 오픈 대전 board did have rows, but counted
-- plain wins, while the game page and the 1위 crown used the 승점 ranking (hwl_rank_rows). This makes the 승점 ranking
-- the only one, and the web pages show it where the AI board was (see the PR).
--
-- What counts (hwl_counted):
--   · 공개방 games only (kind 'house': matched tables and 오픈 테이블), and only valid ones. hwl_settle writes a result
--     row only for a valid game (4+ signed-in players, spoken clues from at least half the seats), so a short-handed
--     or abandoned game was never in game_results; a player who had left by the end has no row either.
--   · from 12/02 00:00 KST on, the same lineup (exactly the same accounts in the game) counts at most 8 games a KST day
--     (every game played before that counts: owner chose not to apply it retroactively); later games with that
--     lineup that day still pay 피스 and stay in 내 기록, but give no 승점. Stops friends farming a table together.
--   · 승점 as before: 라이어 승 +3 · 플레이어 승 +1 · 라이어 패 −1 · 플레이어 패 0. Ties: win rate, then who got
--     there first. Listed from the first win, profiles with 명예의 전당 표시 on.
-- open_ranking_rows('hidden_word_liar') now reads the same rows (wins = counted wins, losses = counted games − wins),
-- so the 기록실 오픈 대전 tab, the rank arrows (rank_snapshots 'open:hidden_word_liar') and the crown agree.
-- From now on each result row also carries its table and game number (detail.code, detail.game) to tell games apart;
-- older rows are told apart by their shared played_at (one settle = one timestamp; checked: 404 games, 404 groups).
--
-- Undo: scripts/hidden-word-liar/rollback_open_ranking.sql (puts back the four earlier definitions; nothing is deleted).

create or replace function public.hwl_counted()
returns table (user_id uuid, result text, role text, played_at timestamptz, counted boolean)
language sql stable security definer set search_path = public, pg_temp
as $$
  with g as (
    select r.user_id, r.result, r.detail ->> 'role' as role, r.played_at,
           coalesce((r.detail ->> 'code') || ':' || (r.detail ->> 'game'), r.played_at::text) as gk
      from public.game_results r
     where r.game = 'hidden_word_liar' and r.detail ->> 'kind' = 'house' and r.user_id is not null
  ), games as (
    select gk, min(played_at) as at, md5(string_agg(user_id::text, ',' order by user_id)) as lineup from g group by gk
  ), n as (
    select gk, at, row_number() over (partition by (at at time zone 'Asia/Seoul')::date, lineup order by at, gk) as nth from games
  )
  -- the same lineup: 8 games a KST day count, from 12/02 00:00 KST on; every game already played counts (owner 12/01: not retroactive)
  select g.user_id, g.result, g.role, g.played_at, n.nth <= 8 or n.at < timestamptz '2026-12-02 00:00:00+09'
    from g join n on n.gk = g.gk;
$$;

create or replace function public.hwl_rank_rows()
returns table (user_id uuid, liar_wins int, citizen_wins int, games int, points int, rnk int)
language sql stable security definer set search_path = public, pg_temp
as $$
  with t as (
    select c.user_id,
           count(*) filter (where c.result = 'win' and c.role = 'liar')::int as liar_wins,
           count(*) filter (where c.result = 'win' and c.role = 'citizen')::int as citizen_wins,
           count(*) filter (where c.result = 'loss' and c.role = 'liar')::int as liar_losses,
           count(*)::int as games, max(c.played_at) filter (where c.result = 'win') as last_win
      from public.hwl_counted() c where c.counted group by c.user_id
  ), s as (
    select t.*, t.liar_wins * 3 + t.citizen_wins - t.liar_losses as pts from t
  )
  select s.user_id, s.liar_wins, s.citizen_wins, s.games, s.pts,
         (row_number() over (order by s.pts desc, (s.liar_wins + s.citizen_wins)::numeric / greatest(s.games, 1) desc, s.last_win))::int
    from s join public.profiles p on p.id = s.user_id
   where s.liar_wins + s.citizen_wins > 0 and p.show_in_hall;
$$;

-- 내 공개방 기록 on the game page: the same counted games (friendGames and the 피스 line as before)
create or replace function public.hwl_my_stats()
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'liarWins', count(*) filter (where c.counted and c.result = 'win' and c.role = 'liar'),
    'citizenWins', count(*) filter (where c.counted and c.result = 'win' and c.role = 'citizen'),
    'points', coalesce(sum(case when not c.counted then 0
                                when c.result = 'win' and c.role = 'liar' then 3
                                when c.result = 'win' and c.role = 'citizen' then 1
                                when c.result = 'loss' and c.role = 'liar' then -1
                                else 0 end), 0),
    'games', count(*) filter (where c.counted),
    'uncounted', count(*) filter (where not c.counted),
    'friendGames', (select count(*) from public.game_results g
                     where g.game = 'hidden_word_liar' and g.user_id = auth.uid() and g.detail ->> 'kind' = 'friend'),
    'piecesToday', public.hwl_pieces_today(auth.uid()), 'dailyCap', (public.hwl_cfg() ->> 'dailyCap')::int)
    from public.hwl_counted() c where c.user_id = auth.uid();
$$;

-- every game's 오픈 대전 rows as before; 라이어 = the 승점 ranking above
create or replace function public.open_ranking_rows(p_game text)
returns table (user_id uuid, wins int, losses int, draws int, rnk int)
language sql stable security definer set search_path = public
as $$
  with r as (
    select user_id,
           count(*) filter (where result = 'win')::int as wins,
           count(*) filter (where result = 'loss')::int as losses,
           count(*) filter (where result = 'draw')::int as draws,
           max(played_at) filter (where result = 'win') as reached
      from public.game_results
     where game = p_game and mode = 'friend' and detail ->> 'open' = 'true' and p_game <> 'hidden_word_liar'
     group by user_id
  )
  select user_id, wins, losses, draws,
         (row_number() over (order by wins desc, wins::numeric / greatest(wins + losses + draws, 1) desc, reached asc))::int
    from r where wins >= 1
  union all
  select x.user_id, x.liar_wins + x.citizen_wins, x.games - x.liar_wins - x.citizen_wins, 0, x.rnk
    from public.hwl_rank_rows() x where p_game = 'hidden_word_liar';
$$;

-- live definition; changed: each result row also records its table and game number (detail.code, detail.game)
create or replace function public.hwl_settle(p_code text)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare r public.hwl_rooms; cfg jsonb := public.hwl_cfg(); m record; members int; win boolean; liar_uid uuid; amt int; kday date := (now() at time zone 'Asia/Seoul')::date;
begin
  select * into r from public.hwl_rooms where code = p_code;
  select count(distinct uid) into members from public.hwl_members where code = p_code and playing and uid is not null;
  select uid into liar_uid from public.hwl_members where code = p_code and seat = r.liar;
  update public.hwl_rooms set valid = r.outcome <> 'void' and members >= (cfg ->> 'min')::int
     and (select count(*) from public.hwl_clues c where c.code = p_code and c.game_no = r.game_no and c.word is not null) >= greatest(4, ceil(array_length(r.turn_order, 1) / 2.0))
   where code = p_code returning * into r;
  insert into public.hwl_results (code, game_no, kind, answer, decoy, liar_uid, outcome, reason, players, valid)
  values (p_code, r.game_no, r.kind, r.answer, r.decoy, liar_uid, r.outcome, r.reason, array_length(r.turn_order, 1), r.valid);
  if not r.valid then return; end if;

  insert into public.game_plays_daily (day, game, mode, count) values (kday, 'hidden_word_liar', 'friend', 1)
  on conflict (day, game, mode) do update set count = public.game_plays_daily.count + 1;

  for m in select * from public.hwl_members where code = p_code and playing and not gone and uid is not null loop
    win := (m.seat = r.liar) = (r.outcome = 'liar');
    amt := case when not win then 0 when m.seat = r.liar then (cfg ->> 'liarWin')::int else (cfg ->> 'citizenWin')::int end;
    amt := least(amt, greatest(0, (cfg ->> 'dailyCap')::int - public.hwl_pieces_today(m.uid)));   -- the daily cap
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (gen_random_uuid(), m.uid, 'hidden_word_liar', 'friend', case when win then 'win' else 'loss' end,
            jsonb_build_object('role', case when m.seat = r.liar then 'liar' else 'citizen' end, 'kind', r.kind,
                               'open', r.kind = 'house', 'players', array_length(r.turn_order, 1), 'reason', r.reason,
                               'code', p_code, 'game', r.game_no));
    if amt > 0 then
      insert into public.piece_grants (user_id, source, day, amount, period, seen_at)
      values (m.uid, case when m.seat = r.liar then 'liar_win' else 'liar_cit' end, kday, amt, public.piece_period_of(now()), now())
      on conflict (user_id, source, day) do update set amount = public.piece_grants.amount + excluded.amount;
      update public.hwl_members set pieces = amt where code = p_code and seat = m.seat;
    end if;
    if win and m.seat = r.liar then perform public.grant_icon(m.uid, 'lw'); end if;
  end loop;
  perform public.hwl_refresh_crown();
end $$;

revoke all on function public.hwl_counted() from public, anon, authenticated;
-- the 1위 crown follows the new rows at once (it also re-settles after every game and every cron minute)
select public.hwl_refresh_crown();
