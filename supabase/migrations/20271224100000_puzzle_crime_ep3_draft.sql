-- 퍼즐 크라임 EP.3: a draft only the maker can play (owner 12/13: "ep3도 오리지널에서 시리즈 보기에서 나만 할 수 있게 열어
-- 놔 줘. 초안 작업해서 테스트."). Its door starts at 'off' (ms_episode_open lets in the dev-founder icon only), and the
-- series pages show its card only to a caller ms_episode_maker() says yes to.
--
--   ms_episode_cfg 'ep3' = 'off'   written FIRST: an episode with no cfg row follows the series door (every member).
--   ms_episodes 'ep3'              a placeholder row (empty key and endings) so the row exists; the private seed
--                                  (reports/puzzle-crime-ep3/ep3-seed.sql, never in git) fills it and its locks.
--   ms_episode_maker(episode)      true only while the episode's door is 'off' and the caller holds dev-founder: the
--                                  series pages' owner-only card asks this, so the card disappears for everyone if
--                                  this file is not in yet (the RPC is missing) and once the door moves on.
--
-- Order: after 20271223100000_puzzle_crime_ep2_after_ep1.sql. Then the private seed. Idempotent.
-- Rollback at the end.

begin;

insert into public.ms_episode_cfg (episode, access) values ('ep3', 'off') on conflict (episode) do nothing;

insert into public.ms_episodes (id, start_tokens, key, endings) values ('ep3', 2, '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

create or replace function public.ms_episode_maker(p_episode text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select auth.uid() is not null
     and exists (select 1 from public.ms_episode_cfg c where c.episode = p_episode and c.access = 'off')
     and exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null);
$$;
revoke all on function public.ms_episode_maker(text) from public;
grant execute on function public.ms_episode_maker(text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Rollback (ms_runs.episode references ms_episodes, so EP.3's runs go first):
--   delete from public.ms_runs where episode = 'ep3';
--   delete from public.ms_locks where episode = 'ep3';
--   delete from public.ms_art where episode = 'ep3';
--   delete from public.ms_episodes where id = 'ep3';
--   delete from public.ms_episode_cfg where episode = 'ep3';
--   drop function if exists public.ms_episode_maker(text);
