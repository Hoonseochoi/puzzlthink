// 작업실의 미리 보기: 소리 없이 노트 네 가지가 내려오고 알아서 쳐져요. 진짜 무대와 같은 엔진, 같은 그림을 써요.
import { compile, type Note } from '@/lib/stage/chart';
import { FEVER_BARS } from '@/lib/stage/play';
import type { Song } from '@/lib/stage/songs';
import { draw, fieldOf, type Fx, type Look } from './stageDraw';
import { Run } from './stageEngine';

const ROWS = ['o...o...[.....].o.......<.......', '....o.......o.......o...........', '......o.....o...o.....(.........', '..o.....>.......o...........o.).'] as const;
/** 한 번에 이어지는 마디 수: 다 흐르면 처음부터 다시. */
const TURNS = 24;

export class Demo {
  private readonly notes: Note[]; private readonly bar: number; private readonly steps: { t: number; go: (r: Run) => void }[] = [];
  private run!: Run; private fx: Fx[] = []; private at = 0; private real = 0;
  constructor(private readonly song: Song) {
    const bpm = Math.min(140, song.bpm); this.bar = 240 / bpm;
    this.notes = compile({ blocks: [{ at: 1, rows: ROWS, times: TURNS }] }, bpm, 0.6);
    for (const n of this.notes) {
      const f = n.i + 1, step = (t: number, go: (r: Run) => void) => this.steps.push({ t, go });
      step(n.t, (r) => r.down(n.lane, n.t, f));
      if (n.dir) { const { dir } = n; step(n.t + 0.05, (r) => { r.move(f, n.lane, dir * 0.5, n.t + 0.05); r.up(f, n.t + 0.06); }); }
      else if (n.end) { const { end, toLane } = n, mid = n.t + (end - n.t) * 0.7; if (toLane !== undefined) step(mid, (r) => r.move(f, toLane, 1, mid)); step(end + 0.01, (r) => { r.update(end + 0.005); r.up(f, end + 0.01); }); }
      else step(n.t + 0.07, (r) => r.up(f, n.t + 0.07));
    }
    this.steps.sort((a, b) => a.t - b.t); this.reset();
  }
  get length() { return this.bar * 2 * TURNS; }
  private reset() { this.at = 0; this.fx = []; this.run = new Run(this.notes, this.bar, (h) => { this.fx.push({ lane: h.lane, judge: h.judge, at: this.real, dir: h.dir }); if (this.fx.length > 14) this.fx.shift(); }); }
  /** `t`초의 모습을 그려요. */
  paint(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, t: number, look: Look, fever: boolean) {
    if (this.at && this.steps[this.at - 1].t > t) this.reset();
    const now = performance.now(), { run } = this, beat = this.bar / 4;
    for (; this.at < this.steps.length && this.steps[this.at].t <= t; this.at += 1) { this.real = now - (t - this.steps[this.at].t) * 1000; this.steps[this.at].go(run); }
    run.update(t);
    // 피버는 스위치로만: 켜 두면 끝나기 전에 이어 붙이고, 꺼 두면 콤보가 100까지 안 가요
    if (run.combo > 88) run.combo = 50;
    if (!fever) run.feverUntil = -Infinity;
    else if (run.feverUntil < t) run.feverUntil = t + FEVER_BARS * this.bar;
    else if (run.feverUntil < t + this.bar) run.feverUntil = t + (FEVER_BARS - 1) * this.bar;
    const pressed = this.notes.filter((n) => n.t <= t && t < (n.end ?? n.t + 0.09)).map((n) => (n.toLane !== undefined && n.end && t > n.t + (n.end - n.t) * 0.7 ? n.toLane : n.lane));
    draw(g, fieldOf(w, h), dpr, { run, t, fall: 1.5, beat, offset: 0.6, tint: this.song.art, look, pressed, fx: this.fx, keys: null });
  }
}
