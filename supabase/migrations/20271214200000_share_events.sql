-- Share counts per day (KST): which channel actually sent it (kakao card, the system share sheet, copied link),
-- invite or play share, and the game (the first path segment of the shared page). Counts only, no user, no IP kept.
create table if not exists public.share_events_daily (
  day date not null,
  channel text not null,
  kind text not null,
  game text not null,
  count integer not null default 0,
  primary key (day, channel, kind, game)
);
alter table public.share_events_daily enable row level security;
revoke all on public.share_events_daily from public, anon, authenticated;

create or replace function public.count_share(p_channel text, p_kind text, p_game text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_channel not in ('kakao', 'native', 'copied') or p_kind not in ('invite', 'play') then return; end if;
  if not public.rate_ok(public.rate_ip_key('share'), 120, interval '1 hour') then return; end if;
  insert into public.share_events_daily (day, channel, kind, game, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_channel, p_kind,
          case when coalesce(p_game, '') ~ '^[a-z0-9-]{1,40}$' then p_game else 'other' end, 1)
  on conflict (day, channel, kind, game) do update set count = public.share_events_daily.count + 1;
end; $$;
revoke all on function public.count_share(text, text, text) from public;
grant execute on function public.count_share(text, text, text) to anon, authenticated;
