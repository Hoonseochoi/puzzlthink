-- 고수 칼럼: 「○○님의 아이콘 컬렉션」 at the bottom of each column. Every profile icon the column's player owns now,
-- and which one they have on. Keyed by column slug; the browser gets icon ids and one boolean per icon, never a user id.
--
-- column_subject_icons(p_slug) → (icon, equipped), in the order effective_stone() picks from: real icons before badges,
-- higher badges first, newest first. Same visibility as the public icon_holders(): only icons not revoked, and no
-- operator icons (dev-*). A slug with no linked player returns no rows.
--
-- The player's equipped icon for the banner, the hub and the column header is column_subjects_public().stone
-- (20271231100000_column_subjects.sql): effective_stone(), i.e. the icon they have on now (or a basic colour, or their
-- best icon when they never picked one). It is read on every page load, so a change shows on the next visit; that
-- function needs no change.
--
-- Not applied automatically: run by hand on supabase-db after 20271231100000_column_subjects.sql.
-- Needs public.profile_icons, public.effective_stone and public.badge_rank (20271125060000_profile_icons and later).

create or replace function public.column_subject_icons(p_slug text)
returns table (icon text, equipped boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with subj as (
    select c.user_id, public.effective_stone(c.user_id) as worn
      from public.column_subjects c
     where c.slug = p_slug
  )
  select i.icon, i.icon = s.worn
    from subj s
    join public.profile_icons i on i.user_id = s.user_id
   where i.revoked_at is null and i.icon !~ '^dev-'
   order by (public.badge_rank(i.icon) is not null), public.badge_rank(i.icon) desc nulls last, i.granted_at desc, i.icon;
$$;
revoke all on function public.column_subject_icons(text) from public;
grant execute on function public.column_subject_icons(text) to anon, authenticated;
