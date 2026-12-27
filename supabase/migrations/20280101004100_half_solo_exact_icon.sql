-- 퍼즐하프 솔로: a cut that reads 50.0 : 50.0 on a hard or very hard shape gives the icon hf-exact (정확히 반), as in 오늘의 하프.
-- The answer of half_solo_cut carries `badges` for the popup (older pages ignore it). Also gives it to everybody who already did it.
-- Not applied automatically: run by hand on supabase-db, any time before or after the frontend.
-- Undo: re-run half_solo_cut from 20280101003200_puzzle_half.sql (icons already given are kept).
begin;

CREATE OR REPLACE FUNCTION public.half_solo_cut(p_no integer, p_cut integer[], p_tool text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare uid uuid := auth.uid(); s public.half_solo; x public.half_shapes; c public.half_solo_cuts; now_ timestamptz := public.half_now(); v_share int; v_err int; v_clear boolean; badges text[] := '{}';
begin
  if not public.rate_ok(public.rate_ip_key('half_solo'), 2400, interval '1 hour') then raise exception 'rate'; end if;
  select * into s from public.half_solo where user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if p_no is null or p_no < 1 or p_no > s.cuts + 1 then raise exception 'order'; end if;
  if p_no = s.cuts + 1 then
    if not public.half_solo_open() then raise exception 'closed'; end if;
    if s.shape_id is null then raise exception 'order'; end if;
    if p_cut is null or coalesce(array_length(p_cut, 1), 0) <> 4 or array_position(p_cut, null) is not null
       or exists (select 1 from unnest(p_cut) v where v < -10000 or v > 20000) then raise exception 'cut'; end if;
    if (p_cut[3] - p_cut[1])::float8 ^ 2 + (p_cut[4] - p_cut[2])::float8 ^ 2 < 1000000 then raise exception 'cut'; end if;
    select * into x from public.half_shapes where id = s.shape_id;
    v_share := public.half_split(x.rings, p_cut[1], p_cut[2], p_cut[3], p_cut[4]);
    if v_share < 50 or v_share > 99950 then return jsonb_build_object('ok', false, 'why', 'miss'); end if;
    v_err := abs(v_share - 50000); v_clear := v_err <= public.half_solo_clear();
    insert into public.half_solo_cuts (user_id, no, shape_id, ax, ay, bx, by, tool, share, err, clear, ms, cut_at)
    values (uid, p_no, x.id, p_cut[1], p_cut[2], p_cut[3], p_cut[4], case when p_tool = 'line' then 'line' else 'swipe' end, v_share, v_err, v_clear,
            least(2000000000, greatest(0, extract(epoch from now_ - s.handed_at) * 1000))::int, now_) returning * into c;
    update public.half_solo set cuts = p_no, cleared = cleared + (case when v_clear then 1 else 0 end), sum_err = sum_err + v_err,
           cleared_at = case when v_clear then now_ else cleared_at end, shape_id = public.half_solo_draw(uid, x.id), handed_at = now_
     where user_id = uid returning * into s;
    -- same rule as 오늘의 하프: a cut that reads 50.0 : 50.0 on a hard or very hard shape
    if v_err < public.half_tol() and x.level >= 2 and not s.void then
      begin
        if c.ms >= public.half_cfg('min_cut_ms') and public.grant_badge(uid, 'hf-exact') then badges := badges || 'hf-exact'::text; end if;
      exception when others then raise warning 'half solo badge: %', sqlerrm;   -- an icon never stops the cut
      end;
    end if;
  else
    select * into c from public.half_solo_cuts where user_id = uid and no = p_no;
  end if;
  return public.half_solo_view(s) || jsonb_build_object('ok', true, 'share', c.share, 'err', c.err, 'exact', c.err < public.half_tol(), 'cleared_now', c.clear, 'badges', to_jsonb(badges));
end $function$;

select public.grant_badge(u.user_id, 'hf-exact')
  from (select distinct c.user_id
          from public.half_solo_cuts c
          join public.half_shapes x on x.id = c.shape_id
          join public.half_solo s on s.user_id = c.user_id
         where c.err < public.half_tol() and x.level >= 2 and not s.void and c.ms >= public.half_cfg('min_cut_ms')) u;

commit;
