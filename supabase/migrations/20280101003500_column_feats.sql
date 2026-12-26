-- 3개의 문 데이터 칼럼 (/game-theory/three-doors-real-runs): its 1·2·3등 are subjects of the article like a 고수 칼럼's player.
-- Their rows are in column_subjects already (td-runs-1st, td-runs-2nd, td-runs-3rd); this file adds no row and changes none.
--
-- 1. column_subject_article(slug): where a subject's article is, '<section>/<slug>'. td-runs-* → the data column; every other
--    slug is a 개발 노트 article of the same name, as before.
-- 2. column_subject_shown(slug, user): may this subject be named NOW. For td-runs-* only while the member shows in the
--    rankings, has not asked to withdraw, can sign in, and has a nickname that may be shown; anything missing means no.
--    Every function that says something about a subject asks it, so a slug starting with td-runs- is guarded however and
--    whenever its row was added. The 고수 칼럼 answer yes as before: those articles print the nickname in their text.
-- 3. column_subjects_public(), column_subject_icons(), my_column_popups(), article_comment_list(): same signatures and
--    grants, now through 1 and 2. A place that may not be named has no name, stone, icons, tribute popup or 주인공 badge;
--    the page says 「1등」 and the member is an ordinary member everywhere. Showing again brings it all back.
-- 4. am_column_subject(article): is the caller a subject of it who may be named. They get the tribute popup
--    (「○○님께 드리는 헌정 글이 도착했어요!」), never the general one.
--
-- Not applied automatically: run by hand on supabase-db, BEFORE the site is deployed (until am_column_subject exists the
-- three get the general popup as well). Pages already open keep working. Safe to run again.
-- Needs 20271231100000_column_subjects, 20271231120000_column_subject_icons, 20271212500000_rate_limits_and_names
-- (member_nick, name_problem) and 20280101002500_instant_withdrawal (account_withdrawals).
-- Test: supabase/tests/column_feats/run.sh
--
-- Admin (postgres on supabase-db):
--   select c.slug, public.column_subject_shown(c.slug, c.user_id) from public.column_subjects c where c.slug like 'td-runs-%';
--   delete from public.column_popup_seen where slug = 'td-runs-1st';   -- show its popup again

create or replace function public.column_subject_article(p_slug text)
returns text
language sql immutable set search_path = public, pg_temp as $$
  select case when p_slug like 'td-runs-%' then 'game-theory/three-doors-real-runs' else 'devlog/' || p_slug end;
$$;
revoke all on function public.column_subject_article(text) from public, anon, authenticated;

create or replace function public.column_subject_shown(p_slug text, p_user uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select p_slug not like 'td-runs-%' or (
    exists (select 1 from public.profiles p
             where p.id = p_user and p.show_in_hall
               and public.member_nick(p.id) is not null
               and public.name_problem(public.member_nick(p.id), p.id) is null)
    and not exists (select 1 from public.account_withdrawals w where w.user_id = p_user)
    and not exists (select 1 from auth.users u where u.id = p_user and u.banned_until > now()));
$$;
revoke all on function public.column_subject_shown(text, uuid) from public, anon, authenticated;

create or replace function public.column_subjects_public()
returns table (slug text, nickname text, stone text)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.slug, p.nickname, public.effective_stone(c.user_id)
    from public.column_subjects c
    join public.profiles p on p.id = c.user_id
   where p.nickname is not null and btrim(p.nickname) <> ''
     and public.column_subject_shown(c.slug, c.user_id)
   order by c.slug;
$$;

create or replace function public.column_subject_icons(p_slug text)
returns table (icon text, equipped boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with subj as (
    select c.user_id, public.effective_stone(c.user_id) as worn
      from public.column_subjects c
     where c.slug = p_slug and public.column_subject_shown(c.slug, c.user_id)
  )
  select i.icon, i.icon = s.worn
    from subj s
    join public.profile_icons i on i.user_id = s.user_id
   where i.revoked_at is null and i.icon !~ '^dev-'
   order by (public.badge_rank(i.icon) is not null), public.badge_rank(i.icon) desc nulls last, i.granted_at desc, i.icon;
$$;

create or replace function public.my_column_popups()
returns table (slug text, nickname text)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.slug, p.nickname
    from public.column_subjects c
    left join public.profiles p on p.id = c.user_id
   where auth.uid() is not null and c.user_id = auth.uid()
     and public.column_subject_shown(c.slug, c.user_id)
     and not exists (select 1 from public.column_popup_seen s where s.user_id = c.user_id and s.slug = c.slug)
   order by c.created_at, c.slug;
$$;

create or replace function public.am_column_subject(p_article text)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and exists (
    select 1 from public.column_subjects c
     where c.user_id = auth.uid() and public.column_subject_article(c.slug) = p_article
       and public.column_subject_shown(c.slug, c.user_id));
$$;
revoke all on function public.am_column_subject(text) from public, anon;
grant execute on function public.am_column_subject(text) to authenticated;

-- As in 20271231100000_column_subjects.sql; `subj` is the only line that changed.
create or replace function public.article_comment_list(p_section text, p_slug text, p_limit integer default 50, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select c.* from public.devlog_comments c where c.section = p_section and c.slug = p_slug and not c.hidden
  ), page as (
    select l.id, l.user_id, l.body, l.created_at, public.member_nick(l.user_id) as nick,
           exists (select 1 from public.column_subjects cs where cs.user_id = l.user_id
                    and public.column_subject_article(cs.slug) = p_section || '/' || p_slug and public.column_subject_shown(cs.slug, cs.user_id)) as subj
      from live l
     where l.id > coalesce(p_after, 0)
     order by l.id
     limit least(greatest(coalesce(p_limit, 50), 1), 100)
  )
  select jsonb_build_object(
    'count', (select count(*) from live),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nickname', case when p.nick is null or public.name_problem(p.nick, p.user_id) is not null then null else p.nick end,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = p.user_id),
        'body', p.body,
        'at', (extract(epoch from p.created_at) * 1000)::bigint,
        'mine', coalesce(p.user_id = auth.uid(), false),
        'is_subject', p.subj,
        'stone', case when p.subj then public.effective_stone(p.user_id) end) order by p.id) from page p), '[]'::jsonb),
    'me', jsonb_build_object(
        'member', auth.uid() is not null,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = auth.uid()),
        'banned_until', (select b.until from public.lounge_bans b where b.user_id = auth.uid() and b.until > now())));
$$;

notify pgrst, 'reload schema';
