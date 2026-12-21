-- 퍼즐 스너그 대결 (friend rooms and open rooms, 2–4 players): everyone fills the SAME board at the same time; the first
-- verified full board wins. Apply after 20280101000000_puzzle_snug.sql (it uses snug_boards, snug_cells, snug_orient,
-- snug_replay and snug_pace from there).
--
-- The room itself (seats, chat, the open-room list) is an ordinary Realtime room (src/lib/snugRoom.ts). What decides the
-- match lives here, so no browser's claim counts:
--   snug_bt_open    the host deals a battle for its room session: a practice board of the chosen level (easy 6×6,
--                   normal 7×7, hard 9×9) turned by a random symmetry, starting 4 seconds later on the server's clock.
--   snug_bt_join    each player claims their seat with a secret made in their browser and gets the board and a token.
--   snug_bt_step    the player's whole placement log so far ([op, piece, anchor, orientation, ms], as the challenge):
--                   replayed here on the battle's board; the server keeps the covered cell count (the progress the
--                   others see) and, once the board is full, the server's time since the start. A full board whose
--                   timing does not fit a person (snug_pace) is kept with its flag and does not finish.
--   snug_bt_state   progress of every seat (cells covered, finish time), polled by the players; once the battle is
--                   over also every seat's log (복기).
--   snug_bt_giveup  leaves the race.
-- The first finish starts the last 45 seconds for the others. The battle is over when every seat has finished or given
-- up, or at the time limit (8 / 10 / 15 minutes by level). Order: finishers by time, then by cells covered (the one who
-- got there first ahead), given up last. Seat secrets are first come: a room member could claim a seat that is not
-- theirs only before its player does (each browser claims as soon as the battle is dealt).
-- Battles older than a day are deleted by the next snug_bt_open.
--
-- Not applied automatically: run by hand on supabase-db. Running it twice changes nothing.
-- Rollback: drop the snug_bt_* functions and the two tables.

begin;
set local lock_timeout = '4s';

create table if not exists public.snug_battles (
  id uuid primary key default gen_random_uuid(),
  room text not null check (room ~ '^[a-z0-9]{4,6}$'),
  sid text not null check (sid ~ '^[a-z0-9]{1,16}$'),
  level text not null check (level in ('easy', 'normal', 'hard')),
  board_id int not null references public.snug_boards (id),
  sym smallint not null check (sym between 0 and 7),
  board text not null,
  pieces text not null,
  n smallint not null,
  open_cells smallint not null,
  seats smallint not null check (seats between 2 and 4),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  first_at timestamptz,
  winner smallint,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  unique (room, sid)
);
create index if not exists snug_battles_age on public.snug_battles (created_at);

create table if not exists public.snug_battle_seats (
  battle uuid not null references public.snug_battles (id) on delete cascade,
  seat smallint not null check (seat between 0 and 3),
  name text not null,
  secret text not null default '',
  token uuid not null default gen_random_uuid(),
  user_id uuid,
  filled smallint not null default 0,
  steps jsonb not null default '[]'::jsonb,
  moved_at timestamptz,
  done_ms int,
  flag text,
  gave_up boolean not null default false,
  place smallint,
  primary key (battle, seat)
);
create unique index if not exists snug_battle_seats_token on public.snug_battle_seats (token);

alter table public.snug_battles enable row level security;
alter table public.snug_battle_seats enable row level security;
revoke all on public.snug_battles, public.snug_battle_seats from public, anon, authenticated;

-- Ends a battle whose time is up or whose seats are all done: places every seat and names the winner. Returns the row.
create or replace function public.snug_bt_settle(p_battle uuid) returns public.snug_battles
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_battles; v_left int;
begin
  select * into b from public.snug_battles where id = p_battle for update;
  if b.id is null or b.finished_at is not null then return b; end if;
  select count(*) into v_left from public.snug_battle_seats where battle = b.id and done_ms is null and not gave_up;
  if now() < b.ends_at and v_left > 0 then return b; end if;
  with ranked as (
    select seat, row_number() over (order by (done_ms is null), done_ms, gave_up, filled desc, moved_at nulls last, seat) as rk
      from public.snug_battle_seats where battle = b.id
  )
  update public.snug_battle_seats s set place = r.rk from ranked r where s.battle = b.id and s.seat = r.seat;
  update public.snug_battles set finished_at = now(),
         winner = (select seat from public.snug_battle_seats where battle = b.id and place = 1 and not gave_up and (done_ms is not null or filled > 0))
   where id = b.id returning * into b;
  return b;
end $$;

-- What everyone may see of a battle. Logs (복기) only once it is over; the board only to seated players (snug_bt_join).
create or replace function public.snug_bt_view(b public.snug_battles) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', b.id, 'level', b.level, 'n', b.n, 'total', b.open_cells, 'pieces', char_length(b.pieces),
    'startsAt', (extract(epoch from b.starts_at) * 1000)::bigint, 'endsAt', (extract(epoch from b.ends_at) * 1000)::bigint,
    'firstAt', (extract(epoch from b.first_at) * 1000)::bigint, 'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'over', b.finished_at is not null, 'winner', b.winner,
    'seats', coalesce((select jsonb_agg(jsonb_build_object('seat', s.seat, 'name', s.name, 'filled', s.filled, 'ms', s.done_ms,
                        'gaveUp', s.gave_up, 'flag', s.flag is not null, 'place', s.place, 'joined', s.secret <> '',
                        'at', (extract(epoch from s.moved_at) * 1000)::bigint) order by s.seat)
                       from public.snug_battle_seats s where s.battle = b.id), '[]'::jsonb),
    'replay', case when b.finished_at is null then null else jsonb_build_object('board', b.board, 'pieces', b.pieces,
                'logs', (select jsonb_object_agg(s.seat::text, s.steps) from public.snug_battle_seats s where s.battle = b.id)) end)
$$;

-- Host: deals the battle of a room session (the same call again returns the same battle).
create or replace function public.snug_bt_open(p_room text, p_sid text, p_level text, p_names text[])
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_battles; pb public.snug_boards; v_n int; v_sym int; v_board text; v_min int; i int;
begin
  if p_room !~ '^[a-z0-9]{4,6}$' or p_sid !~ '^[a-z0-9]{1,16}$' or p_level not in ('easy', 'normal', 'hard')
     or p_names is null or array_length(p_names, 1) not between 2 and 4 then
    raise exception 'bad_input';
  end if;
  select * into b from public.snug_battles where room = p_room and sid = p_sid;
  if b.id is not null then return public.snug_bt_view(b); end if;
  if (select count(*) from public.snug_battles where room = p_room and created_at > now() - interval '1 minute') >= 4 then
    raise exception 'rate';
  end if;
  delete from public.snug_battles where created_at < now() - interval '1 day';
  v_n := case p_level when 'easy' then 6 when 'normal' then 7 else 9 end;
  v_min := case p_level when 'easy' then 8 when 'normal' then 10 else 15 end;
  select * into pb from public.snug_boards where purpose = 'practice' and level = p_level order by random() limit 1;
  if pb.id is null then raise exception 'pool_empty'; end if;
  v_sym := floor(random() * 8)::int;
  v_board := public.snug_orient(pb.board, v_sym);
  insert into public.snug_battles (room, sid, level, board_id, sym, board, pieces, n, open_cells, seats, starts_at, ends_at)
  values (p_room, p_sid, p_level, pb.id, v_sym, v_board, pb.pieces, v_n, char_length(v_board) - char_length(replace(v_board, '.', '')),
          array_length(p_names, 1), now() + interval '4 seconds', now() + interval '4 seconds' + make_interval(mins => v_min))
  returning * into b;
  for i in 1 .. array_length(p_names, 1) loop
    insert into public.snug_battle_seats (battle, seat, name) values (b.id, i - 1, left(coalesce(nullif(btrim(p_names[i]), ''), 'Player'), 16));
  end loop;
  return public.snug_bt_view(b);
end $$;

-- A player claims their seat (first come) with a secret kept in their browser; the same secret again gets the same token.
create or replace function public.snug_bt_join(p_battle uuid, p_seat integer, p_secret text)
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_battles; s public.snug_battle_seats; v_hash text;
begin
  if p_secret is null or char_length(p_secret) not between 16 and 64 then raise exception 'bad_input'; end if;
  v_hash := md5('snug-bt:' || p_secret);
  b := public.snug_bt_settle(p_battle);
  if b.id is null then raise exception 'no_battle'; end if;
  select * into s from public.snug_battle_seats where battle = b.id and seat = p_seat for update;
  if s.battle is null then raise exception 'no_seat'; end if;
  if s.secret = '' then
    update public.snug_battle_seats set secret = v_hash, user_id = auth.uid() where battle = b.id and seat = p_seat returning * into s;
  elsif s.secret <> v_hash then
    raise exception 'taken';
  end if;
  return public.snug_bt_view(b) || jsonb_build_object('token', s.token, 'seat', s.seat, 'board', b.board, 'pieces', b.pieces,
    'steps', s.steps);
end $$;

-- A player's placement log so far: replayed on the battle's board. Returns the battle's view with my seat's verdict.
create or replace function public.snug_bt_step(p_token uuid, p_steps jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s public.snug_battle_seats; b public.snug_battles; v_took int; rep jsonb; v_flag text; v_why text;
begin
  -- the battle row is locked first (snug_bt_settle), then the seat: the same order as every other call
  select * into s from public.snug_battle_seats where token = p_token;
  if s.battle is null then raise exception 'no_seat'; end if;
  b := public.snug_bt_settle(s.battle);
  select * into s from public.snug_battle_seats where battle = s.battle and seat = s.seat for update;
  if b.finished_at is not null or s.done_ms is not null or s.gave_up then
    return public.snug_bt_view(b) || jsonb_build_object('ok', false, 'why', 'over');
  end if;
  if now() < b.starts_at then return public.snug_bt_view(b) || jsonb_build_object('ok', false, 'why', 'early'); end if;
  v_took := floor(extract(epoch from (now() - b.starts_at)) * 1000)::int;
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' then raise exception 'bad_input'; end if;
  if jsonb_array_length(p_steps) = 0 then
    update public.snug_battle_seats set steps = '[]'::jsonb, filled = 0, moved_at = now() where battle = s.battle and seat = s.seat;
    return public.snug_bt_view(b) || jsonb_build_object('ok', true, 'filled', 0);
  end if;
  rep := public.snug_replay(b.board, b.pieces, p_steps, v_took);
  if not (rep ->> 'ok')::boolean then
    v_why := rep ->> 'why';
    return public.snug_bt_view(b) || jsonb_build_object('ok', false, 'why', v_why);
  end if;
  update public.snug_battle_seats set steps = p_steps, filled = (rep ->> 'filled')::int,
         moved_at = case when filled is distinct from (rep ->> 'filled')::int then now() else moved_at end
   where battle = s.battle and seat = s.seat;
  if (rep ->> 'solved')::boolean then
    v_flag := public.snug_pace(rep, v_took, char_length(b.pieces));
    if v_flag is null then
      update public.snug_battle_seats set done_ms = v_took where battle = s.battle and seat = s.seat;
      if b.first_at is null then
        update public.snug_battles set first_at = now(), ends_at = least(ends_at, now() + interval '45 seconds') where id = b.id;
      end if;
    else
      update public.snug_battle_seats set flag = v_flag where battle = s.battle and seat = s.seat;
    end if;
  end if;
  b := public.snug_bt_settle(s.battle);
  return public.snug_bt_view(b) || jsonb_build_object('ok', true, 'filled', (rep ->> 'filled')::int,
    'done', (rep ->> 'solved')::boolean and v_flag is null, 'flag', v_flag);
end $$;

create or replace function public.snug_bt_state(p_battle uuid)
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b public.snug_battles;
begin
  b := public.snug_bt_settle(p_battle);
  if b.id is null then raise exception 'no_battle'; end if;
  return public.snug_bt_view(b);
end $$;

create or replace function public.snug_bt_giveup(p_token uuid)
returns jsonb language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s public.snug_battle_seats; b public.snug_battles;
begin
  select * into s from public.snug_battle_seats where token = p_token;
  if s.battle is null then raise exception 'no_seat'; end if;
  b := public.snug_bt_settle(s.battle);
  select * into s from public.snug_battle_seats where battle = s.battle and seat = s.seat for update;
  if b.finished_at is null and s.done_ms is null then
    update public.snug_battle_seats set gave_up = true where battle = s.battle and seat = s.seat;
    b := public.snug_bt_settle(s.battle);
  end if;
  return public.snug_bt_view(b);
end $$;

revoke all on function public.snug_bt_settle(uuid), public.snug_bt_view(public.snug_battles) from public, anon, authenticated;
revoke all on function public.snug_bt_open(text, text, text, text[]), public.snug_bt_join(uuid, integer, text),
  public.snug_bt_step(uuid, jsonb), public.snug_bt_state(uuid), public.snug_bt_giveup(uuid) from public;
grant execute on function public.snug_bt_open(text, text, text, text[]), public.snug_bt_join(uuid, integer, text),
  public.snug_bt_step(uuid, jsonb), public.snug_bt_state(uuid), public.snug_bt_giveup(uuid) to anon, authenticated;

commit;
