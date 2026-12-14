-- Puzzle crime: someone's word on a wrong pick (a sheet's `reacts`) is told by ms_try when it marks that pick wrong,
-- and no longer goes to the browser ahead of time with the reveal that carries the sheet. Before this, the words sat in
-- the run's state, so the options without one could be read off as the answer.
--
-- Kept in the reveal: the words said while an option is picked, before sending (`now`): the screen shows them on a
-- tap, so holding them back would hide nothing.
--
-- Both ways round keep working:
-- - an older screen on this server gets no words ahead (it says its general line on a wrong pick) and ignores `react`;
-- - a newer screen on the older server finds no `react` and still reads the words from the reveal.
-- No seed changes: the words stay where the seeds put them (ms_locks.reveal), only what is sent out changes.

begin;

-- The reveal as the browser gets it: each sheet's `reacts` (EP.3: ep3.forms / choices / slides / phones) cut down to
-- the `now` ones, the key dropped when none is left. Anything else passes through untouched.
create or replace function public.ms_reveal_out(p_reveal jsonb)
returns jsonb language sql immutable set search_path to 'public'
as $$
  select case when p_reveal is null or jsonb_typeof(p_reveal -> 'ep3') is distinct from 'object' then p_reveal else
    jsonb_set(p_reveal, '{ep3}', coalesce((
      select jsonb_object_agg(e.k, case when e.k in ('forms', 'choices', 'slides', 'phones') and jsonb_typeof(e.v) = 'object' then coalesce((
          select jsonb_object_agg(s.k, case when jsonb_typeof(s.v -> 'reacts') = 'array' then
              case when n.keep = '[]'::jsonb then s.v - 'reacts' else jsonb_set(s.v, '{reacts}', n.keep) end
            else s.v end)
            from jsonb_each(e.v) s(k, v),
                 lateral (select coalesce(jsonb_agg(x.v order by x.i) filter (where x.v ->> 'now' = 'true'), '[]'::jsonb) as keep
                            from jsonb_array_elements(case when jsonb_typeof(s.v -> 'reacts') = 'array' then s.v -> 'reacts' else '[]'::jsonb end)
                                 with ordinality x(v, i)) n), '{}'::jsonb)
        else e.v end)
        from jsonb_each(p_reveal -> 'ep3') e(k, v)), '{}'::jsonb))
  end
$$;
revoke all on function public.ms_reveal_out(jsonb) from public, anon, authenticated;

-- Someone's word on a wrong code for this lock, from the sheet that asks for it ({who, text}), or null. The first word
-- that fits, as the screens matched them:
--   choices: the option sent;  slides: the slide sent ('m9' = -9, 'p60' = +60, 'z0' = 0);
--   phones: the digits sent, or the same digits in another order (`digits`, sorted);
--   forms: a word (not `now`) on an option picked for its question (the code is each question's option ids joined by
--   '+', the questions joined by '-', in the sheet's order).
create or replace function public.ms_react(p_episode text, p_lock text, p_code text)
returns jsonb language plpgsql stable set search_path to 'public'
as $$
declare v_box text; v_spec jsonb; x jsonb; v_val integer; v_digits text; v_sorted text; v_parts text[];
begin
  select b.box, l.reveal -> 'ep3' -> b.box -> p_lock into v_box, v_spec
    from public.ms_locks l, unnest(array['forms', 'choices', 'slides', 'phones']) b(box)
   where l.episode = p_episode and jsonb_typeof(l.reveal -> 'ep3' -> b.box) = 'object' and (l.reveal -> 'ep3' -> b.box) ? p_lock
   order by l.id limit 1;
  if v_spec is null or jsonb_typeof(v_spec -> 'reacts') is distinct from 'array' then return null; end if;
  if v_box = 'choices' then
    select t.v into x from jsonb_array_elements(v_spec -> 'reacts') with ordinality t(v, i)
     where t.v ->> 'option' = coalesce(p_code, '') order by t.i limit 1;
  elsif v_box = 'slides' then
    if coalesce(p_code, '') !~ '^[mpz][0-9]{1,5}$' then return null; end if;
    v_val := case left(p_code, 1) when 'm' then -1 else 1 end * substr(p_code, 2)::integer;
    select t.v into x from jsonb_array_elements(v_spec -> 'reacts') with ordinality t(v, i)
     where (t.v ->> 'value') ~ '^-?[0-9]+$' and (t.v ->> 'value')::integer = v_val order by t.i limit 1;
  elsif v_box = 'phones' then
    v_digits := regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g');
    select coalesce(string_agg(d, '' order by d), '') into v_sorted from regexp_split_to_table(v_digits, '') d where d <> '';
    select t.v into x from jsonb_array_elements(v_spec -> 'reacts') with ordinality t(v, i)
     where t.v ->> 'code' = v_digits or t.v ->> 'digits' = v_sorted order by t.i limit 1;
  else
    v_parts := string_to_array(coalesce(p_code, ''), '-');
    select t.v into x from jsonb_array_elements(v_spec -> 'reacts') with ordinality t(v, i)
     where t.v ->> 'now' is distinct from 'true'
       and exists (select 1 from jsonb_array_elements(coalesce(v_spec -> 'questions', '[]'::jsonb)) with ordinality q(v, qi)
                    where q.v ->> 'id' = t.v ->> 'q' and q.qi <= coalesce(array_length(v_parts, 1), 0)
                      and (t.v ->> 'option') = any (string_to_array(v_parts[q.qi], '+')))
     order by t.i limit 1;
  end if;
  if x is null then return null; end if;
  return jsonb_build_object('who', x ->> 'who', 'text', x ->> 'text');
end $$;
revoke all on function public.ms_react(text, text, text) from public, anon, authenticated;

-- The run's state: the reveals go out through ms_reveal_out (the rest as before).
create or replace function public.ms_view(r ms_runs)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.ms_goal(r) || public.ms_lies(r) || public.ms_report_gate(r) || public.ms_card_topics(r) || jsonb_build_object(
    'run', r.id, 'episode', r.episode, 'member', r.user_id is not null,
    'deductions', coalesce((select jsonb_agg(x -> 'out') from public.ms_episodes e, jsonb_array_elements(e.combos) x
                             where e.id = r.episode and x -> 'out' ->> 'id' = any (r.deductions)), '[]'::jsonb),
    'combinable', coalesce((select jsonb_agg(distinct c.id) from public.ms_episodes e, jsonb_array_elements(e.combos) x,
                              lateral (values (x ->> 'a'), (x ->> 'b')) c(id)
                             where e.id = r.episode and not (coalesce(x -> 'out' ->> 'id', '') = any (r.deductions))
                               and public.ms_held(r, c.id)), '[]'::jsonb),
    'sealed', coalesce((select jsonb_agg(jsonb_build_object('n', (x ->> 'n')::int, 'topic', coalesce(x ->> 'topic', ''),
                                                            'made', (x -> 'out' ->> 'id') = any (r.deductions)) order by (x ->> 'n')::int)
                          from public.ms_episodes e, jsonb_array_elements(e.combos) x
                         where e.id = r.episode and x ? 'n' and public.ms_met(r, x -> 'after')), '[]'::jsonb),
    'statements', coalesce((select jsonb_agg(jsonb_build_object('who', u.s ->> 'who', 'brush', u.s ->> 'brush', 'lines', coalesce((
                               select jsonb_agg(jsonb_build_object('id', t.l ->> 'id', 'text', t.l ->> 'text', 'expr', t.l ->> 'expr', 'broken', (t.l ->> 'id') = any (r.broken))
                                                || case when (t.l ->> 'id') = any (r.broken) then jsonb_strip_nulls(jsonb_build_object('react', t.l -> 'react', 'gives', t.l -> 'gives')) else '{}'::jsonb end
                                                order by t.li)
                                 from jsonb_array_elements(u.s -> 'lines') with ordinality t(l, li)
                                where public.ms_line_open(r, u.s, t.l)), '[]'::jsonb)) order by u.si)
                              from public.ms_episodes e, jsonb_array_elements(e.statements) with ordinality u(s, si)
                             where e.id = r.episode and public.ms_met(r, u.s -> 'after')), '[]'::jsonb),
    'watch', coalesce((select jsonb_agg(jsonb_build_object('id', v.w ->> 'id', 'kind', v.w ->> 'kind', 'show', v.w -> 'show', 'done', (v.w ->> 'id') = any (r.events))
                                        || case when (v.w ->> 'id') = any (r.events) then jsonb_build_object('card', v.w -> 'card') else '{}'::jsonb end order by v.wi)
                         from public.ms_episodes e, jsonb_array_elements(e.watch) with ordinality v(w, wi)
                        where e.id = r.episode and public.ms_met(r, v.w -> 'after') and public.ms_met(r, v.w -> 'requires')), '[]'::jsonb),
    'links', public.ms_links(r),
    'broken', to_jsonb(r.broken), 'events', to_jsonb(r.events),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, public.ms_reveal_out(l.reveal)) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$function$;

-- A try: reveals go out through ms_reveal_out; a wrong code also answers with someone's word on it (`react`), if any.
create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer; v_score jsonb; v_react jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind <> 'report';
  if not found then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', public.ms_reveal_out(l.reveal), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not public.ms_met(r, to_jsonb(l.requires)) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  -- A place to look ('look'): no code; it opens as soon as what it needs is met (a room's spot, a second look at an
  -- object once a new card is held, a call made). Free of the wrong-code gap.
  if l.kind = 'look' then
    update public.ms_runs set solved = array_append(solved, p_lock) where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', public.ms_reveal_out(l.reveal), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  -- One wrong code at a time (no machine-gun guessing): a second within 1.5 s is refused, uncounted.
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  code := public.ms_norm(l.kind, p_code);
  if code <> '' and exists (select 1 from unnest(l.answers) a where public.ms_norm(l.kind, a) = code) then
    update public.ms_runs set solved = array_append(solved, p_lock), tokens = tokens + 1 where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', public.ms_reveal_out(l.reveal), 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  n := coalesce((r.wrongs ->> p_lock)::int, 0) + 1;
  update public.ms_runs set penalty_ms = penalty_ms + case when n > l.free_wrongs then l.wrong_ms else 0 end,
         wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  -- a word slot answers how close the word was: its entry, or 0–19 % fixed by its letters
  if l.scores is not null and code <> '' then
    v_score := coalesce(l.scores -> code, jsonb_build_object('p', abs(hashtext(code)) % 20));
  end if;
  -- someone's word on this wrong pick (the sheet's reacts, kept off the browser until a pick is marked wrong)
  v_react := public.ms_react(r.episode, p_lock, p_code);
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs)
         || case when v_score is null then '{}'::jsonb else jsonb_build_object('score', v_score) end
         || case when v_react is null then '{}'::jsonb else jsonb_build_object('react', v_react) end;
end $function$;

commit;

-- Rollback (the two functions back as they were, then the helpers):
--   do $r$ declare d text; begin
--     d := pg_get_functiondef('public.ms_view(public.ms_runs)'::regprocedure);
--     execute replace(d, 'public.ms_reveal_out(l.reveal)', 'l.reveal');
--     d := pg_get_functiondef('public.ms_try(uuid, text, text)'::regprocedure);
--     d := replace(d, 'public.ms_reveal_out(l.reveal)', 'l.reveal');
--     d := replace(d, 'v_react := public.ms_react(r.episode, p_lock, p_code);', '');
--     d := replace(d, '|| case when v_react is null then ''{}''::jsonb else jsonb_build_object(''react'', v_react) end', '');
--     execute d;
--   end $r$;
--   drop function if exists public.ms_react(text, text, text); drop function if exists public.ms_reveal_out(jsonb);
