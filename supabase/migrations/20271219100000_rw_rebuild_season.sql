-- 슬리더링크 대항전: rebuild a running season's map from its counted runs (admin only, not browser-callable).
--
-- Used after runs are voided (result 'fail' with a flag, e.g. a traced answer): the cells those runs took must go
-- back to whoever would hold them without them. Rather than patch cells one by one, this replays every counted run of
-- the season in finish order with rw_on_finish's own rules:
--   · counted = a 'region' run with result 'clear', no flag, no hint, finished before the season's end, by a member
--     with a team, on a cell's board or on a retake's own board (rw_retries.challenge_id);
--   · an empty cell: the first clear claims it; my region's cell: a faster clear becomes its record (defend);
--     another region's cell: a strictly faster clear takes it (capture).
-- Who could start a run (adjacency, one try per cell) was checked when it started and isn't re-judged: an honest run
-- that was allowed then stays counted.
-- The season's cells and take log (rw_log) are rewritten; log rows keep each run's finish time. Retakes (rw_retries)
-- are kept as they were, used or not. Anyone who now has a claim or a take gets rw-badge (rw_grant).
-- Holds an exclusive lock on rw_cells while it runs, so a run finishing meanwhile waits and is then judged on the new map.
-- Raises 'no_season' or 'finalized' (a finished season's results and icons are already out).

begin;

create or replace function public.rw_rebuild_season(p_season integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.rw_seasons; r record; c public.rw_cells; v_kind text;
  n_claim int := 0; n_capture int := 0; n_defend int := 0; n_skip int := 0;
begin
  lock table public.rw_cells in exclusive mode;
  select * into s from public.rw_seasons where id = p_season for update;
  if not found then raise exception 'no_season'; end if;
  if s.finalized_at is not null then raise exception 'finalized'; end if;

  update public.rw_cells
     set owner = null, holder = null, holder_ms = null, holder_run = null, owned_at = null, record_at = null, holder_retry = false
   where season = p_season;
  delete from public.rw_log where season = p_season;

  for r in
    select x.id, x.user_id, x.ms, x.finished_at, coalesce(cc.idx, g.idx) as idx, (cc.idx is null) as retry, m.team
      from public.slither_runs x
      join public.rw_members m on m.season = p_season and m.user_id = x.user_id
      left join public.rw_cells cc on cc.season = p_season and cc.challenge_id = x.challenge_id
      left join public.rw_retries g on g.season = p_season and g.challenge_id = x.challenge_id
     where x.kind = 'region' and x.result = 'clear' and x.flag is null and coalesce(x.hints, 0) = 0
       and x.ms is not null and x.finished_at < s.ends_at
       and (cc.idx is not null or g.idx is not null)
     order by x.finished_at, x.id
  loop
    select * into c from public.rw_cells where season = p_season and idx = r.idx;
    if c.owner is null then v_kind := 'claim';
    elsif c.owner = r.team then
      if c.holder_ms is not null and r.ms >= c.holder_ms then n_skip := n_skip + 1; continue; end if;
      v_kind := 'defend';
    elsif c.holder_ms is null or r.ms < c.holder_ms then v_kind := 'capture';
    else n_skip := n_skip + 1; continue;
    end if;
    update public.rw_cells
       set owner = r.team, holder = r.user_id, holder_ms = r.ms, holder_run = r.id, record_at = r.finished_at, holder_retry = r.retry,
           owned_at = case when v_kind = 'defend' then owned_at else r.finished_at end
     where season = p_season and idx = r.idx;
    insert into public.rw_log (season, idx, kind, team, prev_team, user_id, run_id, ms, prev_ms, prev_user, retry, at)
    values (p_season, r.idx, v_kind, r.team, c.owner, r.user_id, r.id, r.ms, c.holder_ms, c.holder, r.retry, r.finished_at);
    if v_kind = 'claim' then n_claim := n_claim + 1; elsif v_kind = 'capture' then n_capture := n_capture + 1; else n_defend := n_defend + 1; end if;
  end loop;

  perform public.rw_grant(z.user_id, 'rw-badge')
     from (select distinct l.user_id from public.rw_log l
            where l.season = p_season and l.kind in ('claim', 'capture') and l.user_id is not null) z;

  return jsonb_build_object('season', p_season, 'claim', n_claim, 'capture', n_capture, 'defend', n_defend, 'not_taken', n_skip,
    'cells_owned', (select count(*) from public.rw_cells where season = p_season and owner is not null));
end $$;

revoke all on function public.rw_rebuild_season(integer) from public, anon, authenticated;

commit;
