-- 슬리더링크 챌린지: save and resume. Leaving the board (another tab or app, closing the page) pauses the run: its clock
-- stops and the moves so far are kept with the run, so the player can pick it up later, here or on another device.
-- The run's time is now the time the board was open: now - started_at - paused_ms (and up to paused_at while paused).
-- The away rule (3 exits under 20 minutes void a clear) is gone: the edge function no longer sends 'left_board'.

alter table public.slither_runs
  add column if not exists paused_at timestamptz,
  add column if not exists paused_ms integer not null default 0,
  add column if not exists saved jsonb; -- the moves so far, in the slither-finish format ({c, t} | {h, t}), as of the last pause

/** Time a run's board has been open, in ms (pauses left out). */
create or replace function public.slither_active_ms(r public.slither_runs)
returns integer language sql stable set search_path = public as $$
  select greatest(0, (extract(epoch from coalesce(r.paused_at, now()) - r.started_at) * 1000)::int - coalesce(r.paused_ms, 0));
$$;

/** The run as the browser needs it to carry on: board, time so far, saved moves, and whether its hint is paid. */
create or replace function public.slither_run_state(r public.slither_runs)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('run', r.id, 'challenge', r.challenge_id, 'kind', r.kind, 'seed', c.seed, 'dots', c.dots,
    'limit_ms', r.limit_ms, 'elapsed', public.slither_active_ms(r), 'paused', r.paused_at is not null,
    'steps', coalesce(r.saved, '[]'::jsonb),
    'holder', case when r.kind = 'beat' then (select coalesce(nullif(p.nickname, ''), 'Player') from public.profiles p where p.id = c.holder) end)
  from public.slither_challenges c where c.id = r.challenge_id;
$$;

/** Pause my run: the clock stops and `p_steps` (the moves so far) are kept. Calling it again only updates the moves. */
create or replace function public.slither_pause(p_run uuid, p_steps jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if p_steps is not null and (jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) > 5000 or pg_column_size(p_steps) > 1048576) then
    raise exception 'bad_steps';
  end if;
  update public.slither_runs set paused_at = coalesce(paused_at, now()), saved = coalesce(p_steps, saved) where id = r.id
    returning * into r;
  return jsonb_build_object('ok', true, 'elapsed', public.slither_active_ms(r));
end; $$;

/** Resume my run: the clock runs again from where it stopped. Returns the run's state (see slither_run_state). */
create or replace function public.slither_resume(p_run uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if r.paused_at is not null then
    update public.slither_runs set paused_ms = paused_ms + (extract(epoch from now() - paused_at) * 1000)::int, paused_at = null
     where id = r.id returning * into r;
  end if;
  return public.slither_run_state(r);
end; $$;

/** My run waiting to be resumed (paused or saved, not finished), newest first; null if none. Does not resume it. */
create or replace function public.slither_current()
returns jsonb language sql stable security definer set search_path = public as $$
  select public.slither_run_state(r) - 'steps' || jsonb_build_object('moves', jsonb_array_length(coalesce(r.saved, '[]'::jsonb)))
    from public.slither_runs r
   where r.user_id = auth.uid() and r.finished_at is null and (r.paused_at is not null or r.saved is not null)
   order by r.started_at desc limit 1;
$$;

/** Starting a new run gives up my saved one (one run at a time). */
create or replace function public.slither_drop_saved(p_user uuid)
returns void language sql security definer set search_path = public as $$
  update public.slither_runs r set finished_at = now(), ms = public.slither_active_ms(r), result = 'fail'
   where r.user_id = p_user and r.finished_at is null and (r.paused_at is not null or r.saved is not null);
$$;

create or replace function public.slither_start_new()
returns jsonb language plpgsql security definer set search_path = public as $$
declare cid text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
        s bigint := floor(random() * 2000000000)::bigint;
        rid uuid;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  perform public.slither_drop_saved(auth.uid());
  insert into public.slither_challenges (id, seed) values (cid, s);
  insert into public.slither_runs (challenge_id, user_id, kind) values (cid, auth.uid(), 'new') returning id into rid;
  return jsonb_build_object('run', rid, 'challenge', cid, 'seed', s, 'dots', 11);
end; $$;

create or replace function public.slither_start_beat(p_challenge text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.slither_challenges; rid uuid;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  select * into c from public.slither_challenges where id = p_challenge and published_at is not null for update;
  if not found then raise exception 'not_found'; end if;
  if exists (select 1 from public.slither_runs r where r.challenge_id = c.id and r.user_id = auth.uid()) then raise exception 'tried'; end if;
  perform public.slither_drop_saved(auth.uid());
  update public.slither_challenges set attempts = attempts + 1 where id = c.id;
  insert into public.slither_runs (challenge_id, user_id, kind, limit_ms) values (c.id, auth.uid(), 'beat', c.holder_ms) returning id into rid;
  return jsonb_build_object('run', rid, 'challenge', c.id, 'seed', c.seed, 'dots', c.dots, 'limit_ms', c.holder_ms,
    'holder', (select coalesce(nullif(p.nickname, ''), 'Player') from public.profiles p where p.id = c.holder));
end; $$;

-- Give up / time up: the time is the board's open time.
create or replace function public.slither_finish(p_run uuid, p_cleared boolean, p_hints integer default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs; took integer;
begin
  select * into r from public.slither_runs where id = p_run and user_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  took := public.slither_active_ms(r);
  update public.slither_runs set finished_at = now(), ms = took, hints = greatest(0, least(coalesce(p_hints, 0), 9)), result = 'fail' where id = r.id;
  return jsonb_build_object('ok', false, 'ms', took, 'rank', null, 'total', null, 'maps', null);
end; $$;

-- A clear (from the slither-finish edge function): as before, with the open time.
create or replace function public.slither_finish_checked(p_run uuid, p_user uuid, p_cleared boolean, p_hints integer, p_flag text, p_marks integer, p_erases integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.slither_runs; c public.slither_challenges; took integer; ok boolean; place integer; total integer; mine integer;
        rival uuid; rival_name text; took_n integer; lost_n integer;
begin
  select * into r from public.slither_runs where id = p_run and user_id = p_user and finished_at is null for update;
  if not found then raise exception 'not_found'; end if;
  took := public.slither_active_ms(r);
  select * into c from public.slither_challenges where id = r.challenge_id for update;
  -- a hint that was not paid for (an older page): take the piece now if the player has one
  if coalesce(p_hints, 0) > 0 and not exists (select 1 from public.piece_spends x where x.ref = r.id and x.reason = 'slither_hint')
     and public.piece_balance(p_user) >= 1 then
    insert into public.piece_spends (user_id, reason, ref) values (p_user, 'slither_hint', r.id);
  end if;
  ok := p_cleared and p_flag is null and took <= 3 * 3600 * 1000 and (r.kind = 'new' or took <= coalesce(r.limit_ms, c.holder_ms) + 1500);
  update public.slither_runs
     set finished_at = now(), ms = took, hints = greatest(0, least(coalesce(p_hints, 0), 9)), result = case when ok then 'clear' else 'fail' end,
         flag = case when p_cleared then p_flag end, mark_moves = p_marks, erase_moves = p_erases, paused_at = null, saved = null
   where id = r.id;
  if ok and r.kind = 'new' and c.published_at is null then
    update public.slither_challenges set published_at = now(), first_user = p_user, first_ms = took, holder = p_user, holder_ms = took where id = c.id;
  elsif ok and r.kind = 'beat' and took <= c.holder_ms + 1500 then
    rival := c.holder;
    if rival is not null and rival <> p_user then
      insert into public.slither_takeovers (challenge_id, taker, loser) values (c.id, p_user, rival);
      took_n := public.slither_took(p_user, rival);
      lost_n := public.slither_took(rival, p_user);
      rival_name := (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = rival);
    end if;
    update public.slither_challenges set holder = p_user, holder_ms = least(took, c.holder_ms), takeovers = takeovers + 1 where id = c.id;
  end if;
  if ok then
    select x.rnk, x.maps into place, mine from public.slither_owner_rows() x where x.user_id = p_user;
    select count(*)::int into total from public.slither_owner_rows();
  end if;
  return jsonb_build_object('ok', ok, 'ms', took, 'rank', place, 'total', total, 'maps', mine, 'flagged', p_cleared and p_flag is not null, 'flag', case when p_cleared then p_flag end,
    'rival', rival_name, 'took_n', took_n, 'lost_n', lost_n,
    'outrun', ok and r.kind = 'beat' and took > c.holder_ms + 1500,
    'outrun_by', case when ok and r.kind = 'beat' and took > c.holder_ms + 1500 then (select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = c.holder) end, 'outrun_ms', case when ok and r.kind = 'beat' and took > c.holder_ms + 1500 then c.holder_ms end);
end; $$;

revoke execute on function public.slither_active_ms(public.slither_runs), public.slither_run_state(public.slither_runs), public.slither_drop_saved(uuid) from public, anon, authenticated;
grant execute on function public.slither_pause(uuid, jsonb), public.slither_resume(uuid), public.slither_current() to authenticated;

notify pgrst, 'reload schema';
