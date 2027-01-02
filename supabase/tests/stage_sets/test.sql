-- 특수 세트: 어려움 A 이상 음반 1·3·5·10장에서 노트·노트패드·글자가 한 벌로 열리는지. 시험용 DB에서만 돌려요.
--   docker exec -i supabase-db psql -U postgres -d <시험용 DB> -v ON_ERROR_STOP=1 < supabase/tests/stage_sets/test.sql
begin;
do $$
declare who uuid; i int; got text[]; want int; songs text[]; total int := 0;
begin
  if current_database() = 'postgres' then raise exception 'not here'; end if;
  select id into who from auth.users order by id limit 1;
  delete from public.stage_top_grades where user_id = who; delete from public.stage_reward_log where user_id = who;
  select array_agg(song order by song) into songs from public.stage_reward_rules where reward like 'skin:art-%';
  -- 쉬움·중간의 S, 어려움의 B는 세지 않아요
  foreach got slice 1 in array array[['easy', 'S'], ['normal', 'S'], ['hard', 'B']] loop
    if exists (select 1 from unnest(public.stage_grant_rewards(who, songs[1], got[1], 4, got[2])) r where r ~ ':(star|porcelain|lava|prism)$') then raise exception 'opened by % %', got[1], got[2]; end if;
  end loop;
  for i in 1..11 loop
    want := case when i in (1, 3, 5, 10) then 3 else 0 end;
    got := array(select r from unnest(public.stage_grant_rewards(who, songs[i], 'hard', 4, case when i % 2 = 0 then 'S' else 'A' end)) r where r ~ ':(star|porcelain|lava|prism)$');
    if cardinality(got) <> want then raise exception 'album %: %', i, got; end if;
    total := total + cardinality(got);
    -- 같은 곡을 또 쳐도 늘지 않아요
    if exists (select 1 from unnest(public.stage_grant_rewards(who, songs[i], 'hard', 4, 'S')) r where r ~ ':(star|porcelain|lava|prism)$') then raise exception 'twice: %', i; end if;
  end loop;
  if total <> 12 then raise exception 'total %', total; end if;
  -- 예전 조건은 그대로
  if (select count(*) from public.stage_reward_log where user_id = who and reward like 'skin:art-%') <> 11 then raise exception 'album rewards changed'; end if;
  if not exists (select 1 from public.stage_reward_earners('count:prism')) then raise exception 'earners'; end if;
end $$;
rollback;
