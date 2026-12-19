-- 안개 슬리더: a new map that its first player fails (lamps, slow, giveup, left, away) never gets published,
-- and until now its board stayed spent. Put the board back in the map pool instead, so the next player
-- gets it as a fresh map. The player who failed it never gets it again, as a new map or as a rival's map.

begin;

-- a board can now sit under several unpublished (failed) maps, but under at most one published map
alter table public.fog_maps drop constraint if exists fog_maps_board_id_key;
create unique index if not exists fog_maps_board_published on public.fog_maps (board_id) where published_at is not null;
create index if not exists fog_maps_board on public.fog_maps (board_id);
create index if not exists fog_runs_board_user on public.fog_runs (board_id, user_id);

-- a failed first run gives its board back to the pool
create or replace function public.fog_recycle_failed_map()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.mode = 'map' and new.kind = 'new' and new.result = 'fail'
     and old.finished_at is null and new.finished_at is not null
     and not exists (select 1 from public.fog_maps m where m.board_id = new.board_id and m.published_at is not null) then
    update public.fog_boards set used = false where id = new.board_id and purpose = 'map';
  end if;
  return new;
end $$;

revoke all on function public.fog_recycle_failed_map() from public;

drop trigger if exists fog_runs_recycle_failed on public.fog_runs;
create trigger fog_runs_recycle_failed
  after update of finished_at on public.fog_runs
  for each row execute function public.fog_recycle_failed_map();

-- new maps skip boards this player has already played
create or replace function public.fog_map_new()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare uid uuid := auth.uid(); b public.fog_boards; mid text; r public.fog_runs;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if not public.rate_ok(public.rate_ip_key('fog_map'), 40, interval '1 hour') then raise exception 'rate'; end if;
  perform public.fog_leave_open(uid);
  select * into b from public.fog_boards fb
   where fb.purpose = 'map' and not fb.used
     and not exists (select 1 from public.fog_runs f where f.board_id = fb.id and f.user_id = uid)
   order by random() limit 1 for update skip locked;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.fog_boards set used = true where id = b.id;
  mid := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  insert into public.fog_maps (id, board_id, n, level) values (mid, b.id, b.n, b.level);
  r := public.fog_new_run(b.id, 'map', 'new', mid, null, uid, null);
  return public.fog_run_view(r);
end $function$;

-- a rival's map on a board this player already failed is off limits too
create or replace function public.fog_map_beat(p_map text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare uid uuid := auth.uid(); m public.fog_maps; r public.fog_runs;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  select * into m from public.fog_maps where id = p_map and published_at is not null for update;
  if not found then raise exception 'not_found'; end if;
  if m.holder = uid then raise exception 'mine'; end if;
  if exists (select 1 from public.fog_runs f where f.user_id = uid and (f.map_id = m.id or (f.mode = 'map' and f.board_id = m.board_id))) then raise exception 'tried'; end if;
  perform public.fog_leave_open(uid);
  update public.fog_maps set attempts = attempts + 1 where id = m.id;
  r := public.fog_new_run(m.board_id, 'map', 'beat', m.id, m.holder_ms, uid, null);
  return public.fog_run_view(r);
end $function$;

revoke all on function public.fog_map_new() from public;
grant execute on function public.fog_map_new() to authenticated;
revoke all on function public.fog_map_beat(text) from public;
grant execute on function public.fog_map_beat(text) to authenticated;

-- the boards already spent on failed first runs go back too
update public.fog_boards b set used = false
 where b.purpose = 'map' and b.used
   and exists (select 1 from public.fog_runs r where r.board_id = b.id and r.mode = 'map' and r.kind = 'new' and r.result = 'fail')
   and not exists (select 1 from public.fog_maps m where m.board_id = b.id and m.published_at is not null)
   and not exists (select 1 from public.fog_runs r where r.board_id = b.id and r.mode = 'map' and r.finished_at is null);

commit;
notify pgrst, 'reload schema';
