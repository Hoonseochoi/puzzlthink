// Tries the server of 퍼즐하프 (20280101003200_puzzle_half.sql, …3400_half_rivals.sql, …4200_half_hell.sql) on a throwaway database, all in one transaction that is
// rolled back: the SQL areas against geometry.ts on thousands of cuts, a run from start to end, what may not be done
// (skip a shape, cut twice, see the next shape early), midnight, the ranking, the icons, the list running out, who may
// call what. Shapes are the public practice ones; limits and days are made up. Never point it at the live database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-half/server.trial.ts [private seed.sql …] | docker exec -i supabase-db psql -U postgres -d half_test -v ON_ERROR_STOP=1
// half_test = an empty database of one's own with the live schema (pg_dump -s), to be dropped afterwards: only the newest migration is run on it.
import { readFileSync } from 'node:fs';
import { halver, isCut, split, unpackRings, type Cut } from '../../src/lib/half/geometry';
import { PRACTICE } from '../../src/lib/half/practice';

let seed = 5050;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const out: string[] = [], say = (s: string) => out.push(s), q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const mig = (f: string) => readFileSync(new URL(`../../supabase/migrations/${f}`, import.meta.url), 'utf8').replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');
const shapes = PRACTICE.map((s) => ({ ...s, r: unpackRings(s.rings) }));

say(`\\set ON_ERROR_STOP on\n\\set QUIET on`);
say(`do $$ begin if current_database() <> 'half_test' then raise exception 'only in half_test'; end if; end $$;`);
say(`set client_min_messages = warning;\nbegin;`);
say(mig('20280101004200_half_hell.sql')); say(mig('20280101004200_half_hell.sql')); // twice: the second run changes nothing
say(`set client_min_messages = notice;`);
say(`create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;`);

// ── the areas: SQL against the page's module ──
const rows: string[] = [];
shapes.forEach((s, i) => {
  for (let k = 0; k < 60; k++) {
    let c: Cut;
    if (k < 12) c = halver(s.r, (k * Math.PI) / 12);
    else do c = [0, 0, 0, 0].map(() => Math.floor(-10000 + rnd() * 30001)) as unknown as Cut; while (Math.hypot(c[2] - c[0], c[3] - c[1]) < 1000);
    if (k > 50) { const r = s.r[0], j = 2 * Math.floor(rnd() * (r.length / 2)); c = [r[j], r[j + 1], c[2], c[3]]; if (Math.hypot(c[2] - c[0], c[3] - c[1]) < 1000) continue; } // through a corner
    rows.push(`(${i},${c.join(',')},${split(s.r, c).share})`);
  }
});
say(`create temp table sh (i int, rings text) on commit drop;\ninsert into sh values ${shapes.map((s, i) => `(${i}, ${q(s.rings)})`).join(',\n')};`);
say(`create temp table cu (i int, ax int, ay int, bx int, by int, share int) on commit drop;\ninsert into cu values ${rows.join(',')};`);
say(`select pg_temp.ok((select count(*) from cu join sh using (i) where public.half_split(rings, ax, ay, bx, by) is distinct from share) = 0, '${rows.length} cuts: SQL and geometry.ts give the same share');`);

// ── members, a clock that moves, two days of shapes ──
say(`create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role) select pg_temp.kid(n), 'kid' || n || '@trial.invalid', 'authenticated', 'authenticated' from generate_series(1, 20) n on conflict (id) do nothing;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'kid' || n from generate_series(1, 20) n on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
delete from public.profile_icons where user_id in (select pg_temp.kid(n) from generate_series(1, 20) n);
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
create or replace function public.half_now() returns timestamptz language sql volatile as $$ select current_setting('trial.now')::timestamptz $$;
create function pg_temp.at(t text) returns void language sql as $$ select set_config('trial.now', t, true) $$;
create function pg_temp.pass(ms int) returns void language sql as $$ select set_config('trial.now', (current_setting('trial.now')::timestamptz + make_interval(secs => ms / 1000.0))::text, true) $$;`);
const by = [0, 1, 2, 3].map((l) => shapes.map((s, i) => ({ ...s, i })).filter((s) => s.level === l)), days = [0, 1].map((d) => [by[0].slice(d * 2, d * 2 + 2), by[1].slice(d * 3, d * 3 + 3), by[2].slice(d * 3, d * 3 + 3), by[3].slice(d * 2, d * 2 + 2)].flat());
say(`insert into public.half_shapes (id, ko, en, family, level, skin, rings) values ${days.flat().map((s) => `(${s.i + 1}, ${q(s.ko)}, ${q(s.en)}, 'trial', ${s.level}, ${q(s.skin)}, ${q(s.rings)})`).join(',\n')};`);
say(`insert into public.half_days values ${days.flatMap((day, d) => day.map((s, k) => `(${d}, ${k + 1}, ${s.i + 1})`)).join(',')};`);

/** A cut whose error is about `want` (thousandths of a percent): the halving line moved sideways. */
function cutOf(s: (typeof shapes)[number], want: number): { c: Cut; err: number } {
  const h = halver(s.r, 0.3); let best = { c: h, err: split(s.r, h).err };
  for (let d = 0; d < 4000 && best.err < want; d += 5) { const c: Cut = [h[0], h[1] + d, h[2], h[3] + d], x = split(s.r, c); if (isCut(x)) best = { c, err: x.err }; }
  return best;
}
say(`create function pg_temp.cut(run uuid, i int, c int[], took int, tool text default 'swipe') returns jsonb language plpgsql as $$ begin
  perform public.half_show(run, i); perform pg_temp.pass(took); return public.half_cut(run, i, c, tool); end $$;`);
const arr = (c: Cut) => `'{${c.join(',')}}'::int[]`;

// ── closed until it is set up ──
say(`select pg_temp.at('2027-02-01 12:00+09'); select pg_temp.be(1);
do $$ begin perform pg_temp.ok(not (public.half_lobby() ->> 'open')::boolean, 'no settings: the lobby says closed');
  begin perform public.half_start(); raise exception 'FAIL: started'; exception when others then perform pg_temp.ok(sqlerrm = 'not_ready', 'no settings: start refuses'); end; end $$;
insert into public.half_config values ('daily_from', '20270202'), ('grace_min', '15'), ('min_cut_ms', '300');
do $$ begin perform pg_temp.ok((public.half_lobby() ->> 'opensOn') = '2027-02-02' and not (public.half_lobby() ->> 'open')::boolean, 'the day before: closed, and says when it opens');
  perform pg_temp.ok(public.half_past('2027-02-02') is null, 'a coming day is not handed out'); end $$;
select pg_temp.at('2027-02-02 10:00+09');
do $$ begin perform pg_temp.ok(public.half_past('2027-02-02') is null and public.half_past() is null, 'nor is today'); end $$;`);

// ── a run ──
const run = (kid: number, day: number, want: (k: number) => number, took: number, name: string) => {
  const cuts = days[day].map((s, k) => cutOf(s, want(k))), sum = cuts.reduce((a, c) => a + c.err, 0);
  say(`do $$ declare j jsonb; f jsonb; id uuid; begin perform pg_temp.be(${kid}); j := public.half_start(); id := (j ->> 'id')::uuid;
${cuts.map((x, k) => `  f := pg_temp.cut(id, ${k + 1}, ${arr(x.c)}, ${took}); if not (f ->> 'ok')::boolean or (f ->> 'err')::int <> ${x.err} then raise exception 'FAIL: ${name} cut ${k + 1} %', f; end if;`).join('\n')}
  perform pg_temp.ok((f ->> 'sum')::int = ${sum} and (f -> 'outcome' ->> 'err')::int = ${sum} and (f -> 'outcome' ->> 'ms')::int = ${took * 10}, '${name}: sum ${sum}, time ${took * 10} ms'); end $$;`);
  return sum;
};
const first = days[0], c1 = cutOf(first[0], 700);
say(`do $$ declare j jsonb; f jsonb; g jsonb; id uuid; begin
  perform pg_temp.be(null); begin perform public.half_start(); raise exception 'FAIL: guest'; exception when others then perform pg_temp.ok(sqlerrm = 'sign_in', 'a guest cannot start'); end;
  perform pg_temp.be(1); j := public.half_start(); id := (j ->> 'id')::uuid;
  perform pg_temp.ok(j -> 'next' ->> 'ko' = ${q(first[0].ko)} and (j -> 'next' ->> 'idx')::int = 1 and jsonb_array_length(j -> 'cuts') = 0 and position(${q(first[1].ko)} in j::text) = 0, 'the start hands out shape 1 and nothing of shape 2');
  perform pg_temp.ok(public.half_start() ->> 'id' = id::text, 'starting again is the same run');
  begin perform public.half_cut(id, 2, ${arr(c1.c)}, 'swipe'); raise exception 'FAIL: skipped'; exception when others then perform pg_temp.ok(sqlerrm = 'order', 'no skipping'); end;
  begin perform public.half_cut(id, 1, '{0,0,10,10}', 'swipe'); raise exception 'FAIL: short'; exception when others then perform pg_temp.ok(sqlerrm = 'cut', 'two points too close are no cut'); end;
  begin perform public.half_cut(id, 1, '{0,0,null,9000}', 'swipe'); raise exception 'FAIL: null'; exception when others then perform pg_temp.ok(sqlerrm = 'cut', 'nor is a hole in the numbers'); end;
  f := public.half_cut(id, 1, '{0,100,10000,100}', 'swipe'); perform pg_temp.ok(f = '{"ok": false, "why": "miss"}' and (select n from public.half_runs r where r.id = id_of.i) = 0, 'a line beside the shape spends nothing') from (select id as i) id_of;
  f := pg_temp.cut(id, 1, ${arr(c1.c)}, 4000, 'line'); perform pg_temp.ok((f ->> 'err')::int = ${c1.err} and (f ->> 'ms')::int = 4000 and f -> 'next' ->> 'ko' = ${q(first[1].ko)} and f -> 'outcome' = 'null', 'cut 1: the numbers, the time since it was shown, and shape 2');
  g := public.half_cut(id, 1, ${arr(cutOf(first[0], 0).c)}, 'swipe'); perform pg_temp.ok(g ->> 'err' = f ->> 'err' and (select sum_err from public.half_runs r where r.id = (j ->> 'id')::uuid) = ${c1.err}, 'a second, better cut of shape 1 changes nothing');
  perform pg_temp.be(2); begin perform public.half_cut(id, 2, ${arr(c1.c)}, 'swipe'); raise exception 'FAIL: other'; exception when others then perform pg_temp.ok(sqlerrm = 'not_found', 'nobody else can cut in my run'); end;
end $$;`);
const s2 = run(2, 0, (k) => (k < 5 ? 0 : 3000), 5000, 'kid2'), s3 = run(3, 0, () => 2000, 3000, 'kid3');
say(`select pg_temp.ok((select array_agg(user_id order by rnk) from public.half_day_rows('2027-02-02')) = array[pg_temp.kid(${s2 < s3 ? 2 : 3}), pg_temp.kid(${s2 < s3 ? 3 : 2})], 'ranking: smaller sum first, unfinished runs left out');
select pg_temp.ok(exists (select 1 from public.profile_icons where user_id = pg_temp.kid(2) and icon = 'hf-clear') and not exists (select 1 from public.profile_icons where user_id = pg_temp.kid(2) and icon = 'hf-exact'), 'hf-clear for finishing; 50.0 on easy and medium shapes gives no hf-exact');`);
run(4, 0, () => 2000, 2500, 'kid4 (same cuts, quicker)');
say(`select pg_temp.ok((select array_agg(user_id order by rnk) from public.half_day_rows('2027-02-02') where user_id in (pg_temp.kid(3), pg_temp.kid(4))) = array[pg_temp.kid(4), pg_temp.kid(3)], 'a tie goes to the shorter time');`);
run(5, 0, (k) => (k === 6 ? 0 : 5000), 4000, 'kid5 (one 50.0 on a hard shape)');
say(`select pg_temp.ok(exists (select 1 from public.profile_icons where user_id = pg_temp.kid(5) and icon = 'hf-exact'), '50.0 on a hard shape gives hf-exact');`);
run(6, 0, () => 0, 100, 'kid6 (too fast)');
say(`select pg_temp.ok((select flag from public.half_runs where user_id = pg_temp.kid(6)) = 'fast' and not exists (select 1 from public.half_day_rows('2027-02-02') where user_id = pg_temp.kid(6)) and not exists (select 1 from public.profile_icons where user_id = pg_temp.kid(6)), 'a run too fast for a hand: kept, not ranked, no icon');
do $$ declare j jsonb; l jsonb; begin perform pg_temp.be(2); j := public.half_start(); l := public.half_lobby();
  perform pg_temp.ok((j ->> 'over')::boolean and jsonb_array_length(j -> 'cuts') = 10 and j -> 'next' = 'null' and j -> 'outcome' is not null, 'a finished run comes back with its ten cuts');
  perform pg_temp.ok((l -> 'me' ->> 'over')::boolean and jsonb_array_length(l -> 'ranking') = 4 and jsonb_array_length(l -> 'best') = 4 and jsonb_array_length(l -> 'names') = 10 and position('rings' in l::text) = 0, 'the lobby: me, today, best days, and no shape'); end $$;`);

// ── midnight ──
const late = days[0].map((s) => cutOf(s, 100));
say(`do $$ declare j jsonb; f jsonb; id uuid; l jsonb; begin perform pg_temp.at('2027-02-02 23:59:00+09'); perform pg_temp.be(7); j := public.half_start(); id := (j ->> 'id')::uuid;
${late.slice(0, 9).map((x, k) => `  f := pg_temp.cut(id, ${k + 1}, ${arr(x.c)}, 9000);`).join('\n')}
  l := public.half_lobby(); perform pg_temp.ok((l -> 'late' ->> 'n')::int = 9 and (l ->> 'day') = '2027-02-03' and l -> 'me' = 'null', 'past midnight: the lobby shows the run that can still be finished');
  perform pg_temp.ok((select count(*) from public.half_settled) = 0, 'and the day is not closed yet');
  f := pg_temp.cut((public.half_start('2027-02-02') ->> 'id')::uuid, 10, ${arr(late[9].c)}, 9000);
  perform pg_temp.ok((f -> 'outcome' ->> 'rank')::int = 1 and (select day from public.half_runs r where r.id = (j ->> 'id')::uuid) = '2027-02-02', 'finished in the grace: it counts for the day it began');
  perform pg_temp.at('2027-02-03 00:16+09'); perform pg_temp.be(1);
  begin perform public.half_cut((select r.id from public.half_runs r where r.user_id = pg_temp.kid(1)), 2, ${arr(c1.c)}, 'swipe'); raise exception 'FAIL: late'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'after the grace: closed'); end;
  perform public.half_lobby();
  perform pg_temp.ok((select players from public.half_settled where day = '2027-02-02') = 5 and exists (select 1 from public.profile_icons where user_id = pg_temp.kid(7) and icon = 'hf-first') and (select count(*) from public.profile_icons where icon = 'hf-first') = 1, 'the day closes: 1st place gets hf-first');
  perform public.half_settle(); perform pg_temp.ok((select count(*) from public.half_awards) = 5, 'closing twice changes nothing');
  perform pg_temp.be(null); perform pg_temp.ok(jsonb_array_length(public.half_past() -> 'shapes') = 10 and public.half_past('2027-02-03') is null and public.half_past('2027-02-01') is null, 'a day gone by is open to guests; today and before the first are not');
end $$;`);
run(3, 1, () => 1000, 3000, 'kid3, day 2');
say(`select pg_temp.ok((select day from public.half_best_rows() where user_id = pg_temp.kid(3)) = '2027-02-03' and (select days from public.half_best_rows() where user_id = pg_temp.kid(3)) = 2, 'best day ever: one row a member');
select pg_temp.ok((select score from public.challenge_rows('puzzle_half') where user_id = pg_temp.kid(3)) = (select public.half_acc(min(sum_err)) from public.half_runs where user_id = pg_temp.kid(3)), 'challenge_rows shows that day''s accuracy');
select pg_temp.be(3); select pg_temp.ok(exists (select 1 from public.my_game_ranks() where game = 'puzzle_half'), 'my_game_ranks has the board');
select pg_temp.ok(public.game_review_record(pg_temp.kid(3), 'puzzle_half') -> 'best' ->> 't' = 'acc', 'the review card has a record');
do $$ declare b jsonb; begin if to_regprocedure('public.home_board()') is not null then b := public.home_board(); perform pg_temp.ok((b ->> 'halfOpen')::boolean and (b -> 'me' -> 'halfMe' ->> 'n')::int = 10, 'the home page knows today''s run'); end if; end $$;
select pg_temp.ok((select days_left from public.half_pool_status()) = 1, 'pool: one day left on the last day');
set client_min_messages = error;
select pg_temp.at('2027-02-04 09:00+09');
do $$ begin perform pg_temp.be(8); if public.half_start() -> 'next' ->> 'ko' <> ${q(first[0].ko)} then raise exception 'FAIL: start over'; end if; end $$;
set client_min_messages = notice;
select pg_temp.ok((select days_left from public.half_pool_status()) = 0, 'the list has run out: it starts over, and the status says 0');
select public.half_void((select id from public.half_runs where user_id = pg_temp.kid(7)));
select pg_temp.ok(not exists (select 1 from public.half_best_rows() where user_id = pg_temp.kid(7)), 'a voided run leaves the boards');
do $$ declare r public.half_runs; o jsonb; begin select * into r from public.half_runs where user_id = pg_temp.kid(4) and day = '2027-02-02'; o := public.half_run_view(r) -> 'outcome';
  perform pg_temp.ok((o ->> 'rank')::int = (select rnk from public.half_day_rows('2027-02-02') where user_id = pg_temp.kid(4)) and (o ->> 'players')::int = (select count(*) from public.half_day_rows('2027-02-02')) and (o ->> 'acc') = (r.outcome ->> 'acc'), 'a finished run tells the place of now');
  select * into r from public.half_runs where user_id = pg_temp.kid(6); perform pg_temp.ok(public.half_run_view(r) -> 'outcome' -> 'rank' = 'null', 'and none for a flagged one'); end $$;`);

// ── 솔로: every shape, in random order, ranked apart ──
const extra = [by[0][4], by[1][6], by[2][6], by[3][4]], solo = extra.map((s) => ({ s, good: cutOf(s, 900), bad: cutOf(s, 9000) }));
say(`insert into public.half_shapes (id, ko, en, family, level, skin, rings) values ${extra.map((s) => `(${s.i + 1}, ${q(s.ko)}, ${q(s.en)}, 'trial', ${s.level}, ${q(s.skin)}, ${q(s.rings)})`).join(',')};
create temp table so (ko text, good int[], gerr int, bad int[], berr int) on commit drop; insert into so values ${solo.map((x) => `(${q(x.s.ko)}, ${arr(x.good.c)}, ${x.good.err}, ${arr(x.bad.c)}, ${x.bad.err})`).join(',')};
do $$ declare j jsonb; f jsonb; g jsonb; o so; total int; begin
  perform pg_temp.be(null); begin perform public.half_solo_start(); raise exception 'FAIL: guest'; exception when others then perform pg_temp.ok(sqlerrm = 'sign_in', 'solo: a guest cannot start'); end;
  perform pg_temp.be(9); j := public.half_solo_start(); select * into o from so where ko = j -> 'next' ->> 'ko';
  perform pg_temp.ok(o.ko is not null and (j ->> 'total')::int = ${days.flat().length + 4} and (j ->> 'cleared')::int = 0, 'solo: starts, and the shapes of today and tomorrow are held back');
  perform pg_temp.ok(public.half_solo_start() -> 'next' = j -> 'next', 'solo: coming back is the same shape');
  begin perform public.half_solo_cut(2, o.good, 'line'); raise exception 'FAIL: skipped'; exception when others then perform pg_temp.ok(sqlerrm = 'order', 'solo: no skipping'); end;
  perform pg_temp.ok(public.half_solo_cut(1, '{0,100,10000,100}', 'line') ->> 'why' = 'miss', 'solo: a line beside the shape costs nothing');
  f := public.half_solo_cut(1, o.bad, 'line'); perform pg_temp.ok((f ->> 'err')::int = o.berr and not (f ->> 'cleared_now')::boolean and (f ->> 'cleared')::int = 0 and f -> 'next' ->> 'ko' <> o.ko, 'solo: too far off is no clear, and another shape comes');
  g := public.half_solo_cut(1, o.good, 'line'); perform pg_temp.ok(g ->> 'err' = f ->> 'err' and (g ->> 'cuts')::int = 1 and g -> 'next' = f -> 'next', 'solo: sent twice, the same answer');
  total := o.berr;
  for k in 2 .. 5 loop
    select * into o from so where ko = g -> 'next' ->> 'ko'; g := public.half_solo_cut(k, o.good, 'swipe'); total := total + o.gerr;
    if (g ->> 'err')::int <> o.gerr or (g ->> 'cleared')::int <> k - 1 then raise exception 'FAIL: solo cut % %', k, g; end if;
  end loop;
  perform pg_temp.ok(g -> 'next' = 'null' and (g ->> 'cleared')::int = 4 and (g ->> 'acc')::int = round((50000 - total / 5.0) / 5), 'solo: the missed shape came again; all four cleared, the accuracy counts all five cuts');
  begin perform public.half_solo_cut(6, o.good, 'swipe'); raise exception 'FAIL: over'; exception when others then perform pg_temp.ok(sqlerrm = 'order', 'solo: nothing left to cut'); end;
  perform pg_temp.be(8); g := public.half_solo_start(); for k in 1 .. 4 loop select * into o from so where ko = g -> 'next' ->> 'ko'; g := public.half_solo_cut(k, o.good, 'swipe'); end loop;
  perform pg_temp.be(5); g := public.half_solo_start(); select * into o from so where ko = g -> 'next' ->> 'ko'; g := public.half_solo_cut(1, o.good, 'swipe');
  j := public.half_solo_board();
  perform pg_temp.ok((select array_agg((x ->> 'cleared') order by n) from jsonb_array_elements(j -> 'ranking') with ordinality e(x, n)) = array['4', '4', '1'] and (j -> 'ranking' -> 2 ->> 'me')::boolean and (j -> 'me' ->> 'rank')::int = 3
    and (select rnk from public.half_solo_rows() where user_id = pg_temp.kid(8)) = 1, 'solo ranking: more shapes first, then the better accuracy');
  perform pg_temp.be(null); perform pg_temp.ok(jsonb_array_length(public.half_solo_board() -> 'ranking') = 3 and position('rings' in public.half_solo_board()::text) = 0, 'solo ranking: open to guests, without a shape');
  perform public.half_solo_void(pg_temp.kid(8)); perform pg_temp.ok(jsonb_array_length(public.half_solo_board() -> 'ranking') = 2 and (select count(*) from public.half_solo_watch()) = 3, 'solo: a voided member leaves the ranking');
  insert into public.half_config values ('solo_off', '1'); perform pg_temp.be(5);
  begin perform public.half_solo_cut(2, o.good, 'swipe'); raise exception 'FAIL: off'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'solo: the switch closes it'); end;
  delete from public.half_config where key = 'solo_off';
  -- where I stand: kid 9 (4 shapes, 5 cuts) is first now that 8 is voided, 5 has one shape
  perform pg_temp.be(9); j := public.half_solo_start();
  perform pg_temp.ok((j ->> 'rank')::int = 1 and j -> 'ahead' = 'null' and j -> 'behind' ->> 'name' = 'kid5' and (j -> 'behind' ->> 'cleared')::int = 1, 'standing: the first one sees who is behind');
  perform pg_temp.be(5); j := public.half_solo_start();
  perform pg_temp.ok((j ->> 'rank')::int = 2 and j -> 'ahead' ->> 'name' = 'kid9' and (j -> 'ahead' ->> 'cleared')::int = 4 and j -> 'behind' = 'null' and (j -> 'ahead') ? 'stone' and not ((j -> 'ahead') ? 'user_id'), 'standing: the second one sees who is ahead');
  perform pg_temp.be(10); j := public.half_solo_start(); select * into o from so where ko = j -> 'next' ->> 'ko';
  perform pg_temp.ok(j -> 'rank' = 'null' and j -> 'ahead' ->> 'name' = 'kid5', 'standing: nothing cleared yet, the first to catch is the last of the ranking');
  g := public.half_solo_cut(1, o.bad, 'swipe'); perform pg_temp.ok(g -> 'rank' = 'null' and g -> 'ahead' ->> 'name' = 'kid5', 'standing: a miss gives no rank');
  select * into o from so where ko = g -> 'next' ->> 'ko'; g := public.half_solo_cut(2, o.good, 'swipe');
  perform pg_temp.ok((g ->> 'rank')::int = 3 and g -> 'ahead' ->> 'name' = 'kid5' and (g -> 'ahead' ->> 'cleared')::int = (g ->> 'cleared')::int and (g -> 'ahead' ->> 'acc')::int > (g ->> 'acc')::int, 'standing: the same shapes, less accurate: one below');
  select * into o from so where ko = g -> 'next' ->> 'ko'; g := public.half_solo_cut(3, o.good, 'swipe');
  perform pg_temp.ok((g ->> 'rank')::int = 2 and g -> 'ahead' ->> 'name' = 'kid9', 'standing: one more shape, past kid5 and on to the next one, in the same answer');
  perform pg_temp.ok((public.half_solo_cut(3, o.good, 'swipe') ->> 'rank')::int = 2, 'standing: sent twice, the same place');
  update public.profiles set show_in_hall = false where id = pg_temp.kid(9); j := public.half_solo_start();
  perform pg_temp.ok((j ->> 'rank')::int = 1 and j -> 'ahead' = 'null' and j -> 'behind' ->> 'name' = 'kid5', 'standing: a member hidden from the hall is nobody''s rival');
  perform pg_temp.be(9); j := public.half_solo_start(); perform pg_temp.ok(j -> 'rank' = 'null' and (j ->> 'cleared')::int = 4, 'standing: and has no rank');
  update public.profiles set show_in_hall = true where id = pg_temp.kid(9);
  perform pg_temp.be(8); j := public.half_solo_start(); perform pg_temp.ok(j -> 'rank' = 'null' and j -> 'ahead' = 'null' and j -> 'behind' = 'null', 'standing: a voided member sees nobody');
  -- every place, against the ranking
  update public.half_solo set cleared = 3, sum_err = 9000, cuts = 4 where user_id in (pg_temp.kid(5), pg_temp.kid(10));
  perform pg_temp.ok((select bool_and((public.half_solo_standing(s) ->> 'rank')::int = r.rnk) and count(*) = 3 from public.half_solo_rows() r join public.half_solo s using (user_id)), 'standing: the same place as in the ranking for everybody, ties too');
  if to_regclass('auth.users') is not null then delete from public.half_solo where user_id = pg_temp.kid(9); perform pg_temp.ok(not exists (select 1 from public.half_solo_cuts where user_id = pg_temp.kid(9)), 'solo: a member who leaves takes the cuts along'); end if;
end $$;`);

// ── HELL: tries, the turn, the best of each shape, the icon; and the news of new shapes ──
const fierce = by[3].slice(4, 8);
say(`insert into public.half_hell_shapes (id, ko, en, skin, rings, art) values ${fierce.map((s, i) => `(${i + 1}, ${q(s.ko)}, ${q(s.en)}, ${q(s.skin)}, ${q(s.rings)}, ${q('#aabbcc ' + s.rings.split('|')[0] + ';@5000 2000 700')})`).join(',')};
create function pg_temp.level_line(rings text, want int) returns int[] language plpgsql as $$ declare lo int := 0; hi int := 10000; mid int; up int; begin
  up := case when public.half_split(rings, -5000, 3000, 15000, 3000) < public.half_split(rings, -5000, 7000, 15000, 7000) then 1 else -1 end;
  while hi - lo > 1 loop mid := (lo + hi) / 2; if (public.half_split(rings, -5000, mid, 15000, mid) - want) * up < 0 then lo := mid; else hi := mid; end if; end loop;
  return case when abs(public.half_split(rings, -5000, lo, 15000, lo) - want) < abs(public.half_split(rings, -5000, hi, 15000, hi) - want) then array[-5000, lo, 15000, lo] else array[-5000, hi, 15000, hi] end; end $$;
do $$ declare j jsonb; k jsonb; f jsonb; g jsonb; c int[]; t1 text; n int; begin
  perform pg_temp.at('2027-02-03 12:00+09'); perform pg_temp.be(null); j := public.half_hell();
  perform pg_temp.ok((j ->> 'open')::boolean and (j ->> 'shapes')::int = 4 and j -> 'left' = 'null' and jsonb_array_length(public.half_hell_list()) = 4, 'hell: a guest sees the shapes and no tries');
  begin perform public.half_hell_take(1); raise exception 'FAIL: guest'; exception when others then perform pg_temp.ok(sqlerrm = 'sign_in', 'hell: a guest cannot take one'); end;
  perform pg_temp.be(11); j := public.half_hell(); perform pg_temp.ok((j ->> 'left')::int = 3 and j -> 'mine' = '[]', 'hell: three tries a day');
  j := public.half_hell_take(1); t1 := j ->> 'try';
  perform pg_temp.ok((j ->> 'left')::int = 2 and j #>> '{mine,0,today}' = 'open' and j #> '{mine,0,best}' = 'null' and j #>> '{shape,art}' like '#aabbcc %;@%', 'hell: opening a shape spends the try');
  k := public.half_hell_take(1); perform pg_temp.ok(k -> 'shape' = j -> 'shape' and k ->> 'try' = t1 and (k ->> 'left')::int = 2, 'hell: again before the cut: the same try, the same angle');
  perform pg_temp.ok(public.half_hell_cut(t1::uuid, '{0,1,10000,1}', 'line') ->> 'why' = 'miss', 'hell: a line beside the shape costs nothing');
  begin perform public.half_hell_cut(t1::uuid, '{5000,5000,5001,5001}', 'line'); raise exception 'FAIL: short'; exception when others then perform pg_temp.ok(sqlerrm = 'cut', 'hell: two points together are no cut'); end;
  perform pg_temp.be(12); begin perform public.half_hell_cut(t1::uuid, '{0,5000,10000,5000}', 'line'); raise exception 'FAIL: other'; exception when others then perform pg_temp.ok(sqlerrm = 'not_found', 'hell: not somebody else''s try'); end;
  perform pg_temp.be(11); perform pg_temp.pass(4000); c := pg_temp.level_line(j #>> '{shape,rings}', 43000); n := public.half_split(j #>> '{shape,rings}', c[1], c[2], c[3], c[4]);
  f := public.half_hell_cut(t1::uuid, c, 'line'); perform pg_temp.ok((f ->> 'share')::int = n and (f ->> 'err')::int = abs(n - 50000) and not (f ->> 'exact')::boolean and f -> 'was' = 'null' and f -> 'badges' = '[]' and f #>> '{mine,0,today}' = 'cut' and (f #>> '{mine,0,best}')::int = (f ->> 'err')::int, 'hell: measured on the turned shape, kept as the best');
  g := public.half_hell_cut(t1::uuid, '{0,5000,10000,5000}', 'line'); perform pg_temp.ok(g ->> 'share' = f ->> 'share', 'hell: sent twice, the same answer');
  begin perform public.half_hell_take(1); raise exception 'FAIL: twice'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'hell: one try a shape a day'); end;
  j := public.half_hell_take(2); perform pg_temp.pass(100); f := public.half_hell_cut((j ->> 'try')::uuid, pg_temp.level_line(j #>> '{shape,rings}', 50000), 'line');
  perform pg_temp.ok((f ->> 'exact')::boolean and f -> 'badges' = '[]' and not exists (select 1 from public.profile_icons where user_id = pg_temp.kid(11) and icon = 'hf-radiant'), 'hell: exact, but faster than a hand: no icon');
  j := public.half_hell_take(3); perform pg_temp.pass(5000); f := public.half_hell_cut((j ->> 'try')::uuid, pg_temp.level_line(j #>> '{shape,rings}', 50000), 'swipe');
  perform pg_temp.ok((f ->> 'exact')::boolean and f -> 'badges' = '["hf-radiant"]' and (f ->> 'left')::int = 0 and exists (select 1 from public.profile_icons where user_id = pg_temp.kid(11) and icon = 'hf-radiant'), 'hell: exactly half gives the icon');
  begin perform public.half_hell_take(4); raise exception 'FAIL: fourth'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'hell: no fourth try'); end;
  perform pg_temp.at('2027-02-04 00:00:01+09'); j := public.half_hell(); perform pg_temp.ok((j ->> 'left')::int = 3 and j #> '{mine,0,today}' = 'null' and jsonb_array_length(j -> 'mine') = 3, 'hell: midnight gives the tries back, the best stay');
  j := public.half_hell_take(1); perform pg_temp.pass(5000); f := public.half_hell_cut((j ->> 'try')::uuid, pg_temp.level_line(j #>> '{shape,rings}', 47000), 'line');
  perform pg_temp.ok((f ->> 'was')::int > (f ->> 'err')::int and (f #>> '{mine,0,best}')::int = (f ->> 'err')::int and (f #>> '{mine,0,n}')::int = 2, 'hell: a better cut the next day');
  j := public.half_hell_take(2); perform pg_temp.at('2027-02-05 00:01+09');
  begin perform public.half_hell_cut((j ->> 'try')::uuid, '{0,5000,10000,5000}', 'line'); raise exception 'FAIL: late'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'hell: a try left open for a day is over'); end;
  perform public.half_solo_void(pg_temp.kid(12)); perform pg_temp.be(12); j := public.half_hell_take(1); perform public.half_solo_void(pg_temp.kid(12)); perform pg_temp.pass(5000);
  f := public.half_hell_cut((j ->> 'try')::uuid, pg_temp.level_line(j #>> '{shape,rings}', 50000), 'line'); perform pg_temp.ok((f ->> 'exact')::boolean and f -> 'badges' = '[]', 'hell: a voided member gets no icon');
  perform pg_temp.ok((select (w.cuts, w.exact, w.lines) = (4, 2, 3) from public.half_hell_watch(1000) w where w.user_id = pg_temp.kid(11)), 'hell: the watch list counts them');
  perform pg_temp.ok((select count(*) from public.half_solo_rows() r where r.user_id = pg_temp.kid(11)) = 0 and (select (s.cleared, s.cuts, s.sum_err) = (0, 0, 0) from public.half_solo s where s.user_id = pg_temp.kid(11)), 'hell: nothing of it in the solo count or ranking');
  insert into public.half_config values ('hell_tries', '1') on conflict (key) do update set value = excluded.value; perform pg_temp.be(13); perform public.half_hell_take(1);
  begin perform public.half_hell_take(2); raise exception 'FAIL: max'; exception when others then perform pg_temp.ok(sqlerrm = 'closed', 'hell: the number of tries is a setting'); end;
  insert into public.half_config values ('hell_off', '1'); perform pg_temp.ok(not (public.half_hell() ->> 'open')::boolean and public.half_hell_list() = '[]', 'hell: the switch closes it');
  begin perform public.half_hell_take(3); raise exception 'FAIL: off'; exception when others then perform pg_temp.ok(sqlerrm = 'not_ready', 'hell: and nobody can take one'); end;
  delete from public.half_config where key in ('hell_off', 'hell_tries');
  -- the news: from 100 clears on, once, until its day is over
  insert into public.half_solo (user_id, cleared, cuts) values (pg_temp.kid(14), 99, 120), (pg_temp.kid(15), 100, 130) on conflict (user_id) do update set cleared = excluded.cleared;
  select id into n from public.half_shapes order by id desc offset 3 limit 1;
  perform pg_temp.be(15); perform pg_temp.ok(public.half_news() is null, 'news: nothing without its settings');
  insert into public.half_config values ('news_after', n::text), ('news_until', '20270210'), ('news_show', (select string_agg(id::text, ' ') from public.half_shapes where id > n)); j := public.half_news();
  perform pg_temp.ok((j ->> 'n')::int = 3 and (j ->> 'hell')::int = 4 and jsonb_array_length(j -> 'shapes') = 3 and (j #> '{shapes,0}') ? 'art', 'news: the real number of new shapes, and a few of them');
  perform pg_temp.be(14); perform pg_temp.ok(public.half_news() is null, 'news: not at 99 clears'); update public.half_solo set cleared = 100 where user_id = pg_temp.kid(14); perform pg_temp.ok(public.half_news() is not null, 'news: at 100 it comes');
  perform public.half_news_read(); perform pg_temp.ok(public.half_news() is null, 'news: read once, on any device'); perform pg_temp.be(null); perform pg_temp.ok(public.half_news() is null, 'news: not for guests');
  perform pg_temp.be(15); perform pg_temp.at('2027-02-10 23:59+09'); perform pg_temp.ok(public.half_news() is not null, 'news: on its last day'); perform pg_temp.at('2027-02-11 00:01+09'); perform pg_temp.ok(public.half_news() is null, 'news: over after it');
  delete from public.half_solo where user_id = pg_temp.kid(11); perform pg_temp.ok(not exists (select 1 from public.half_hell_tries where user_id = pg_temp.kid(11)), 'hell: a member who leaves takes the tries along');
end $$;`);

// ── who may call what ──
say(`select pg_temp.ok((select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'half\\_%' and has_function_privilege('anon', p.oid, 'execute')) = 6
  and (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'half\\_%' and has_function_privilege('authenticated', p.oid, 'execute')) = 15, 'guests may call 6 functions, members 15');
select pg_temp.ok(not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'half\\_%' and c.relkind = 'r' and (not c.relrowsecurity or has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))), 'no table is readable');`);

// ── the private list, when given: it loads, and its days are whole ──
const priv = process.argv.slice(2).filter((a) => a.endsWith('.sql'));
if (priv.length) {
  say(`delete from public.half_solo; delete from public.half_hell_shapes; delete from public.half_cuts; delete from public.half_runs; delete from public.half_days; delete from public.half_shapes; delete from public.half_config;`);
  for (const f of priv) say(readFileSync(f, 'utf8').replace(/^begin;$/m, '').replace(/^commit;$/m, ''));
  say(`select pg_temp.ok((select count(*) from (select d.seq from public.half_days d join public.half_shapes s on s.id = d.shape_id group by d.seq having count(*) = 10 and array_agg(s.level order by d.idx) = '{0,0,1,1,1,2,2,2,3,3}'::smallint[]) x) = (select max(seq) + 1 from public.half_days), 'the private list: every day has its ten shapes, easy first');
select pg_temp.ok((select count(*) = count(distinct shape_id) from public.half_days), 'the private list: no shape on two days');
select pg_temp.ok((select bool_and(public.half_split(rings, -20000, 5000, 20000, 5000) is not null) from public.half_shapes), 'the private list: every shape can be measured');`);
}
say('rollback;');
console.log(out.join('\n'));
