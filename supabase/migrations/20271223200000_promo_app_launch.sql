-- Play app 정식 출시 (owner 12/13): the web pitches the app (popup, home banner). count_promo also counts
-- 'app_shown' (the popup appeared) and 'app_click' (a tap to the Play listing), by source. Counts only, as before.
create or replace function public.count_promo(p_event text, p_source text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_event not in ('banner_click', 'trailer_play', 'trailer_half', 'trailer_end', 'app_shown', 'app_click') then return; end if;
  if not public.rate_ok(public.rate_ip_key('promo'), 200, interval '1 hour') then return; end if;
  insert into public.promo_events_daily (day, event, source, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_event,
          case when coalesce(p_source, '') ~ '^[a-z0-9-]{1,40}$' then p_source else 'other' end, 1)
  on conflict (day, event, source) do update set count = public.promo_events_daily.count + 1;
end; $$;
revoke all on function public.count_promo(text, text) from public;
grant execute on function public.count_promo(text, text) to anon, authenticated;
