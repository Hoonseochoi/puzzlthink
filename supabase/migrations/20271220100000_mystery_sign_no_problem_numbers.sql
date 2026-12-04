-- 미스터리 사인: a number shown in the problem (a or b) can no longer be called, and the random partner is never one of
-- them either (before, only the exact pair "a with b" was kept out). Challenge: msn_call refuses it with 'given' (no call
-- is spent). Rooms: msn_match_hint refuses a hint holding either number with 'given'.
-- Same bodies as 20271220000000_mystery_sign.sql otherwise; create or replace keeps the grants.

create or replace function public.msn_call(p_run uuid, p_n bigint, p_front boolean, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs; s jsonb; cur jsonb; partner bigint; x bigint; y bigint; c text; a bigint; b bigint;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  s := r.state;
  if coalesce((s ->> 'over')::boolean, false) then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'over'); end if;
  if (s ->> 'calls')::int <= 0 then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'no_calls'); end if;
  if p_n is null or p_n < 1 or p_n > 999999 then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'range'); end if;
  cur := s -> 'cur'; a := (cur ->> 'a')::bigint; b := (cur ->> 'b')::bigint;
  -- the problem's own numbers are off limits, for the player and for the random partner alike
  if p_n = a or p_n = b then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'given'); end if;
  loop
    partner := 1 + floor(random() * 99)::bigint;
    exit when partner is distinct from a and partner is distinct from b;
  end loop;
  if p_front then x := p_n; y := partner; else x := partner; y := p_n; end if;
  execute 'select public.msn_rule_eval($1, $2, $3)' into c using cur ->> 'rule', x, y;
  cur := jsonb_set(cur, '{hints}', (cur -> 'hints') || jsonb_build_object('x', x, 'y', y, 'c', c, 'me', case when p_front then 'x' else 'y' end));
  perform public.msn_log(r.id, s, 'call', x, y, case when p_front then 'x' else 'y' end, c);
  s := s || jsonb_build_object('cur', cur, 'calls', (s ->> 'calls')::int - 1, 'last', jsonb_build_object('t', 'hint', 'x', x, 'y', y, 'c', c));
  update public.msn_runs set state = s where id = r.id;
  return public.msn_run_view(r.id, s);
end $$;

create or replace function public.msn_match_hint(p_match uuid, p_round int, p_x bigint, p_y bigint) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.msn_matches; r jsonb; c text; a bigint; b bigint;
begin
  select * into m from public.msn_matches where id = p_match for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  r := m.rounds -> p_round;
  if r is null then return jsonb_build_object('error', 'round'); end if;
  if (r ->> 'closed')::boolean then return jsonb_build_object('error', 'closed'); end if;
  if jsonb_array_length(r -> 'hints') >= 16 then return jsonb_build_object('error', 'full'); end if;
  if p_x is null or p_y is null or least(p_x, p_y) < 1 or greatest(p_x, p_y) > 999999 then return jsonb_build_object('error', 'range'); end if;
  a := (r ->> 'a')::bigint; b := (r ->> 'b')::bigint;
  if p_x in (a, b) or p_y in (a, b) then return jsonb_build_object('error', 'given'); end if;
  execute 'select public.msn_rule_eval($1, $2, $3)' into c using r ->> 'rule', p_x, p_y;
  r := jsonb_set(r, '{hints}', (r -> 'hints') || jsonb_build_object('x', p_x, 'y', p_y, 'c', c));
  update public.msn_matches set rounds = jsonb_set(rounds, array[p_round::text], r) where id = m.id;
  return jsonb_build_object('c', c, 'n', jsonb_array_length(r -> 'hints'));
end $$;
