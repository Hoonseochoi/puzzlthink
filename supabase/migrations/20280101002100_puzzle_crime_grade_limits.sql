-- 퍼즐 크라임: 등급 기준을 에피소드마다 정할 수 있게 해요
--
-- EP.3의 S등급은 지금 아무도 받을 수 없어요. S 규칙이 `bonus`를 요구하는데 EP.3의 judge에는 bonus가 없어서
-- 늘 false거든요. 그리고 나머지 기준(힌트 0 · 오답 3 · 45분)은 17단계짜리 EP.1에 맞춰 둔 숫자라,
-- 60단계짜리 EP.3에는 맞지 않아요.
--
-- 그래서 ms_grade가 에피소드의 judge->'grade'에서 기준을 읽게 해요. 그 값이 없으면 전부 지금까지 쓰던
-- 숫자가 기본값이라, **EP.1과 EP.2의 판정은 한 글자도 달라지지 않아요.** EP.2가 타는 관계도 가지는
-- 아예 손대지 않았어요. 화면이 「S등급까지 …」를 글로 쓰기 때문에, 실제로 적용된 숫자도 함께 돌려줘요.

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
  -- 등급 기준은 에피소드마다 길이가 달라요 (EP.1은 17단계, EP.3은 60단계). 기준이 없는 에피소드는
  -- 아래 기본값 = 지금까지 쓰던 숫자 그대로라서, EP.1·EP.2의 판정은 한 글자도 안 달라져요.
  v_lim jsonb; v_s_help int; v_s_wrongs int; v_s_min int; v_a_help int; v_a_min int; v_bonus_label text;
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
  select e.links, e.judge -> 'grade' into v_links, v_lim from public.ms_episodes e where e.id = r.episode;
  v_s_help := coalesce((v_lim ->> 's_help')::int, 0);
  v_s_wrongs := coalesce((v_lim ->> 's_wrongs')::int, 3);
  v_s_min := coalesce((v_lim ->> 's_min')::int, 45);
  v_a_help := coalesce((v_lim ->> 'a_help')::int, 3);
  v_a_min := coalesce((v_lim ->> 'a_min')::int, 75);
  v_bonus_label := v_lim ->> 'bonus_label';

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
      'time_ms', v_t, 'next', v_next, 'capped', v_capped, 'need', to_jsonb(v_need), 'map', jsonb_build_object('side', v_side, 'met', v_side_met),
      'limits', jsonb_build_object('s_help', 3, 'a_help', 5, 'bonus_label', v_bonus_label));
  end if;

  v_grade := coalesce(r.grade, case
    when r.ending = 'true' and v_bonus and v_help <= v_s_help and v_wrongs <= v_s_wrongs and v_t <= v_s_min * 60000 then 'S'
    when r.ending = 'true' and v_help <= v_a_help and v_t <= v_a_min * 60000 then 'A'
    when r.ending = 'true' or (r.ending = 'normal' and v_help <= 5) then 'B'
    else 'C' end);
  if v_capped and v_grade in ('S', 'A') then v_grade := 'B'; end if;
  v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
  if v_capped and v_next in ('A', 'S') then v_next := null; end if;
  if v_next = 'S' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
    if v_help > v_s_help then v_need := array_append(v_need, 'help0'); end if;
    if v_wrongs > v_s_wrongs then v_need := array_append(v_need, 'wrongs3'); end if;
    if v_t > v_s_min * 60000 then v_need := array_append(v_need, 'time45'); end if;
  elsif v_next = 'A' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_help > v_a_help then v_need := array_append(v_need, 'help3'); end if;
    if v_t > v_a_min * 60000 then v_need := array_append(v_need, 'time75'); end if;
  elsif v_next = 'B' then
    if r.ending is distinct from 'normal' and r.ending is distinct from 'true' then v_need := array_append(v_need, 'culprit'); end if;
    if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
  end if;
  return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
    'time_ms', v_t, 'next', v_next, 'capped', v_capped, 'need', to_jsonb(v_need),
    'limits', jsonb_build_object('s_help', v_s_help, 's_wrongs', v_s_wrongs, 's_min', v_s_min,
                                 'a_help', v_a_help, 'a_min', v_a_min, 'bonus_label', v_bonus_label));
end $$;
