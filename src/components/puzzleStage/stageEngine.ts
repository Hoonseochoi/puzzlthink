// 퍼즐스테이지 무대의 속. 화면도 소리도 모르고 「몇 초에 몇 번 줄을 쳤다」만 받아 판정·점수·콤보·피버를 굴려요.
// 시각은 모두 곡 시각(초)이고, 기기 지연은 부르는 쪽에서 이미 뺀 값이에요.
// 이음돌은 머리와 꼬리를 따로 봐요: 머리는 치는 순간, 꼬리는 끝까지 누르고 있으면 PERFECT.
// 머리를 놓쳤거나 중간에 뗐어도 끝나기 전에 다시 누르면 탈 수 있고, 그 꼬리는 GOOD이에요 (오너 12/28). 끝내 안 누르면 MISS.
// 튕김돌은 제때 누르고 화살표 쪽으로 밀어요. 판정은 누른 때로 하고, 안 밀면 GOOD까지만이에요. 키보드는 누르기만 하면 돼요.
// 흐름돌은 이음돌처럼 누른 채 끝나는 줄까지 옮겨 가요. 끝날 때 그 줄에 있으면 PERFECT, 못 옮기고 누르고만 있었으면 GOOD.
// 손가락을 밀지 않고 다른 손가락(키)으로 끝나는 줄을 이어 눌러도 옮겨 간 걸로 봐요.
import type { Note } from '@/lib/stage/chart';
import { JUDGES, cs, type Proof } from '@/lib/stage/rank';
import { FEVER_BARS, FEVER_COMBO, MISS_MS, WINDOW, accuracyOf, emptyTally, gradeOf, judgeOf, scoreOf, type Judge, type Outcome, type Tally } from '@/lib/stage/play';

const MISS = MISS_MS / 1000;
/** 이음돌은 끝나기 이만큼 전부터 떼어도 돼요 (초). */
const TAIL_EARLY = MISS;
/** 튕김돌: 누르고 나서 이 안에 (초), 줄 폭의 이만큼 밀어야 해요. */
const SWEEP_S = 0.28, SWEEP_BY = 0.28;
/** 흐름돌: 끝나고 이만큼까지는 늦게 넘어와도 봐줘요 (초). 앞의 것까지는 PERFECT, 그다음은 GREAT. */
const CROSS_OK = 0.06, CROSS_LATE = 0.13;
/** 흐름돌: 손을 바꾸느라 이만큼 떨어진 건 뗀 걸로 안 봐요 (초). */
const SWAP_S = 0.16;

export type Live = { note: Note; head: Judge | null; tail: Judge | null; /** 누르고 있는 손가락 */ finger: number | null; /** 머리를 친 때 (ms, 빠르면 음수) */ dt: number; /** 중간부터 탔거나 한 번 뗐어요: 꼬리는 GOOD */ late: boolean; /** 마지막으로 뗀 때와, 그때까지 late 였는지 */ off: number; was: boolean };
export type Hit = { lane: number; judge: Judge; /** ms, 빠르면 음수 */ dt: number; tail: boolean; /** 튕김돌을 밀어 맞혔을 때 */ dir?: -1 | 1 };

export class Run {
  readonly live: Live[];
  readonly total: number;
  score = 0; combo = 0; maxCombo = 0; fevers = 0;
  tally: Tally = emptyTally();
  feverUntil = -Infinity;
  private readonly lanes: Live[][] = [[], [], [], []];
  private readonly from = [0, 0, 0, 0];
  private readonly offs: number[] = [];
  private readonly presses: { lane: number; t: number }[] = [];
  private fast = 0; private slow = 0;
  /** 서버가 다시 채점할 기록 (lib/stage/rank) */
  readonly proof: Proof = { hits: [], keys: [], pauses: [] };
  /** 손가락마다 지금 누른 것의 기록 */
  private readonly held = new Map<number, number[]>();
  /** 손가락마다 지금 있는 줄 */
  private readonly where = new Map<number, number>();
  /** 눌렀지만 아직 밀지 않은 튕김돌 */
  private readonly swipes: { l: Live; judge: Judge; by: number }[] = [];

  constructor(notes: readonly Note[], private readonly barSec: number, private readonly onHit: (h: Hit) => void) {
    this.live = notes.map((note) => ({ note, head: null, tail: null, finger: null, dt: 0, late: false, off: -9, was: false }));
    for (const l of this.live) this.lanes[l.note.lane].push(l);
    this.total = notes.reduce((n, x) => n + (x.end ? 2 : 1), 0);
  }

  get judged() { const t = this.tally; return t.perfect + t.great + t.good + t.miss; }
  get over() { return this.judged >= this.total; }
  get acc() { return accuracyOf(this.tally); }
  fever(t: number) { return t < this.feverUntil; }

  /** `lane`을 쳤어요. 맞은 노트가 있거나 지나가던 이음돌에 올라타면 true. */
  down(lane: number, t: number, finger: number): boolean {
    this.update(t);
    this.presses.push({ lane, t }); this.where.set(finger, lane);
    const key = [cs(t), -1, lane]; this.proof.keys.push(key); this.held.set(finger, key);
    let best: Live | null = null, near = MISS + 1e-6;
    for (let k = this.from[lane]; k < this.lanes[lane].length; k += 1) {
      const l = this.lanes[lane][k], d = Math.abs(t - l.note.t);
      if (l.note.t > t + MISS) break;
      if (l.head === null && l.finger === null && d < near) { best = l; near = d; }
    }
    if (!best) return this.ride(lane, t, finger);
    const dt = (t - best.note.t) * 1000, judge = judgeOf(dt);
    if (!judge) return false;
    best.head = judge; best.dt = dt;
    if (best.note.end) best.finger = finger;
    this.offs.push(dt);
    if (Math.abs(dt) > WINDOW.perfect) { if (dt < 0) this.fast += 1; else this.slow += 1; }
    if (best.note.kind === 'flick' && finger >= 0) { best.finger = finger; this.swipes.push({ l: best, judge, by: t + SWEEP_S }); return true; }
    this.count(best, judge, lane, dt, false, t, best.note.dir);
    return true;
  }

  up(finger: number, t: number) {
    this.sweep((s) => s.l.finger === finger, false, t);
    for (const l of this.live) if (l.finger === finger) {
      if (t >= (l.note.end ?? 0) - TAIL_EARLY && this.across(l)) this.endHold(l, 'perfect', t);
      else { l.finger = null; l.off = t; l.was = l.late; l.late = true; }
    }
    this.where.delete(finger);
    const key = this.held.get(finger); if (key) { key[1] = cs(t); this.held.delete(finger); }
  }

  /** 손가락이 움직였어요. `dx`는 누른 곳에서 줄 폭의 몇 배만큼 옆으로 갔는지. */
  move(finger: number, lane: number, dx: number, t: number) {
    if (!this.where.has(finger)) return;
    if (this.where.get(finger) !== lane) this.held.get(finger)?.push(cs(t), lane);
    this.where.set(finger, lane);
    this.sweep((s) => s.l.finger === finger && dx * (s.l.note.dir ?? 1) >= SWEEP_BY, true, t);
  }

  /** 기다리던 튕김돌을 마무리해요. */
  private sweep(which: (s: { l: Live; by: number }) => boolean, done: boolean, t: number) {
    for (let i = this.swipes.length - 1; i >= 0; i -= 1) {
      const s = this.swipes[i];
      if (!which(s)) continue;
      this.swipes.splice(i, 1); s.l.finger = null; s.l.late = !done; s.l.head = done ? s.judge : 'good';
      this.count(s.l, s.l.head, s.l.note.lane, s.l.dt, false, t, done ? s.l.note.dir : undefined);
    }
  }

  /** 이음돌이거나, 흐름돌의 끝나는 줄까지 옮겨 왔는지. */
  private across(l: Live) { return l.note.toLane === undefined || (l.finger !== null && this.where.get(l.finger) === l.note.toLane); }

  /** 지나가고 있는 이음돌에 중간부터 올라타요. */
  private ride(lane: number, t: number, finger: number): boolean {
    const s = this.live.find((x) => x.note.toLane === lane && x.head !== null && x.tail === null && x.note.t < t && t < x.note.end! + CROSS_LATE);
    if (s && (s.finger !== null || t - s.off <= SWAP_S)) { if (s.finger === null) s.late = s.was; s.finger = finger; return true; }
    const l = this.live.find((x) => x.note.end && (x.note.lane === lane || x.note.toLane === lane) && x.head !== null && x.tail === null && x.finger === null && t < x.note.end - TAIL_EARLY);
    if (!l) return false;
    l.finger = finger; l.late = true;
    return true;
  }

  /** 멈췄을 때: 누르고 있던 돌은 봐줘요. */
  forgive(t: number) { this.sweep(() => true, true, t); for (const l of this.live) if (l.finger !== null) this.endHold(l, 'perfect', t); this.where.clear(); this.held.clear(); this.proof.pauses.push(cs(t)); }

  /** 시간이 흘렀어요: 지나간 노트는 놓침, 다 누른 이음돌은 마무리. */
  update(t: number) {
    this.sweep((s) => t > s.by, false, t);
    for (let lane = 0; lane < 4; lane += 1) {
      const list = this.lanes[lane];
      for (let k = this.from[lane]; k < list.length && list[k].note.t < t; k += 1) {
        const l = list[k];
        if (l.head === null && l.finger === null && t > l.note.t + MISS) {
          l.head = 'miss'; l.late = true; this.count(l, 'miss', lane, 0, false, t);
        }
        if (!l.note.end || l.head === null || l.tail !== null || t < l.note.end) continue;
        const over = t - l.note.end, here = this.across(l);
        // 흐름돌을 끝에서 뗐으면 손을 바꾸는 중일 수 있으니 잠깐 기다려요. 안 넘어오면 끝까지 누른 만큼만 (GOOD)
        if (l.finger === null) { if (l.note.toLane === undefined || t - l.off > SWAP_S) this.endHold(l, l.note.toLane !== undefined && l.off >= l.note.end - TAIL_EARLY ? 'good' : 'miss', t); }
        else if (here) this.endHold(l, l.note.toLane === undefined || over <= CROSS_OK ? 'perfect' : 'great', t); // 그냥 이음돌은 화면이 끊겨도 PERFECT
        else if (over > CROSS_LATE) this.endHold(l, 'good', t);
      }
      while (this.from[lane] < list.length && this.finished(list[this.from[lane]])) this.from[lane] += 1;
    }
  }

  outcome(): Outcome {
    const { acc, tally } = this, sorted = [...this.offs].sort((a, b) => a - b);
    return {
      score: this.score, acc, grade: gradeOf(acc), tally: { ...tally }, maxCombo: this.maxCombo, notes: this.total,
      off: sorted.length ? sorted[sorted.length >> 1] : 0, avg: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0, fast: this.fast, slow: this.slow,
      full: tally.miss === 0, allPerfect: tally.perfect === this.total, fevers: this.fevers,
    };
  }

  /** 이 판을 통째로 얼마나 옮기면 노트와 가장 잘 맞는지 (ms, 늦게 쳤으면 양수). 알 수 없으면 null. `least`는 적어도 이만큼은 맞아야 믿는 수.
   *  블루투스 이어폰처럼 많이 늦으면 맞은 노트가 거의 없어서, 맞은 것만 보지 않고 친 것 전부를 노트에 대 봐요. */
  drift(least = 20): number | null {
    const near = (p: { lane: number; t: number }, shift: number) => {
      let d = Infinity;
      for (const l of this.lanes[p.lane]) { const v = p.t - shift - l.note.t; if (Math.abs(v) < Math.abs(d)) d = v; if (v < -1) break; }
      return d;
    };
    const fit = (shift: number) => this.presses.reduce((n, p) => n + (Math.abs(near(p, shift)) <= 0.04 ? 1 : 0), 0);
    let shift = 0, most = fit(0);
    // 멀리 옮길수록 더 뚜렷하게 나아져야 해요: 박이 고른 곳에서 옆 노트에 잘못 맞는 걸 막아요
    for (let ms = 10; ms <= 400; ms += 10) for (const s of [ms, -ms]) if (s >= -200) { const n = fit(s / 1000); if (n > most * (ms > 120 && Math.abs(shift) <= 0.12 ? 1.25 : 1)) { shift = s / 1000; most = n; } }
    if (most < least || most < this.presses.length * 0.45) return null;
    const rest = this.presses.map((p) => near(p, shift)).filter((d) => Math.abs(d) <= 0.07).sort((a, b) => a - b);
    return (shift + rest[rest.length >> 1]) * 1000;
  }

  /** 노트마다 몇 ms 어긋났는지 차례로: x 는 놓침. 이음돌은 끝까지 누르면 _, 다 못 옮겼거나 중간부터 타면 ~, 끝을 놓치면 ! 를 붙여요. 튕김돌을 안 밀었으면 ? */
  log(): string { return this.live.map((l) => `${l.head === 'miss' || l.head === null ? 'x' : Math.round(l.dt)}${!l.note.end ? (l.note.kind === 'flick' && l.late && l.head !== 'miss' ? '?' : '') : l.tail === 'perfect' ? '_' : l.tail === 'miss' || l.tail === null ? '!' : '~'}`).join(','); }

  private finished(l: Live) { return l.head !== null && (!l.note.end || l.tail !== null); }

  private endHold(l: Live, judge: Judge, t: number) {
    l.finger = null;
    if (l.tail !== null) return;
    l.tail = judge !== 'miss' && l.late ? 'good' : judge;
    this.count(l, l.tail, l.note.toLane ?? l.note.lane, 0, true, t);
  }

  private count(l: Live, judge: Judge, lane: number, dt: number, tail: boolean, t: number, dir?: -1 | 1) {
    this.tally[judge] += 1;
    this.proof.hits.push(l.note.i * 2 + (tail ? 1 : 0), JUDGES.indexOf(judge), cs(t), cs(dt / 1000));
    if (judge === 'miss') { this.combo = 0; this.feverUntil = -Infinity; } else {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (this.combo % FEVER_COMBO === 0 && !this.fever(t)) { this.feverUntil = t + FEVER_BARS * this.barSec; this.fevers += 1; }
      this.score += scoreOf(judge, this.combo, this.fever(t));
    }
    this.onHit({ lane, judge, dt, tail, dir });
  }
}
