-- 퍼즐 크라임: open to every signed-in member (owner, 11/29). Guests still see the sign-in prompt; supporters and the
-- maker keep their access. open_to_all (everyone, guests included) stays as it was.
alter table public.puzzle_crime_cfg add column if not exists open_to_members boolean not null default false;

create or replace function public.puzzle_crime_open()
 returns boolean language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select c.open_to_all from public.puzzle_crime_cfg c where c.id), false)
      or (auth.uid() is not null and (
            coalesce((select c.open_to_members from public.puzzle_crime_cfg c where c.id), false)
         or exists (select 1 from public.supporter_covers s where s.user_id = auth.uid())
         or exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)));
$$;

update public.puzzle_crime_cfg set open_to_members = true where id;

notify pgrst, 'reload schema';

-- Close again: update public.puzzle_crime_cfg set open_to_members = false where id;
