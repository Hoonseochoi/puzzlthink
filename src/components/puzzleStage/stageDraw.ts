// 무대 그림. 한 프레임을 통째로 다시 그려요. 돌은 처음 한 번만 그려 두고 찍어요 (휴대폰에서 매번 번짐을 그리면 느려요).
import type { Judge } from '@/lib/stage/play';
import type { Run } from './stageEngine';

export type Fx = { lane: number; judge: Judge; at: number; dt: number };
export type Field = { w: number; h: number; x: number; laneW: number; line: number };
export const JUDGE_COLOR: Record<Judge, string> = { perfect: '#7dffc6', great: '#8fd0ff', good: '#ffd45e', miss: '#ff8da8' };
/** 속도 1.0에서 노트가 위에서 판정선까지 내려오는 시간 (초). */
const FALL = 1.8;

export function fieldOf(w: number, h: number): Field {
  const width = Math.min(w - 16, 460), x = (w - width) / 2;
  return { w, h, x, laneW: width / 4, line: Math.round(h * 0.8) };
}

const sprites = new Map<string, HTMLCanvasElement>();
function stone(kind: 'tap' | 'hold', r: number, dpr: number): HTMLCanvasElement {
  const key = `${kind}:${r}:${dpr}`, old = sprites.get(key);
  if (old) return old;
  const c = document.createElement('canvas'), s = r * 2 + 16;
  c.width = c.height = Math.ceil(s * dpr);
  const g = c.getContext('2d')!; g.scale(dpr, dpr); g.translate(s / 2, s / 2);
  const [a, b, d, rim] = kind === 'tap' ? ['#ffffff', '#e3f3ff', '#7fb6f2', '#2a8cff'] : ['#f6e6ff', '#c58bff', '#7b3fd4', '#efd6ff'];
  g.shadowColor = rim; g.shadowBlur = 7 * dpr;
  const f = g.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.1, 0, 0, r);
  f.addColorStop(0, a); f.addColorStop(0.55, b); f.addColorStop(1, d);
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.shadowBlur = 0; g.lineWidth = 2; g.strokeStyle = rim; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.44, r * 0.26, r * 0.15, -0.6, 0, 7); g.fill();
  if (sprites.size > 12) sprites.clear();
  sprites.set(key, c);
  return c;
}

type Scene = { run: Run; t: number; speed: number; beat: number; offset: number; pressed: readonly number[]; fx: readonly Fx[]; words: Record<Judge, string>; early: string; late: string; combo: string };

export function draw(g: CanvasRenderingContext2D, f: Field, dpr: number, s: Scene) {
  const { x, laneW, line, w, h } = f, { t, run } = s, fever = run.fever(t), fall = FALL / s.speed, px = line / fall;
  const pulse = 1 - ((((t - s.offset) / s.beat) % 1) + 1) % 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  if (fever) { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, `rgba(255,111,174,${0.3 + pulse * 0.2})`); b.addColorStop(1, 'rgba(255,212,94,.1)'); g.fillStyle = b; g.fillRect(0, 0, w, h); }
  g.fillStyle = 'rgba(12,8,30,.5)'; g.fillRect(x, 0, laneW * 4, h);
  for (let i = 0; i < 4; i += 1) {
    if (!s.pressed.includes(i)) continue;
    const b = g.createLinearGradient(0, line - h * 0.45, 0, line); b.addColorStop(0, 'rgba(190,150,255,0)'); b.addColorStop(1, 'rgba(190,150,255,.38)');
    g.fillStyle = b; g.fillRect(x + i * laneW, 0, laneW, line);
  }
  g.strokeStyle = 'rgba(200,180,255,.2)'; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= 4; i += 1) { g.moveTo(x + i * laneW, 0); g.lineTo(x + i * laneW, h); }
  g.stroke();
  // 마디 줄
  g.strokeStyle = 'rgba(200,180,255,.15)'; g.beginPath();
  for (let k = Math.ceil((t - s.offset) / (s.beat * 4)); ; k += 1) { const y = line - (s.offset + k * s.beat * 4 - t) * px; if (y < 0) break; g.moveTo(x, y); g.lineTo(x + laneW * 4, y); }
  g.stroke();

  const r = Math.round(Math.min(laneW * 0.39, 36));
  // 치는 자리
  g.fillStyle = fever ? '#ffd45e' : '#ff9ed8'; g.globalAlpha = 0.7 + pulse * 0.3; g.fillRect(x, line - 1.5, laneW * 4, 3); g.globalAlpha = 1;
  for (let i = 0; i < 4; i += 1) { g.beginPath(); g.arc(x + (i + 0.5) * laneW, line, r + 2, 0, 7); g.lineWidth = 2.5; g.strokeStyle = s.pressed.includes(i) ? '#fff' : 'rgba(255,255,255,.36)'; g.stroke(); }

  for (let k = run.live.length - 1; k >= 0; k -= 1) {
    const l = run.live[k], n = l.note, end = n.end ?? n.t;
    if (n.t > t + fall + 0.1 || end < t - 0.3) continue;
    const gone = l.head !== null && l.head !== 'miss' && l.finger === null, cx = x + (n.lane + 0.5) * laneW;
    if (gone) continue;
    const y = line - (n.t - t) * px, missed = l.head === 'miss';
    if (n.end) {
      const held = l.finger !== null, top = line - (end - t) * px, bot = held ? line : y;
      g.globalAlpha = missed ? 0.22 : 1;
      if (bot > top) {
        g.lineCap = 'round'; g.strokeStyle = held ? 'rgba(229,170,255,.9)' : 'rgba(176,107,255,.55)'; g.lineWidth = r * (held ? 1.3 : 1.15);
        g.beginPath(); g.moveTo(cx, bot); g.lineTo(cx, top); g.stroke();
        g.beginPath(); g.arc(cx, top, r * 0.42, 0, 7); g.fillStyle = '#f3e2ff'; g.fill();
      }
      const p = stone('hold', r, dpr), z = r * 2 + 16; g.drawImage(p, cx - z / 2, bot - z / 2, z, z);
      g.globalAlpha = 1;
    } else {
      if (missed && t - n.t > 0.25) continue;
      g.globalAlpha = missed ? 0.25 : 1;
      const p = stone('tap', r, dpr), z = r * 2 + 16; g.drawImage(p, cx - z / 2, y - z / 2, z, z);
      g.globalAlpha = 1;
    }
  }

  const real = performance.now();
  let last: Fx | null = null;
  for (const e of s.fx) {
    const a = (real - e.at) / 320;
    if (!last || e.at >= last.at) last = e;
    if (a >= 1 || e.judge === 'miss') continue;
    const cx = x + (e.lane + 0.5) * laneW, o = 1 - (1 - a) ** 3;
    g.globalAlpha = 1 - a; g.strokeStyle = JUDGE_COLOR[e.judge]; g.lineWidth = 5 * (1 - a) + 1;
    g.beginPath(); g.arc(cx, line, r * (1 + o * 0.95), 0, 7); g.stroke();
    if (e.judge === 'perfect') { g.fillStyle = '#fff'; for (let i = 0; i < 6; i += 1) { const q = (i * Math.PI) / 3 + 0.4, d = r * (1 + o * 1.35); g.beginPath(); g.arc(cx + Math.cos(q) * d, line + Math.sin(q) * d, 3 * (1 - a) + 0.5, 0, 7); g.fill(); } }
    g.globalAlpha = 1;
  }

  g.textAlign = 'center';
  const cx = w / 2;
  if (run.combo >= 5) {
    const pop = last ? Math.max(0, 1 - (real - last.at) / 110) : 0;
    g.fillStyle = fever ? 'rgba(255,224,130,.95)' : 'rgba(255,255,255,.88)';
    g.font = `900 ${Math.round(54 * (1 + pop * 0.12))}px system-ui, sans-serif`; g.fillText(String(run.combo), cx, h * 0.33);
    g.font = '800 12px system-ui, sans-serif'; g.fillStyle = 'rgba(210,190,255,.9)'; g.fillText(s.combo, cx, h * 0.33 + 20);
  }
  if (last) {
    const a = (real - last.at) / 520;
    if (a < 1) {
      g.globalAlpha = 1 - a ** 3; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(12,8,30,.85)'; g.fillStyle = JUDGE_COLOR[last.judge];
      const y = line - r - 62 - Math.min(1, a * 5) * 6;
      g.font = '900 27px system-ui, sans-serif'; g.strokeText(s.words[last.judge], cx, y); g.fillText(s.words[last.judge], cx, y);
      if (last.judge === 'great' || last.judge === 'good') { g.font = '800 12px system-ui, sans-serif'; g.lineWidth = 4; const m = last.dt < 0 ? s.early : s.late; g.strokeText(m, cx, y + 18); g.fillText(m, cx, y + 18); }
      g.globalAlpha = 1;
    }
  }
}
