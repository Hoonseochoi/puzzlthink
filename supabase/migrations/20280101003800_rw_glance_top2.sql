-- The home banner names the first two regions of the running season, so rw_glance also sends `top` (at most two rows, in
-- the order `leader` was already picked by: score with the line bonus, then whoever held a cell first). `leader` is its first.
create or replace function public.rw_glance()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_season integer; s public.rw_seasons; v_top jsonb;
begin
  /* pt_region_war: the scores count the line bonus */
  v_season := public.rw_ensure_season();
  select * into s from public.rw_seasons where id = v_season;
  select coalesce(jsonb_agg(jsonb_build_object('team', x.owner, 'score', x.score) order by x.score desc, x.first_at), '[]'::jsonb) into v_top from (
    select c.owner, (sum(c.score) + coalesce(max(b.bonus), 0))::int as score, min(c.owned_at) as first_at
      from public.rw_cells c left join public.rw_team_bonus(v_season) b on b.team = c.owner
     where c.season = v_season and c.owner is not null group by c.owner order by 2 desc, 3 limit 2) x;
  return jsonb_build_object('season', s.id, 'ends_at', s.ends_at, 'mode', s.mode, 'eight', s.eight, 'edition', s.edition, /* rw_newyear */
    'owners', (select jsonb_agg(c.owner order by c.idx) from public.rw_cells c where c.season = v_season),
    'leader', v_top -> 0, 'top', v_top);
end $function$;
