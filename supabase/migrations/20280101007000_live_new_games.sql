-- The live news (the black pill at the top of every page, and the news card on the home page) for the games that had none:
-- PUZZLSTAGE, OX, Puzzle Half, the cube, the tower, Snug, the ice, the parking lot, Fog Slither and the logic boards,
-- plus every change of a game's #1.
--
-- Only what is rare (the owner, 12/29: hard clears are too many, tell the special records):
--   top_rank     a new #1 of a game (game_crowns)          value 1
--   stage_top    a new #1 of an album's hard chart         note = song
--   stage_all    a new #1 of the overall stage ranking
--   stage_full   a hard chart without a miss, first time   note = song
--   stage_clear  the first S on a hard chart               note = song, other = grade
--   day_top      #1 of today's board (half, ox, cube)      value = players
--   half_exact (two or more), ox_score (10 or more), cube_solve, tower_floor (the 50th, 60th, 70th, and every floor from the 80th)   value = count, score, ms, floor
--   map_take     Snug, ice, parking: a map taken from its holder, once in 3 hours for one person and game
-- And hard_clear, which every clear used to send, is now only for the first ten clears of a game.
--
-- They go out as the broadcast event 'live2': a page loaded before this deploy listens to 'live' only, and would word a kind it
-- does not know as a hard clear. Names come from live_name(), so a member who left the rankings is never named.
-- Every trigger swallows its errors: news never stops a record from being saved.
-- WHEN: after the frontend that knows the kinds. Running it twice changes nothing.
-- UNDO: drop the live2_* triggers, and take the clear_no line out of live_on_hard_clear().
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007000_live_new_games.sql
begin;
set local lock_timeout = '4s';

alter table public.live_events add column if not exists note text;
alter table public.live_events drop constraint if exists live_events_kind_check;
alter table public.live_events add constraint live_events_kind_check check (kind in (
  'slither_claim', 'slither_take', 'open_win', 'hall_rank', 'hard_clear', 'hell_clear',
  'top_rank', 'stage_top', 'stage_all', 'stage_full', 'stage_clear', 'day_top', 'half_exact', 'ox_score', 'cube_solve', 'tower_floor', 'map_take'));

/** p_gap: the same news about the same person is not repeated within it. */
create or replace function public.live_tell(p_kind text, p_game text, p_user uuid, p_rival uuid default null, p_value integer default null,
  p_note text default null, p_other text default null, p_gap interval default interval '3 hours')
returns void language plpgsql security definer set search_path to 'public' as $$
declare rid bigint; v_name text := left(public.live_name(p_user), 16); v_other text := left(coalesce(p_other, public.live_name(p_rival)), 16);
begin
  if v_name is null then return; end if;
  if exists (select 1 from public.live_events e where e.created_at > now() - p_gap and e.kind = p_kind and e.name = v_name
               and e.game is not distinct from p_game and e.note is not distinct from p_note) then return; end if;
  insert into public.live_events (kind, game, name, other, value, note) values (p_kind, p_game, v_name, v_other, p_value, p_note) returning id into rid;
  perform realtime.send(jsonb_build_object('id', rid, 'kind', p_kind, 'game', p_game, 'name', v_name, 'other', v_other, 'value', p_value, 'note', p_note), 'live2', 'live-events', false);
  delete from public.live_events where created_at < now() - interval '2 days';
end $$;
revoke all on function public.live_tell(text, text, uuid, uuid, integer, text, text, interval) from public, anon, authenticated;

-- 1. a new #1 of a game. The Hall of Fame line said it already for a win that reached #1 just now.
create or replace function public.live2_crown() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'UPDATE' and new.user_id is not distinct from old.user_id then return new; end if;
  if not exists (select 1 from public.live_events e where e.created_at > now() - interval '30 minutes' and e.kind = 'hall_rank' and e.game = new.game
                   and e.value = 1 and e.name = left(public.live_name(new.user_id), 16)) then
    perform public.live_tell('top_rank', new.game, new.user_id, p_value => 1, p_gap => interval '12 hours');
  end if;
  return new;
exception when others then return new;
end $$;

-- 2. PUZZLSTAGE, hard charts. stage_bests holds only runs that count.
create or replace function public.live2_stage() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare had int := 0; had_acc int := -1; had_miss int := 1; best int; mine bigint; rest bigint;
begin
  if new.diff <> 'hard' or new.at < clock_timestamp() - interval '1 minute' then return new; end if;    -- not a run finished now
  if tg_op = 'UPDATE' then had := old.score; had_acc := old.acc; had_miss := old.miss; end if;
  if new.score <= had then return new; end if;
  select max(b.score) into best from public.stage_best_rows(new.song, 'hard') b where b.user_id <> new.user_id;
  select max(t.total) filter (where t.user_id = new.user_id), max(t.total) filter (where t.user_id <> new.user_id) into mine, rest from public.stage_total_rows() t;
  if mine > coalesce(rest, 0) and mine - new.score + had <= coalesce(rest, 0) then
    perform public.live_tell('stage_all', 'puzzle_stage', new.user_id, p_value => 1, p_gap => interval '6 hours');
  end if;
  if new.score > coalesce(best, 0) and had <= coalesce(best, 0) then
    perform public.live_tell('stage_top', 'puzzle_stage', new.user_id, p_value => new.score, p_note => new.song, p_gap => interval '6 hours');
  end if;
  if new.miss = 0 and had_miss > 0 then
    perform public.live_tell('stage_full', 'puzzle_stage', new.user_id, p_value => new.acc, p_note => new.song, p_gap => interval '6 hours');
  elsif new.acc >= 9500 and had_acc < 9500 then
    perform public.live_tell('stage_clear', 'puzzle_stage', new.user_id, p_value => new.acc, p_note => new.song, p_other => public.stage_grade(new.acc), p_gap => interval '6 hours');
  end if;
  return new;
exception when others then return new;
end $$;

-- 3. today's boards: the row goes in after the run is ranked.
create or replace function public.live2_daily() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare d date := (new.detail ->> 'day')::date; r int; n int; v int;
begin
  if d is distinct from (now() at time zone 'Asia/Seoul')::date or new.detail ? 'flag' then return new; end if;
  if new.game = 'puzzle_half' then
    select max(x.rnk) filter (where x.user_id = new.user_id), count(*) into r, n from public.half_day_rows(d) x;
  elsif new.game = 'ox_quiz' then
    select max(x.rnk) filter (where x.user_id = new.user_id), count(*) into r, n from public.ox_day_rows(d) x;
  else
    select max(x.rnk) filter (where x.user_id = new.user_id), count(*) into r, n from public.cube_day_rows(d) x;
  end if;
  if r is null then return new; end if;                                                                     -- void, or out of the rankings
  if r = 1 and n >= 3 then
    perform public.live_tell('day_top', new.game, new.user_id, p_value => n, p_gap => interval '20 hours');
  elsif new.game = 'puzzle_half' then
    v := coalesce((new.detail ->> 'exact')::int, 0);
    if v > 1 then perform public.live_tell('half_exact', new.game, new.user_id, p_value => v, p_gap => interval '20 hours'); end if;
  elsif new.game = 'ox_quiz' then
    v := coalesce((new.detail ->> 'score')::int, 0);
    if v >= 10 then perform public.live_tell('ox_score', new.game, new.user_id, p_value => v, p_gap => interval '20 hours'); end if;
  else
    perform public.live_tell('cube_solve', new.game, new.user_id, p_value => (new.detail ->> 'durationMs')::int, p_gap => interval '20 hours');
  end if;
  return new;
exception when others then return new;
end $$;

-- 4. the tower: the 50th, 60th and 70th floor, and every floor from the 80th.
create or replace function public.live2_tower() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.live_tell('tower_floor', 'puzzle_tower', new.user_id, p_value => new.best, p_gap => interval '0');
  return new;
exception when others then return new;
end $$;

-- 5. a map taken from its holder. tg_argv[0] is the game.
create or replace function public.live2_map() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.live_tell('map_take', tg_argv[0], new.user_id, new.rival);
  return new;
exception when others then return new;
end $$;

-- 6. hard clears of the older games: every one was told, now only while a game's hard is still new.
create or replace function public.live_on_hard_clear() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.clear_no <= 10 then
    perform public.live_emit('hard_clear', new.game, public.live_name(new.user_id), null, new.clear_no);
  end if;
  return new;
exception when others then return new;
end $$;

drop trigger if exists live2_crown on public.game_crowns;
create trigger live2_crown after insert or update of user_id on public.game_crowns for each row execute function public.live2_crown();
drop trigger if exists live2_stage on public.stage_bests;
create trigger live2_stage after insert or update of score on public.stage_bests for each row execute function public.live2_stage();
drop trigger if exists live2_daily on public.game_results;
create trigger live2_daily after insert on public.game_results for each row when (new.game in ('puzzle_half', 'ox_quiz', 'puzzle_cube') and new.mode = 'solo') execute function public.live2_daily();
drop trigger if exists live2_tower on public.tower_progress;
create trigger live2_tower after update of best on public.tower_progress for each row when (new.best > old.best and (new.best >= 80 or new.best in (50, 60, 70))) execute function public.live2_tower();
drop trigger if exists live2_map on public.snug_events;
create trigger live2_map after insert on public.snug_events for each row when (new.user_id is not null and new.rival is not null and new.kind in ('steal', 'hole')) execute function public.live2_map('puzzle_snug');
drop trigger if exists live2_map on public.ice_events;
create trigger live2_map after insert on public.ice_events for each row when (new.user_id is not null and new.rival is not null and new.kind in ('steal', 'hole')) execute function public.live2_map('ice_delivery');
drop trigger if exists live2_map on public.parking_events;
create trigger live2_map after insert on public.parking_events for each row when (new.user_id is not null and new.rival is not null and new.kind in ('steal', 'hole')) execute function public.live2_map('parking');

-- Trigger functions are for the triggers alone.
revoke all on function public.live2_crown(), public.live2_stage(), public.live2_daily(), public.live2_tower(), public.live2_map() from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
