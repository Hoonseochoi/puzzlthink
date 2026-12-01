-- Undo 20271218000000_hwl_open_ranking.sql: the 히든 워드: 라이어 ranking as it was before (승점 over every 공개방 game,
-- no same-lineup cap; the 오픈 대전 board by plain wins). Result rows written meanwhile keep their extra detail.code /
-- detail.game keys (harmless). Run: docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < this file

CREATE OR REPLACE FUNCTION public.hwl_rank_rows()
 RETURNS TABLE(user_id uuid, liar_wins integer, citizen_wins integer, games integer, points integer, rnk integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with t as (
    select g.user_id,
           count(*) filter (where g.result = 'win' and g.detail ->> 'role' = 'liar')::int as liar_wins,
           count(*) filter (where g.result = 'win' and g.detail ->> 'role' = 'citizen')::int as citizen_wins,
           count(*) filter (where g.result = 'loss' and g.detail ->> 'role' = 'liar')::int as liar_losses,
           count(*)::int as games, max(g.played_at) filter (where g.result = 'win') as last_win
      from public.game_results g where g.game = 'hidden_word_liar' and g.detail ->> 'kind' = 'house' group by g.user_id   -- 공개방 (matched) games only
  ), s as (
    select t.*, t.liar_wins * 3 + t.citizen_wins - t.liar_losses as pts from t
  )
  select s.user_id, s.liar_wins, s.citizen_wins, s.games, s.pts,
         (row_number() over (order by s.pts desc, (s.liar_wins + s.citizen_wins)::numeric / greatest(s.games, 1) desc, s.last_win))::int
    from s join public.profiles p on p.id = s.user_id
   where s.liar_wins + s.citizen_wins > 0 and p.show_in_hall;
$function$
;

CREATE OR REPLACE FUNCTION public.hwl_my_stats()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'liarWins', count(*) filter (where result = 'win' and detail ->> 'role' = 'liar' and detail ->> 'kind' = 'house'),
    'citizenWins', count(*) filter (where result = 'win' and detail ->> 'role' = 'citizen' and detail ->> 'kind' = 'house'),
    'points', coalesce(sum(case when detail ->> 'kind' <> 'house' then 0
                                when result = 'win' and detail ->> 'role' = 'liar' then 3
                                when result = 'win' and detail ->> 'role' = 'citizen' then 1
                                when result = 'loss' and detail ->> 'role' = 'liar' then -1
                                else 0 end), 0),
    'games', count(*) filter (where detail ->> 'kind' = 'house'),
    'friendGames', count(*) filter (where detail ->> 'kind' = 'friend'),
    'piecesToday', public.hwl_pieces_today(auth.uid()), 'dailyCap', (public.hwl_cfg() ->> 'dailyCap')::int)
    from public.game_results where game = 'hidden_word_liar' and user_id = auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.open_ranking_rows(p_game text)
 RETURNS TABLE(user_id uuid, wins integer, losses integer, draws integer, rnk integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with r as (
    select user_id,
           count(*) filter (where result = 'win')::int as wins,
           count(*) filter (where result = 'loss')::int as losses,
           count(*) filter (where result = 'draw')::int as draws,
           max(played_at) filter (where result = 'win') as reached
      from public.game_results
     where game = p_game and mode = 'friend' and detail ->> 'open' = 'true'
     group by user_id
  )
  select user_id, wins, losses, draws,
         (row_number() over (order by wins desc, wins::numeric / greatest(wins + losses + draws, 1) desc, reached asc))::int
    from r where wins >= 1;
$function$
;

CREATE OR REPLACE FUNCTION public.hwl_settle(p_code text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
                               'open', r.kind = 'house', 'players', array_length(r.turn_order, 1), 'reason', r.reason));
    if amt > 0 then
      insert into public.piece_grants (user_id, source, day, amount, period, seen_at)
      values (m.uid, case when m.seat = r.liar then 'liar_win' else 'liar_cit' end, kday, amt, public.piece_period_of(now()), now())
      on conflict (user_id, source, day) do update set amount = public.piece_grants.amount + excluded.amount;
      update public.hwl_members set pieces = amt where code = p_code and seat = m.seat;
    end if;
    if win and m.seat = r.liar then perform public.grant_icon(m.uid, 'lw'); end if;
  end loop;
  perform public.hwl_refresh_crown();
end $function$
;

drop function if exists public.hwl_counted();
select public.hwl_refresh_crown();
