// 대결의 그림: 맨 위의 밀어내는 게이지와, 양옆에 나란히 찍히는 콤보. 나는 늘 왼쪽 민트, 친구는 오른쪽 산호색이에요.
// 친구의 콤보와 판정은 옅게: 내 노트를 읽는 데 방해가 되면 안 돼요 (오너 1/1).
import type { Judge } from '@/lib/stage/play';
import type { Rival } from './useDuelLive';
import { light } from './stageSheet';
import { COUNTS, type CountId, drawNumber, drawWord } from './stageCounts';
import type { CountDesign } from './stageGlyphs';

export const MINE = ['#1fd8b4', '#38e8ff'] as const, THEIRS = ['#ff4f79', '#ff9a5c'] as const;
const GOLD = ['#ffcf3f', '#fff1a8'] as const;
const FONT = 'system-ui, -apple-system, sans-serif';
const WORD: Record<Judge, string> = { perfect: 'PERFECT', great: 'GREAT', good: 'GOOD', miss: 'MISS' };
const INK: Record<Judge, string> = { perfect: '#fff3b0', great: '#7dffc6', good: '#7cc7ff', miss: '#ff5c7a' };
const SANDWICH = 0.34; // 게이지 가운데 금의 기울기: 높이의 이만큼씩 위아래로 기울어요

export type Tug = { /** 내 쪽의 몫 0…1 */ share: number; /** 몇 점 앞서는지 (음수면 뒤져요) */ lead: number; mine: boolean; theirs: boolean; /** 초 */ t: number };
/** 게이지의 자리 (CSS px). 넓은 화면에서는 레일 폭에 맞춰 가운데에. */
export const tugBox = (w: number, top: number) => { const wide = Math.min(w, 760); return { x: (w - wide) / 2, y: top, w: wide, h: 26 }; };

export function drawTug(g: CanvasRenderingContext2D, w: number, top: number, s: Tug) {
  const { x, y, w: wide, h } = tugBox(w, top), cut = x + wide * s.share, lean = h * SANDWICH;
  const side = (left: boolean, hot: boolean) => {
    const [a, b] = hot ? GOLD : left ? MINE : THEIRS;
    g.save(); g.beginPath();
    if (left) { g.moveTo(x, y); g.lineTo(cut + lean, y); g.lineTo(cut - lean, y + h); g.lineTo(x, y + h); } else { g.moveTo(cut + lean, y); g.lineTo(x + wide, y); g.lineTo(x + wide, y + h); g.lineTo(cut - lean, y + h); }
    g.closePath(); g.clip();
    const c = g.createLinearGradient(left ? x : x + wide, 0, cut, 0); c.addColorStop(0, hot ? (left ? MINE[0] : THEIRS[0]) : a); c.addColorStop(1, b); g.fillStyle = c; g.fillRect(x, y, wide, h);
    // 미는 쪽으로 흐르는 화살 무늬. 피버면 더 빠르고 또렷해요
    const step = 26, run = ((s.t * (hot ? 150 : 34)) % step) * (left ? 1 : -1), dir = left ? 1 : -1;
    g.globalAlpha = hot ? 0.5 : 0.16; g.strokeStyle = '#ffffff'; g.lineWidth = hot ? 6 : 5;
    g.beginPath();
    for (let p = left ? x - step : cut - lean - step; p < (left ? cut + lean + step : x + wide + step); p += step) { const q = p + run; g.moveTo(q - dir * 5, y - 2); g.lineTo(q + dir * 6, y + h / 2); g.lineTo(q - dir * 5, y + h + 2); }
    g.stroke(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, wide, 3); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + h - 4, wide, 4);
    g.restore();
  };
  side(true, s.mine); side(false, s.theirs);

  // 맞닿은 금: 피버인 쪽이 있으면 불꽃이 튀어요
  const hot = s.mine || s.theirs, glow = (hot ? 74 : 46) + Math.sin(s.t * 18) * (hot ? 10 : 3);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = hot ? 0.9 : 0.55; g.drawImage(light(hot ? GOLD[0] : '#ffffff'), cut - glow / 2, y + h / 2 - glow / 2, glow, glow); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(cut + lean * 1.3, y - 3); g.lineTo(cut - lean * 1.3, y + h + 3); g.stroke();
  if (hot) for (let i = 0; i < 7; i += 1) { const a = (s.t * 2.6 + i / 7) % 1, d = (s.mine && s.theirs ? (i % 2 ? 1 : -1) : s.mine ? 1 : -1) * a * (26 + (i % 3) * 14), up = Math.sin(i * 2.4) * 16 * a; g.globalAlpha = 1 - a; g.fillStyle = i % 2 ? '#ffffff' : GOLD[0]; g.fillRect(cut + d - 1.5, y + h / 2 + up - 1.5, 3.5 * (1 - a) + 1, 3.5 * (1 - a) + 1); }
  g.globalAlpha = 1;

  // 점수 차이는 앞선 쪽 안에, 금 가까이에 적어요: 앞선 쪽은 늘 절반이 넘어서 자리가 있어요
  const lead = Math.round(s.lead);
  if (lead) { const left = lead > 0; g.font = `italic 900 16px ${FONT}`; g.textAlign = left ? 'right' : 'left'; g.fillStyle = left || s.theirs ? '#04231f' : '#3b0413'; g.fillText(`+${Math.abs(lead).toLocaleString('en-US')}`, cut + (left ? -1 : 1) * (lean + 9), y + h / 2 + 5.5); }
}

/** 콤보 하나와 그 아래의 판정. `alpha`: 친구는 옅게. */
function column(g: CanvasRenderingContext2D, x: number, y: number, size: number, combo: number, pop: number, color: readonly [string, string], alpha: number, judge: Judge | null, age: number) {
  g.textAlign = 'center'; g.lineJoin = 'round';
  if (combo >= 5) {
    g.font = `italic 900 ${Math.round(size * (1 + pop * 0.14))}px ${FONT}`; g.globalAlpha = alpha;
    const c = g.createLinearGradient(0, y - size * 0.85, 0, y); c.addColorStop(0, '#ffffff'); c.addColorStop(1, color[1]); g.fillStyle = c; g.fillText(String(combo), x - 3, y);
  }
  if (judge && age < 1) {
    const big = 1 + Math.max(0, 1 - age * 6) * 0.25, small = Math.round(size * 0.37 * big);
    g.globalAlpha = (1 - age ** 4) * (alpha > 0.6 ? 1 : 0.5); g.font = `italic 900 ${small}px ${FONT}`; g.lineWidth = 4; g.strokeStyle = 'rgba(4,6,14,.8)'; g.strokeText(WORD[judge], x - 2, y + size * 0.48); g.fillStyle = INK[judge]; g.fillText(WORD[judge], x - 2, y + size * 0.48);
  }
  g.globalAlpha = 1;
}
/** 내 콤보와 친구 콤보를 나란히. `last`: 내 마지막 판정. */
export function drawCombos(g: CanvasRenderingContext2D, w: number, y: number, mine: { combo: number; fever: boolean; /** 피버가 막 터졌으면 0…1 */ burst: number | null; last: { judge: Judge; at: number } | null }, rival: Rival, real: number, count: CountId, dpr: number) {
  const cx = w / 2, off = Math.min(w * 0.25, 140), size = w < 350 ? 42 : 50, pop = (at: number) => Math.max(0, 1 - (real - at) / 120);
  const friend = rival.tick;
  if (count !== 'plain') { // 콤보 글자를 바꿨으면 둘 다 그 글자로. 친구는 그대로 산호색이고 옅어요
    const tall = Math.round(size * 0.8), rest = Math.round(tall * 0.43), mate = (real - rival.judgedAt) / 460, mineAge = mine.last ? (real - mine.last.at) / 460 : 1;
    if (friend.c >= 5) { g.globalAlpha = friend.f ? 0.5 : 0.36; drawNumber(g, count, String(friend.c), cx + off, y, Math.round(tall * 0.86), 1 + pop(rival.judgedAt) * 0.14, friend.f ? 'fever' : 'rival', dpr); }
    if (rival.judge && mate < 1) { g.globalAlpha = (1 - mate ** 4) * 0.5; drawWord(g, count, rival.judge, cx + off, y + size * 0.52, rest, 0.86, dpr); }
    if (mine.burst !== null) { const a = mine.burst; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; drawWord(g, count, 'fever', cx - off, y, Math.round(tall * 0.72), 1 + Math.max(0, 1 - a * 7) * 0.3, dpr); g.globalAlpha = 1; return; }
    if (mine.combo >= 5) { g.globalAlpha = mine.fever ? 0.7 : 0.96; const wide = drawNumber(g, count, String(mine.combo), cx - off, y, tall, 1 + (mine.last ? pop(mine.last.at) : 0) * 0.14, mine.fever ? 'fever' : 'tone', dpr), a = mine.last ? (real - mine.last.at) / 700 : 1; if (mine.combo % 50 === 0 && a < 1) (COUNTS[count] as CountDesign).cheer?.(g, cx - off, y, wide, tall, a); }
    if (mine.last && mineAge < 1) { g.globalAlpha = 1 - mineAge ** 4; drawWord(g, count, mine.last.judge, cx - off, y + size * 0.52, rest, 1 + Math.max(0, 1 - mineAge * 6) * 0.25, dpr); }
    g.globalAlpha = 1; return;
  }
  column(g, cx + off, y, size * 0.86, friend.c, pop(rival.judgedAt), friend.f ? GOLD : THEIRS, friend.f ? 0.5 : 0.36, rival.judge, (real - rival.judgedAt) / 460);
  if (mine.burst !== null) {
    const a = mine.burst; g.textAlign = 'center'; g.lineJoin = 'round'; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; g.font = `italic 900 ${Math.round(size * 0.84 * (1 + Math.max(0, 1 - a * 7) * 0.4))}px ${FONT}`;
    g.lineWidth = 7; g.strokeStyle = 'rgba(4,6,14,.75)'; g.strokeText('FEVER', cx - off - 2, y); g.fillStyle = GOLD[0]; g.fillText('FEVER', cx - off - 2, y); g.globalAlpha = 1;
    return;
  }
  column(g, cx - off, y, size, mine.combo, mine.last ? pop(mine.last.at) : 0, mine.fever ? GOLD : MINE, mine.fever ? 0.7 : 0.95, mine.last?.judge ?? null, mine.last ? (real - mine.last.at) / 460 : 1);
}
