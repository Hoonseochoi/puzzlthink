-- 퍼즐 크라임 EP.2 opens to everyone who cleared EP.1 (owner 12/13: "ep1 클리어 후 할 수 있어요"). The 'early' stage
-- of ms_episode_open now also lets in members with a finished EP.1 run (any ending: they reached the end of the case),
-- next to supporters, early-access testers and EP.1 reviewers (a review needs a finished run, so nothing is lost).
-- Same definition otherwise (20271216400000_puzzle_crime_episode_gate.sql). Then EP.2's door moves to 'early'.
--
-- Rollback: re-run section 2 of 20271216400000_puzzle_crime_episode_gate.sql, and
--   update public.ms_episode_cfg set access = 'supporters', updated_at = now() where episode = 'ep2';

create or replace function public.ms_episode_open(p_episode text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select case coalesce((select c.access from public.ms_episode_cfg c where c.episode = p_episode), 'series')
    when 'series' then public.puzzle_crime_open()
    else auth.uid() is not null and (
           exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)
        or ((select c.access from public.ms_episode_cfg c where c.episode = p_episode) in ('supporters', 'early')
            and exists (select 1 from public.supporter_covers s where s.user_id = auth.uid()))
        or ((select c.access from public.ms_episode_cfg c where c.episode = p_episode) = 'early' and (
               exists (select 1 from public.ms_early_access a where a.episode = p_episode and a.user_id = auth.uid())
            or exists (select 1 from public.ms_reviews v where v.episode = 'ep1' and v.user_id = auth.uid() and not v.hidden)
            or exists (select 1 from public.ms_runs r where r.episode = 'ep1' and r.user_id = auth.uid() and r.finished_at is not null))))
  end;
$$;
revoke all on function public.ms_episode_open(text) from public;
grant execute on function public.ms_episode_open(text) to anon, authenticated;

update public.ms_episode_cfg set access = 'early', updated_at = now() where episode = 'ep2';

notify pgrst, 'reload schema';
