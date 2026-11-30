-- 퍼즐 크라임: pictures that may only be seen once they are earned. Some close-ups show what a card proves, so they
-- cannot be public files: they live in this table, filled only by an episode's private seed, and one run gets one
-- picture at a time once it holds the card the picture belongs to.
--   ms_art                 (episode, card) → the picture (mime + bytes). No grants, row security on, no policies: only
--                          the functions below read it. Never listed.
--   ms_art_log             when a run asked for a picture (the rate limit; rows older than a day are dropped).
--   ms_art(run, card)      { ok, mime, data (base64) } to the run's owner (or the guest holding the run id, as for every
--                          ms_* call), once the run holds the card; at most 40 pictures in 5 minutes per run. Anything
--                          else, a card with no picture included, gets the same { ok: false }: nothing to probe.
--                          Read-only on the run (unlike ms_get it adds no play time and claims no guest run).
-- Order: after 20271216700000_puzzle_crime_starbox_map.sql. Idempotent. Rollback at the end.
begin;

create table if not exists public.ms_art (
  episode text not null references public.ms_episodes (id) on delete cascade,
  card text not null,
  mime text not null default 'image/webp' check (mime in ('image/webp', 'image/png', 'image/jpeg')),
  data bytea not null check (octet_length(data) <= 400000),
  primary key (episode, card)
);
alter table public.ms_art enable row level security;
revoke all on table public.ms_art from public, anon, authenticated;

create table if not exists public.ms_art_log (
  run uuid not null,
  at timestamptz not null default now()
);
create index if not exists ms_art_log_run_at on public.ms_art_log (run, at);
alter table public.ms_art_log enable row level security;
revoke all on table public.ms_art_log from public, anon, authenticated;

create or replace function public.ms_art(p_run uuid, p_card text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; a public.ms_art; uid uuid := auth.uid(); n integer;
begin
  select * into r from public.ms_runs where id = p_run;
  if r.id is null or (r.user_id is not null and r.user_id is distinct from uid) or not public.ms_episode_open(r.episode) then
    return jsonb_build_object('ok', false);
  end if;
  delete from public.ms_art_log where run = p_run and at < now() - interval '1 day';
  select count(*) into n from public.ms_art_log where run = p_run and at > now() - interval '5 minutes';
  if n >= 40 then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  insert into public.ms_art_log (run) values (p_run);
  select * into a from public.ms_art where episode = r.episode and card = p_card;
  if a.card is null or not public.ms_held(r, p_card) then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'mime', a.mime, 'data', replace(encode(a.data, 'base64'), E'\n', ''));
end $$;
revoke all on function public.ms_art(uuid, text) from public;
grant execute on function public.ms_art(uuid, text) to anon, authenticated;

commit;

-- Rollback:
--   drop function if exists public.ms_art(uuid, text);
--   drop table if exists public.ms_art_log, public.ms_art;
