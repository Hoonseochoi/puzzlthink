-- 공개방 랭킹 (supabase/migrations/20271218000000_hwl_open_ranking.sql): what counts, the same-lineup cap, the 승점,
-- the 오픈 대전 rows and the crown. Run inside begin … rollback after the migration (made-up accounts u1…u6):
--   begin; \i scripts/hidden-word-liar/test_open_ranking.sql  rollback;
create temp table t_u (n int primary key, id uuid);
insert into t_u select g, gen_random_uuid() from generate_series(1, 6) g;
insert into auth.users (id) select id from t_u;
insert into public.profiles (id, nickname, show_in_hall) select id, 'rank-test-' || n, n <> 6 from t_u
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = excluded.show_in_hall;
-- only these accounts' 라이어 rows in this transaction
delete from public.game_results where game = 'hidden_word_liar';
-- one 공개방 game: lineup (account numbers), the liar, whether the liar won, when; code/game = new-style rows
create or replace function pg_temp.game(lineup int[], liar int, liar_won boolean, at timestamptz, code text default null, gno int default null)
returns void language sql as $$
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
  select gen_random_uuid(), u.id, 'hidden_word_liar', 'friend',
         case when (u.n = liar) = liar_won then 'win' else 'loss' end,
         jsonb_strip_nulls(jsonb_build_object('role', case when u.n = liar then 'liar' else 'citizen' end, 'kind', 'house', 'open', true,
                                              'players', array_length(lineup, 1), 'code', code, 'game', gno)),
         at
    from t_u u where u.n = any (lineup);
$$;
create or replace function pg_temp.uid(n int) returns uuid language sql as $$ select id from t_u where t_u.n = $1 $$;

do $$
declare r record; s jsonb; i int; day1 timestamptz := '2026-11-20 20:00+09';
begin
  -- day 1: the same four play 10 games, 1 is the liar and wins every one → only 8 count
  for i in 1..10 loop perform pg_temp.game(array[1,2,3,4], 1, true, day1 + make_interval(mins => i * 7)); end loop;
  -- day 1: a different lineup (5 instead of 4): counts; 5 is the liar and loses
  perform pg_temp.game(array[1,2,3,5], 5, false, day1 + interval '2 hours');
  -- day 2 (after KST midnight): the first lineup again, 2 is the liar and wins twice → counts (new day)
  perform pg_temp.game(array[1,2,3,4], 2, true, '2026-11-21 00:10+09');
  perform pg_temp.game(array[1,2,3,4], 2, true, '2026-11-21 00:20+09');
  -- day 3: 6 (hidden from the 명예의 전당) wins as the liar → not listed; 2, 3, 4 lose as players
  perform pg_temp.game(array[2,3,4,6], 6, true, '2026-11-22 21:00+09');
  -- a 친구방 game never counts
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
  select gen_random_uuid(), id, 'hidden_word_liar', 'friend', 'win', '{"role":"liar","kind":"friend","open":false}', day1 from t_u where n = 3;

  -- u1: liar 8 counted wins (+24), a player win in lineup B (+1), 2 player losses on day 2 (0) → 25 in 11 games
  select * into r from public.hwl_rank_rows() x where x.user_id = pg_temp.uid(1);
  if r.liar_wins <> 8 or r.citizen_wins <> 1 or r.games <> 11 or r.points <> 25 or r.rnk <> 1 then raise exception 'u1: %', row_to_json(r); end if;
  -- u2: player loss ×8, player win, liar win ×2 (+6), a player loss on day 3 → 7 in 12 games
  select * into r from public.hwl_rank_rows() x where x.user_id = pg_temp.uid(2);
  if r.liar_wins <> 2 or r.citizen_wins <> 1 or r.games <> 12 or r.points <> 7 or r.rnk <> 2 then raise exception 'u2: %', row_to_json(r); end if;
  -- u3: one player win (the 친구방 win does not count) → 1, rank 3
  select * into r from public.hwl_rank_rows() x where x.user_id = pg_temp.uid(3);
  if r.citizen_wins <> 1 or r.liar_wins <> 0 or r.games <> 12 or r.points <> 1 or r.rnk <> 3 then raise exception 'u3: %', row_to_json(r); end if;
  -- no wins (4, 5) or hidden (6): not listed
  if exists (select 1 from public.hwl_rank_rows() x where x.user_id in (pg_temp.uid(4), pg_temp.uid(5), pg_temp.uid(6))) then raise exception 'listed without a win or hidden'; end if;
  raise notice 'ok 1: 승점, same lineup 8 a KST day, 친구방 out, hidden out';

  -- 오픈 대전 rows for 라이어 = the same ranking (wins = counted wins, losses = the rest)
  select * into r from public.open_ranking_rows('hidden_word_liar') o where o.user_id = pg_temp.uid(1);
  if r.wins <> 9 or r.losses <> 2 or r.draws <> 0 or r.rnk <> 1 then raise exception 'open rows: %', row_to_json(r); end if;
  if (select count(*) from public.open_ranking_rows('hidden_word_liar')) <> 3 then raise exception 'open rows count'; end if;
  raise notice 'ok 2: open_ranking_rows follows the 승점 ranking';

  -- 내 기록: counted numbers, the uncounted games shown apart
  perform set_config('request.jwt.claim.sub', pg_temp.uid(1)::text, true);
  s := public.hwl_my_stats();
  if (s ->> 'points')::int <> 25 or (s ->> 'games')::int <> 11 or (s ->> 'uncounted')::int <> 2 or (s ->> 'liarWins')::int <> 8 then raise exception 'my stats: %', s; end if;
  raise notice 'ok 3: my stats %', s;

  -- new-style rows: two tables settled in one transaction (same played_at) are still two games
  perform pg_temp.game(array[2,3,4,5], 5, true, '2026-11-23 21:00+09', 'aaaaa', 1);
  perform pg_temp.game(array[2,3,4,5], 2, true, '2026-11-23 21:00+09', 'bbbbb', 1);
  select * into r from public.hwl_rank_rows() x where x.user_id = pg_temp.uid(2);
  if r.games <> 14 or r.liar_wins <> 3 then raise exception 'code/game keys: %', row_to_json(r); end if;
  raise notice 'ok 4: games told apart by table and game number';

  -- the crown follows #1
  perform public.hwl_refresh_crown();
  if (select user_id from public.game_crowns where game = 'hidden_word_liar') <> pg_temp.uid(1) then raise exception 'crown'; end if;
  raise notice 'ok 5: crown to #1';
end $$;
