-- Promo counts per day (KST): the home 퍼즐 크라임 banner taps and the trailer (started, past half, to the end), by
-- where it happened. Counts only: no user, no IP kept (per-IP rate limit through rate_ok).
create table if not exists public.promo_events_daily (
  day date not null,
  event text not null,
  source text not null,
  count integer not null default 0,
  primary key (day, event, source)
);
alter table public.promo_events_daily enable row level security;
revoke all on public.promo_events_daily from public, anon, authenticated;

create or replace function public.count_promo(p_event text, p_source text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_event not in ('banner_click', 'trailer_play', 'trailer_half', 'trailer_end') then return; end if;
  if not public.rate_ok(public.rate_ip_key('promo'), 200, interval '1 hour') then return; end if;
  insert into public.promo_events_daily (day, event, source, count)
  values ((now() at time zone 'Asia/Seoul')::date, p_event,
          case when coalesce(p_source, '') ~ '^[a-z0-9-]{1,40}$' then p_source else 'other' end, 1)
  on conflict (day, event, source) do update set count = public.promo_events_daily.count + 1;
end; $$;
revoke all on function public.count_promo(text, text) from public;
grant execute on function public.count_promo(text, text) to anon, authenticated;
