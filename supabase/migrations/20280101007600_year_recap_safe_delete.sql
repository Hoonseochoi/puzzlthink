-- 나의 퍼즐 결산 answered "DELETE requires a WHERE clause" to every signed-in member: the site's database role loads
-- safeupdate, which refuses a delete without a where, inside functions too. (psql does not load it, so the test of
-- 20280101007500 passed.) Same function, with a where that holds for every row.
--
-- Apply by hand on the live DB:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007600_year_recap_safe_delete.sql
-- To test a function the way the site calls it: load 'safeupdate' first (as supabase_admin).

create or replace function public.year_recap_ranks_refresh(p_at timestamptz)
returns void language plpgsql volatile security definer set search_path to 'public', 'pg_temp' as $$
declare w record; v_at timestamptz;
begin
  select max(r.at) into v_at from public.year_recap_ranks r;
  if v_at > p_at - interval '1 hour' then return; end if;
  if not pg_try_advisory_xact_lock(hashtext('year_recap_ranks')) then return; end if; -- somebody is counting
  select * into w from public.year_recap_window();
  delete from public.year_recap_ranks where plays is not null;
  insert into public.year_recap_ranks (game, plays, members, at)
  with g as (
    select x.user_id, coalesce(x.game, '') as game, count(*)::int as n from public.game_results x
     where x.played_at >= w.year_from and x.played_at < w.year_to and not (x.detail ? 'voided')
     group by grouping sets ((x.user_id, x.game), (x.user_id))
  ), c as (select g.game, g.n, count(*) as m from g group by g.game, g.n)
  select c.game, c.n, (sum(c.m) over (partition by c.game order by c.n desc))::int, p_at from c;
end $$;
revoke all on function public.year_recap_ranks_refresh(timestamptz) from public, anon, authenticated;
