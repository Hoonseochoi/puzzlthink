-- 조회수 and HYPE for every reading article (the article-engage family, 20271220250000_article_engage.sql): 개발 blog
-- (고수들의 비법 included), game guides, 퍼즐의 게임이론, 보드게임 백과, 두뇌 서바이벌 shows and show games, 스도쿠 연구소.
-- Same (section, slug) keys and patterns as the hearts and comments; a new section needs no migration.
-- UI: src/components/article/ArticleViews.tsx (the top of an article), ListViews (lists), src/lib/articleViews.ts.
--
-- 1. article_views: views per article per hour (KST is only used for the once-a-day rule below). The total is the sum.
-- 2. article_view_seen: who already counted for an article today (KST day), so a visitor counts at most once per
--    article per day. `who` is a sha256: of the member id when signed in, else of the guest token the hearts already
--    use (localStorage). Rows older than yesterday are deleted as new views arrive. No IP, user agent or id is stored.
-- 3. article_view_hit(section, slug, device): counts the caller once per day and returns {count, counted}.
--    Not counted: bots and crawlers (by the request's user agent), a caller with neither a member id nor a valid guest
--    token, more than 30 views of one article per IP per day, more than 300 views per IP per hour (rate_buckets keeps
--    only an md5 of the IP, as everywhere else).
-- 4. article_view_counts(keys): totals for many articles at once ('section/slug' keys, up to 300), each with its HYPE flag.
-- 5. article_hype(limit): HYPE right now: per section, the 3 articles with the most views in the last 24 hours, if they
--    have at least 20 views in that window. Ordered by those views. Recomputed on every call (no job, nothing by hand).
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes) after 20271220250000_article_engage.sql
-- (article_heart_device) and 20271212500000_rate_limits_and_names (rate_ok, rate_ip_key).
--
-- Admin (postgres on supabase-db, no grant):
--   select section, slug, sum(views) from public.article_views group by 1, 2 order by 3 desc limit 30;
--   select * from public.article_hype(30);
-- Rollback:
--   drop function if exists public.article_hype(integer);
--   drop function if exists public.article_view_counts(text[]);
--   drop function if exists public.article_view_hit(text, text, text);
--   drop function if exists public.article_is_bot();
--   drop table if exists public.article_view_seen;
--   drop table if exists public.article_views;

-- ── 1–2. Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.article_views (
  section text not null check (section ~ '^[a-z][a-z0-9-]{1,23}$'),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  hour timestamptz not null,
  views integer not null default 0 check (views >= 0),
  primary key (section, slug, hour)
);
create index if not exists article_views_hour_idx on public.article_views (hour);
alter table public.article_views enable row level security; -- no policies: only the functions below
revoke all on table public.article_views from public, anon, authenticated;

create table if not exists public.article_view_seen (
  day date not null,
  section text not null,
  slug text not null,
  who text not null check (who ~ '^[0-9a-f]{64}$'),
  primary key (day, section, slug, who)
);
alter table public.article_view_seen enable row level security;
revoke all on table public.article_view_seen from public, anon, authenticated;

-- ── 3. Count a view ─────────────────────────────────────────────────────────────────────────────────────────────────
-- true when the request looks like a crawler, a link-preview fetcher or an automated browser (or sends no user agent).
create or replace function public.article_is_bot()
returns boolean language sql stable set search_path = public, pg_temp as $$
  select coalesce(ua is null or btrim(ua) = ''
      or ua ~* '(bot|crawl|spider|slurp|scrap|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|yeti|daum|curl|wget|python|httpclient|okhttp|go-http|java/|node-fetch|axios|phantom|selenium|puppeteer|playwright)', true)
    from (select (nullif(current_setting('request.headers', true), '')::json) ->> 'user-agent' as ua) h;
$$;
revoke all on function public.article_is_bot() from public, anon, authenticated;

create or replace function public.article_view_hit(p_section text, p_slug text, p_device text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  dh text := public.article_heart_device(p_device);
  v_day date := (now() at time zone 'Asia/Seoul')::date;
  v_who text;
  v_new int := 0;
  v_ip text := public.rate_ip_key('aview');
begin
  if p_section is null or p_section !~ '^[a-z][a-z0-9-]{1,23}$' or p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{0,63}$' then
    return jsonb_build_object('count', 0, 'counted', false);
  end if;
  v_who := case when me is not null then encode(sha256(convert_to('u:' || me::text, 'UTF8')), 'hex') else dh end;

  if v_who is not null and not public.article_is_bot()
     and public.rate_ok(v_ip, 300, interval '1 hour')
     and public.rate_ok(case when v_ip is null then null else v_ip || ':' || p_section || ':' || p_slug end, 30, interval '1 day') then
    insert into public.article_view_seen (day, section, slug, who) values (v_day, p_section, p_slug, v_who) on conflict do nothing;
    get diagnostics v_new = row_count;
    if v_new > 0 then
      insert into public.article_views as v (section, slug, hour, views) values (p_section, p_slug, date_trunc('hour', now()), 1)
        on conflict (section, slug, hour) do update set views = v.views + 1;
      delete from public.article_view_seen where day < v_day - 1;
    end if;
  end if;

  return jsonb_build_object('counted', v_new > 0,
    'count', (select coalesce(sum(views), 0) from public.article_views where section = p_section and slug = p_slug));
end; $$;
revoke all on function public.article_view_hit(text, text, text) from public;
grant execute on function public.article_view_hit(text, text, text) to anon, authenticated;

-- ── 5. HYPE ─────────────────────────────────────────────────────────────────────────────────────────────────────────
-- (section, slug, views in the last 24 hours, total views), at most 3 per section, each with ≥ 20 views in the window.
create or replace function public.article_hype(p_limit integer default 12)
returns table (section text, slug text, views_24h bigint, views bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  with recent as (
    select v.section, v.slug, sum(v.views)::bigint as n
      from public.article_views v
     where v.hour > now() - interval '24 hours'
     group by 1, 2
    having sum(v.views) >= 20
  ), ranked as (
    select r.*, row_number() over (partition by r.section order by r.n desc, r.slug) as place from recent r
  )
  select k.section, k.slug, k.n,
         (select coalesce(sum(a.views), 0)::bigint from public.article_views a where a.section = k.section and a.slug = k.slug)
    from ranked k
   where k.place <= 3
   order by k.n desc, k.section, k.slug
   limit least(greatest(coalesce(p_limit, 12), 1), 50);
$$;
revoke all on function public.article_hype(integer) from public;
grant execute on function public.article_hype(integer) to anon, authenticated;

-- ── 4. Totals for a list ────────────────────────────────────────────────────────────────────────────────────────────
-- keys: 'section/slug' (up to 300; malformed ones are skipped). Returns only articles with at least one view.
create or replace function public.article_view_counts(p_keys text[])
returns table (section text, slug text, views bigint, hype boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with k as (
    select distinct split_part(x, '/', 1) as section, split_part(x, '/', 2) as slug
      from unnest((coalesce(p_keys, '{}'::text[]))[1:300]) x
     where x ~ '^[a-z][a-z0-9-]{1,23}/[a-z0-9][a-z0-9-]{0,63}$'
  ), h as (select section, slug from public.article_hype(50))
  select k.section, k.slug, sum(v.views)::bigint,
         exists (select 1 from h where h.section = k.section and h.slug = k.slug)
    from k join public.article_views v on v.section = k.section and v.slug = k.slug
   group by k.section, k.slug;
$$;
revoke all on function public.article_view_counts(text[]) from public;
grant execute on function public.article_view_counts(text[]) to anon, authenticated;
