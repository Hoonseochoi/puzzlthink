-- count_share also counts X and Threads shares (src/lib/socialShare.ts), alongside kakao / native / copied.
create or replace function public.count_share(p_channel text, p_kind text, p_game text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_channel not in ('kakao', 'native', 'copied', 'x', 'threads') or p_kind not in ('invite', 'play') then return; end if;
  if not public.rate_ok(public.rate_ip_key('share'), 120, interval '1 hour') then return; end if;
  insert into public.share_events_daily (day, channel, kind, game, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_channel, p_kind,
          case when coalesce(p_game, '') ~ '^[a-z0-9-]{1,40}$' then p_game else 'other' end, 1)
  on conflict (day, channel, kind, game) do update set count = public.share_events_daily.count + 1;
end; $$;
