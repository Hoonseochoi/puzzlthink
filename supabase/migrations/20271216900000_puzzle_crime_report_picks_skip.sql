-- 퍼즐 크라임 EP.1, from player reviews (owner, 11/30): the 신고 step's evidence choices narrowed to each field's topic,
-- and a 「증거 수사 건너뛰기」 for replays.
--
--   ms_episodes.picks       per report field, the cards that field offers: every card it accepts plus a few plausible
--                           wrong ones. Private: filled only by the episode's seed (build-sql). Judging does not read it.
--   ms_picks(run)           { ok, picks: { field: [card ids] } } with only the cards the run holds. Read-only on the run
--                           (no play time, no guest claim). { ok: false } when the episode has no picks (the browser then
--                           offers every card, as before).
--   ms_episodes.skippable   the episode flag for the skip: true for ep1 only.
--   ms_runs.skipped         the run used the skip.
--   ms_skip(run, dry)       a member's replay: every lock solved, every bonus card found, every deduction made, every
--                           breakable statement line broken and every move of the culprit caught, so the run goes
--                           straight to the 신고; +30 minutes on its time (penalty_ms). Refused (ok false, error) for a
--                           guest ('member'), someone else's run ('run'), an episode without the flag ('episode'), a
--                           finished run ('done') and a member with no finished run of the episode yet ('first': the
--                           첫 플레이 board stays clean). Idempotent: a second call adds nothing ('again'). dry = only
--                           ask whether the skip is open (nothing changes). Tokens, hints, peeks and pieces untouched.
--   grade                   a skipped run is graded B at best inside ms_grade, so the stored grade, every board, the
--                           result and the records agree; ms_grade says 'capped': true for it.
--   icons                   a skipped TRUE END does not earn 「진실의 탐정」 (pc-true); nothing else changes
--                           (grade icons only ever come from the member's first run, which cannot be skipped).
-- How a skipped run counts: it is a replay (회차 numbering and its replay penalty as usual) and shows on the 재도전
-- board when it reaches the TRUE END, with its +30 minutes and its B at best; never on 첫 플레이.
-- Order: after 20271216800000_puzzle_crime_card_art.sql. Idempotent. The EP.1 seed fills picks (rebuild and re-apply).
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271216900000_puzzle_crime_report_picks_skip.sql
begin;

alter table public.ms_episodes add column if not exists picks jsonb;
alter table public.ms_episodes add column if not exists skippable boolean not null default false;
update public.ms_episodes set skippable = (id = 'ep1') where skippable is distinct from (id = 'ep1');
alter table public.ms_runs add column if not exists skipped boolean not null default false;

-- 1. The 신고 screen's choices ────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_picks(p_run uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare r public.ms_runs; e public.ms_episodes; uid uuid := auth.uid(); out jsonb := '{}'::jsonb; f text; ids jsonb;
begin
  select * into r from public.ms_runs where id = p_run;
  if r.id is null or (r.user_id is not null and r.user_id is distinct from uid) or not public.ms_episode_open(r.episode) then
    return jsonb_build_object('ok', false);
  end if;
  select * into e from public.ms_episodes where id = r.episode;
  if e.picks is null or jsonb_typeof(e.picks) <> 'object' then return jsonb_build_object('ok', false); end if;
  for f, ids in select k, v from jsonb_each(e.picks) x(k, v) loop
    out := out || jsonb_build_object(f, coalesce((select jsonb_agg(c.id order by c.id)
                                                   from jsonb_array_elements_text(ids) c(id) where public.ms_held(r, c.id)), '[]'::jsonb));
  end loop;
  return jsonb_build_object('ok', true, 'picks', out);
end $$;
revoke all on function public.ms_picks(uuid) from public;
grant execute on function public.ms_picks(uuid) to anon, authenticated;

-- 2. The skip ────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_skip(p_run uuid, p_dry boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; e public.ms_episodes; uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'member'); end if;
  select * into r from public.ms_runs where id = p_run for update;
  if r.id is null or r.user_id is distinct from uid then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if not public.ms_episode_open(r.episode) then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  if not coalesce(e.skippable, false) then return jsonb_build_object('ok', false, 'error', 'episode'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  if not exists (select 1 from public.ms_runs x where x.user_id = uid and x.episode = r.episode and x.id <> r.id
                    and x.finished_at is not null and x.ending is not null) then
    return jsonb_build_object('ok', false, 'error', 'first');
  end if;
  if p_dry then return jsonb_build_object('ok', true, 'skipped', r.skipped); end if;
  if r.skipped then return jsonb_build_object('ok', true, 'again', true, 'state', public.ms_view(public.ms_get(r.id))); end if;

  update public.ms_runs x set
    solved = x.solved || coalesce((select array_agg(l.id order by l.id) from public.ms_locks l
                                    where l.episode = x.episode and l.kind <> 'report' and not (l.id = any (x.solved))), '{}'),
    found_clues = x.found_clues || coalesce((select array_agg(b) from unnest(e.bonus_clues) b where not (b = any (x.found_clues))), '{}'),
    deductions = x.deductions || coalesce((select array_agg(c -> 'out' ->> 'id') from jsonb_array_elements(e.combos) c
                                            where not ((c -> 'out' ->> 'id') = any (x.deductions))), '{}'),
    broken = x.broken || coalesce((select array_agg(ln ->> 'id') from jsonb_array_elements(e.statements) s, jsonb_array_elements(s -> 'lines') ln
                                    where jsonb_array_length(coalesce(ln -> 'cards', '[]'::jsonb)) > 0 and not ((ln ->> 'id') = any (x.broken))), '{}'),
    events = x.events || coalesce((select array_agg(w ->> 'id') from jsonb_array_elements(e.watch) w where not ((w ->> 'id') = any (x.events))), '{}'),
    penalty_ms = x.penalty_ms + 30 * 60000,
    wrong_at = null,
    skipped = true
   where x.id = r.id;
  return jsonb_build_object('ok', true, 'state', public.ms_view(public.ms_get(r.id)));
end $$;
revoke all on function public.ms_skip(uuid, boolean) from public;
grant execute on function public.ms_skip(uuid, boolean) to authenticated;

-- 3. Grade: B at best for a skipped run, in ms_grade itself (the stored grade, every board, the result and the records
--    all read it), with 'capped': true so the result can say why and offers no next grade. Patched from the live
--    definition (EP.2's map branch included); a run that did not skip grades exactly as before.
create or replace function public.ms_grade(r public.ms_runs)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
declare
  v_hints integer; v_peeks integer; v_wrongs integer; v_help integer; v_t bigint; v_bonus boolean;
  v_grade text; v_next text; v_need text[] := '{}';
  v_links jsonb; v_side integer := 0; v_side_met integer := 0; v_map boolean := true;
  v_capped boolean := coalesce(r.skipped, false); -- 증거 수사를 건너뛴 판: B at best
begin
  select coalesce(sum(case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int else 0 end), 0)::int into v_hints
    from jsonb_each(coalesce(r.hints, '{}'::jsonb)) x(k, v);
  select coalesce(sum(case when jsonb_typeof(v) = 'number'
                           then greatest(0, (v #>> '{}')::numeric::int - coalesce((select l.free_wrongs from public.ms_locks l
                                                                                     where l.episode = r.episode and l.id = k), 0))
                           else 0 end), 0)::int into v_wrongs
    from jsonb_each(coalesce(r.wrongs, '{}'::jsonb)) x(k, v);
  v_peeks := coalesce(cardinality(r.peeks), 0);
  v_help := v_hints + v_peeks;
  v_t := coalesce(r.active_ms, 0) + coalesce(r.penalty_ms, 0);
  v_bonus := coalesce(r.bonus, false);
  select e.links into v_links from public.ms_episodes e where e.id = r.episode;

  if v_links is not null and jsonb_array_length(v_links) > 0 then
    -- a later episode with a relationship map (EP.2, bible 14)
    select count(*), count(*) filter (where exists (select 1 from jsonb_array_elements(k.l -> 'steps') s(x) where public.ms_link_step(r, s.x)))
      into v_side, v_side_met
      from jsonb_array_elements(v_links) k(l) where coalesce((k.l ->> 'side')::boolean, false);
    v_map := v_side = 0 or v_side_met >= round(v_side * 0.8);
    v_grade := coalesce(r.grade, case
      when r.ending = 'true' and v_bonus and v_map and v_help <= 3 then 'S'
      when r.ending = 'true' and v_help <= 5 then 'A'
      when r.ending = 'true' or r.ending like 'normal%' then 'B'
      else 'C' end);
    if v_capped and v_grade in ('S', 'A') then v_grade := 'B'; end if;
    v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
    if v_capped and v_next in ('A', 'S') then v_next := null; end if;
    if v_next in ('S', 'A') and r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_next = 'S' then
      if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
      if not v_map then v_need := array_append(v_need, 'map80'); end if;
      if v_help > 3 then v_need := array_append(v_need, 'help3'); end if;
    elsif v_next = 'A' then
      if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
    elsif v_next = 'B' then
      v_need := array_append(v_need, 'culprit');
    end if;
    return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
      'time_ms', v_t, 'next', v_next, 'capped', v_capped, 'need', to_jsonb(v_need), 'map', jsonb_build_object('side', v_side, 'met', v_side_met));
  end if;

  v_grade := coalesce(r.grade, case
    when r.ending = 'true' and v_bonus and v_help = 0 and v_wrongs <= 3 and v_t <= 45 * 60000 then 'S'
    when r.ending = 'true' and v_help <= 3 and v_t <= 75 * 60000 then 'A'
    when r.ending = 'true' or (r.ending = 'normal' and v_help <= 5) then 'B'
    else 'C' end);
  if v_capped and v_grade in ('S', 'A') then v_grade := 'B'; end if;
  v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
  if v_capped and v_next in ('A', 'S') then v_next := null; end if;
  if v_next = 'S' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
    if v_help > 0 then v_need := array_append(v_need, 'help0'); end if;
    if v_wrongs > 3 then v_need := array_append(v_need, 'wrongs3'); end if;
    if v_t > 45 * 60000 then v_need := array_append(v_need, 'time45'); end if;
  elsif v_next = 'A' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_help > 3 then v_need := array_append(v_need, 'help3'); end if;
    if v_t > 75 * 60000 then v_need := array_append(v_need, 'time75'); end if;
  elsif v_next = 'B' then
    if r.ending is distinct from 'normal' and r.ending is distinct from 'true' then v_need := array_append(v_need, 'culprit'); end if;
    if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
  end if;
  return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
    'time_ms', v_t, 'next', v_next, 'capped', v_capped, 'need', to_jsonb(v_need));
end $$;

-- 4. Icons: a skipped TRUE END does not earn pc-true (the rest as live) ─────────────────────────────────────────────
create or replace function public.ms_grant_icons(p_user uuid, p_episode text default 'ep1')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_any boolean; v_true boolean; v_grade text;
begin
  if p_user is null or p_episode is distinct from 'ep1' then return; end if;
  select bool_or(true), bool_or(x.ending = 'true' and not x.skipped) into v_any, v_true
    from public.ms_runs x
   where x.user_id = p_user and x.episode = p_episode and x.finished_at is not null and x.ending is not null;
  if not coalesce(v_any, false) then return; end if;
  -- the grade of the ranked (first) run; the best one should there ever be more than one
  select g into v_grade
    from (select coalesce(x.grade, public.ms_grade(x) ->> 'grade') as g
            from public.ms_runs x
           where x.user_id = p_user and x.episode = p_episode and x.ranked and x.finished_at is not null) s
   where g in ('S', 'A', 'B', 'C')
   order by position(g in 'SABC') limit 1;

  perform public.ms_grant(p_user, 'pc-clear');
  if v_grade in ('C', 'B') then perform public.ms_grant(p_user, 'pc-' || lower(v_grade)); end if;
  if v_true then perform public.ms_grant(p_user, 'pc-true'); end if;
  if v_grade in ('A', 'S') then perform public.ms_grant(p_user, 'pc-' || lower(v_grade)); end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_skip(uuid, boolean), public.ms_picks(uuid);
--   ms_grade: re-create the live definition from before this file (the same text without the v_capped lines and
--   without 'capped'); ms_grant_icons: from 20271215900000_missing_study_icon_set.sql
--   alter table public.ms_runs drop column if exists skipped;
--   alter table public.ms_episodes drop column if exists skippable, drop column if exists picks;
