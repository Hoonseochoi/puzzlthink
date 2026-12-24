-- 산타의 빙판 배달: the challenge opened on the evening of 12/24 with the maps of its first day, 2026-12-25, so that day
-- runs from the opening until 12/26 00:00 KST. ice_today() is the KST date, but never before 2026-12-25; the challenge's
-- functions use it in place of kst_today(). From 12/25 on the two are the same. Idempotent.
create or replace function public.ice_today() returns date
language sql stable security definer set search_path = public as $$
  select greatest(public.kst_today(), date '2026-12-25')
$$;
revoke all on function public.ice_today() from public;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.proname in ('ice_lobby', 'ice_days', 'ice_start', 'ice_map')
              and p.prosrc like '%public.kst_today()%' loop
    execute replace(pg_get_functiondef(f), 'public.kst_today()', 'public.ice_today()');
  end loop;
  -- the shared board rankings read the day's owners too
  for f in select p.oid::regprocedure from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.prosrc like '%ice_day_rows(public.kst_today())%' loop
    execute replace(pg_get_functiondef(f), 'ice_day_rows(public.kst_today())', 'ice_day_rows(public.ice_today())');
  end loop;
end $$;
