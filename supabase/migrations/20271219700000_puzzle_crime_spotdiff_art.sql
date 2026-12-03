-- 퍼즐 크라임: the spot-the-difference pictures come from ms_art too, so they are not public files.
-- ms_art(run, card) already gives a picture once the run holds its card. A spot-the-difference pair belongs to no card:
-- it is named by a solved lock's reveal (reveal.spotdiff.aImg / bImg, an opaque key that is also the ms_art row's
-- card column). So a run may also have a picture whose key a lock it has solved names that way.
-- Patched from the LIVE definition (20271216800000); only the access line changes. Everything else (owner check,
-- the episode's door, the 40-in-5-minutes limit, the same { ok: false } for anything refused) is as before.
-- Order: after 20271216800000_puzzle_crime_card_art.sql. Idempotent. Rollback at the end.
begin;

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
  if a.card is null or not (
    public.ms_held(r, p_card)
    or exists (select 1 from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)
                and p_card in (l.reveal -> 'spotdiff' ->> 'aImg', l.reveal -> 'spotdiff' ->> 'bImg'))
  ) then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'mime', a.mime, 'data', replace(encode(a.data, 'base64'), E'\n', ''));
end $$;
revoke all on function public.ms_art(uuid, text) from public;
grant execute on function public.ms_art(uuid, text) to anon, authenticated;

commit;

-- Rollback: re-run the function from 20271216800000_puzzle_crime_card_art.sql (its access line is
--   if a.card is null or not public.ms_held(r, p_card) then return jsonb_build_object('ok', false); end if;).
