-- 퍼즐 크라임: EP.2 opens to every signed-in member, and the 'early' stage of a door now lets in the reviewers of the
-- episode before it (owner 12/17: "ep2 모두공개 (로그인) 후기남겨야 ep3 할수있다고안내 끝나면 똑같이만들어놔").
--
--   ms_episode_open(episode)  same stages as 20271216400000_puzzle_crime_episode_gate.sql; only 'early' changes:
--                               early  + a row in ms_early_access for this episode
--                                      + a visible review of the PREVIOUS episode (epN → ep(N-1); read live from
--                                        ms_reviews, so a review hidden later stops counting)
--                                      + for ep2 only, as before: a finished EP.1 run (20271223100000_puzzle_crime_ep2_after_ep1.sql)
--                             so ep3 at 'early' = dev-founder, supporters, ms_early_access('ep3') and EP.2 reviewers.
--   ms_episode_cfg 'ep2'      'early' → 'series': it follows puzzle_crime_open() (every signed-in member; guests are
--                             still asked to sign in).
--   ms_episode_cfg 'ep3'      NOT touched: it stays 'off' (the maker only). When EP.3 is ready:
--                               update public.ms_episode_cfg set access = 'early', updated_at = now() where episode = 'ep3';
--
-- Order: after 20271224100000_puzzle_crime_ep3_draft.sql. Idempotent.
--
-- Rollback: re-run 20271223100000_puzzle_crime_ep2_after_ep1.sql (its function, and EP.2's door back to 'early').

begin;

create or replace function public.ms_episode_open(p_episode text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  with cfg as (
    select coalesce((select c.access from public.ms_episode_cfg c where c.episode = p_episode), 'series') as access,
           -- the episode before this one: 'ep3' → 'ep2' (null for 'ep1' or any id without a number)
           case when nullif(regexp_replace(p_episode, '\D', '', 'g'), '')::int > 1
                then 'ep' || (regexp_replace(p_episode, '\D', '', 'g')::int - 1) end as prev
  )
  select case cfg.access
    when 'series' then public.puzzle_crime_open()
    else auth.uid() is not null and (
           exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)
        or (cfg.access in ('supporters', 'early')
            and exists (select 1 from public.supporter_covers s where s.user_id = auth.uid()))
        or (cfg.access = 'early' and (
               exists (select 1 from public.ms_early_access a where a.episode = p_episode and a.user_id = auth.uid())
            or exists (select 1 from public.ms_reviews v where v.episode = cfg.prev and v.user_id = auth.uid() and not v.hidden)
            or (p_episode = 'ep2'
                and exists (select 1 from public.ms_runs r where r.episode = 'ep1' and r.user_id = auth.uid() and r.finished_at is not null)))))
  end
  from cfg;
$$;
revoke all on function public.ms_episode_open(text) from public;
grant execute on function public.ms_episode_open(text) to anon, authenticated;

update public.ms_episode_cfg set access = 'series', updated_at = now() where episode = 'ep2';

commit;

notify pgrst, 'reload schema';
