-- 안개 슬리더: one overall ranking (maps held on 8×8, 9×9 and 10×10 together) is the game's main one, and each size keeps its own.
-- p_n = 0 means every size. The challenge board 'fog_slither' (records, crown, top-10 lists) is now the overall one;
-- 'fog_slither_8', '_9' and '_10' are the sizes. A finished map run reports the overall place and map count.
begin;
set local lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.fog_owner_rows(p_n integer DEFAULT 8)
 RETURNS TABLE(user_id uuid, maps integer, best_ms integer, rnk integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with owned as (
    select m.holder as user_id, count(*)::int as maps, min(m.holder_ms)::int as best_ms
      from public.fog_maps m where m.published_at is not null and m.holder is not null and (p_n = 0 or m.n = p_n) group by m.holder
  )
  select o.user_id, o.maps, o.best_ms, (rank() over (order by o.maps desc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$function$
;

CREATE OR REPLACE FUNCTION public.fog_ranking(p_limit integer DEFAULT 10, p_n integer DEFAULT 8)
 RETURNS TABLE(rank integer, nickname text, maps integer, best_ms integer, is_me boolean, map text, map_ms integer, tried boolean, prev_rank integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select x.rnk, public.fog_nick(x.user_id), x.maps, x.best_ms, x.user_id = auth.uid(), b.id, b.holder_ms, coalesce(b.tried, false),
         public.rank_prev('chal:fog_slither' || '_' || p_n, x.user_id, x.rnk)
    from public.fog_owner_rows(p_n) x
    left join lateral (
      select c.id, c.holder_ms,
             auth.uid() is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = auth.uid()) as tried
        from public.fog_maps c
       where c.holder = x.user_id and c.published_at is not null and c.n = p_n
       order by 3, c.published_at desc limit 1
    ) b on true
   order by x.rnk, x.best_ms limit least(greatest(p_limit, 1), 50);
$function$
;

CREATE OR REPLACE FUNCTION public.challenge_rows(p_board text)
 RETURNS TABLE(user_id uuid, score integer, sub integer, rnk integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with runs as (
    select r.user_id, (r.detail ->> 'score')::int as score, nullif(r.detail ->> 'durationMs', '')::int as sub, r.played_at
      from public.game_results r
     where p_board in ('gyulhap10', 'gyulhap5') and r.game = 'gyulhap' and r.mode = 'solo'
       and r.detail ->> 'mode' = case p_board when 'gyulhap10' then 'challenge10' else 'challenge5' end
       and (r.detail ->> 'score') ~ '^-?[0-9]+$' and not (r.detail ? 'voided')
    union all
    select r.user_id, (r.detail ->> 'score')::int, null, r.played_at
      from public.game_results r
     where p_board = 'hexagon' and r.game = 'hexagon' and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and (r.detail ->> 'score') ~ '^-?[0-9]+$' and not (r.detail ? 'voided')
    union all
    -- 수식 신호등 · 수식의 탑 10분 챌린지: equations solved / points. For 수식 신호등, sub = guesses used (fewer first on a tie).
    select r.user_id, (r.detail ->> 'score')::int,
           case when r.game = 'equation_signal' and (r.detail ->> 'guesses') ~ '^[0-9]{1,5}$' then (r.detail ->> 'guesses')::int end, r.played_at
      from public.game_results r
     where ((p_board = 'eqsignal' and r.game = 'equation_signal')
            or (p_board = 'eqtower' and r.game = 'equation_tower' and coalesce(r.detail ->> 'level', 'hard') = 'hard'))
       and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and (r.detail ->> 'score') ~ '^[0-9]{1,4}$' and not (r.detail ? 'voided')
    union all
    -- sub = minus the run's biggest block: the ranking shows it as the player's picture, and on a tied score
    -- the bigger block goes first (sub sorts ascending).
    select r.user_id, (r.detail ->> 'score')::int,
           case when (r.detail ->> 'max') ~ '^[0-9]{1,6}$' then -((r.detail ->> 'max')::int) end, r.played_at
      from public.game_results r
     where p_board = 'merge2048' and r.game = 'merge2048' and r.mode = 'solo' and r.detail ->> 'mode' = 'endless'
       and (r.detail ->> 'score') ~ '^[0-9]+$' and (r.detail ->> 'moves') ~ '^[0-9]+$' and not (r.detail ? 'voided')
       -- A run spawns at most a 4 per move, so its blocks add up to at most 4·(moves + 2), and every point of
       -- score is one of those values merged again (at most 16 times on the way to 131072): drop runs past that.
       and (r.detail ->> 'score')::bigint <= 64 * ((r.detail ->> 'moves')::bigint + 2)
       and public.m2_run_ok(r.detail)
    union all
    select r.user_id, (r.detail ->> 'correct')::int, nullif(r.detail ->> 'avgMs', '')::int, r.played_at
      from public.game_results r
     where p_board like 'nemo\_%' and r.game = 'nemo_count' and r.mode = 'solo'
       and r.detail ->> 'difficulty' = substr(p_board, 6) and (r.detail ->> 'correct') ~ '^[0-9]+$' and not (r.detail ? 'voided')
    union all
    -- 미스터리 사인 챌린지: problems solved; on a tie fewer wrong answers (sub), then who finished first. No time limit and
    -- no time in the ranking. Only runs the server finished.
    select r.user_id, (r.detail ->> 'score')::int, (r.detail ->> 'wrong')::int, r.played_at
      from public.game_results r
     where p_board = 'mystery_sign' and r.game = 'mystery_sign' and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge'
       and (r.detail ->> 'score') ~ '^[0-9]{1,3}$' and (r.detail ->> 'wrong') ~ '^[0-9]{1,4}$'
       and not (r.detail ? 'voided')
       and exists (select 1 from public.msn_runs m where m.id = r.id and m.finished_at is not null)
    union all
    -- 3개의 문: rooms passed; on a tie whoever reached that room first (played_at = when it was reached). Only runs the
    -- server played and ranked.
    select r.user_id, (r.detail ->> 'rooms')::int, null::int, r.played_at
      from public.game_results r
     where p_board = 'three_doors' and r.game = 'three_doors' and r.mode = 'solo' and r.detail ->> 'mode' = 'run'
       and (r.detail ->> 'rooms') ~ '^[0-9]{1,4}$' and not (r.detail ? 'voided')
       and exists (select 1 from public.td_runs t where t.id = r.id and t.recorded)
  ),
  best as (
    select distinct on (x.user_id) x.user_id, x.score, x.sub, x.played_at
      from runs x where x.score > 0
     order by x.user_id, x.score desc, x.sub asc nulls last, x.played_at
  ),
  ranked as (
    select b.user_id, b.score, b.sub, (row_number() over (order by b.score desc, b.sub asc nulls last, b.played_at))::int as rnk
      from best b join public.profiles p on p.id = b.user_id where p.show_in_hall
  )
  select * from ranked
  union all
  select o.user_id, o.maps, o.best_ms, o.rnk from public.slither_owner_rows() o where p_board = 'slither'
  union all
  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows(0) o where p_board = 'fog_slither'
  union all
  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows(case p_board when 'fog_slither_8' then 8 when 'fog_slither_9' then 9 else 10 end) o where p_board in ('fog_slither_8', 'fog_slither_9', 'fog_slither_10')
  union all
  select k.user_id, k.points, extract(epoch from k.reached)::int, k.rnk from public.parking_owner_rows() k where p_board = 'parking'
  union all
  select h.user_id, public.half_acc(h.sum_err), least(h.ms, 2000000000)::int, h.rnk from public.half_best_rows() h where p_board = 'puzzle_half'
  union all
  select o.user_id, o.score::int, o.ms, o.rnk from public.ox_best_rows() o where p_board = 'ox_quiz'
  union all
  select i.user_id, i.points, extract(epoch from i.reached)::int, i.rnk from public.ice_owner_rows() i where p_board = 'ice_delivery'
  union all
  select q.user_id, q.ms, q.no::int, q.rnk from public.cube_rows(public.cube_now_period()) q where p_board = 'puzzle_cube'
  union all
  select s.user_id, s.points, extract(epoch from s.reached)::int, s.rnk from public.snug_owner_rows() s where p_board = 'puzzle_snug'
  union all
  select l.user_id, l.maps, l.best_ms, l.rnk from public.logic_owner_rows(p_board) l where p_board in ('masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'blockglass', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro')
  union all
  select h.user_id, h.points, h.games, h.rnk from public.hw_rank_rows() h where p_board = 'hidden_word'
  union all
  select h.user_id, h.points, h.games, h.rnk from public.hw_level_rank_rows('plus') h where p_board = 'hidden_word_plus';
$function$
;

CREATE OR REPLACE FUNCTION public.rank_snapshot_ensure()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d date := public.kst_today(); b text;
begin
  insert into public.rank_snapshot_days (day) values (d) on conflict do nothing;
  if not found then return; end if;
  insert into public.rank_snapshots (day, board, user_id, rank)
    select d, 'hall:' || h.game, h.user_id, h.rn from public.hall_ranking() h where h.rn <= 100
    on conflict do nothing;
  insert into public.rank_snapshots (day, board, user_id, rank)
    select d, 'open:' || g.game, r.user_id, r.rnk
      from (select distinct game from public.game_results where mode = 'friend' and detail ->> 'open' = 'true') g,
           lateral public.open_ranking_rows(g.game) r
     where r.rnk <= 100
    on conflict do nothing;
  insert into public.rank_snapshots (day, board, user_id, rank)
    select d, 'slither', o.user_id, o.rnk from public.slither_owner_rows() o where o.rnk <= 100
    on conflict do nothing;
  foreach b in array array['slither', 'gyulhap10', 'gyulhap5', 'hexagon', 'nemo_easy', 'nemo_normal', 'nemo_hard', 'masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'blockglass', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro', 'merge2048', 'eqsignal', 'eqtower', 'hidden_word', 'hidden_word_plus', 'mystery_sign', 'three_doors', 'fog_slither', 'fog_slither_8', 'fog_slither_9', 'fog_slither_10', 'parking', 'puzzle_half', 'ox_quiz', 'ice_delivery', 'puzzle_cube', 'puzzle_snug'] loop
    insert into public.rank_snapshots (day, board, user_id, rank)
      select d, 'chal:' || b, c.user_id, c.rnk from public.challenge_rows(b) c where c.rnk <= 100
      on conflict do nothing;
  end loop;
  delete from public.rank_snapshots where day < d - 7;
  delete from public.rank_snapshot_days where day < d - 7;
end; $function$
;

CREATE OR REPLACE FUNCTION public.fog_end(p_run fog_runs, p_result text, p_ended text)
 RETURNS fog_runs
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r public.fog_runs := p_run; took int; score int; m public.fog_maps; won boolean := false; rival text; place int; held int; total int; reg jsonb;
begin
  if r.finished_at is not null then return r; end if;
  took := public.fog_elapsed(r);
  score := took + 30000 * r.mistakes + 20000 * r.hints;
  if r.mode = 'map' then
    select * into m from public.fog_maps where id = r.map_id for update;
    if p_result = 'clear' and r.kind = 'new' and m.published_at is null then
      update public.fog_maps set published_at = now(), first_user = r.user_id, first_ms = score, holder = r.user_id, holder_ms = score where id = m.id;
      won := true;
    elsif p_result = 'clear' and r.kind = 'beat' and m.published_at is not null and m.holder is distinct from r.user_id and score < m.holder_ms then
      rival := public.fog_nick(m.holder);
      update public.fog_maps set holder = r.user_id, holder_ms = score, takeovers = takeovers + 1 where id = m.id;
      won := true;
    end if;
  end if;
  update public.fog_runs set finished_at = clock_timestamp(), result = p_result, ended = p_ended, ms = took,
         score_ms = case when p_result = 'clear' then score end,
         flag = case when p_ended = 'away' then 'left_board' else flag end,
         shown = case when p_result = 'clear' or mode = 'practice' then clues else shown end
   where id = r.id returning * into r;
  if r.mode = 'map' then
    select x.rnk, x.maps into place, held from public.fog_owner_rows(0) x where x.user_id = r.user_id;
    select count(*)::int into total from public.fog_owner_rows(0);
    select * into m from public.fog_maps where id = r.map_id;
    update public.fog_runs set outcome = jsonb_build_object('won', won, 'rival', rival, 'rank', place, 'maps', coalesce(held, 0), 'total', total,
             'holder', public.fog_nick(m.holder), 'holderMs', m.holder_ms)
     where id = r.id returning * into r;
  elsif r.mode = 'region' then
    -- 대항전: the cell is decided by the same rules as on ordinary boards (rw_on_finish), with the score as the record
    reg := public.rw_on_finish(r.user_id, 'fog:' || r.board_id, r.id, p_result = 'clear' and r.flag is null and took <= 3 * 3600 * 1000, score, r.hints);
    update public.fog_runs set outcome = reg where id = r.id returning * into r;
    won := coalesce(reg ->> 'result', '') in ('claim', 'capture', 'defend');
  end if;
  if r.user_id is not null and exists (select 1 from public.profiles p where p.id = r.user_id) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, r.user_id, 'fog_slither', 'solo', case when p_result = 'clear' then 'win' else 'loss' end,
            jsonb_build_object('mode', r.mode, 'kind', r.kind, 'map', r.map_id, 'n', r.n, 'level', r.level, 'durationMs', r.ms,
                               'scoreMs', r.score_ms, 'mistakes', r.mistakes, 'hints', r.hints, 'took', won, 'ended', p_ended)
            || case when r.mode = 'region' then jsonb_build_object('season', r.rw_season, 'cell', r.rw_idx, 'retry', r.rw_retry is not null) else '{}'::jsonb end)
    on conflict (id) do nothing;
  end if;
  return r;
end $function$
;

-- the overall ranking, with how many maps of each size
create or replace function public.fog_ranking_total(p_limit integer default 10)
 returns table(rank integer, nickname text, maps integer, best_ms integer, is_me boolean, n8 integer, n9 integer, n10 integer, prev_rank integer)
 language sql stable security definer set search_path to 'public'
as $function$
  select x.rnk, public.fog_nick(x.user_id), x.maps, x.best_ms, coalesce(x.user_id = auth.uid(), false), c.n8, c.n9, c.n10,
         public.rank_prev('chal:fog_slither', x.user_id, x.rnk)
    from public.fog_owner_rows(0) x
    cross join lateral (
      select (count(*) filter (where m.n = 8))::int as n8, (count(*) filter (where m.n = 9))::int as n9, (count(*) filter (where m.n = 10))::int as n10
        from public.fog_maps m where m.holder = x.user_id and m.published_at is not null
    ) c
   order by x.rnk, x.best_ms limit least(greatest(p_limit, 1), 50);
$function$;
revoke all on function public.fog_ranking_total(integer) from public;
grant execute on function public.fog_ranking_total(integer) to anon, authenticated, service_role;

-- today's places on 8×8 were kept under the old name: the 8×8 arrows go on from them
insert into public.rank_snapshots (day, board, user_id, rank)
  select s.day, 'chal:fog_slither_8', s.user_id, s.rank from public.rank_snapshots s where s.board = 'chal:fog_slither'
  on conflict do nothing;

notify pgrst, 'reload schema';
commit;
