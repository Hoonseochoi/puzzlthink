-- 퍼즐하프: the HELL shapes move into the solo pile. No screen, list or daily tries of their own any more.
--
-- 1. A HELL shape is a row of half_shapes with family 'hell' (level 3, never in half_days). It is dealt at random like any other,
--    clears by the same rule and counts in the total and the ranking.
-- 2. Two things set it apart: it comes at another angle every time (half_solo_turn: from the member and the number of the cut, so
--    a reload shows the same angle), and once cleared it stays among the shapes that may be dealt until it has been cut at
--    50.0 : 50.0, or until nothing else is left. A later cut is not a second clear ('again' in the view).
-- 3. 50.0 : 50.0 on one gives hf-radiant, by the rules of hf-exact in solo.
-- 4. half_hell* goes: the functions, the settings, and the tables if nobody has a try in them. half_hell_watch reads the solo cuts.
--
-- Not applied automatically: run by hand on supabase-db, before the frontend (the old page then hides its HELL card by itself).
-- Running it twice changes nothing. half_days must never be given a shape of family 'hell'.
begin;
set local lock_timeout = '4s';

do $$
begin
  if to_regclass('public.half_hell_shapes') is not null then
    execute $q$
      insert into public.half_shapes (id, ko, en, family, level, skin, rings, art)
      select (select coalesce(max(s.id), 0) from public.half_shapes s) + row_number() over (order by h.id), h.ko, h.en, 'hell', 3, h.skin, h.rings, h.art
        from public.half_hell_shapes h where not exists (select 1 from public.half_shapes s where s.family = 'hell' and s.ko = h.ko)
    $q$;
  end if;
end $$;

/** The angle (tenths of a degree) of a HELL shape as this member's cut number p_no. */
create or replace function public.half_solo_turn(p_user uuid, p_no integer) returns integer language sql immutable set search_path = public as $$
  select mod(hashtextextended(p_user::text || ':' || p_no, 5050) & 2147483647, 3600)::int
$$;

create or replace function public.half_solo_draw(p_user uuid, p_last integer) returns integer language sql security definer set search_path = public as $$
  with n as (select max(d.seq) + 1 as total, public.half_today() - public.half_from() as k from public.half_days d),
  pile as (
    select s.id, s.family, exists (select 1 from public.half_solo_cuts c where c.user_id = p_user and c.shape_id = s.id and c.clear) as done from public.half_shapes s
     where not exists (select 1 from public.half_days d, n where d.shape_id = s.id and n.k >= -1 and d.seq in ((n.k + n.total) % n.total, (n.k + 1) % n.total))
  )
  select p.id from pile p
   where not p.done or (p.family = 'hell' and exists (select 1 from pile o where not o.done)
     and not exists (select 1 from public.half_solo_cuts c where c.user_id = p_user and c.shape_id = p.id and c.err < public.half_tol()))
   order by (p.id is not distinct from p_last), random() limit 1
$$;

create or replace function public.half_solo_view(s public.half_solo) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('total', (select count(*)::int from public.half_shapes), 'cleared', s.cleared, 'cuts', s.cuts, 'acc', public.half_mean_acc(s.sum_err, s.cuts),
    'clear', public.half_solo_clear(), 'tol', public.half_tol(),
    'next', (select public.half_shape_view(x, s.cuts + 1) || case when x.family <> 'hell' then '{}'::jsonb else jsonb_build_object('hell', true,
                 'again', exists (select 1 from public.half_solo_cuts c where c.user_id = s.user_id and c.shape_id = x.id and c.clear),
                 'rings', public.half_spin(x.rings, public.half_solo_turn(s.user_id, s.cuts + 1)), 'art', public.half_spin_art(x.art, public.half_solo_turn(s.user_id, s.cuts + 1))) end
               from public.half_shapes x where x.id = s.shape_id)) || public.half_solo_standing(s)
$$;

create or replace function public.half_solo_cut(p_no integer, p_cut integer[], p_tool text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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
    v_share := public.half_split(case when x.family = 'hell' then public.half_spin(x.rings, public.half_solo_turn(uid, p_no)) else x.rings end, p_cut[1], p_cut[2], p_cut[3], p_cut[4]);
    if v_share < 50 or v_share > 99950 then return jsonb_build_object('ok', false, 'why', 'miss'); end if;
    v_err := abs(v_share - 50000);
    -- a HELL shape that is cleared already can come again: only the first clear counts
    v_clear := v_err <= public.half_solo_clear() and not (x.family = 'hell' and exists (select 1 from public.half_solo_cuts o where o.user_id = uid and o.shape_id = x.id and o.clear));
    insert into public.half_solo_cuts (user_id, no, shape_id, ax, ay, bx, by, tool, share, err, clear, ms, cut_at)
    values (uid, p_no, x.id, p_cut[1], p_cut[2], p_cut[3], p_cut[4], case when p_tool = 'line' then 'line' else 'swipe' end, v_share, v_err, v_clear,
            least(2000000000, greatest(0, extract(epoch from now_ - s.handed_at) * 1000))::int, now_) returning * into c;
    update public.half_solo set cuts = p_no, cleared = cleared + (case when v_clear then 1 else 0 end), sum_err = sum_err + v_err,
           cleared_at = case when v_clear then now_ else cleared_at end, shape_id = public.half_solo_draw(uid, x.id), handed_at = now_
     where user_id = uid returning * into s;
    -- same rule as 오늘의 하프: a cut that reads 50.0 : 50.0 on a hard or very hard shape; on a HELL shape it gives hf-radiant as well
    if v_err < public.half_tol() and x.level >= 2 and not s.void and c.ms >= public.half_cfg('min_cut_ms') then
      begin
        if public.grant_badge(uid, 'hf-exact') then badges := badges || 'hf-exact'::text; end if;
        if x.family = 'hell' and public.grant_badge(uid, 'hf-radiant') then badges := badges || 'hf-radiant'::text; end if;
      exception when others then raise warning 'half solo badge: %', sqlerrm;   -- an icon never stops the cut
      end;
    end if;
  else
    select * into c from public.half_solo_cuts where user_id = uid and no = p_no;
  end if;
  return public.half_solo_view(s) || jsonb_build_object('ok', true, 'share', c.share, 'err', c.err, 'exact', c.err < public.half_tol(), 'cleared_now', c.clear, 'badges', to_jsonb(badges));
end $$;

create or replace function public.half_news() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v_after int; v_until text; v_show text; n int;
begin
  if uid is null then return null; end if;
  select btrim(c.value)::int into v_after from public.half_config c where c.key = 'news_after' and btrim(c.value) ~ '^[0-9]{1,6}$';
  select btrim(c.value) into v_until from public.half_config c where c.key = 'news_until' and btrim(c.value) ~ '^[0-9]{8}$';
  select c.value into v_show from public.half_config c where c.key = 'news_show';
  if v_after is null or v_until is null or to_char(public.half_today(), 'YYYYMMDD') > v_until or not public.half_solo_open() then return null; end if;
  if not exists (select 1 from public.half_solo s where s.user_id = uid and s.cleared >= 100 and s.news_seen is distinct from v_after) then return null; end if;
  select count(*)::int into n from public.half_shapes s where s.id > v_after;
  if n = 0 then return null; end if;
  return jsonb_build_object('n', n, 'hell', (select count(*)::int from public.half_shapes s where s.id > v_after and s.family = 'hell'),
    'shapes', (select coalesce(jsonb_agg(public.half_shape_view(s, s.id)), '[]'::jsonb) from public.half_shapes s where s.id::text = any (regexp_split_to_array(btrim(coalesce(v_show, '')), '[ ,]+'))));
end $$;

/** How members cut the HELL shapes; near = an error that would be suspicious when it comes often. */
create or replace function public.half_hell_watch(p_near integer) returns table(user_id uuid, nickname text, cuts integer, exact integer, near integer, median_err integer, best integer, median_ms integer,
  fastest integer, lines integer, first_cut timestamptz, last_cut timestamptz, solo_acc integer, void boolean) language sql stable security definer set search_path = public as $$
  select t.user_id, public.half_nick(t.user_id), count(*)::int, (count(*) filter (where t.err < public.half_tol()))::int, (count(*) filter (where t.err < p_near))::int,
         (percentile_cont(0.5) within group (order by t.err))::int, min(t.err), (percentile_cont(0.5) within group (order by t.ms))::int, min(t.ms), (count(*) filter (where t.tool = 'line'))::int,
         min(t.cut_at), max(t.cut_at), public.half_mean_acc(s.sum_err, s.cuts), s.void
    from public.half_solo_cuts t join public.half_shapes x on x.id = t.shape_id and x.family = 'hell' join public.half_solo s on s.user_id = t.user_id
   group by t.user_id, s.sum_err, s.cuts, s.void order by 4 desc, 6
$$;

drop function if exists public.half_hell(), public.half_hell_list(), public.half_hell_take(integer), public.half_hell_cut(uuid, integer[], text), public.half_hell_state(uuid), public.half_hell_max(), public.half_hell_on();
delete from public.half_config where key in ('hell_tries', 'hell_off');
do $$
declare n int := 0;
begin
  if to_regclass('public.half_hell_tries') is not null then execute 'select count(*) from public.half_hell_tries' into n; end if;
  if n > 0 then raise warning 'half_hell_tries has % rows: the two tables stay', n;
  else drop table if exists public.half_hell_tries; drop table if exists public.half_hell_shapes; end if;
end $$;

revoke all on function public.half_solo_turn(uuid, integer), public.half_solo_draw(uuid, integer), public.half_solo_view(public.half_solo), public.half_hell_watch(integer) from public, anon, authenticated;
revoke all on function public.half_solo_cut(integer, integer[], text), public.half_news() from public, anon;
grant execute on function public.half_solo_cut(integer, integer[], text), public.half_news() to authenticated;
commit;
notify pgrst, 'reload schema';
