-- count_promo: allow 'row_shown' so the home 이어하기 row can count how often it is seen (taps use banner_click,
-- sources home-recent-continue / home-recent-other). Same rate limit and source rule as before.
create or replace function public.count_promo(p_event text, p_source text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if p_event not in ('banner_click', 'trailer_play', 'trailer_half', 'trailer_end', 'app_shown', 'app_click', 'row_shown') then return; end if;
  if not public.rate_ok(public.rate_ip_key('promo'), 200, interval '1 hour') then return; end if;
  insert into public.promo_events_daily (day, event, source, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_event,
          case when coalesce(p_source, '') ~ '^[a-z0-9-]{1,40}$' then p_source else 'other' end, 1)
  on conflict (day, event, source) do update set count = public.promo_events_daily.count + 1;
end; $function$;
