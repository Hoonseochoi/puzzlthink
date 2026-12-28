// 퍼즐스테이지 무대의 속. 화면도 소리도 모르고 「몇 초에 몇 번 줄을 쳤다」만 받아 판정·점수·콤보·피버를 굴려요.
// 시각은 모두 곡 시각(초)이고, 기기 지연은 부르는 쪽에서 이미 뺀 값이에요.
// 이음돌은 머리와 꼬리를 따로 봐요: 머리는 치는 순간, 꼬리는 끝까지 누르고 있으면 PERFECT, 일찍 떼면 MISS.
// 지금은 돌과 이음돌만 쳐요. 튕김돌·흐름돌은 채보 형식(chart.ts)에만 있어요.
import type { Note } from '@/lib/stage/chart';
import { FEVER_BARS, FEVER_COMBO, MISS_MS, WINDOW, accuracyOf, emptyTally, gradeOf, judgeOf, scoreOf, type Judge, type Outcome, type Tally } from '@/lib/stage/play';

const MISS = MISS_MS / 1000;
/** 이음돌은 끝나기 이만큼 전부터 떼어도 돼요 (초). */
const TAIL_EARLY = MISS;

export type Live = { note: Note; head: Judge | null; tail: Judge | null; /** 누르고 있는 손가락 */ finger: number | null };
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
  private fast = 0; private slow = 0;

  constructor(notes: readonly Note[], private readonly barSec: number, private readonly onHit: (h: Hit) => void) {
    this.live = notes.map((note) => ({ note, head: null, tail: null, finger: null }));
    for (const l of this.live) this.lanes[l.note.lane].push(l);
    this.total = notes.reduce((n, x) => n + (x.end ? 2 : 1), 0);
  }

  get judged() { const t = this.tally; return t.perfect + t.great + t.good + t.miss; }
  get over() { return this.judged >= this.total; }
  get acc() { return accuracyOf(this.tally); }
  fever(t: number) { return t < this.feverUntil; }

  /** `lane`을 쳤어요. 맞은 노트가 있으면 true. */
  down(lane: number, t: number, finger: number): boolean {
    let best: Live | null = null, near = MISS + 1e-6;
    for (let k = this.from[lane]; k < this.lanes[lane].length; k += 1) {
      const l = this.lanes[lane][k], d = Math.abs(t - l.note.t);
      if (l.note.t > t + MISS) break;
      if (l.head === null && d < near) { best = l; near = d; }
    }
    if (!best) return false;
    const dt = (t - best.note.t) * 1000, judge = judgeOf(dt);
    if (!judge) return false;
    best.head = judge;
    if (best.note.end) best.finger = finger;
    this.offs.push(dt);
    if (Math.abs(dt) > WINDOW.perfect) { if (dt < 0) this.fast += 1; else this.slow += 1; }
    this.count(judge, lane, dt, false, t);
    return true;
  }

  up(finger: number, t: number) {
    for (const l of this.live) if (l.finger === finger) this.endHold(l, t >= (l.note.end ?? 0) - TAIL_EARLY, t);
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
          l.head = 'miss'; this.count('miss', lane, 0, false, t);
          if (l.note.end) { l.tail = 'miss'; this.count('miss', lane, 0, true, t); }
        }
        if (l.finger !== null && t >= (l.note.end ?? 0)) this.endHold(l, true, t);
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

  private finished(l: Live) { return l.head !== null && (!l.note.end || l.tail !== null); }

  private endHold(l: Live, kept: boolean, t: number) {
    l.finger = null;
    if (l.tail !== null) return;
    l.tail = kept ? 'perfect' : 'miss';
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
