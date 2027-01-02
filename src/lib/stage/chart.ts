// 퍼즐스테이지: what a chart is, and how the text a charter writes becomes notes.
//
// A chart is written as blocks of bars. One block is four rows — one per lane, left to right — of sixteen characters,
// a 16th note each. `times` repeats the block bar after bar, so a chorus that holds its pattern is four lines.
//
//   . or space  nothing            o  돌 (tap)
//   [ ... ]     이음돌 (hold): head and tail in the same lane; what lies between is ignored
//   < or >      튕김돌 (flick): hit, then sweep that way
//   ( ... )     흐름돌 (slide): head in one lane, tail in another — hold and drag across
//
// Two notes in the same slot make a 쌍돌 (chord): no character of its own, the compiler finds them.
// Rows longer than sixteen characters are several bars in one block (any multiple of sixteen).
//
// Adding a song: one entry in songs.ts and one file in charts/. Nothing else.

export type NoteKind = 'tap' | 'hold' | 'flick' | 'slide';
export type Note = {
  /** place in the note list, in time order */
  i: number;
  /** seconds from the first sample of the track */
  t: number;
  lane: number;
  kind: NoteKind;
  /** hold and slide: when it ends (seconds) */
  end?: number;
  /** slide: the lane it ends in */
  toLane?: number;
  /** flick: -1 sweeps left, 1 sweeps right */
  dir?: -1 | 1;
  /** another note starts at the same moment (쌍돌) */
  chord?: boolean;
};

/** One block of bars, as a charter writes it. `at` is the bar it starts on (1 = the song's first bar). */
export type Block = { at: number; rows: readonly [string, string, string, string]; times?: number };
export type Chart = { blocks: readonly Block[] };

export const LANES = 4;
/** Hold and slide tails this short are kept anyway: the tail is judged as a release, not held. */
const MIN_TAIL = 0.06;

type Raw = { t: number; lane: number; kind: NoteKind; end?: number; toLane?: number; dir?: -1 | 1 };

/** Some tracks play their notes on a slightly different 16th grid than the one their bars follow (03번 음반: 174 BPM bars, notes on a 170 BPM grid). `at` is where that grid starts, in seconds. */
export type Grid = { bpm: number; at: number };
/** The moment a written slot is really heard: the nearest line of the track's own grid. */
export const snap = (t: number, grid?: Grid) => (grid ? grid.at + Math.round((t - grid.at) / (15 / grid.bpm)) * (15 / grid.bpm) : t);

/**
 * A track whose tempo breathes (11번 음반): when each bar's downbeat is heard, in seconds, the last one being the line after the last bar.
 * Between them the tempo glides (Catmull-Rom), so neither the notes nor the beat lines ever jump. `swing` is how late the odd 16ths come, as a share of a 16th.
 * `lead`: a track whose first part sits a few beats off the written bars, an odd bar having put it right (13번 음반). Before beat `until`, the strong beat line comes `by` beats after the written one.
 * `breath`: a track that holds its breath once (18번 음반). Up to and including beat `at` everything is heard `by` seconds before `bars` says; the next beat is back on `bars`.
 */
export type Tempo = { bars: readonly number[]; swing?: number; lead?: { until: number; by: number }; breath?: { at: number; by: number } };
/** When a beat is heard (0 = the first downbeat, may be a fraction). Past either end the nearest bar's tempo goes on. */
export function beatTime({ bars, breath }: Tempo, beat: number): number {
  if (breath) return beatTime({ bars }, beat) - (beat <= breath.at ? breath.by : 0);
  const n = bars.length - 1, p = beat / 4, k = Math.min(n - 1, Math.max(0, Math.floor(p))), u = p - k, a = bars[k], b = bars[k + 1];
  if (u < 0 || u > 1) return u < 0 ? a + u * (b - a) : b + (u - 1) * (b - a);
  const from = k ? (b - bars[k - 1]) / 2 : b - a, to = k < n - 1 ? (bars[k + 2] - a) / 2 : b - a, v = u * u, w = v * u;
  return a * (2 * w - 3 * v + 1) + from * (w - 2 * v + u) + b * (3 * v - 2 * w) + to * (w - v);
}
/** The other way round: which beat (with its fraction) the song is on at `t` seconds. */
export function beatAt(tempo: Tempo, t: number): number {
  const { bars, breath } = tempo, n = bars.length - 1;
  if (breath) { const held = beatTime({ bars }, breath.at); return t < held - breath.by ? beatAt({ bars }, t + breath.by) : Math.max(breath.at, beatAt({ bars }, t)); }
  if (t <= bars[0]) return ((t - bars[0]) / (bars[1] - bars[0])) * 4;
  if (t >= bars[n]) return (n + (t - bars[n]) / (bars[n] - bars[n - 1])) * 4;
  let k = 0; while (bars[k + 1] <= t) k += 1;
  let lo = k * 4, hi = lo + 4;
  for (let i = 0; i < 20; i += 1) { const mid = (lo + hi) / 2; if (beatTime(tempo, mid) <= t) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Turns a chart's blocks into notes, in time order. `offset` is the first bar's downbeat, `bpm` the song's tempo; a track with a `tempo` of its own follows that instead. */
export function compile(chart: Chart, bpm: number, offset: number, grid?: Grid, tempo?: Tempo): Note[] {
  const beat = 60 / bpm, six = beat / 4;
  const timeOf = (bar: number, slot: number) => (tempo ? beatTime(tempo, (bar - 1) * 4 + (slot + (slot % 2 ? tempo.swing ?? 0 : 0)) / 4) : snap(offset + (bar - 1) * beat * 4 + slot * six, grid));
  const out: Raw[] = [];
  const holdOpen: (number | null)[] = [null, null, null, null];
  const slideOpen: { t: number; lane: number }[] = [];

  for (const block of chart.blocks) {
    const span = block.rows[0].length;
    if (span % 16 !== 0 || block.rows.some((r) => r.length !== span)) throw new Error(`퍼즐스테이지 채보: ${block.at}마디 줄 길이가 어긋나요 (${block.rows.map((r) => r.length).join('/')})`);
    const bars = span / 16, times = block.times ?? 1;
    for (let rep = 0; rep < times; rep += 1) {
      for (let slot = 0; slot < span; slot += 1) {
        for (let lane = 0; lane < LANES; lane += 1) {
          const ch = block.rows[lane][slot] ?? '.';
          if (ch === '.' || ch === ' ' || ch === '-' || ch === '=') continue;
          const t = timeOf(block.at + rep * bars, slot);
          if (ch === 'o') out.push({ t, lane, kind: 'tap' });
          else if (ch === '<' || ch === '>') out.push({ t, lane, kind: 'flick', dir: ch === '<' ? -1 : 1 });
          else if (ch === '[') holdOpen[lane] = t;
          else if (ch === ']') {
            const head = holdOpen[lane];
            if (head === null) throw new Error(`퍼즐스테이지 채보: ${block.at}마디 ${lane}번 줄에 짝 없는 ]`);
            holdOpen[lane] = null;
            out.push({ t: head, lane, kind: 'hold', end: Math.max(head + MIN_TAIL, t) });
          } else if (ch === '(') slideOpen.push({ t, lane });
          else if (ch === ')') {
            const head = slideOpen.shift();
            if (!head) throw new Error(`퍼즐스테이지 채보: ${block.at}마디에 짝 없는 )`);
            out.push({ t: head.t, lane: head.lane, kind: 'slide', end: Math.max(head.t + MIN_TAIL, t), toLane: lane });
          } else throw new Error(`퍼즐스테이지 채보: 모르는 글자 '${ch}' (${block.at}마디 ${lane}번 줄)`);
        }
      }
    }
  }
  if (holdOpen.some((v) => v !== null) || slideOpen.length) throw new Error('퍼즐스테이지 채보: 닫히지 않은 이음돌이나 흐름돌이 있어요');

  out.sort((a, b) => a.t - b.t || a.lane - b.lane);
  const notes: Note[] = out.map((n, i) => ({ ...n, i }));
  const busy = [0, 0, 0, 0];
  for (const n of notes) {
    if (n.t < busy[n.lane]) throw new Error(`퍼즐스테이지 채보: ${n.t.toFixed(2)}초 ${n.lane}번 줄에서 이음돌과 겹쳐요`);
    if (n.end) busy[n.lane] = n.end;
  }
  for (let i = 1; i < notes.length; i += 1) {
    if (Math.abs(notes[i].t - notes[i - 1].t) < 0.002) { notes[i].chord = true; notes[i - 1].chord = true; }
  }
  return notes;
}
