-- Rollback for supabase/migrations/20271218000000_hell_week2_no_russian_janggi.sql: puts back the definitions that
-- were live on 2026-12-01 (pg_get_functiondef, verbatim) and drops the two helpers. Apply with psql -1.
-- After this, 러시아장기 매우 어려움 wins count as black pieces again in every week (as in 1W).

CREATE OR REPLACE FUNCTION public.black_piece_counted(p_week integer)
 RETURNS TABLE(user_id uuid, game text, played_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with b as (
    select * from public.hell_week_bounds(p_week)
  ), hell as (
    select r.user_id, r.game, r.played_at,
           lag(r.played_at) over (partition by r.user_id, r.game order by r.played_at) as prev_at
      from public.game_results r, b
     where r.game in ('wallgo2', 'wallgo', 'janggi', 'russian_janggi', 'blind_gomoku', 'color_link_duel')
       and r.mode = 'ai' and r.result = 'win'
       and public.is_hell_clear(r.game, r.mode, r.result, r.detail)
       and r.played_at >= b.starts and r.played_at < b.ends
  ), spaced as (
    select h.* from hell h where h.prev_at is null or h.played_at - h.prev_at >= interval '60 seconds'
  ), numbered as (
    select s.*,
           row_number() over (partition by s.user_id, s.game order by s.played_at) as k,
           count(*) filter (where s.played_at < timestamptz '2026-11-25 23:06:00+00') over (partition by s.user_id, s.game) as before_cap
      from spaced s
  )
  select n.user_id, n.game, n.played_at from numbered n
   where n.game <> 'russian_janggi' or n.k <= greatest(30, n.before_cap);
$function$

;

CREATE OR REPLACE FUNCTION public.claim_hell_clear(p_game text)
 RETURNS TABLE(id text, clear_no integer, is_new boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  first_win timestamptz;
  cert public.hell_clears;
begin
  if uid is null then return; end if;
  select * into cert from public.hell_clears h where h.game = p_game and h.user_id = uid;
  if not found then
    select min(r.played_at) into first_win from public.game_results r
     where r.user_id = uid and r.game = p_game and public.is_hell_clear(r.game, r.mode, r.result, r.detail);
    if first_win is null then return; end if;
    perform pg_advisory_xact_lock(hashtext('hell_clear:' || p_game));
    insert into public.hell_clears (id, game, user_id, clear_no, cleared_at)
    values ('h' || substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 12), p_game, uid,
            coalesce((select max(h.clear_no) from public.hell_clears h where h.game = p_game), 0) + 1, first_win)
    on conflict (game, user_id) do nothing;
    select * into cert from public.hell_clears h where h.game = p_game and h.user_id = uid;
  end if;
  return query select cert.id, cert.clear_no, not cert.seen;
  if not cert.seen then update public.hell_clears h set seen = true where h.id = cert.id; end if;
end; $function$

;

CREATE OR REPLACE FUNCTION public.check_clear_missions(p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_user is null then return; end if;
  if (select count(*) from unnest(public.mission_games('hard')) g
       where exists (select 1 from public.hard_clears h where h.user_id = p_user and h.game = g)
          or exists (select 1 from public.hell_clears h where h.user_id = p_user and h.game = g)) >= public.mission_hard_need() then
    perform public.grant_icon(p_user, 'hm-hard');
  end if;
  if not exists (select 1 from unnest(public.mission_games('hell')) g
                  where not exists (select 1 from public.hell_clears h where h.user_id = p_user and h.game = g)) then
    perform public.grant_icon(p_user, 'hm-hell');
  end if;
end; $function$

;

drop function if exists public.hell_games(timestamptz);
drop function if exists public.hell_game_on(text, timestamptz);
