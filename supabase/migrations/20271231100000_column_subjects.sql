-- 고수 칼럼 (the ranker play-analysis articles, /devlog/ranker-*): which member each column is about, kept in the
-- database only. The repo never holds that link: this migration creates the schema, and the rows are added by hand
-- from a private seed (looked up by nickname). The browser only ever gets nicknames, stones and booleans.
--
-- 1. column_subjects (slug → member). RLS on, no policy, no grant: only these functions read it.
-- 2. column_popup_seen: the 「○○님의 플레이 분석이 도착했어요!」 popup, once per member per article.
-- 3. column_subjects_public(): slug, nickname, stone for the home's 「고수들의 비법」 banner (no user id).
-- 4. my_column_popups() / mark_column_popup_seen(slug): the subject's own unseen columns, and marking one seen.
-- 5. article_comment_list (20271220250000_article_engage.sql) items gain `is_subject` (the commenter is the member a
--    개발 노트 column is about) and, for that comment only, `stone`. Everything else is unchanged; still no user id.
--
-- Account deletion: both tables reference auth.users ON DELETE CASCADE, so delete_account_data's
-- `delete from auth.users` removes the rows; that function needs no change.
--
-- Not applied automatically: run by hand on supabase-db (see selfhost notes), then the private seed.
-- Needs 20271125050000_stone_choices (effective_stone, later versions) and 20271220250000_article_engage.
--
-- Admin (postgres on supabase-db, no grant):
--   select c.slug, p.nickname, c.created_at from public.column_subjects c join public.profiles p on p.id = c.user_id order by 1;
--   delete from public.column_subjects where slug = '<slug>';          -- unlink a column (e.g. on the player's request)
--   delete from public.column_popup_seen where slug = '<slug>';        -- show its popup again

-- ── 1–2. Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.column_subjects (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists column_subjects_user_idx on public.column_subjects (user_id);
alter table public.column_subjects enable row level security;
revoke all on table public.column_subjects from public, anon, authenticated;

create table if not exists public.column_popup_seen (
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, slug)
);
alter table public.column_popup_seen enable row level security;
revoke all on table public.column_popup_seen from public, anon, authenticated;

-- ── 3. The banner: every column's player, by nickname and stone ─────────────────────────────────────────────────────
create or replace function public.column_subjects_public()
returns table (slug text, nickname text, stone text)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.slug, p.nickname, public.effective_stone(c.user_id)
    from public.column_subjects c
    join public.profiles p on p.id = c.user_id
   where p.nickname is not null and btrim(p.nickname) <> ''
   order by c.slug;
$$;
revoke all on function public.column_subjects_public() from public;
grant execute on function public.column_subjects_public() to anon, authenticated;

-- ── 4. The subject's popup ──────────────────────────────────────────────────────────────────────────────────────────
-- My columns whose popup I have not seen (none when signed out or not a subject).
create or replace function public.my_column_popups()
returns table (slug text, nickname text)
language sql stable security definer set search_path = public, pg_temp as $$
  select c.slug, p.nickname
    from public.column_subjects c
    left join public.profiles p on p.id = c.user_id
   where auth.uid() is not null and c.user_id = auth.uid()
     and not exists (select 1 from public.column_popup_seen s where s.user_id = c.user_id and s.slug = c.slug)
   order by c.created_at, c.slug;
$$;
revoke all on function public.my_column_popups() from public, anon;
grant execute on function public.my_column_popups() to authenticated;

-- Marks one column's popup seen for me. true when I am that column's subject (seen now or before), else false.
create or replace function public.mark_column_popup_seen(p_slug text)
returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.column_subjects c where c.slug = p_slug and c.user_id = me) then
    return false;
  end if;
  insert into public.column_popup_seen (user_id, slug) values (me, p_slug) on conflict do nothing;
  return true;
end; $$;
revoke all on function public.mark_column_popup_seen(text) from public, anon;
grant execute on function public.mark_column_popup_seen(text) to authenticated;

-- ── 5. Comments: the column's player is marked ──────────────────────────────────────────────────────────────────────
-- Same as 20271220250000_article_engage.sql, plus per item: is_subject (boolean) and stone (only when is_subject).
-- Returns {count, items: [{id, nickname, staff, body, at, mine, is_subject, stone}], me: {member, staff, banned_until}}.
create or replace function public.article_comment_list(p_section text, p_slug text, p_limit integer default 50, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select c.* from public.devlog_comments c where c.section = p_section and c.slug = p_slug and not c.hidden
  ), page as (
    select l.id, l.user_id, l.body, l.created_at, public.member_nick(l.user_id) as nick,
           (p_section = 'devlog' and exists (select 1 from public.column_subjects cs where cs.slug = p_slug and cs.user_id = l.user_id)) as subj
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
revoke all on function public.article_comment_list(text, text, integer, bigint) from public;
grant execute on function public.article_comment_list(text, text, integer, bigint) to anon, authenticated;
