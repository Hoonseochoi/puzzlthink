-- 퍼즐의 탑 floor 88: 3개의 문 10회 연속 통과 (was 십이장기 매우 어려움 AI, 60 min). The owner asked (12/19) for one AI floor
-- between 80 and 90 to become a 3개의 문 floor cleared by passing 10 times.
--
-- Rule: one 3개의 문 run that passes 10 rooms in a row (the game's own score, "10번째 방까지 통과"; the td-10 icon), as
-- many runs as the 20-minute clock allows. A run gets there one time in 58 ((2/3)^10), so a steady player clears the floor
-- about 9 times in 10 inside the limit, and a fail can be retried like any floor.
-- Judged from the server's own runs: tower_finish_client reads td_runs (each room drawn on the server at the pick) of
-- this player that started after the attempt and reached room 10 before the floor's time ran out (+5 s grace). The page
-- only says when to judge. Tower runs are ordinary 3개의 문 runs: same draw, same ranking and daily cap, same icons.
-- A run past the daily ranking cap still counts here (td_runs, not game_results).
--
-- Challenge kind {"kind":"passes","count":n} (src/lib/puzzleTower/floors.ts). tower_kind('three_doors') is already 'client'.
-- Progress is untouched: nobody's highest floor moves (anyone already past 88 keeps it). An attempt on 88 still open
-- when this is applied keeps the floor it started with (game and challenge are copied into tower_attempts).
--
-- Apply by hand after 20271229120000 (frontend first or together: the old page does not know 3개의 문 floors).
-- Idempotent. Rollback: put row 88 back to ('janggi', null, 'hell', 3600000, null) and re-create tower_finish_client
-- from 20271229120000_puzzle_tower_score_targets.sql.
-- Trial: sh scripts/puzzle-tower/trial-three-doors.sh (one begin … rollback, in ms_test).

begin;
set local lock_timeout = '4s';

insert into public.tower_floors (floor, game, size, level, limit_ms, challenge) values
  (88, 'three_doors', null, null, 1200000, '{"kind":"passes","count":10}'::jsonb)
on conflict (floor) do update set game = excluded.game, size = excluded.size, level = excluded.level, limit_ms = excluded.limit_ms,
  challenge = excluded.challenge, updated_at = now()
where (tower_floors.game, tower_floors.size, tower_floors.level, tower_floors.limit_ms, tower_floors.challenge)
  is distinct from (excluded.game, excluded.size, excluded.level, excluded.limit_ms, excluded.challenge);

CREATE OR REPLACE FUNCTION public.tower_finish_client(p_attempt uuid, p_outcome jsonb, p_final boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.tower_attempts; took int; res text; me numeric; opp numeric; place int; min_ms numeric; v_flag text; why text; ok boolean;
        saved boolean; best int; grace constant int := 5000;
begin
  select * into a from public.tower_attempts where id = p_attempt and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if public.tower_kind(a.game) <> 'client' then raise exception 'bad_kind'; end if;
  if p_outcome is null or jsonb_typeof(p_outcome) <> 'object' or length(p_outcome::text) > 4000 then raise exception 'bad_outcome'; end if;
  took := (extract(epoch from now() - a.started_at) * 1000)::int;
  res := p_outcome ->> 'result';
  me := case when jsonb_typeof(p_outcome -> 'me') = 'number' then (p_outcome ->> 'me')::numeric end;
  opp := case when jsonb_typeof(p_outcome -> 'opp') = 'number' then (p_outcome ->> 'opp')::numeric end;
  place := case when jsonb_typeof(p_outcome -> 'place') = 'number' then (p_outcome ->> 'place')::int end;
  if a.game = 'three_doors' then
    -- 3개의 문: the server played every room itself (td_runs), so its runs are the record, ranked or not (a run past the
    -- daily ranking cap writes no game_results row, and a run still open has not written one yet).
    saved := exists (select 1 from public.td_runs t where t.user_id = a.user_id and t.started_at >= a.started_at and t.rooms > 0);
    best := (select max(t.rooms) from public.td_runs t where t.user_id = a.user_id and t.started_at >= a.started_at
              and t.reached_at <= a.started_at + make_interval(secs => (a.limit_ms + grace) / 1000.0));
  else
    saved := exists (select 1 from public.game_results g where g.user_id = a.user_id and g.game = a.game and g.result = 'win'
                      and g.played_at >= a.started_at and g.played_at <= now());
  end if;
  -- A 3개의 문 floor is decided by the server's runs alone: reached in time = a win, whatever the page said (a page that
  -- lost its connection at the 10th room and timed out still clears; a page that claims a clear without one does not).
  if a.challenge ->> 'kind' = 'passes' then
    res := case when coalesce(best, 0) >= (a.challenge ->> 'count')::int then 'win' else 'loss' end;
  end if;
  if res = 'win' and not saved and not p_final then return jsonb_build_object('wait', true); end if;
  -- An optional floor per game (or for all of them) on the time a win can take: measure only while unset.
  select val into min_ms from public.run_guard where key in ('tower_min_ms_' || a.game, 'tower_min_ms_ai') order by key = 'tower_min_ms_ai' limit 1;
  if res = 'win' and min_ms is not null and took < min_ms then v_flag := 'fast'; end if;
  why := case when a.challenge ->> 'kind' = 'passes' then
                -- 3개의 문 floors: a run of this player that started inside the attempt and passed `count` rooms in a row
                -- before the floor's time ran out (+ grace). The time is the run's own (reached_at), so a late report
                -- does not fail it.
                case when res <> 'win' then 'passes' when v_flag is not null then 'flag' end
              when res is distinct from 'win' then 'lost'
              when not saved then 'record'
              when v_flag is not null then 'flag'
              when took > a.limit_ms + grace then 'slow'
              when a.challenge ->> 'kind' = 'margin' and (me is null or opp is null or me - opp < (a.challenge ->> 'points')::numeric) then 'margin'
              when a.challenge ->> 'kind' = 'first' and coalesce(place, 0) <> 1 then 'place'
              -- score floors: the page's score and a saved result of this run that reached the target
              when a.challenge ->> 'kind' = 'score' and (me is null or me < (a.challenge ->> 'points')::numeric or not exists (
                     select 1 from public.game_results g
                      where g.user_id = a.user_id and g.game = a.game and g.result = 'win' and g.played_at >= a.started_at and g.played_at <= now()
                        and coalesce(g.detail ->> 'score', g.detail ->> 'correct') ~ '^-?[0-9]{1,6}$'
                        and coalesce(g.detail ->> 'score', g.detail ->> 'correct')::int >= (a.challenge ->> 'points')::int)) then 'score' end;
  ok := why is null;
  update public.tower_attempts set finished_at = now(), result = case when ok then 'clear' else 'fail' end, ms = took, flag = v_flag,
         outcome = case when best is null then p_outcome - 'replay' else (p_outcome - 'replay') || jsonb_build_object('rooms', best) end
   where id = a.id returning * into a;
  -- 3개의 문 floors also say the attempt's best run (rooms in a row), for the result screen
  if ok then return public.tower_clear(a) || jsonb_build_object('ms', took) || jsonb_strip_nulls(jsonb_build_object('rooms', best)); end if;
  return public.tower_fail(a, took, null, v_flag, why) || jsonb_strip_nulls(jsonb_build_object('rooms', best));
end $function$;

revoke all on function public.tower_finish_client(uuid, jsonb, boolean) from public;
grant execute on function public.tower_finish_client(uuid, jsonb, boolean) to authenticated;

commit;

notify pgrst, 'reload schema';
