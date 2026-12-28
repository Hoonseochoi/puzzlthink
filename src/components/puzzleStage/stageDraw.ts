// 무대 그림. 한 프레임을 통째로 다시 그려요. 노트가 멀리서 달려오는 원근 레일이고, 번짐이 들어가는 것(레일·노트·불빛)은 미리 그려 두고 찍어요 (휴대폰에서 매번 번짐을 그리면 느려요).
// 치는 중에는 읽을 글을 두지 않아요: 숫자와 판정 한 마디뿐이고, 피버까지 얼마나 남았는지는 양쪽 레일이 차오르는 걸로 보여요.
import { FEVER_BARS, FEVER_COMBO, type Judge } from '@/lib/stage/play';
import type { Run } from './stageEngine';

export type Fx = { lane: number; judge: Judge; at: number };
export type Field = { w: number; h: number; x: number; laneW: number; line: number };
export type Tint = { line: string; neon: string };
const WORD: Record<Judge, string> = { perfect: 'PERFECT', great: 'GREAT', good: 'GOOD', miss: 'MISS' };
const GLOW: Record<Judge, string> = { perfect: '#fff3b0', great: '#7dffc6', good: '#7cc7ff', miss: '#ff5c7a' };
const GOLD = '#ffd45e', HOLD = '#c26bff', HOT = '#ff3d9a';
/** 피버가 터지고 레일이 아래에서 위로 다 바뀌기까지 (초). */
const SWEEP = 0.55;
/** 원근의 세기: 맨 위 레일 폭이 판정선 폭의 1/(1+DEEP). */
const DEEP = 1.25;
const FONT = 'system-ui, -apple-system, sans-serif';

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
    floor.addColorStop(0, 'rgba(4,6,14,.35)'); floor.addColorStop(0.35, 'rgba(4,6,14,.72)'); floor.addColorStop(1, 'rgba(4,6,14,.9)');
    path(); g.fillStyle = floor; g.fill();
    const warm = g.createLinearGradient(0, f.line * 0.45, 0, f.line);
    warm.addColorStop(0, `${fever ? '#7a2cff' : tint.neon}00`); warm.addColorStop(1, fever ? `${HOT}5c` : `${tint.neon}38`);
    path(); g.fillStyle = warm; g.fill();
    // 줄 사이: 위로 갈수록 사라져요
    const thin = g.createLinearGradient(0, 0, 0, f.line); thin.addColorStop(0, 'rgba(255,255,255,0)'); thin.addColorStop(1, 'rgba(255,255,255,.26)');
    g.strokeStyle = thin; g.lineWidth = 1; g.beginPath();
    for (const k of [-0.5, 0, 0.5]) { g.moveTo(side(top, k), 0); g.lineTo(side(foot, k), f.h); }
    g.stroke();
    // 누르는 칸: 판정선 아래 전부
    const pad = g.createLinearGradient(0, f.line, 0, f.h); pad.addColorStop(0, `${fever ? HOT : tint.neon}4d`); pad.addColorStop(1, `${fever ? HOT : tint.neon}14`);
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
const PAD = 18;
function stone(kind: 'tap' | 'hold', laneW: number, dpr: number, neon: string, fever: boolean) {
  const rx = laneW * 0.47, ry = laneW * 0.21, w = rx * 2 + PAD * 2, h = ry * 2 + PAD * 2, rim = kind === 'tap' ? (fever ? '#ff9a1f' : neon) : fever ? HOT : HOLD;
  return sheet(`${kind}:${rim}`, w, h, dpr, (g) => {
    g.translate(w / 2, h / 2); g.lineJoin = 'round';
    g.shadowColor = rim; g.shadowBlur = 13 * dpr; g.fillStyle = rim; lens(g, rx, ry); g.fill(); g.fill(); g.shadowBlur = 0;
    const body = g.createLinearGradient(0, -ry, 0, ry);
    if (fever) { body.addColorStop(0, '#ffffff'); body.addColorStop(0.45, kind === 'tap' ? '#fff0a8' : '#ffd0e6'); body.addColorStop(1, kind === 'tap' ? '#ffc21f' : '#ff4fa3'); } else if (kind === 'tap') { body.addColorStop(0, '#ffffff'); body.addColorStop(0.5, '#ffffff'); body.addColorStop(1, '#cfe6f5'); } else { body.addColorStop(0, '#f7e4ff'); body.addColorStop(0.5, '#dc9bff'); body.addColorStop(1, '#a13df0'); }
    g.fillStyle = body; lens(g, rx - 3.5, ry - 3); g.fill();
    g.fillStyle = rim; g.globalAlpha = kind === 'tap' ? 0.9 : 1; if (kind === 'hold') g.fillStyle = '#ffffff'; lens(g, rx * 0.4, ry * 0.16); g.fill();
  });
}
/** 둥근 불빛 한 덩이 (더하기로 겹쳐 찍어요). */
const light = (color: string) => sheet(`light:${color}`, 128, 128, 1, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `${color}ff`); r.addColorStop(0.3, `${color}77`); r.addColorStop(1, `${color}00`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

type Scene = { run: Run; /** 곡의 몇 초 */ t: number; /** 노트가 맨 위에서 판정선까지 오는 시간 (초) */ fall: number; beat: number; offset: number; tint: Tint; pressed: readonly number[]; fx: readonly Fx[]; /** 키보드로 칠 때만: 칸에 적는 글자 */ keys: readonly string[] | null };

export function draw(g: CanvasRenderingContext2D, f: Field, dpr: number, s: Scene) {
  const { w, h, line, laneW } = f, { t, run, tint } = s, fever = run.fever(t), { fall } = s, cx = w / 2, half = laneW * 2, real = performance.now();
  const pulse = (1 - ((((t - s.offset) / s.beat) % 1) + 1) % 1) ** 2;
  const at = (time: number) => { const k = scaleAt((time - t) / fall); return { k, y: heightAt(f, k) }; };
  const xOf = (lane: number, k: number) => cx + (lane - 1.5) * laneW * k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  // 레일 끝의 빛: 박마다 숨 쉬어요
  g.globalCompositeOperation = 'lighter';
  const sun = w * (fever ? 1.5 : 1.15) * (1 + pulse * 0.08);
  g.globalAlpha = (fever ? 0.5 : 0.26) + pulse * 0.2; g.drawImage(light(fever ? HOT : tint.neon), cx - sun / 2, -sun * 0.5, sun, sun);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // 피버가 터지면 새 레일이 판정선에서 위로 쓸고 올라가요. 앞머리(front)를 지난 노트부터 금빛으로 바뀌어요
  const since = fever ? t - (run.feverUntil - FEVER_BARS * s.beat * 4) : 0, swept = Math.min(1, since / SWEEP), front = fever ? line * (1 - swept) ** 1.6 : Infinity;
  if (!fever || swept < 1) g.drawImage(rail(f, dpr, tint, false), 0, 0, w, h);
  if (fever) {
    g.save(); g.beginPath(); g.rect(0, front, w, h - front); g.clip();
    g.drawImage(rail(f, dpr, tint, true), 0, 0, w, h);
    // 줄이 무지갯빛으로 흘러요
    const flow = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 6; i += 1) flow.addColorStop(i / 6, `hsl(${(((i * 50 - t * 260) % 360) + 360) % 360} 100% 66%)`);
    const top = 1 / (1 + DEEP), foot = widthAt(f, h);
    g.strokeStyle = flow; g.globalCompositeOperation = 'lighter';
    for (const [wide, alpha] of [[7 + pulse * 6, 0.22], [2, 0.9]]) { g.lineWidth = wide; g.globalAlpha = alpha; g.beginPath(); for (let i = -2; i <= 2; i += 1) { g.moveTo(cx + i * laneW * top, 0); g.lineTo(cx + i * laneW * foot, h); } g.stroke(); }
    // 불티가 위로 날려요
    for (let i = 0; i < 18; i += 1) { const a = (t * (0.35 + (i % 5) * 0.09) + i * 0.377) % 1, y = line * (1 - a), k = widthAt(f, y), x = cx + ((((i * 0.618) % 1) - 0.5) * 4.3 + Math.sin(t * 3 + i) * 0.08) * laneW * k, z = (10 + (i % 3) * 6) * k; g.globalAlpha = Math.sin(a * Math.PI) * 0.85; g.drawImage(light(i % 2 ? GOLD : HOT), x - z / 2, y - z / 2, z, z); }
    g.restore();
    if (swept < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - swept * 0.6; g.drawImage(light(GOLD), -w * 0.2, front - 46, w * 1.4, 92); g.fillStyle = '#ffffff'; g.fillRect(0, front - 1.5, w, 3); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }

  // 박 줄과 레일 옆 불빛이 같이 달려와요
  for (let k = Math.ceil((t - s.offset) / s.beat); ; k += 1) {
    const time = s.offset + k * s.beat, z = (time - t) / fall;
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
    const up = scaleAt(0.75), y = heightAt(f, up), b = g.createLinearGradient(0, y, 0, line); b.addColorStop(0, `${fever ? GOLD : tint.neon}00`); b.addColorStop(1, `${fever ? GOLD : tint.neon}88`);
    g.fillStyle = b; g.beginPath(); g.moveTo(cx + (lane - 2) * laneW, line); g.lineTo(cx + (lane - 1) * laneW, line); g.lineTo(cx + (lane - 1) * laneW * up, y); g.lineTo(cx + (lane - 2) * laneW * up, y); g.closePath(); g.fill();
    const p = g.createLinearGradient(0, line, 0, h); p.addColorStop(0, `${fever ? GOLD : tint.neon}cc`); p.addColorStop(1, `${fever ? GOLD : tint.neon}40`);
    g.fillStyle = p; g.beginPath(); g.moveTo(cx + (lane - 2) * laneW + 3, line + 6); g.lineTo(cx + (lane - 1) * laneW - 3, line + 6); g.lineTo(cx + (lane - 1) * laneW * foot - 3, h); g.lineTo(cx + (lane - 2) * laneW * foot + 3, h); g.closePath(); g.fill();
  }
  if (s.keys) { g.textAlign = 'center'; g.font = `800 20px ${FONT}`; const y = (line + h) / 2 + 14, k = widthAt(f, y); s.keys.forEach((key, i) => { g.fillStyle = s.pressed.includes(i) ? '#ffffff' : 'rgba(255,255,255,.6)'; g.fillText(key, xOf(i, k), y); }); }

  // 콤보와 판정은 노트 뒤에 깔려요: 내려오는 노트를 가리지 않아요
  let last: Fx | null = null;
  for (const e of s.fx) if (!last || e.at >= last.at) last = e;
  g.textAlign = 'center'; g.lineJoin = 'round';
  if (run.combo >= 5) {
    const pop = last ? Math.max(0, 1 - (real - last.at) / 120) : 0;
    g.font = `italic 900 ${Math.round(66 * (1 + pop * 0.14))}px ${FONT}`; g.globalAlpha = 0.92;
    const c = g.createLinearGradient(0, h * 0.27, 0, h * 0.35); c.addColorStop(0, '#ffffff'); c.addColorStop(1, fever ? GOLD : tint.neon);
    g.fillStyle = c; g.fillText(String(run.combo), cx - 3, h * 0.345); g.globalAlpha = 1;
  }
  if (last && real - last.at < 460) {
    const a = (real - last.at) / 460, big = 1 + Math.max(0, 1 - a * 6) * 0.3, y = h * 0.345 + 38;
    g.globalAlpha = 1 - a ** 4; g.font = `italic 900 ${Math.round(27 * big)}px ${FONT}`; g.lineWidth = 5; g.strokeStyle = 'rgba(4,6,14,.8)'; g.strokeText(WORD[last.judge], cx - 2, y);
    if (last.judge === 'perfect') { const c = g.createLinearGradient(cx - 62, 0, cx + 62, 0); c.addColorStop(0, '#7df0ff'); c.addColorStop(0.5, '#fff7c2'); c.addColorStop(1, '#ff9be0'); g.fillStyle = c; } else g.fillStyle = GLOW[last.judge];
    g.fillText(WORD[last.judge], cx - 2, y); g.globalAlpha = 1;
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
    const p = at(held || loose ? Math.max(t, note.t) : note.t), show = Math.min(1, (1 - (note.t - t) / fall) * 7) * (loose ? 0.5 : missed ? 0.25 : 1), gold = p.y >= front, body = gold ? HOT : HOLD;
    if (note.end) {
      const q = at(Math.min(end, t + fall)), r = laneW * 0.33, a = xOf(note.lane, p.k), b = xOf(note.lane, q.k);
      if (p.y > q.y) {
        const c = g.createLinearGradient(0, q.y, 0, p.y); c.addColorStop(0, held ? (gold ? '#ffe08acc' : '#f0c9ffcc') : `${body}66`); c.addColorStop(1, held ? (gold ? '#ff7fbcee' : '#e08bffee') : `${body}bb`);
        g.globalAlpha = show; g.fillStyle = c; g.beginPath(); g.moveTo(a - r * p.k, p.y); g.lineTo(a + r * p.k, p.y); g.lineTo(b + r * q.k, q.y); g.lineTo(b - r * q.k, q.y); g.closePath(); g.fill();
        g.strokeStyle = held ? '#ffffff' : gold ? '#ffc2de' : '#e6b8ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a - r * p.k, p.y); g.lineTo(b - r * q.k, q.y); g.moveTo(a + r * p.k, p.y); g.lineTo(b + r * q.k, q.y); g.stroke();
        if (end <= t + fall) { g.fillStyle = gold ? '#ffe9a8' : '#f3d9ff'; g.fillRect(b - r * q.k, q.y - 3 * q.k, r * 2 * q.k, 6 * q.k); }
      }
    }
    if (gold && !missed) { const z = laneW * 0.5 * p.k, up = laneW * (1.1 + pulse * 0.3) * p.k; g.globalCompositeOperation = 'lighter'; g.globalAlpha = show * 0.75; g.drawImage(light(note.end ? HOT : '#ff9a1f'), xOf(note.lane, p.k) - z, p.y - up, z * 2, up * 1.35); g.globalCompositeOperation = 'source-over'; }
    const img = stone(note.end ? 'hold' : 'tap', laneW, dpr, tint.neon, gold), iw = (img.width / dpr) * p.k, ih = (img.height / dpr) * p.k;
    g.globalAlpha = show; g.drawImage(img, xOf(note.lane, p.k) - iw / 2, p.y - ih / 2, iw, ih); g.globalAlpha = 1;
  }

  // 맞은 자리에서 터지는 빛
  g.globalCompositeOperation = 'lighter';
  for (const l of run.live) if (l.finger !== null) { const z = laneW * (1.5 + pulse * 0.4); g.globalAlpha = 0.7; g.drawImage(light(fever ? HOT : HOLD), xOf(l.note.lane, 1) - z / 2, line - z / 2, z, z); }
  for (const e of s.fx) {
    const a = (real - e.at) / 340;
    if (a >= 1 || e.judge === 'miss') continue;
    const x = xOf(e.lane, 1), o = 1 - (1 - a) ** 3, z = laneW * (1.3 + o), up = laneW * 2.6 * (1 - a * 0.3);
    g.globalAlpha = (1 - a) * 0.95; g.drawImage(light(GLOW[e.judge]), x - z / 2, line - z / 2, z, z);
    g.globalAlpha = (1 - a) * 0.55; g.drawImage(light(GLOW[e.judge]), x - laneW * 0.28, line - up, laneW * 0.56, up * 1.25);
    g.globalAlpha = 1 - a; g.strokeStyle = GLOW[e.judge]; g.lineWidth = 3 * (1 - a) + 0.5;
    g.save(); g.translate(x, line); lens(g, laneW * (0.46 + o * 0.34), laneW * (0.19 + o * 0.2)); g.stroke(); g.restore();
    if (e.judge === 'perfect') { g.fillStyle = '#ffffff'; for (let i = 0; i < 7; i += 1) { const q = Math.PI * (1.08 + i * 0.14), d = laneW * (0.35 + o * (0.7 + (i % 3) * 0.22)); g.fillRect(x + Math.cos(q) * d - 1.5, line + Math.sin(q) * d - 1.5, 3, 3); } }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

  // 피버가 터지는 순간에만 한 번
  if (fever && since < 0.9) {
    const a = since / 0.9, y = h * 0.2; g.globalAlpha = a < 0.7 ? 1 : (1 - a) / 0.3; g.font = `italic 900 ${Math.round(58 * (1 + Math.max(0, 1 - a * 7) * 0.5))}px ${FONT}`;
    const c = g.createLinearGradient(cx - 110, 0, cx + 110, 0); c.addColorStop(0, '#ff5fa2'); c.addColorStop(0.5, '#fff3b0'); c.addColorStop(1, '#ff8a2a');
    g.lineWidth = 8; g.strokeStyle = 'rgba(4,6,14,.75)'; g.strokeText('FEVER', cx - 3, y); g.fillStyle = c; g.fillText('FEVER', cx - 3, y); g.globalAlpha = 1;
  }
}
