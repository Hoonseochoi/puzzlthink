// 콤보 숫자와 판정 글자의 꾸미기. 기본(plain)은 늘 쓰던 글자라 여기서 그리지 않아요 (stageDraw).
// 글자는 미리 한 장씩 그려 두고 찍기만 해서, 콤보가 아무리 빨리 올라가도 느려지지 않아요.
import type { Judge } from '@/lib/stage/play';
import type { CountDesign, Tone } from './stageGlyphs';
import { sheet } from './stageSheet';
import { star } from './sets/star';
import { porcelain } from './sets/porcelain';
import { lava } from './sets/lava';
import { prism } from './sets/prism';

type G = CanvasRenderingContext2D;
export const COUNTS = { star: star.count, porcelain: porcelain.count, lava: lava.count, prism: prism.count } satisfies Record<string, CountDesign>;
export type CountId = 'plain' | keyof typeof COUNTS;
export const isCountId = (v: string): v is CountId => v === 'plain' || Object.hasOwn(COUNTS, v);
type Themed = Exclude<CountId, 'plain'>;
/** 친구의 콤보 (대결): 어느 세트든 산호색 */
const RIVAL: Tone = { hi: '#ffffff', low: '#ff9a5c', rim: '#ff4f79' };
const WORD: Record<Judge | 'fever', string> = { perfect: 'PERFECT', great: 'GREAT', good: 'GOOD', miss: 'MISS', fever: 'FEVER' };
type Who = 'tone' | 'fever' | 'rival';
const toneOf = (d: CountDesign, who: Who) => (who === 'rival' ? RIVAL : d[who]);

/** 글자들을 한 장에. 여백은 높이의 0.35배예요. */
function text(id: Themed, chars: string, h: number, t: Tone, small: boolean, dpr: number) {
  const d: CountDesign = COUNTS[id], pad = h * 0.35, lean = d.lean ?? 0, wide = [...chars].reduce((n, c) => n + (d.font[c].w + d.gap) * h, -d.gap * h);
  return sheet(`text:${id}:${chars}:${t.low}${t.rim}`, wide + pad * 2 + lean * h, h + pad * 2, dpr, (g) => {
    g.translate(pad, pad); g.transform(1, 0, -lean, 1, lean * h, 0);
    for (const c of chars) { const { w, s } = d.font[c]; g.save(); d.paint(g, s, h, t, small); g.restore(); g.translate((w + d.gap) * h, 0); }
  });
}
function put(g: G, im: HTMLCanvasElement, x: number, foot: number, h: number, k: number, dpr: number) { const w = (im.width / dpr) * k, tall = (im.height / dpr) * k; g.drawImage(im, x - w / 2, foot + h * 0.35 * k - tall, w, tall); }

/** 숫자. `x` 가운데, `foot` 글자의 밑, `h` 높이, `k` 튀어 오르는 크기. 자리마다 폭이 같아서 숫자가 바뀌어도 흔들리지 않아요. */
export function drawNumber(g: G, id: Themed, n: string, x: number, foot: number, h: number, k: number, who: Who, dpr: number) {
  const d: CountDesign = COUNTS[id], t = toneOf(d, who), step = (0.62 + d.gap) * h * k, x0 = x - (step * (n.length - 1)) / 2;
  for (let i = 0; i < n.length; i += 1) put(g, text(id, n[i], h, t, false, dpr), x0 + step * i, foot, h, k, dpr);
  return step * n.length;
}
export function drawWord(g: G, id: Themed, word: Judge | 'fever', x: number, foot: number, h: number, k: number, dpr: number) {
  const d: CountDesign = COUNTS[id]; put(g, text(id, WORD[word], h, word === 'fever' ? d.fever : d.words[word], word !== 'fever', dpr), x, foot, h, k, dpr);
}
/** 처음 쓰는 순간에 멈칫하지 않게 다 그려 둬요. */
export function warmCount(id: CountId, big: number, small: number, dpr: number, duel: number | null) {
  if (id === 'plain') return;
  const d: CountDesign = COUNTS[id];
  for (let n = 0; n < 10; n += 1) { for (const who of ['tone', 'fever'] as const) text(id, String(n), big, toneOf(d, who), false, dpr); if (duel) text(id, String(n), duel, RIVAL, false, dpr); }
  for (const j of ['perfect', 'great', 'good', 'miss'] as const) text(id, WORD[j], small, d.words[j], true, dpr);
}
