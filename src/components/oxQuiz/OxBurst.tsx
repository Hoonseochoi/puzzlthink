"use client";

// The moment an answer turns out right or wrong: a word over the whole screen in the world's own way, and a throw of whatever
// that world is made of (pencil strokes, moths, bubbles, paper shards, coins). One canvas, drawn for a second and a half.
import { useEffect, useRef } from 'react';
import type { World } from './OxArt';
import type { OxT } from './OxRun';

type Bit = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; c: string; late: number };
const INK: Record<World, string[]> = { 1: ['#e5383b', '#ff7a7c', '#ffcf33', '#2b50c8'], 2: ['#d9b25f', '#4f9b6c', '#c8482f', '#f4ead2', '#325f86'], 3: ['#49f2d8', '#b9fff2', '#6cc8ff', '#ff6fb1'], 4: ['#ffd21f', '#111111', '#fff7e3', '#19b5e8'], 5: ['#f6cf6b', '#ffe9a3', '#c58bff', '#ffffff'], 6: ['#1a1206', '#ffffff', '#e4203a', '#fff1b8'] };

function draw(c: CanvasRenderingContext2D, w: World, b: Bit, age: number) {
  const s = b.s; c.fillStyle = b.c; c.strokeStyle = b.c;
  if (w === 1) { c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.5, s, s * 0.1); c.stroke(); }
  else if (w === 2) { const f = 0.35 + 0.65 * Math.abs(Math.sin(age / 85 + b.late)); for (const k of [-1, 1]) { c.save(); c.scale(k * f, 1); c.beginPath(); c.ellipse(s * 0.62, -s * 0.3, s * 0.66, s * 0.5, -0.5, 0, 7); c.ellipse(s * 0.45, s * 0.42, s * 0.42, s * 0.36, 0.4, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#2a1a0c'; c.fillRect(-1.2, -s * 0.6, 2.4, s * 1.2); }
  else if (w === 3) { c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, s * 0.62, 0, 7); c.stroke(); c.globalAlpha *= 0.3; c.fill(); }
  else if (w === 4) { c.beginPath(); c.moveTo(-s, s * 0.6); c.lineTo(s * 0.2, -s); c.lineTo(s, s * 0.7); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = '#111'; c.stroke(); }
  else { const f = Math.max(0.12, Math.abs(Math.cos(age / 95 + b.late))); c.scale(f, 1); c.beginPath(); c.arc(0, 0, s * 0.72, 0, 7); c.fill(); c.lineWidth = 1.6; c.strokeStyle = w === 6 ? '#ffcf4d' : '#a8741a'; c.beginPath(); c.arc(0, 0, s * 0.48, 0, 7); c.stroke(); }
}

export default function OxBurst({ t, world, ok, late, streak }: { t: OxT; world: World; ok: boolean; late: boolean; streak: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!ok || !cv || !c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, n = world === 6 ? 130 : world === 2 ? 26 : 44 + Math.min(5, streak) * 8, up = world === 3;
    cv.width = W * dpr; cv.height = H * dpr;
    const bits: Bit[] = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.283, v = (0.22 + Math.random() * 0.95) * Math.min(1.25, H / 760), rain = world >= 5 && i % 2 === 0; return rain ? { x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: 0, vy: 0.35 + Math.random() * 0.4, r: 0, vr: 0, s: 7 + Math.random() * 8, c: INK[world][i % INK[world].length], late: 0 } : { x: W / 2, y: H * 0.46, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.22, r: a, vr: (Math.random() - 0.5) * (world === 2 ? 0.002 : 0.014), s: (world === 2 ? 13 : 6) + Math.random() * (world === 4 ? 13 : 9), c: INK[world][i % INK[world].length], late: Math.random() * 90 }; });
    const t0 = performance.now(), life = world === 6 ? 2300 : 1600; let was = t0, id = 0;
    const frame = (now: number) => {
      const dt = Math.min(40, now - was), age = now - t0; was = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      for (const b of bits) {
        if (age < b.late) continue;
        b.vx *= 1 - 0.0018 * dt; b.vy += (up ? -0.0007 : world === 2 ? 0.0001 : 0.0013) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        c.save(); c.globalAlpha = Math.max(0, Math.min(1, (life - age) / 420)); c.translate(b.x, b.y); c.rotate(b.r); draw(c, world, b, age); c.restore();
      }
      if (age < life) id = requestAnimationFrame(frame); else c.clearRect(0, 0, W, H);
    };
    id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, [ok, world, streak]);
  const word = ok ? t(world === 6 ? 'lucky' : 'right') : t(late ? 'timeout' : 'wrong');
  return (
    <div className="ox-burst" data-ok={ok} aria-live="assertive">
      <i className="ox-flash" aria-hidden />
      <div className="ox-boom">
        <svg viewBox="0 0 320 320" aria-hidden className="ox-boom-art">
          {world === 1 && (ok ? <g fill="none" stroke="#e5383b" strokeLinecap="round"><path pathLength="1" className="ox-draw" d="M206 34C104 2 26 78 26 168 26 252 98 302 176 292 256 282 304 214 294 140 284 66 214 28 142 42" strokeWidth="15" /><path pathLength="1" className="ox-draw ox-draw2" d="M150 48C78 58 42 116 46 176 50 238 108 278 170 272 234 266 278 212 274 152" strokeWidth="6" opacity=".6" /></g> : <path pathLength="1" className="ox-draw" d="M262 40 58 280" fill="none" stroke="#e5383b" strokeWidth="16" strokeLinecap="round" />)}
          {world === 2 && <g className="ox-seal"><circle cx="160" cy="160" r="138" fill={ok ? '#f4ead2' : '#5b2017'} stroke={ok ? '#2f7a55' : '#f4ead2'} strokeWidth="9" /><circle cx="160" cy="160" r="120" fill="none" stroke={ok ? '#2f7a55' : '#f4ead2'} strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" /></g>}
          {world === 3 && [0, 1, 2].map((i) => <circle key={i} cx="160" cy="160" r="150" fill="none" stroke={ok ? '#49f2d8' : '#ff6fb1'} strokeWidth={7 - i * 2} className="ox-ping" style={{ animationDelay: `${i * 0.14}s` }} />)}
          {world === 4 && <g className="ox-pow">{[['#111', 8], [ok ? '#ffd21f' : '#fff7e3', 0]].map(([c, d]) => <path key={String(c)} transform={`translate(${d} ${d})`} fill={String(c)} stroke="#111" strokeWidth="7" strokeLinejoin="round" d={STAR} />)}</g>}
          {world >= 5 && <g className="ox-sunrise">{Array.from({ length: 28 }, (_, i) => <path key={i} d={`M160 160 ${160 + 158 * Math.cos((i * 6.2832) / 28 - 0.05)} ${160 + 158 * Math.sin((i * 6.2832) / 28 - 0.05)} ${160 + 158 * Math.cos((i * 6.2832) / 28 + 0.05)} ${160 + 158 * Math.sin((i * 6.2832) / 28 + 0.05)}Z`} fill={ok ? (world === 6 ? '#1a1206' : '#f6cf6b') : '#5a4a8c'} />)}<circle cx="160" cy="160" r="104" fill={ok ? (world === 6 ? '#fff6dc' : '#f6cf6b') : '#1f1440'} stroke={ok ? '#1a1206' : '#8d7bd0'} strokeWidth="4" /></g>}
        </svg>
        <p className="ox-boom-word" data-long={word.length > 5 || undefined}>{word}</p>
        {ok && streak >= 2 && <p className="ox-streak">{t('streak', { n: streak })}</p>}
      </div>
      <canvas ref={ref} aria-hidden />
    </div>
  );
}
const STAR = Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 104 : 142 - (i % 6) * 5, a = (i * 6.2832) / 28 + 0.1; return `${i ? 'L' : 'M'}${(158 + r * Math.cos(a)).toFixed(1)} ${(158 + r * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z';
