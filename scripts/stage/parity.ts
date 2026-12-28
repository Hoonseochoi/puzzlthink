// 게임이 낸 점수와 서버가 다시 낸 점수(stage_judge)가 같은지, 꾸며낸 판으로 맞춰 봐요. 시험용 DB에서만 돌려요:
//   npx tsx scripts/stage/charts.ts | <시험용 DB>; npx tsx scripts/stage/parity.ts [곡마다 몇 판] | <시험용 DB>
// 일찍 떼기, 다시 올라타기, 손 바꿔 옮기기, 안 민 튕김돌, 빈 줄 치기, 일시정지, 끊긴 화면까지 섞어요. 다른 판만 찍혀요.
import { Run } from '../../src/components/puzzleStage/stageEngine';
import { chartData } from '../../src/lib/stage/rank';
import { DIFFS, SONGS, barSeconds, notesOf, type Diff, type Song } from '../../src/lib/stage/songs';

let seed = Number(process.argv[3] ?? 7);
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return ((seed >>> 8) % 1e6) / 1e6; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

export function play(song: Song, diff: Diff, sd: number, sloppy: number, stops: number) {
  const notes = notesOf(song, diff), run = new Run(notes, barSeconds(song), () => {}), ev: { t: number; f: () => void }[] = [];
  const at = (t: number, f: (t: number) => void) => ev.push({ t, f: () => f(t) });
  let finger = 0;
  for (const n of notes) {
    if (rnd() < sloppy * 0.5) continue;
    const id = finger++, key = rnd() < 0.3, k = key ? -1 - id : id, t = n.t + (gauss() * sd) / 1000;
    at(t, (x) => run.down(n.lane, x, k));
    if (n.kind === 'flick' && rnd() > sloppy) at(t + 0.02 + rnd() * 0.1, (x) => run.move(k, n.lane + n.dir!, 0.5 * n.dir!, x));
    if (!n.end) { at(t + 0.04 + rnd() * 0.05, (x) => run.up(k, x)); continue; }
    const len = n.end - n.t, bad = rnd() < sloppy * 2;
    if (n.toLane !== undefined && rnd() > sloppy) {
      const mid = t + len * (0.4 + rnd() * 0.75);
      if (rnd() < 0.5) at(mid, (x) => run.move(k, n.toLane!, 0.9, x));
      else { const other = 1000 + id, next = mid + rnd() * 0.2; at(mid, (x) => run.up(k, x)); at(next, (x) => run.down(n.toLane!, x, other)); at(Math.max(next + 0.04, n.end + 0.05 + rnd() * 0.1), (x) => run.up(other, x)); continue; }
    }
    if (bad) { const off = t + len * rnd() * 0.8; at(off, (x) => run.up(k, x)); if (rnd() < 0.6) { const other = 2000 + id; at(off + 0.1, (x) => run.down(n.lane, x, other)); at(Math.max(off + 0.14, n.end - 0.05 + rnd() * 0.2), (x) => run.up(other, x)); } }
    else at(n.end - 0.12 + rnd() * 0.25, (x) => run.up(k, x));
  }
  for (let i = 0; i < sloppy * 60; i += 1) { const id = 5000 + i, t = rnd() * song.until, lane = Math.floor(rnd() * 4); at(t, (x) => run.down(lane, x, id)); at(t + 0.06, (x) => run.up(id, x)); }
  for (let i = 0; i < stops; i += 1) { const t = song.until * (0.2 + 0.6 * rnd()); at(t, (x) => run.forgive(x)); }
  ev.sort((a, b) => a.t - b.t);
  let i = 0;
  for (let t = 0; t <= song.until; t += rnd() < 0.001 ? 0.3 : 0.0157 + rnd() * 0.002) { while (i < ev.length && ev[i].t <= t) ev[i++].f(); run.update(t); }
  return run;
}

if (process.argv[1]?.endsWith('parity.ts')) {
  const rounds = Number(process.argv[2] ?? 6), kinds = [[9, 0, 0], [22, 0.02, 0], [35, 0.08, 1], [60, 0.2, 3]];
  console.log(`create temp table p(song text, diff text, no int, total int, want int[], hits int[], keys jsonb, pauses int[]);`);
  for (const song of SONGS) for (const diff of DIFFS) for (let r = 0; r < rounds; r += 1) {
    const [sd, sloppy, stops] = kinds[r % kinds.length], run = play(song, diff, sd, sloppy, stops), o = run.outcome(), y = o.tally, c = chartData(song, diff);
    console.log(`insert into p values ('${song.id}','${diff}',${r},${run.total - run.judged},'{${[o.score, y.perfect, y.great, y.good, y.miss, o.maxCombo, o.fevers, Math.floor(o.acc * 10000 + 1e-6)].join(',')}}','{${run.proof.hits.join(',')}}','${JSON.stringify(run.proof.keys)}','{${run.proof.pauses.join(',')}}'); -- ${c.ver}`);
  }
  console.log(`select count(*) as runs, count(*) filter (where v.why is null) as adds_up, count(*) filter (where array[v.score,v.perfect,v.great,v.good,v.miss,v.combo,v.fevers] = p.want[1:7]) as same, sum(p.total) as unjudged, min(p.want[8])/100.0 as acc_low, max(p.want[8])/100.0 as acc_high
  from p join stage_charts c on c.song=p.song and c.diff=p.diff and c.live, lateral stage_judge(c,p.hits,p.keys,p.pauses) v;
  select p.song,p.diff,p.no,v.why,p.want,array[v.score,v.perfect,v.great,v.good,v.miss,v.combo,v.fevers] as got from p join stage_charts c on c.song=p.song and c.diff=p.diff and c.live, lateral stage_judge(c,p.hits,p.keys,p.pauses) v
  where v.why is not null or array[v.score,v.perfect,v.great,v.good,v.miss,v.combo,v.fevers] is distinct from p.want[1:7] limit 12;`);
}
