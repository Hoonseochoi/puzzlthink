// 무대 그림. 한 프레임을 통째로 다시 그려요. 노트가 멀리서 달려오는 원근 레일이고, 번짐이 들어가는 것(레일·노트·불빛)은 미리 그려 두고 찍어요 (휴대폰에서 매번 번짐을 그리면 느려요).
// 치는 중에는 읽을 글을 두지 않아요: 숫자와 판정 한 마디뿐이고, 피버까지 얼마나 남았는지는 양쪽 레일이 차오르는 걸로 보여요.
// 피버의 화려함은 레일 바깥에만 둬요 (폭죽, 무지개 테두리). 노트가 내려오는 안쪽은 오히려 더 어둡고 조용해야 치기 편해요 (오너 12/28).
import { snap, type Grid } from '@/lib/stage/chart';
import { FEVER_BARS, FEVER_COMBO, type Judge } from '@/lib/stage/play';
import type { Note, NoteKind } from '@/lib/stage/chart';
import type { Run } from './stageEngine';

export type Fx = { lane: number; judge: Judge; at: number; /** 튕김돌을 민 쪽 */ dir?: -1 | 1 };
export type Field = { w: number; h: number; x: number; laneW: number; line: number };
export type Tint = { line: string; neon: string };
const WORD: Record<Judge, string> = { perfect: 'PERFECT', great: 'GREAT', good: 'GOOD', miss: 'MISS' };
const GLOW: Record<Judge, string> = { perfect: '#fff3b0', great: '#7dffc6', good: '#7cc7ff', miss: '#ff5c7a' };
const GOLD = '#ffd45e', HOLD = '#c26bff', HOT = '#ff3d9a', PARTY = '#8f5bff', FLOW = '#2fe08a';
/** 피버가 터지고 레일이 아래에서 위로 다 바뀌기까지 (초). */
const SWEEP = 0.55;
/** 원근의 세기: 맨 위 레일 폭이 판정선 폭의 1/(1+DEEP). */
const DEEP = 1.25;
const FONT = 'system-ui, -apple-system, sans-serif';

/** 튕김돌은 왼쪽이 빨강, 오른쪽이 파랑이에요 (테두리 · 위 · 아래). 모양도 가는 쪽이 뾰족해요. */
const FLICKS = { left: ['#ff4747', '#ff8a7a', '#e01f2d'], right: ['#2f86ff', '#7fc0ff', '#1257e6'] }, flickOf = (dir?: number) => FLICKS[dir === 1 ? 'right' : 'left'];
export function fieldOf(w: number, h: number): Field {
  const width = Math.min(w - 20, 480), x = (w - width) / 2;
  return { w, h, x, laneW: width / 4, line: Math.round(h * 0.78) };
}
/** 높이 y에서 레일이 판정선보다 몇 배 넓은지. */
const widthAt = (f: Field, y: number) => ((y / f.line) * DEEP + 1) / (1 + DEEP);
/** 화면의 이 자리는 몇 번 줄인지. 눈에 보이는 칸과 똑같이 갈려요: 판정선 아래 칸은 바닥까지 전부, 위쪽도 줄을 따라 받아요. 레일 밖은 가까운 줄이에요. */
export const laneAt = (f: Field, x: number, y: number) => Math.min(3, Math.max(0, Math.floor((x - f.w / 2) / (f.laneW * widthAt(f, y)) + 2)));

/** 깊이 z (0 판정선, 1 맨 위) → 크기와 높이. */
const scaleAt = (z: number) => 1 / (1 + DEEP * Math.max(-0.35, z));
const heightAt = (f: Field, s: number) => f.line * (((1 + DEEP) * s - 1) / DEEP);

const sheets = new Map<string, HTMLCanvasElement>();
function sheet(key: string, w: number, h: number, dpr: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const k = `${key}:${w}:${h}:${dpr}`, old = sheets.get(k);
  if (old) return old;
  if (sheets.size > 24) sheets.clear();
  const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d')!; g.scale(dpr, dpr); paint(g); sheets.set(k, c);
  return c;
}

/** 레일 바닥, 양쪽 네온, 판정선. 크기나 색이 바뀔 때만 다시 그려요. */
function rail(f: Field, dpr: number, tint: Tint, fever: boolean) {
  return sheet(`rail:${fever}:${tint.line}:${tint.neon}:${f.line}`, f.w, f.h, dpr, (g) => {
    const cx = f.w / 2, half = f.laneW * 2, top = 1 / (1 + DEEP), foot = widthAt(f, f.h), side = (s: number, k: number) => cx + half * s * k;
    const path = () => { g.beginPath(); g.moveTo(side(top, -1), 0); g.lineTo(side(top, 1), 0); g.lineTo(side(foot, 1), f.h); g.lineTo(side(foot, -1), f.h); g.closePath(); };
    const floor = g.createLinearGradient(0, 0, 0, f.h);
    floor.addColorStop(0, `rgba(4,6,14,${fever ? 0.78 : 0.35})`); floor.addColorStop(0.35, `rgba(4,6,14,${fever ? 0.88 : 0.72})`); floor.addColorStop(1, `rgba(4,6,14,${fever ? 0.94 : 0.9})`);
    path(); g.fillStyle = floor; g.fill();
    const warm = g.createLinearGradient(0, f.line * 0.45, 0, f.line);
    warm.addColorStop(0, `${fever ? PARTY : tint.neon}00`); warm.addColorStop(1, fever ? `${PARTY}2e` : `${tint.neon}38`);
    path(); g.fillStyle = warm; g.fill();
    // 줄 사이: 위로 갈수록 사라져요
    const thin = g.createLinearGradient(0, 0, 0, f.line); thin.addColorStop(0, 'rgba(255,255,255,0)'); thin.addColorStop(1, 'rgba(255,255,255,.26)');
    g.strokeStyle = thin; g.lineWidth = 1; g.beginPath();
    for (const k of [-0.5, 0, 0.5]) { g.moveTo(side(top, k), 0); g.lineTo(side(foot, k), f.h); }
    g.stroke();
    // 누르는 칸: 판정선 아래 전부
    const pad = g.createLinearGradient(0, f.line, 0, f.h); pad.addColorStop(0, `${fever ? PARTY : tint.neon}${fever ? '6b' : '4d'}`); pad.addColorStop(1, `${fever ? PARTY : tint.neon}${fever ? '2b' : '14'}`);
    for (let i = -2; i < 2; i += 1) { g.beginPath(); g.moveTo(cx + (i * f.laneW + 3), f.line + 6); g.lineTo(cx + ((i + 1) * f.laneW - 3), f.line + 6); g.lineTo(cx + ((i + 1) * f.laneW * foot - 3), f.h); g.lineTo(cx + (i * f.laneW * foot + 3), f.h); g.closePath(); g.fillStyle = pad; g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.stroke(); }
    // 양쪽 네온
    const edge = g.createLinearGradient(0, 0, 0, f.h); edge.addColorStop(0, `${tint.neon}00`); edge.addColorStop(0.3, `${tint.neon}aa`); edge.addColorStop(1, tint.neon);
    g.strokeStyle = edge; g.shadowColor = tint.neon; g.shadowBlur = 14 * dpr; g.lineWidth = 2;
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(side(top, k), 0); g.lineTo(side(foot, k), f.h); g.stroke(); }
    // 판정선: 가운데가 하얗게 타고 양옆이 색으로 번져요
    const c = fever ? GOLD : tint.line, bar = g.createLinearGradient(side(1, -1), 0, side(1, 1), 0);
    bar.addColorStop(0, c); bar.addColorStop(0.5, '#ffffff'); bar.addColorStop(1, c);
    g.shadowColor = c; g.shadowBlur = 20 * dpr; g.fillStyle = bar;
    for (let i = 0; i < 2; i += 1) g.fillRect(side(1, -1), f.line - 2, half * 2, 4);
  });
}

/** 노트: 옆에서 본 바둑돌. 납작한 렌즈 모양에 네온 테두리예요. */
function lens(g: CanvasRenderingContext2D, rx: number, ry: number) { g.beginPath(); g.moveTo(-rx, 0); g.bezierCurveTo(-rx * 0.86, -ry * 1.32, rx * 0.86, -ry * 1.32, rx, 0); g.bezierCurveTo(rx * 0.86, ry * 1.32, -rx * 0.86, ry * 1.32, -rx, 0); g.closePath(); }
/** 튕김돌: 뒤는 뭉툭하고 앞은 뾰족해요. */
function dart(g: CanvasRenderingContext2D, rx: number, ry: number, dir: number) { const x = (v: number) => v * rx * dir; g.beginPath(); g.moveTo(x(1.06), 0); g.quadraticCurveTo(x(0.5), -ry * 1.12, x(-0.1), -ry); g.lineTo(x(-0.72), -ry); g.quadraticCurveTo(x(-1), -ry, x(-1), 0); g.quadraticCurveTo(x(-1), ry, x(-0.72), ry); g.lineTo(x(-0.1), ry); g.quadraticCurveTo(x(0.5), ry * 1.12, x(1.06), 0); g.closePath(); }
const PAD = 18;
function stone(kind: NoteKind, laneW: number, dpr: number, neon: string, fever: boolean, dir?: number) {
  const rx = laneW * 0.47, ry = laneW * 0.21, w = rx * 2 + PAD * 2, h = ry * 2 + PAD * 2, rim = kind === 'flick' ? flickOf(dir)[0] : kind === 'slide' ? FLOW : kind === 'tap' ? (fever ? '#ffb01f' : neon) : fever ? HOT : HOLD;
  return sheet(`${kind}:${rim}`, w, h, dpr, (g) => {
    const shape = (a: number, b: number) => (dir ? dart(g, a, b, dir) : lens(g, a, b));
    g.translate(w / 2, h / 2); g.lineJoin = 'round';
    g.shadowColor = rim; g.shadowBlur = 13 * dpr; g.fillStyle = rim; shape(rx, ry); g.fill(); g.fill(); g.shadowBlur = 0;
    const body = g.createLinearGradient(0, -ry, 0, ry);
    if (kind === 'flick') { body.addColorStop(0, flickOf(dir)[1]); body.addColorStop(1, flickOf(dir)[2]); } else if (kind === 'slide') { body.addColorStop(0, '#e2fff0'); body.addColorStop(0.5, '#8df5bf'); body.addColorStop(1, '#12b368'); } else if (fever) { body.addColorStop(0, '#ffffff'); body.addColorStop(0.6, kind === 'tap' ? '#fffbe8' : '#ffd0e6'); body.addColorStop(1, kind === 'tap' ? '#ffdf85' : '#ff4fa3'); } else if (kind === 'tap') { body.addColorStop(0, '#ffffff'); body.addColorStop(0.5, '#ffffff'); body.addColorStop(1, '#cfe6f5'); } else { body.addColorStop(0, '#f7e4ff'); body.addColorStop(0.5, '#dc9bff'); body.addColorStop(1, '#a13df0'); }
    g.fillStyle = body; shape(rx - 3.5, ry - 3); g.fill();
    if (kind === 'flick') return;
    g.fillStyle = rim; g.globalAlpha = kind === 'tap' ? 0.9 : 1; if (kind !== 'tap') g.fillStyle = '#ffffff'; lens(g, rx * 0.4, ry * 0.16); g.fill();
  });
}
/** 튕김돌의 화살표 두 개: 돌 위에 하얗게 얹혀요. */
function arrows(g: CanvasRenderingContext2D, x: number, y: number, k: number, laneW: number, dir: number, beat: number) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#ffffff';
  for (let i = 0; i < 3; i += 1) {
    const a = laneW * k * (-0.2 + i * 0.24 + beat * 0.05) * dir, up = laneW * k * 0.115, out = laneW * k * 0.11 * dir;
    g.globalAlpha *= i === 2 ? 0.75 : 1; g.lineWidth = Math.max(2, laneW * 0.06 * k); g.beginPath(); g.moveTo(x + a, y - up); g.lineTo(x + a + out, y); g.lineTo(x + a, y + up); g.stroke();
  }
  g.lineCap = 'butt';
}
/** 흐름돌이 `time`에 어느 줄 위에 있는지 (줄 사이는 소수). 가운데에서 빠르게 넘어가요. */
export function laneOf(n: Note, time: number): number {
  if (n.toLane === undefined || !n.end) return n.lane;
  const u = Math.min(1, Math.max(0, (time - n.t) / (n.end - n.t))), v = Math.min(1, Math.max(0, (u - 0.25) / 0.6));
  return n.lane + (n.toLane - n.lane) * v * v * (3 - 2 * v);
}
/** 둥근 불빛 한 덩이 (더하기로 겹쳐 찍어요). */
const light = (color: string) => sheet(`light:${color}`, 128, 128, 1, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `${color}ff`); r.addColorStop(0.3, `${color}77`); r.addColorStop(1, `${color}00`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

type Scene = { run: Run; /** 곡의 몇 초 */ t: number; /** 노트가 맨 위에서 판정선까지 오는 시간 (초) */ fall: number; beat: number; offset: number; /** 소리가 붙는 격자 (있는 곡만) */ grid?: Grid; tint: Tint; pressed: readonly number[]; fx: readonly Fx[]; /** 키보드로 칠 때만: 칸에 적는 글자 */ keys: readonly string[] | null };

const SPARK = ['#ffd45e', '#ff7ab8', '#7df0ff', '#b79bff', '#9dffb0'];
/** 폭죽: 박마다 왼쪽과 오른쪽에서 번갈아, 마디 첫 박에는 양쪽에서 팡 터져요. 레일보다 먼저 그려서 안쪽으로는 넘어오지 않아요. */
function fireworks(g: CanvasRenderingContext2D, f: Field, t: number, beat: number, offset: number, since: number) {
  const now = (t - offset) / beat, life = 1 / beat; // 한 발은 1초
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let k = Math.floor(now); k > now - life; k -= 1) {
    if (offset + k * beat < since - beat * 0.5) break;
    const a = (now - k) / life, o = 1 - (1 - a) ** 4, first = ((k % 4) + 4) % 4 === 0;
    for (const side of first ? [-1, 1] : [k % 2 ? 1 : -1]) {
      const n = Math.abs(Math.sin(k * 12.9898 + side * 4.1)), y = f.h * (0.12 + n * 0.36), gap = Math.max(24, f.w / 2 - f.laneW * 2 * widthAt(f, y));
      const x = f.w / 2 + side * (f.w / 2 - gap + Math.min(gap * 0.55, 150)), r = Math.min(135, Math.max(62, gap * 0.95)) * (first ? 1.2 : 1), c = SPARK[((k % 5) + 5) % 5], c2 = SPARK[((k + 2) % 5 + 5) % 5];
      if (a < 0.35) { const z = r * (1.6 + a * 2); g.globalAlpha = 1 - a / 0.35; g.drawImage(light(c), x - z / 2, y - z / 2, z, z); }
      for (let ring = 0; ring < 2; ring += 1) {
        const count = ring ? 8 : 14, far = r * (ring ? 0.55 : 1), d = far * o, e = far * Math.max(0, o - 0.55 * (1 - a)), fall = r * 0.45 * a * a, color = ring ? c2 : c;
        g.globalAlpha = (1 - a) ** 0.7; g.strokeStyle = color; g.lineWidth = 4.5 * (1 - a) + 1; g.beginPath();
        for (let i = 0; i < count; i += 1) { const q = (i / count) * Math.PI * 2 + n * 3; g.moveTo(x + Math.cos(q) * e, y + Math.sin(q) * e + fall * 0.6); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d + fall); }
        g.stroke();
        const z = ring ? 12 : 17, im = light(color);
        for (let i = 0; i < count; i += 1) { const q = (i / count) * Math.PI * 2 + n * 3; g.drawImage(im, x + Math.cos(q) * d - z / 2, y + Math.sin(q) * d + fall - z / 2, z, z); }
      }
    }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.lineCap = 'butt';
}

export function draw(g: CanvasRenderingContext2D, f: Field, dpr: number, s: Scene) {
  const { w, h, line, laneW } = f, { t, run, tint } = s, fever = run.fever(t), { fall } = s, cx = w / 2, half = laneW * 2, real = performance.now();
  const pulse = (1 - ((((t - s.offset) / s.beat) % 1) + 1) % 1) ** 2;
  const at = (time: number) => { const k = scaleAt((time - t) / fall); return { k, y: heightAt(f, k) }; };
  const xOf = (lane: number, k: number) => cx + (lane - 1.5) * laneW * k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  // 레일 끝의 빛: 박마다 숨 쉬어요
  g.globalCompositeOperation = 'lighter';
  const sun = w * 1.15 * (1 + pulse * 0.08);
  g.globalAlpha = fever ? 0.22 : 0.26 + pulse * 0.2; g.drawImage(light(fever ? PARTY : tint.neon), cx - sun / 2, -sun * 0.5, sun, sun);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // 피버가 터지면 새 레일이 판정선에서 위로 쓸고 올라가요. 앞머리(front)를 지난 노트부터 금빛으로 바뀌어요
  const since = fever ? t - (run.feverUntil - FEVER_BARS * s.beat * 4) : 0, swept = Math.min(1, since / SWEEP), front = fever ? line * (1 - swept) ** 1.6 : Infinity;
  if (fever) fireworks(g, f, t, s.beat, s.offset, run.feverUntil - FEVER_BARS * s.beat * 4);
  if (!fever || swept < 1) g.drawImage(rail(f, dpr, tint, false), 0, 0, w, h);
  if (fever) {
    g.save(); g.beginPath(); g.rect(0, front, w, h - front); g.clip();
    g.drawImage(rail(f, dpr, tint, true), 0, 0, w, h);
    // 바깥 두 줄만 무지갯빛으로 흘러요
    const flow = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 6; i += 1) flow.addColorStop(i / 6, `hsl(${(((i * 50 - t * 120) % 360) + 360) % 360} 100% 68%)`);
    const top = 1 / (1 + DEEP), foot = widthAt(f, h);
    g.strokeStyle = flow;
    for (const [wide, alpha] of [[10 + pulse * 5, 0.25], [3.5, 1]]) { g.lineWidth = wide; g.globalAlpha = alpha; g.beginPath(); for (const i of [-2, 2]) { g.moveTo(cx + i * laneW * top, 0); g.lineTo(cx + i * laneW * foot, h); } g.stroke(); }
    g.restore();
    if (swept < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - swept) * 0.6; g.drawImage(light(GOLD), -w * 0.2, front - 30, w * 1.4, 60); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }

  // 박 줄과 레일 옆 불빛이 같이 달려와요
  for (let k = Math.ceil((t - s.offset) / s.beat); ; k += 1) {
    const time = snap(s.offset + k * s.beat, s.grid), z = (time - t) / fall;
    if (z > 1) break;
    const p = at(time), first = k % 4 === 0, near = 1 - z;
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
  const foot = widthAt(f, h);
  for (const lane of s.pressed) {
    const up = scaleAt(0.75), y = heightAt(f, up), b = g.createLinearGradient(0, y, 0, line); b.addColorStop(0, `${fever ? PARTY : tint.neon}00`); b.addColorStop(1, `${fever ? PARTY : tint.neon}${fever ? '66' : '88'}`);
    g.fillStyle = b; g.beginPath(); g.moveTo(cx + (lane - 2) * laneW, line); g.lineTo(cx + (lane - 1) * laneW, line); g.lineTo(cx + (lane - 1) * laneW * up, y); g.lineTo(cx + (lane - 2) * laneW * up, y); g.closePath(); g.fill();
    const p = g.createLinearGradient(0, line, 0, h); p.addColorStop(0, `${fever ? '#c9a8ff' : tint.neon}cc`); p.addColorStop(1, `${fever ? PARTY : tint.neon}40`);
    g.fillStyle = p; g.beginPath(); g.moveTo(cx + (lane - 2) * laneW + 3, line + 6); g.lineTo(cx + (lane - 1) * laneW - 3, line + 6); g.lineTo(cx + (lane - 1) * laneW * foot - 3, h); g.lineTo(cx + (lane - 2) * laneW * foot + 3, h); g.closePath(); g.fill();
  }
  if (s.keys) { g.textAlign = 'center'; g.font = `800 20px ${FONT}`; const y = (line + h) / 2 + 14, k = widthAt(f, y); s.keys.forEach((key, i) => { g.fillStyle = s.pressed.includes(i) ? '#ffffff' : 'rgba(255,255,255,.6)'; g.fillText(key, xOf(i, k), y); }); }

  // 콤보와 판정은 노트 뒤에 깔려요: 내려오는 노트를 가리지 않아요
  let last: Fx | null = null;
  for (const e of s.fx) if (!last || e.at >= last.at) last = e;
  g.textAlign = 'center'; g.lineJoin = 'round';
  if (run.combo >= 5) {
    const pop = last ? Math.max(0, 1 - (real - last.at) / 120) : 0;
    g.font = `italic 900 ${Math.round(66 * (1 + pop * 0.14))}px ${FONT}`; g.globalAlpha = fever ? 0.45 : 0.92;
    const c = g.createLinearGradient(0, h * 0.27, 0, h * 0.35); c.addColorStop(0, '#ffffff'); c.addColorStop(1, fever ? GOLD : tint.neon);
    g.fillStyle = c; g.fillText(String(run.combo), cx - 3, h * 0.345); g.globalAlpha = 1;
  }
  if (last && real - last.at < 460) {
    const a = (real - last.at) / 460, big = 1 + Math.max(0, 1 - a * 6) * 0.3, y = h * 0.345 + 38;
    g.globalAlpha = 1 - a ** 4; g.font = `italic 900 ${Math.round(27 * big)}px ${FONT}`; g.lineWidth = 5; g.strokeStyle = 'rgba(4,6,14,.8)'; g.strokeText(WORD[last.judge], cx - 2, y);
    if (last.judge === 'perfect') { const c = g.createLinearGradient(cx - 62, 0, cx + 62, 0); c.addColorStop(0, '#7df0ff'); c.addColorStop(0.5, '#fff7c2'); c.addColorStop(1, '#ff9be0'); g.fillStyle = c; } else g.fillStyle = GLOW[last.judge];
    g.fillText(WORD[last.judge], cx - 2, y); g.globalAlpha = 1;
  }

  // 피버가 터지는 순간에만 한 번. 노트 뒤에 깔려요
  if (fever && since < 0.9) {
    const a = since / 0.9, y = h * 0.2; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; g.font = `italic 900 ${Math.round(58 * (1 + Math.max(0, 1 - a * 7) * 0.5))}px ${FONT}`;
    const c = g.createLinearGradient(cx - 110, 0, cx + 110, 0); c.addColorStop(0, '#ff5fa2'); c.addColorStop(0.5, '#fff3b0'); c.addColorStop(1, '#ff8a2a');
    g.lineWidth = 8; g.strokeStyle = 'rgba(4,6,14,.75)'; g.strokeText('FEVER', cx - 3, y); g.fillStyle = c; g.fillText('FEVER', cx - 3, y); g.globalAlpha = 1;
  }

  // 치는 자리
  g.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) { g.save(); g.translate(xOf(i, 1), line); lens(g, laneW * 0.47, laneW * 0.21); g.fillStyle = 'rgba(4,6,14,.55)'; g.fill(); g.strokeStyle = s.pressed.includes(i) ? '#ffffff' : 'rgba(255,255,255,.5)'; g.stroke(); g.restore(); }

  // 쌍돌: 같이 치는 두 노트를 줄로 이어요
  for (let n = 1; n < run.live.length; n += 1) {
    const a = run.live[n - 1], b = run.live[n];
    if (b.note.t > t + fall) break;
    if (!a.note.chord || !b.note.chord || b.note.t - a.note.t > 0.002 || a.head !== null || b.head !== null) continue;
    const p = at(a.note.t), x1 = xOf(a.note.lane, p.k), x2 = xOf(b.note.lane, p.k);
    g.globalAlpha = Math.min(1, (1 - (a.note.t - t) / fall) * 7); g.fillStyle = p.y >= front ? GOLD : '#ffffff'; g.fillRect(x1, p.y - 2.5 * p.k, x2 - x1, 5 * p.k); g.globalAlpha = 1;
  }
  for (let n = run.live.length - 1; n >= 0; n -= 1) {
    const l = run.live[n], note = l.note, end = note.end ?? note.t;
    if (note.t > t + fall || end < t - 0.3) continue;
    // loose: 머리를 놓쳤거나 중간에 뗀 이음돌. 선에 걸린 채 흐리게 남아서 다시 탈 수 있어요
    const held = l.finger !== null, loose = !!note.end && l.head !== null && l.tail === null && !held, missed = loose || l.head === 'miss' && !held;
    if (l.tail !== null || (l.head !== null && !missed && !held) || (missed && !note.end && t - note.t > 0.25)) continue;
    const p = at(held || loose ? Math.max(t, note.t) : note.t), show = Math.min(1, (1 - (note.t - t) / fall) * 7) * (loose ? 0.5 : missed ? 0.25 : 1), gold = p.y >= front, flows = note.toLane !== undefined, body = flows ? FLOW : gold ? HOT : HOLD, head = laneOf(note, held || loose ? t : note.t);
    if (note.end && flows) {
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
    const img = stone(note.kind, laneW, dpr, tint.neon, gold, note.dir), iw = (img.width / dpr) * p.k, ih = (img.height / dpr) * p.k;
    g.globalAlpha = show; g.drawImage(img, xOf(head, p.k) - iw / 2, p.y - ih / 2, iw, ih); if (note.dir) arrows(g, xOf(head, p.k), p.y, p.k, laneW, note.dir, pulse); g.globalAlpha = 1;
  }

  // 맞은 자리에서 터지는 빛
  g.globalCompositeOperation = 'lighter';
  for (const l of run.live) if (l.finger !== null) { const z = laneW * (1.5 + pulse * 0.4); g.globalAlpha = 0.7; g.drawImage(light(l.note.toLane !== undefined ? FLOW : l.note.dir ? flickOf(l.note.dir)[0] : fever ? HOT : HOLD), xOf(laneOf(l.note, t), 1) - z / 2, line - z / 2, z, z); }
  for (const e of s.fx) {
    const a = (real - e.at) / 340;
    if (a >= 1 || e.judge === 'miss') continue;
    const x = xOf(e.lane, 1), o = 1 - (1 - a) ** 3, z = laneW * (1.3 + o), up = laneW * 2.6 * (1 - a * 0.3);
    g.globalAlpha = (1 - a) * 0.95; g.drawImage(light(GLOW[e.judge]), x - z / 2, line - z / 2, z, z);
    if (!fever) { g.globalAlpha = (1 - a) * 0.55; g.drawImage(light(GLOW[e.judge]), x - laneW * 0.28, line - up, laneW * 0.56, up * 1.25); }
    if (e.dir) { const len = laneW * (0.6 + o * 1.1), b = x + e.dir * o * laneW * 0.7, c = g.createLinearGradient(b - e.dir * len, 0, b, 0); c.addColorStop(0, `${flickOf(e.dir)[0]}00`); c.addColorStop(1, flickOf(e.dir)[1]); g.globalAlpha = 1 - a; g.fillStyle = c; g.fillRect(Math.min(b, b - e.dir * len), line - 5 * (1 - a) - 1, len, 10 * (1 - a) + 2); }
    g.globalAlpha = 1 - a; g.strokeStyle = GLOW[e.judge]; g.lineWidth = 3 * (1 - a) + 0.5;
    g.save(); g.translate(x, line); lens(g, laneW * (0.46 + o * 0.34), laneW * (0.19 + o * 0.2)); g.stroke(); g.restore();
    // 피버: 조각이 누르는 칸 쪽으로 팡 튀어요 (내려오는 노트는 가리지 않게 아래로)
    if (fever) for (let i = 0; i < 9; i += 1) { const q = Math.PI * (0.06 + i * 0.11), d = laneW * (0.35 + o * (0.85 + (i % 3) * 0.3)), z2 = 6 * (1 - a) + 1.5; g.fillStyle = SPARK[(i + e.lane) % SPARK.length]; g.fillRect(x + Math.cos(q) * d - z2 / 2, line + Math.sin(q) * d - z2 / 2, z2, z2); }
    if (e.judge === 'perfect') { g.fillStyle = '#ffffff'; for (let i = 0; i < 7; i += 1) { const q = Math.PI * (1.08 + i * 0.14), d = laneW * (0.35 + o * (0.7 + (i % 3) * 0.22)); g.fillRect(x + Math.cos(q) * d - 1.5, line + Math.sin(q) * d - 1.5, 3, 3); } }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
