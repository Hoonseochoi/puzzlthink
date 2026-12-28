// 퍼즐스테이지 무대의 속. 화면도 소리도 모르고 「몇 초에 몇 번 줄을 쳤다」만 받아 판정·점수·콤보·피버를 굴려요.
// 시각은 모두 곡 시각(초)이고, 기기 지연은 부르는 쪽에서 이미 뺀 값이에요.
// 이음돌은 머리와 꼬리를 따로 봐요: 머리는 치는 순간, 꼬리는 끝까지 누르고 있으면 PERFECT.
// 머리를 놓쳤거나 중간에 뗐어도 끝나기 전에 다시 누르면 탈 수 있고, 그 꼬리는 GOOD이에요 (오너 12/28). 끝내 안 누르면 MISS.
// 지금은 돌과 이음돌만 쳐요. 튕김돌·흐름돌은 채보 형식(chart.ts)에만 있어요.
import type { Note } from '@/lib/stage/chart';
import { FEVER_BARS, FEVER_COMBO, MISS_MS, WINDOW, accuracyOf, emptyTally, gradeOf, judgeOf, scoreOf, type Judge, type Outcome, type Tally } from '@/lib/stage/play';

const MISS = MISS_MS / 1000;
/** 이음돌은 끝나기 이만큼 전부터 떼어도 돼요 (초). */
const TAIL_EARLY = MISS;

export type Live = { note: Note; head: Judge | null; tail: Judge | null; /** 누르고 있는 손가락 */ finger: number | null; /** 머리를 친 때 (ms, 빠르면 음수) */ dt: number; /** 중간부터 탔거나 한 번 뗐어요: 꼬리는 GOOD */ late: boolean };
export type Hit = { lane: number; judge: Judge; /** ms, 빠르면 음수 */ dt: number; tail: boolean };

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

  constructor(notes: readonly Note[], private readonly barSec: number, private readonly onHit: (h: Hit) => void) {
    this.live = notes.map((note) => ({ note, head: null, tail: null, finger: null, dt: 0, late: false }));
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
    this.presses.push({ lane, t });
    let best: Live | null = null, near = MISS + 1e-6;
    for (let k = this.from[lane]; k < this.lanes[lane].length; k += 1) {
      const l = this.lanes[lane][k], d = Math.abs(t - l.note.t);
      if (l.note.t > t + MISS) break;
      if (l.head === null && d < near) { best = l; near = d; }
    }
    if (!best) return this.ride(lane, t, finger);
    const dt = (t - best.note.t) * 1000, judge = judgeOf(dt);
    if (!judge) return false;
    best.head = judge; best.dt = dt;
    if (best.note.end) best.finger = finger;
    this.offs.push(dt);
    if (Math.abs(dt) > WINDOW.perfect) { if (dt < 0) this.fast += 1; else this.slow += 1; }
    this.count(judge, lane, dt, false, t);
    return true;
  }

  up(finger: number, t: number) {
    for (const l of this.live) if (l.finger === finger) {
      if (t >= (l.note.end ?? 0) - TAIL_EARLY) this.endHold(l, true, t);
      else { l.finger = null; l.late = true; }
    }
  }

  /** 지나가고 있는 이음돌에 중간부터 올라타요. */
  private ride(lane: number, t: number, finger: number): boolean {
    const l = this.lanes[lane].find((x) => x.note.end && x.head !== null && x.tail === null && x.finger === null && t < x.note.end - TAIL_EARLY);
    if (!l) return false;
    l.finger = finger; l.late = true;
    return true;
  }

  /** 멈췄을 때: 누르고 있던 이음돌은 봐줘요. */
  forgive(t: number) { for (const l of this.live) if (l.finger !== null) this.endHold(l, true, t); }

  /** 시간이 흘렀어요: 지나간 노트는 놓침, 다 누른 이음돌은 마무리. */
  update(t: number) {
    for (let lane = 0; lane < 4; lane += 1) {
      const list = this.lanes[lane];
      for (let k = this.from[lane]; k < list.length && list[k].note.t < t; k += 1) {
        const l = list[k];
        if (l.head === null && t > l.note.t + MISS) {
          l.head = 'miss'; l.late = true; this.count('miss', lane, 0, false, t);
        }
        if (l.note.end && l.head !== null && l.tail === null && t >= l.note.end) this.endHold(l, l.finger !== null, t);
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

  /** 노트마다 몇 ms 어긋났는지 차례로: x 는 놓침. 이음돌은 끝까지 누르면 _, 중간부터 타면 ~, 끝을 놓치면 ! 를 붙여요. */
  log(): string { return this.live.map((l) => `${l.head === 'miss' || l.head === null ? 'x' : Math.round(l.dt)}${!l.note.end ? '' : l.tail === 'perfect' ? '_' : l.tail === 'good' ? '~' : '!'}`).join(','); }

  private finished(l: Live) { return l.head !== null && (!l.note.end || l.tail !== null); }

  private endHold(l: Live, kept: boolean, t: number) {
    l.finger = null;
    if (l.tail !== null) return;
    l.tail = !kept ? 'miss' : l.late ? 'good' : 'perfect';
    this.count(l.tail, l.note.lane, 0, true, t);
  }

  private count(judge: Judge, lane: number, dt: number, tail: boolean, t: number) {
    this.tally[judge] += 1;
    if (judge === 'miss') { this.combo = 0; this.feverUntil = -Infinity; } else {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (this.combo % FEVER_COMBO === 0 && !this.fever(t)) { this.feverUntil = t + FEVER_BARS * this.barSec; this.fevers += 1; }
      this.score += scoreOf(judge, this.combo, this.fever(t));
    }
    this.onHit({ lane, judge, dt, tail });
  }
}
