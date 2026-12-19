-- Stand-alone HOLD for the region war: no new weekly season opens while the current one runs, and the current one runs
-- on until :until (default 2026-12-28 00:00 KST). It needs nothing else from 20271230100000_pt_region_war.sql. Apply it if
-- that migration can't go in before 12/21 00:00 KST, when live code would open the old fog-only season 20261221.
--
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -X [-v until='2026-12-24 00:00+09'] \
--     < scripts/region-war/hold-old-season.sql
--
-- Why stopping rw_tick is not enough: every page load also calls rw_ensure_season(), which creates the week's season
-- (20261221 from Monday 00:00 KST). So this hold:
--   1. adds one check at the top of rw_ensure_season(): if a season is still running (starts_at <= now < ends_at, not
--      finalized), return it and create nothing. Otherwise the live body is unchanged.
--   2. moves the running season's ends_at to :until (only ever later). Play goes on as usual; the page shows the new end.
-- Later, as planned: apply the migration (its md5 guard accepts this hold, which carries the `pt_region_war` marker), then
-- `pt-cutover.sh --apply` ends the held season right away (finalized normally) and opens the PUZZLTHINK season.
-- If :until passes with nothing else done, the live behaviour comes back (finalize, then the week's season opens).
-- Running it again changes nothing but ends_at. Undo: restore rw_ensure_season() from the live dump and set ends_at back.
\if :{?until}
\else
\set until '2026-12-28 00:00+09'
\endif
begin;
set local lock_timeout = '4s';
select set_config('rw.hold_until', :'until', true);

do $$
declare v_def text := pg_get_functiondef('public.rw_ensure_season()'::regprocedure); v_until timestamptz := current_setting('rw.hold_until')::timestamptz;
begin
  if v_until < now() + interval '1 hour' then raise exception 'until % is less than an hour away', v_until; end if;
  if position('pt_region_war_hold' in v_def) > 0 then
    raise notice 'rw_ensure_season already holds; only ends_at is updated';
  elsif md5(v_def) = '8b1fdd5e0633412beb1dd879b66248f7' then
    execute $f$
create or replace function public.rw_ensure_season()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $fn$
declare v_start timestamptz; v_id integer; x record; v_open integer;
begin
  /* pt_region_war_hold: while a season is still running, it is the season (no new weekly season opens) */
  select s.id into v_open from public.rw_seasons s where s.finalized_at is null and s.starts_at <= now() and s.ends_at > now() order by s.starts_at desc limit 1;
  if v_open is not null then return v_open; end if;
  v_start := date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  v_id := to_char(v_start at time zone 'Asia/Seoul', 'YYYYMMDD')::integer;
  if exists (select 1 from public.rw_seasons where id = v_id)
     and not exists (select 1 from public.rw_seasons where finalized_at is null and ends_at <= now()) then
    return v_id;
  end if;
  perform pg_advisory_xact_lock(hashtext('public.rw_season'));
  for x in select id from public.rw_seasons where finalized_at is null and ends_at <= now() order by id loop
    perform public.rw_finalize(x.id);
  end loop;
  if not exists (select 1 from public.rw_seasons where id = v_id) then
    perform public.rw_create_season(v_id, v_start, v_start + interval '7 days');
  end if;
  return v_id;
end $fn$
$f$;
  elsif position('pt_region_war' in v_def) > 0 then
    raise exception 'the PUZZLTHINK migration is already applied: no hold needed (its rw_ensure_season keeps a running season too)';
  else
    raise exception 'rw_ensure_season changed on live (md5 %): not touched', md5(v_def);
  end if;
end $$;
revoke all on function public.rw_ensure_season() from public, anon, authenticated;

-- the running season runs on until :until
update public.rw_seasons set ends_at = current_setting('rw.hold_until')::timestamptz
 where id = (select s.id from public.rw_seasons s where s.finalized_at is null and s.starts_at <= now() and s.ends_at > now() order by s.starts_at desc limit 1)
   and ends_at < current_setting('rw.hold_until')::timestamptz;
select id, starts_at at time zone 'Asia/Seoul' as starts_kst, ends_at at time zone 'Asia/Seoul' as ends_kst, finalized_at is not null as finalized
  from public.rw_seasons order by starts_at desc limit 2;
commit;
