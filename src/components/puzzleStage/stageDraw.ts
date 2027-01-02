// 무대 그림. 한 프레임을 통째로 다시 그려요. 노트가 멀리서 달려오는 원근 레일이고, 번짐이 들어가는 것(레일·노트·불빛)은 미리 그려 두고 찍어요 (휴대폰에서 매번 번짐을 그리면 느려요).
// 치는 중에는 읽을 글을 두지 않아요: 숫자와 판정 한 마디뿐이고, 피버까지 얼마나 남았는지는 양쪽 레일이 차오르는 걸로 보여요.
// 피버의 화려함은 레일 바깥에만 둬요 (폭죽, 무지개 테두리). 노트가 내려오는 안쪽은 오히려 더 어둡고 조용해야 치기 편해요 (오너 12/28).
// 무엇으로 그릴지(스킨 · 노트 · 바 · 콤보 글자)는 look 으로 받아요. 자리와 크기는 look 과 상관없이 늘 같아요.
import { beatAt, beatTime, snap, type Grid, type Tempo } from '@/lib/stage/chart';
import { FEVER_BARS, FEVER_COMBO, type Judge } from '@/lib/stage/play';
import type { Note } from '@/lib/stage/chart';
import type { Run } from './stageEngine';
import { TOP, type Field, type Tint, fade, fieldOf, heightAt, lens, light, scaleAt, sheet, widthAt } from './stageSheet';
import { FLOW, HOLD, HOT, NOTES, type NoteId, type NoteKey, arrows, flickHi, flickRim, noteInk, noteSheet, stamp } from './stageNotes';
import type { NoteDesign } from './stageKinds';
import { PADS, type PadId } from './stagePads';
import { type PadDesign, type PadInk, neonBar } from './stageCells';
import { COUNTS, type CountId, drawNumber, drawWord, warmCount } from './stageCounts';
import type { CountDesign } from './stageGlyphs';
import { type Skin, skinOf, sparkSheet } from './stageSkins';
import { drawCombos } from './stageDuelDraw';
import type { Rival } from './useDuelLive';

export { fieldOf, type Field };
/** 고른 꾸미기 한 벌. */
export type Look = { skin: string; note: NoteId; /** 바: 판정선 · 레일 테두리 · 누르는 칸 */ pad: PadId; /** 콤보 숫자와 판정 글자 */ count: CountId };
export const PLAIN: Look = { skin: 'album', note: 'stone', pad: 'glass', count: 'plain' };
/** 숫자와 판정 글자의 높이 (px). 늘 쓰던 글자와 같은 크기예요. */
const BIG = 42, SMALL = 18;
export const keyOf = (n: Note): NoteKey => (n.dir ? (n.dir === 1 ? 'right' : 'left') : n.kind === 'flick' ? 'left' : n.kind);
export type Fx = { lane: number; judge: Judge; at: number; /** 튕김돌을 민 쪽 */ dir?: -1 | 1 };
const WORD: Record<Judge, string> = { perfect: 'PERFECT', great: 'GREAT', good: 'GOOD', miss: 'MISS' };
const GLOW: Record<Judge, string> = { perfect: '#fff3b0', great: '#7dffc6', good: '#7cc7ff', miss: '#ff5c7a' };
const GOLD = '#ffd45e';
const inkOf = (skin: Skin, tint: Tint, fever: boolean, pad: PadDesign): PadInk => (pad.tint ? { ...(fever && pad.hot ? pad.hot : pad.tint), hit: pad.tint.line, fever } : { neon: fever ? skin.party : tint.neon, line: fever ? GOLD : tint.line, hit: fever ? '#c9a8ff' : tint.neon, fever });
/** 피버가 터지고 레일이 아래에서 위로 다 바뀌기까지 (초). */
const SWEEP = 0.55;
const FONT = 'system-ui, -apple-system, sans-serif';

/** 화면의 이 자리는 몇 번 줄인지. 눈에 보이는 칸과 똑같이 갈려요: 판정선 아래 칸은 바닥까지 전부, 위쪽도 줄을 따라 받아요. 레일 밖은 가까운 줄이에요. */
export const laneAt = (f: Field, x: number, y: number) => Math.min(3, Math.max(0, Math.floor((x - f.w / 2) / (f.laneW * widthAt(f, y)) + 2)));

/** 스킨의 뒤 그림, 레일 바닥, 양쪽 네온, 누르는 칸, 판정선까지 한 장. 화면만 한 그림은 매 프레임 이 한 장만 찍어요 (두 장이면 느린 휴대폰에서 프레임이 떨어져요). 크기나 색이나 꾸미기가 바뀔 때만 다시 그려요. */
function rail(f: Field, dpr: number, tint: Tint, fever: boolean, look: Look, skin: Skin) {
  const pad: PadDesign = PADS[look.pad], ink = inkOf(skin, tint, fever, pad);
  return sheet(`rail:${look.skin}:${look.pad}:${fever}:${tint.line}:${tint.neon}:${f.line}`, f.w, f.h, dpr, (g) => {
    const cx = f.w / 2, half = f.laneW * 2, foot = widthAt(f, f.h), side = (s: number, k: number) => cx + half * s * k, rgb = skin.floor ?? '4,6,14', warm = fever ? skin.party : tint.neon;
    skin.back?.(g, f, fever); g.globalAlpha = 1;
    const path = () => { g.beginPath(); g.moveTo(side(TOP, -1), 0); g.lineTo(side(TOP, 1), 0); g.lineTo(side(foot, 1), f.h); g.lineTo(side(foot, -1), f.h); g.closePath(); };
    // 뒤 그림이 화려한 스킨은 맨 위부터 더 어둡게 받쳐요
    path(); g.fillStyle = fade(g, 0, f.h, [[0, `rgba(${rgb},${skin.back ? (fever ? 0.86 : 0.66) : fever ? 0.78 : 0.35})`], [0.35, `rgba(${rgb},${skin.back ? (fever ? 0.9 : 0.82) : fever ? 0.88 : 0.72})`], [1, `rgba(${rgb},${fever ? 0.94 : 0.9})`]]); g.fill();
    path(); g.fillStyle = fade(g, f.line * 0.45, f.line, [[0, `${warm}00`], [1, `${warm}${fever ? '2e' : '38'}`]]); g.fill();
    if (skin.inlay) { g.save(); path(); g.clip(); skin.inlay(g, f); g.restore(); }
    // 줄 사이: 위로 갈수록 사라져요
    g.strokeStyle = fade(g, 0, f.line, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.26)']]); g.lineWidth = 1; g.beginPath();
    for (const k of [-0.5, 0, 0.5]) { g.moveTo(side(TOP, k), 0); g.lineTo(side(foot, k), f.h); }
    g.stroke();
    pad.cells(g, f, ink);
    // 양쪽 네온
    if (pad.rails) pad.rails(g, f, ink, dpr); else {
    g.strokeStyle = fade(g, 0, f.h, [[0, `${tint.neon}00`], [0.3, `${tint.neon}aa`], [1, tint.neon]]); g.shadowColor = tint.neon; g.shadowBlur = 14 * dpr; g.lineWidth = 2;
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(side(TOP, k), 0); g.lineTo(side(foot, k), f.h); g.stroke(); }
    g.shadowBlur = 0;
    }
    (pad.bar ?? neonBar)(g, f, ink, dpr);
  });
}

/** 곡이 시작되기 전에: 피버 때 처음 쓰는 그림까지 다 만들어 둬요. 안 하면 피버가 터지는 순간에 멈칫해요. */
export function warm(f: Field, dpr: number, song: Tint, look: Look, duel = false) {
  if (f.laneW <= 0) return; // 화면이 닫히는 순간에는 크기가 0으로 와요
  const skin = skinOf(look.skin), tint = skin.tint ?? song;
  for (const fever of [false, true]) { rail(f, dpr, tint, fever, look, skin); for (const k of ['tap', 'hold', 'slide', 'left', 'right'] as const) noteSheet(look.note, k, f.laneW, dpr, tint.neon, fever); }
  warmCount(look.count, BIG, SMALL, dpr, duel ? Math.round(BIG * 0.8) : null);
  for (const c of skin.spark) { light(c); if (skin.shape !== 'line') sparkSheet(skin.shape, c); }
}

/** 흐름돌이 `time`에 어느 줄 위에 있는지 (줄 사이는 소수). 가운데에서 빠르게 넘어가요. */
export function laneOf(n: Note, time: number): number {
  if (n.toLane === undefined || !n.end) return n.lane;
  const u = Math.min(1, Math.max(0, (time - n.t) / (n.end - n.t))), v = Math.min(1, Math.max(0, (u - 0.25) / 0.6));
  return n.lane + (n.toLane - n.lane) * v * v * (3 - 2 * v);
}
type Scene = { run: Run; /** 곡의 몇 초 */ t: number; /** 노트가 맨 위에서 판정선까지 오는 시간 (초) */ fall: number; beat: number; offset: number; /** 소리가 붙는 격자 (있는 곡만) */ grid?: Grid; /** 마디마다의 시각 (빠르기가 흔들리는 곡만) */ tempo?: Tempo; tint: Tint; look?: Look; pressed: readonly number[]; fx: readonly Fx[]; /** 키보드로 칠 때만: 칸에 적는 글자 */ keys: readonly string[] | null; /** 연습: 위쪽은 안내 글 자리라 콤보를 그 아래에 */ low?: boolean; /** 친구와 대결: 콤보와 판정을 양옆에 나란히. top 은 점수 줄의 아래 끝 (px) */ duel?: { rival: Rival; top: number } };

/** 폭죽: 박마다 왼쪽과 오른쪽에서 번갈아, 마디 첫 박에는 양쪽에서 팡 터져요. 레일보다 먼저 그려서 안쪽으로는 넘어오지 않아요. */
function fireworks(g: CanvasRenderingContext2D, f: Field, t: number, beat: number, now: number, since: number, skin: Skin) {
  const SPARK = skin.spark, life = 1 / beat; // 한 발은 1초
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let k = Math.floor(now); k > now - life; k -= 1) {
    if (t - (now - k) * beat < since - beat * 0.5) break;
    const a = (now - k) / life, o = 1 - (1 - a) ** 4, first = ((k % 4) + 4) % 4 === 0;
    for (const side of first ? [-1, 1] : [k % 2 ? 1 : -1]) {
      const n = Math.abs(Math.sin(k * 12.9898 + side * 4.1)), y = f.h * (0.12 + n * 0.36), gap = Math.max(24, f.w / 2 - f.laneW * 2 * widthAt(f, y));
      const x = f.w / 2 + side * (f.w / 2 - gap + Math.min(gap * 0.55, 150)), r = Math.min(135, Math.max(62, gap * 0.95)) * (first ? 1.2 : 1), c = SPARK[((k % 5) + 5) % 5], c2 = SPARK[((k + 2) % 5 + 5) % 5];
      if (a < 0.35) { const z = r * (1.6 + a * 2); g.globalAlpha = 1 - a / 0.35; g.drawImage(light(c), x - z / 2, y - z / 2, z, z); }
      for (let ring = 0; ring < 2; ring += 1) {
        const count = ring ? 8 : 14, far = r * (ring ? 0.55 : 1), d = far * o, e = far * Math.max(0, o - 0.55 * (1 - a)), fall = r * 0.45 * a * a, color = ring ? c2 : c;
        g.globalAlpha = (1 - a) ** 0.7; g.strokeStyle = color; g.lineWidth = 4.5 * (1 - a) + 1; g.beginPath();
        for (let i = 0; i < count; i += 1) { const q = (i / count) * Math.PI * 2 + n * 3; g.moveTo(x + Math.cos(q) * e, y + Math.sin(q) * e + fall * 0.6); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d + fall); }
        if (skin.shape === 'line') g.stroke();
        const z = skin.shape === 'line' ? (ring ? 12 : 17) : (ring ? 17 : 24) * (1 - a * 0.4), im = skin.shape === 'line' ? light(color) : sparkSheet(skin.shape, color);
        for (let i = 0; i < count; i += 1) { const q = (i / count) * Math.PI * 2 + n * 3; g.drawImage(im, x + Math.cos(q) * d - z / 2, y + Math.sin(q) * d + fall - z / 2, z, z); }
      }
    }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.lineCap = 'butt';
}

/** 피버의 양쪽 테두리: 고른 색들이 아래에서 위로 돌아요. */
function flowing(c: CanvasGradient, colors: readonly string[], t: number) { const n = colors.length, at = (((t * 0.6) % 1) + 1) % 1; for (let i = 0; i < n * 2; i += 1) c.addColorStop((i + at) / (n * 2), colors[i % n]); }

export function draw(g: CanvasRenderingContext2D, f: Field, dpr: number, s: Scene) {
  const { w, h, line, laneW } = f, { t, run, look = PLAIN } = s, skin = skinOf(look.skin), tint = skin.tint ?? s.tint, pad: PadDesign = PADS[look.pad], fever = run.fever(t), { fall } = s, cx = w / 2, half = laneW * 2, real = performance.now();
  const beats = s.tempo ? beatAt(s.tempo, t) : (t - s.offset) / s.beat, pulse = (1 - ((beats % 1) + 1) % 1) ** 2;
  const at = (time: number) => { const k = scaleAt((time - t) / fall); return { k, y: heightAt(f, k) }; };
  const xOf = (lane: number, k: number) => cx + (lane - 1.5) * laneW * k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const { party } = skin, ink = inkOf(skin, tint, fever, pad), design: NoteDesign = NOTES[look.note], themed = look.count === 'plain' ? null : look.count;
  const moment = { t, beats, pulse, fever };
  // 피버가 터지면 새 레일이 판정선에서 위로 쓸고 올라가요. 앞머리(front)를 지난 노트부터 금빛으로 바뀌어요
  const since = fever ? t - (run.feverUntil - FEVER_BARS * s.beat * 4) : 0, swept = Math.min(1, since / SWEEP), front = fever ? line * (1 - swept) ** 1.6 : Infinity;
  const floor = () => { const cut = Math.min(h, front), put = (on: boolean, y: number, tall: number) => { if (tall > 0) g.drawImage(rail(f, dpr, tint, on, look, skin), 0, y * dpr, w * dpr, tall * dpr, 0, y, w, tall); }; put(false, 0, cut); put(true, cut, h - cut); };
  // 뒤 그림이 있는 스킨은 바탕을 먼저 깔고, 움직이는 것은 레일 바깥에만 그려요. 없으면 불빛 위에 레일을 덮어요
  const foot = widthAt(f, h);
  if (skin.back) { floor(); g.save(); g.beginPath(); for (const e of [-1, 1]) { const x = e < 0 ? 0 : w; g.moveTo(x, 0); g.lineTo(cx + e * half * TOP, 0); g.lineTo(cx + e * half * foot, h); g.lineTo(x, h); g.closePath(); } g.clip(); skin.move?.(g, f, dpr, moment); }

  // 레일 끝의 빛: 박마다 숨 쉬어요
  g.globalCompositeOperation = 'lighter';
  const sun = w * 1.15 * (1 + pulse * 0.08);
  g.globalAlpha = fever ? 0.22 : 0.26 + pulse * 0.2; g.drawImage(light(fever ? party : tint.neon), cx - sun / 2, -sun * 0.5, sun, sun);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (fever) fireworks(g, f, t, s.beat, beats, run.feverUntil - FEVER_BARS * s.beat * 4, skin);
  if (skin.back) g.restore(); else floor();
  if (fever) {
    g.save(); g.beginPath(); g.rect(0, front, w, h - front); g.clip();
    // 바깥 두 줄만 무지갯빛으로 흘러요
    const flow = g.createLinearGradient(0, 0, 0, h);
    const edge = pad.flow ?? skin.edge;
    if (edge) flowing(flow, edge, t); else for (let i = 0; i <= 6; i += 1) flow.addColorStop(i / 6, `hsl(${(((i * 50 - t * 120) % 360) + 360) % 360} 100% 68%)`);
    g.strokeStyle = flow;
    for (const [wide, alpha] of [[10 + pulse * 5, 0.25], [3.5, 1]]) { g.lineWidth = wide; g.globalAlpha = alpha; g.beginPath(); for (const i of [-2, 2]) { g.moveTo(cx + i * laneW * TOP, 0); g.lineTo(cx + i * laneW * foot, h); } g.stroke(); }
    g.restore();
    if (swept < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - swept) * 0.6; g.drawImage(light(GOLD), -w * 0.2, front - 30, w * 1.4, 60); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }

  if (pad.rails) pad.edge?.(g, f, ink, { pulse, beats, pressed: s.pressed, t, dpr }); else skin.trim?.(g, f, dpr, moment); // 바에 제 테두리가 있으면 스킨의 테두리 장식은 쉬어요
  pad.live?.(g, f, ink, { pulse, beats, pressed: s.pressed });

  // 박 줄과 레일 옆 불빛이 같이 달려와요
  const lead = s.tempo?.lead;
  for (let k = Math.ceil(beats); ; k += 1) {
    const time = s.tempo ? beatTime(s.tempo, k) : snap(s.offset + k * s.beat, s.grid), z = (time - t) / fall;
    if (z > 1) break;
    const p = at(time), first = (k - (lead && k < lead.until ? lead.by : 0)) % 4 === 0, near = 1 - z;
    g.fillStyle = `rgba(255,255,255,${(first ? 0.34 : 0.1) * near})`; g.fillRect(cx - half * p.k, p.y - p.k, half * 2 * p.k, (first ? 2 : 1) * p.k);
    const q = at(time + s.beat * 0.32);
    g.fillStyle = fever ? GOLD : first ? tint.line : tint.neon; g.globalAlpha = near * 0.9;
    for (const side of [-1, 1]) { const a = cx + side * (half * p.k + 7 * p.k), b = cx + side * (half * q.k + 7 * q.k); g.beginPath(); g.moveTo(a, p.y); g.lineTo(a + side * 5 * p.k, p.y); g.lineTo(b + side * 5 * q.k, q.y); g.lineTo(b, q.y); g.closePath(); g.fill(); }
    g.globalAlpha = 1;
  }

  // 피버 게이지: 양쪽 레일이 아래에서 위로 차올라요
  const full = fever ? (run.feverUntil - t) / (FEVER_BARS * s.beat * 4) : (run.combo % FEVER_COMBO) / FEVER_COMBO;
  if (full > 0) {
    const y = line * (1 - Math.min(1, full)), k = widthAt(f, y);
    for (const [wide, alpha] of [[9, 0.28], [3.5, 1]]) { g.globalAlpha = alpha; g.strokeStyle = GOLD; g.lineWidth = wide; for (const side of [-1, 1]) { g.beginPath(); g.moveTo(cx + side * half, line); g.lineTo(cx + side * half * k, y); g.stroke(); } }
    g.globalAlpha = 1;
  }

  // 누른 줄: 칸이 켜지고, 판정선에서 위로 빛이 솟아요
  for (const lane of s.pressed) {
    const up = scaleAt(0.75), y = heightAt(f, up);
    g.fillStyle = fade(g, y, line, [[0, `${ink.neon}00`], [1, `${ink.neon}${fever ? '66' : '88'}`]]); g.beginPath(); g.moveTo(cx + (lane - 2) * laneW, line); g.lineTo(cx + (lane - 1) * laneW, line); g.lineTo(cx + (lane - 1) * laneW * up, y); g.lineTo(cx + (lane - 2) * laneW * up, y); g.closePath(); g.fill();
    pad.press(g, f, lane, ink);
  }
  if (s.keys) { g.textAlign = 'center'; g.font = `800 20px ${FONT}`; const y = (line + h) / 2 + 14, k = widthAt(f, y); s.keys.forEach((key, i) => { g.fillStyle = s.pressed.includes(i) ? '#ffffff' : 'rgba(255,255,255,.6)'; g.fillText(key, xOf(i, k), y); }); }

  // 콤보와 판정은 노트 뒤에 깔려요. 노트를 읽는 눈높이를 비워 두려고 맨 위, 점수 줄 바로 아래에 둬요 (연습은 그 자리에 안내 글이 있어서 더 아래예요)
  const word = h * (s.low ? 0.345 : 0.17), burst = fever && since < 0.9;
  let last: Fx | null = null;
  for (const e of s.fx) if (!last || e.at >= last.at) last = e;
  if (s.duel) drawCombos(g, w, Math.max(word, s.duel.top + 50), { combo: run.combo, fever, burst: burst ? since / 0.9 : null, last }, s.duel.rival, real, look.count, dpr);
  else if (themed) {
    const pop = last ? Math.max(0, 1 - (real - last.at) / 120) : 0;
    if (burst) { const a = since / 0.9; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; drawWord(g, themed, 'fever', cx, word, BIG, 1 + Math.max(0, 1 - a * 7) * 0.4, dpr); }
    else if (run.combo >= 5) {
      g.globalAlpha = fever ? 0.55 : 0.96; const wide = drawNumber(g, themed, String(run.combo), cx, word, BIG, 1 + pop * 0.14, fever ? 'fever' : 'tone', dpr), a = last ? (real - last.at) / 700 : 1;
      if (run.combo % 50 === 0 && a < 1) (COUNTS[themed] as CountDesign).cheer?.(g, cx, word, wide, BIG, a);
    }
    if (last && real - last.at < 460) { const a = (real - last.at) / 460; g.globalAlpha = 1 - a ** 4; drawWord(g, themed, last.judge, cx, word + 31, SMALL, 1 + Math.max(0, 1 - a * 6) * 0.3, dpr); }
    g.globalAlpha = 1;
  } else {
  g.textAlign = 'center'; g.lineJoin = 'round';
  if (run.combo >= 5 && !burst) {
    const pop = last ? Math.max(0, 1 - (real - last.at) / 120) : 0;
    g.font = `italic 900 ${Math.round(56 * (1 + pop * 0.14))}px ${FONT}`; g.globalAlpha = fever ? 0.45 : 0.92;
    const c = g.createLinearGradient(0, word - 48, 0, word); c.addColorStop(0, '#ffffff'); c.addColorStop(1, fever ? GOLD : tint.neon);
    g.fillStyle = c; g.fillText(String(run.combo), cx - 3, word); g.globalAlpha = 1;
  }
  if (last && real - last.at < 460) {
    const a = (real - last.at) / 460, big = 1 + Math.max(0, 1 - a * 6) * 0.3, y = word + 31;
    g.globalAlpha = 1 - a ** 4; g.font = `italic 900 ${Math.round(24 * big)}px ${FONT}`; g.lineWidth = 5; g.strokeStyle = 'rgba(4,6,14,.8)'; g.strokeText(WORD[last.judge], cx - 2, y);
    if (last.judge === 'perfect') { const c = g.createLinearGradient(cx - 62, 0, cx + 62, 0); c.addColorStop(0, '#7df0ff'); c.addColorStop(0.5, '#fff7c2'); c.addColorStop(1, '#ff9be0'); g.fillStyle = c; } else g.fillStyle = GLOW[last.judge];
    g.fillText(WORD[last.judge], cx - 2, y); g.globalAlpha = 1;
  }

  // 피버가 터지는 순간에만 한 번. 콤보 숫자 자리에 대신 나와요
  if (burst) {
    const a = since / 0.9, y = word; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; g.font = `italic 900 ${Math.round(58 * (1 + Math.max(0, 1 - a * 7) * 0.5))}px ${FONT}`;
    const c = g.createLinearGradient(cx - 110, 0, cx + 110, 0); c.addColorStop(0, '#ff5fa2'); c.addColorStop(0.5, '#fff3b0'); c.addColorStop(1, '#ff8a2a');
    g.lineWidth = 8; g.strokeStyle = 'rgba(4,6,14,.75)'; g.strokeText('FEVER', cx - 3, y); g.fillStyle = c; g.fillText('FEVER', cx - 3, y); g.globalAlpha = 1;
  }
  }

  // 치는 자리
  g.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) { const on = s.pressed.includes(i); g.save(); g.translate(xOf(i, 1), line); if (pad.spot) pad.spot(g, laneW, on); else { lens(g, laneW * 0.47, laneW * 0.21); g.fillStyle = 'rgba(4,6,14,.55)'; g.fill(); g.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,.5)'; g.stroke(); } g.restore(); }

  // 쌍돌: 같이 치는 두 노트를 줄로 이어요
  for (let n = 1; n < run.live.length; n += 1) {
    const a = run.live[n - 1], b = run.live[n];
    if (b.note.t > t + fall) break;
    if (!a.note.chord || !b.note.chord || b.note.t - a.note.t > 0.002 || a.head !== null || b.head !== null) continue;
    const p = at(a.note.t), x1 = xOf(a.note.lane, p.k), x2 = xOf(b.note.lane, p.k);
    g.globalAlpha = Math.min(1, (1 - (a.note.t - t) / fall) * 7); g.fillStyle = p.y >= front ? GOLD : '#ffffff'; g.fillRect(x1, p.y - 2.5 * p.k, x2 - x1, 5 * p.k); g.globalAlpha = 1;
  }
  // 꼬리는 모든 노트보다 먼저: 뒤따라오는 노트를 가리지 않게
  if (design.tail) for (const { note, head } of run.live) { if (note.t > t + fall) break; if (head !== null || note.t < t) continue; const p = at(note.t), key = keyOf(note); g.globalAlpha = Math.min(1, (1 - (note.t - t) / fall) * 4) * 0.55; design.tail(g, key, xOf(note.lane, p.k), p.y, p.k, laneW, noteInk(look.note, key, tint.neon, p.y >= front), t); }
  g.globalAlpha = 1;
  for (let n = run.live.length - 1; n >= 0; n -= 1) {
    const l = run.live[n], note = l.note, end = note.end ?? note.t;
    if (note.t > t + fall || end < t - 0.3) continue;
    // loose: 머리를 놓쳤거나 중간에 뗀 이음돌. 선에 걸린 채 흐리게 남아서 다시 탈 수 있어요
    const held = l.finger !== null, loose = !!note.end && l.head !== null && l.tail === null && !held, missed = loose || l.head === 'miss' && !held;
    if (l.tail !== null || (l.head !== null && !missed && !held) || (missed && !note.end && t - note.t > 0.25)) continue;
    const p = at(held || loose ? Math.max(t, note.t) : note.t), show = Math.min(1, (1 - (note.t - t) / fall) * 7) * (loose ? 0.5 : missed ? 0.25 : 1), gold = p.y >= front, flows = note.toLane !== undefined, body = flows ? FLOW : gold ? HOT : HOLD, head = laneOf(note, held || loose ? t : note.t);
    if (note.end && design.strip) {
      const from = held || loose ? Math.max(t, note.t) : note.t, to = Math.min(end, t + fall), N = flows ? 12 : 1, r = laneW * (flows ? 0.3 : 0.33), key = keyOf(note);
      if (to > from) { design.strip(g, Array.from({ length: N + 1 }, (_, i) => { const time = from + ((to - from) * i) / N, c = at(time); return { x: xOf(laneOf(note, time), c.k), y: c.y, r: r * c.k }; }), { key, held, show, k: noteInk(look.note, key, tint.neon, gold), ends: end <= t + fall, t }); g.globalAlpha = 1; }
    } else if (note.end && flows) {
      // 흐름돌: 옆 줄로 휘는 띠
      const from = held || loose ? Math.max(t, note.t) : note.t, to = Math.min(end, t + fall), N = 12, r = laneW * 0.3;
      if (to > from) {
        const spots = Array.from({ length: N + 1 }, (_, i) => { const time = from + ((to - from) * i) / N, c = at(time); return { x: xOf(laneOf(note, time), c.k), y: c.y, r: r * c.k }; });
        const c = g.createLinearGradient(0, spots[N].y, 0, p.y); c.addColorStop(0, `${body}${held ? 'cc' : '66'}`); c.addColorStop(1, held ? '#c9ffe2ee' : `${body}bb`);
        g.globalAlpha = show; g.fillStyle = c; g.beginPath(); spots.forEach((o, i) => (i ? g.lineTo(o.x - o.r, o.y) : g.moveTo(o.x - o.r, o.y))); for (let i = N; i >= 0; i -= 1) g.lineTo(spots[i].x + spots[i].r, spots[i].y); g.closePath(); g.fill();
        g.strokeStyle = held ? '#ffffff' : '#c5ffdf'; g.lineWidth = 1.5; g.beginPath(); for (const side of [-1, 1]) spots.forEach((o, i) => (i ? g.lineTo(o.x + side * o.r, o.y) : g.moveTo(o.x + side * o.r, o.y))); g.stroke();
        if (end <= t + fall) { const o = spots[N]; g.save(); g.translate(o.x, o.y); lens(g, o.r * 1.35, o.r * 0.6); g.fillStyle = '#0b3b25'; g.fill(); g.strokeStyle = '#d9ffe9'; g.lineWidth = 2; g.stroke(); g.restore(); }
      }
    } else if (note.end) {
      const q = at(Math.min(end, t + fall)), r = laneW * 0.33, a = xOf(note.lane, p.k), b = xOf(note.lane, q.k);
      if (p.y > q.y) {
        const c = g.createLinearGradient(0, q.y, 0, p.y); c.addColorStop(0, held ? (gold ? '#ffe08acc' : '#f0c9ffcc') : `${body}66`); c.addColorStop(1, held ? (gold ? '#ff7fbcee' : '#e08bffee') : `${body}bb`);
        g.globalAlpha = show; g.fillStyle = c; g.beginPath(); g.moveTo(a - r * p.k, p.y); g.lineTo(a + r * p.k, p.y); g.lineTo(b + r * q.k, q.y); g.lineTo(b - r * q.k, q.y); g.closePath(); g.fill();
        g.strokeStyle = held ? '#ffffff' : gold ? '#ffc2de' : '#e6b8ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a - r * p.k, p.y); g.lineTo(b - r * q.k, q.y); g.moveTo(a + r * p.k, p.y); g.lineTo(b + r * q.k, q.y); g.stroke();
        if (end <= t + fall) { g.fillStyle = gold ? '#ffe9a8' : '#f3d9ff'; g.fillRect(b - r * q.k, q.y - 3 * q.k, r * 2 * q.k, 6 * q.k); }
      }
    }
    g.globalAlpha = show; stamp(g, look.note, keyOf(note), laneW, dpr, tint.neon, gold, xOf(head, p.k), p.y, p.k, t + note.t); if (note.dir) arrows(g, look.note, xOf(head, p.k), p.y, p.k, laneW, note.dir, pulse); g.globalAlpha = 1;
  }

  // 맞은 자리에서 터지는 빛
  g.globalCompositeOperation = 'lighter';
  for (const l of run.live) if (l.finger !== null) { const z = laneW * (1.5 + pulse * 0.4); g.globalAlpha = 0.7; g.drawImage(light(design.ink ? noteInk(look.note, keyOf(l.note), tint.neon, fever).rim : l.note.toLane !== undefined ? FLOW : l.note.dir ? flickRim(l.note.dir) : fever ? HOT : HOLD), xOf(laneOf(l.note, t), 1) - z / 2, line - z / 2, z, z); }
  for (const e of s.fx) {
    const a = (real - e.at) / 340;
    if (a >= 1 || e.judge === 'miss') continue;
    const x = xOf(e.lane, 1), o = 1 - (1 - a) ** 3, z = laneW * (1.3 + o), up = laneW * 2.6 * (1 - a * 0.3);
    g.globalAlpha = (1 - a) * (design.burst ? 0.6 : 0.95); g.drawImage(light(GLOW[e.judge]), x - z / 2, line - z / 2, z, z);
    if (design.burst) { design.burst(g, { f, x, lane: e.lane, a, o, glow: GLOW[e.judge], best: e.judge === 'perfect', fever, dpr }); g.globalAlpha = 1; }
    else if (!fever) { g.globalAlpha = (1 - a) * 0.55; g.drawImage(light(GLOW[e.judge]), x - laneW * 0.28, line - up, laneW * 0.56, up * 1.25); }
    if (e.dir) { const len = laneW * (0.6 + o * 1.1), b = x + e.dir * o * laneW * 0.7, c = g.createLinearGradient(b - e.dir * len, 0, b, 0); c.addColorStop(0, `${flickRim(e.dir)}00`); c.addColorStop(1, flickHi(e.dir)); g.globalAlpha = 1 - a; g.fillStyle = c; g.fillRect(Math.min(b, b - e.dir * len), line - 5 * (1 - a) - 1, len, 10 * (1 - a) + 2); }
    if (design.burst) continue;
    g.globalAlpha = 1 - a; g.strokeStyle = GLOW[e.judge]; g.lineWidth = 3 * (1 - a) + 0.5;
    g.save(); g.translate(x, line); lens(g, laneW * (0.46 + o * 0.34), laneW * (0.19 + o * 0.2)); g.stroke(); g.restore();
    // 피버: 조각이 누르는 칸 쪽으로 팡 튀어요 (내려오는 노트는 가리지 않게 아래로)
    if (fever) for (let i = 0; i < 9; i += 1) { const q = Math.PI * (0.06 + i * 0.11), d = laneW * (0.35 + o * (0.85 + (i % 3) * 0.3)), z2 = 6 * (1 - a) + 1.5; g.fillStyle = skin.spark[(i + e.lane) % skin.spark.length]; g.fillRect(x + Math.cos(q) * d - z2 / 2, line + Math.sin(q) * d - z2 / 2, z2, z2); }
    if (e.judge === 'perfect') { g.fillStyle = '#ffffff'; for (let i = 0; i < 7; i += 1) { const q = Math.PI * (1.08 + i * 0.14), d = laneW * (0.35 + o * (0.7 + (i % 3) * 0.22)); g.fillRect(x + Math.cos(q) * d - 1.5, line + Math.sin(q) * d - 1.5, 3, 3); } }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
