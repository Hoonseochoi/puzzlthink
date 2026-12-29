"use client";

import { useEffect, useRef } from 'react';
import { GEMS } from '@/lib/galaxyTheme';

// The spiral, worked out once: soft clouds of dust along two winding arms, and fine stars scattered round them (no
// randomness: the server and every browser draw the same one). Stars are dots of one path per colour, so it stays small.
const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const arm = (t: number, turn: number, off: number) => { const a = turn + t * 5.2, r = 7 * Math.exp(t * 2.45) + off; return [Math.cos(a) * r, Math.sin(a) * r].map((v) => +v.toFixed(1)); };
const DUST = Array.from({ length: 44 }, (_, i) => {
  const t = 0.12 + (Math.floor(i / 2) / 21) * 0.82, [x, y] = arm(t, (i % 2) * Math.PI, (hash(i) - 0.5) * 6);
  return { x, y, r: +(6 + t * 15 + hash(i + 90) * 5).toFixed(1), k: t < 0.4 ? 'rose' : t < 0.72 ? 'violet' : 'ice' };
});
const LIGHTS = [{ c: '#ffffff', w: 0.9 }, { c: '#ffe3a3', w: 1.5 }, { c: '#ff9bee', w: 1.3 }, { c: '#8be4ff', w: 1.8 }].map((l, k) => ({
  ...l,
  d: Array.from({ length: k ? 34 : 90 }, (_, i) => {
    const n = i * 7 + k * 331, t = 0.05 + hash(n) * 0.95, [x, y] = arm(t, hash(n + 1) < 0.5 ? 0 : Math.PI, (hash(n + 2) + hash(n + 3) - 1) * (5 + t * 20));
    return `M${x} ${y}h0`;
  }).join(''),
}));
const HAZE = { rose: '#ff5fd0', violet: '#9a4dff', ice: '#35b8ff' };

/** A spiral galaxy seen at a tilt (also the flash of a solved board). Its size comes from `className`. */
export function Spiral({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden>
      <defs>
        <radialGradient id="gx-halo"><stop offset="0" stopColor="#ff63d8" stopOpacity={0.5} /><stop offset="0.45" stopColor="#8a3dff" stopOpacity={0.26} /><stop offset="1" stopColor="#5a2bff" stopOpacity={0} /></radialGradient>
        <radialGradient id="gx-core"><stop offset="0" stopColor="#fffef6" /><stop offset="0.22" stopColor="#ffe9b0" stopOpacity={0.95} /><stop offset="0.55" stopColor="#ff9ad0" stopOpacity={0.45} /><stop offset="1" stopColor="#ff5fd0" stopOpacity={0} /></radialGradient>
        {Object.entries(HAZE).map(([k, c]) => <radialGradient key={k} id={`gx-${k}`}><stop offset="0" stopColor={c} stopOpacity={0.55} /><stop offset="0.5" stopColor={c} stopOpacity={0.22} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>)}
      </defs>
      <circle r={98} fill="url(#gx-halo)" />
      {DUST.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={`url(#gx-${p.k})`} />)}
      {LIGHTS.map((l) => <path key={l.c} d={l.d} stroke={l.c} strokeWidth={l.w} strokeLinecap="round" opacity={0.9} />)}
      <circle r={26} fill="url(#gx-core)" />
    </svg>
  );
}

/**
 * The page behind a Galaxy board: a tilted spiral, a ringed planet at the edge, and (with `motion`) stars that drift and
 * twinkle at three depths with a shooting star now and then. `calm`, while a puzzle is being solved: dimmed and quite
 * still, so nothing moves at the edge of the eye; the sky wakes up again on the clear. Under the page's content (z-0), takes no taps. One canvas,
 * ~24 frames a second, device-pixel ratio capped at 1.5, no React state; it stops while the tab is hidden.
 */
export default function GalaxySky({ motion, calm = false }: { motion: boolean; calm?: boolean }) {
  return (
    <div aria-hidden data-testid="galaxy-sky" data-calm={calm ? '' : undefined} className={`pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-700 motion-reduce:transition-none ${calm ? 'opacity-40' : ''}`}>
      <Spiral className="absolute -right-[170px] top-[10px] h-[520px] w-[520px] [transform:rotate(-24deg)_scaleY(.5)] opacity-60 lg:-bottom-[270px] lg:-right-[150px] lg:top-auto lg:h-[760px] lg:w-[760px] lg:opacity-70" />
      <svg viewBox="0 0 200 200" className="absolute -left-[74px] bottom-[6%] h-[210px] w-[210px] lg:-left-[60px] lg:h-[300px] lg:w-[300px]">
        <defs>
          <radialGradient id="gx-giant" cx="68%" cy="26%" r="86%"><stop offset="0" stopColor="#ffd9f8" /><stop offset="0.36" stopColor="#c45cff" /><stop offset="0.75" stopColor="#4a1a9e" /><stop offset="1" stopColor="#12062f" /></radialGradient>
          <clipPath id="gx-giant-c"><circle cx={100} cy={100} r={58} /></clipPath>
        </defs>
        <path d="M14 116A88 24 -16 0 1 184 78" fill="none" stroke="#7fe0ff" strokeOpacity={0.55} strokeWidth={9} />
        <circle cx={100} cy={100} r={58} fill="url(#gx-giant)" />
        <g clipPath="url(#gx-giant-c)" fill="none" stroke="#ffc9f5" strokeOpacity={0.22}><path d="M34 84Q100 104 168 70" strokeWidth={9} /><path d="M34 112Q100 134 168 98" strokeWidth={5} /><path d="M40 138Q100 156 160 124" strokeWidth={8} /></g>
        <path d="M14 116A88 24 -16 0 0 184 78" fill="none" stroke="#1a0a45" strokeOpacity={0.6} strokeWidth={14} />
        <path d="M14 116A88 24 -16 0 0 184 78" fill="none" stroke="#7fe0ff" strokeWidth={9} />
        <path d="M14 116A88 24 -16 0 0 184 78" fill="none" stroke="#f2fbff" strokeOpacity={0.8} strokeWidth={2} />
      </svg>
      {motion && !calm && <Stars />}
    </div>
  );
}

function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let w = 0, h = 0, raf = 0, last = 0, t = 0, nextShot = 2.5;
    type Star = { x: number; y: number; r: number; v: number; phase: number; speed: number; c: string };
    let stars: Star[] = [];
    let shot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    const make = (i: number): Star => {
      const depth = i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0; // a few near stars, more far ones: nearer = bigger and faster
      return { x: Math.random() * w, y: Math.random() * h, r: [0.7, 1.2, 1.9][depth] * (0.8 + Math.random() * 0.4), v: [1.6, 4, 8][depth], phase: Math.random() * 6.28, speed: 0.6 + Math.random() * 1.4, c: depth === 2 ? GEMS[i % GEMS.length] : '#ffffff' };
    };
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round(Math.min(90, Math.max(28, (w * h) / 13000))) }, (_, i) => stars[i] ?? make(i));
    };
    const frame = (at: number) => {
      raf = requestAnimationFrame(frame);
      if (at - last < 40) return;
      const dt = Math.min(0.1, (at - (last || at)) / 1000);
      last = at; t += dt;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.x -= s.v * dt; s.y += s.v * 0.25 * dt;
        if (s.x < -4) s.x = w + 4;
        if (s.y > h + 4) s.y = -4;
        const a = 0.55 + 0.45 * Math.sin(s.phase + t * s.speed);
        ctx.fillStyle = s.c;
        ctx.globalAlpha = 0.25 + a * 0.7;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.v > 5) { // a near star has a cross of light
          const l = s.r * (2.4 + a * 2.2);
          ctx.globalAlpha = a * 0.6;
          ctx.fillRect(s.x - l, s.y - 0.4, l * 2, 0.8); ctx.fillRect(s.x - 0.4, s.y - l, 0.8, l * 2);
        }
      }
      if (!shot && t > nextShot) shot = { x: w * (0.35 + Math.random() * 0.7), y: -10, vx: -(w * 0.25 + 260), vy: 240, life: 1 };
      if (shot) {
        shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt * 0.8;
        if (shot.life <= 0) { shot = null; nextShot = t + 6 + Math.random() * 6; }
        else {
          const tx = shot.x - shot.vx * 0.22, ty = shot.y - shot.vy * 0.22, g = ctx.createLinearGradient(shot.x, shot.y, tx, ty);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffb3f3'); g.addColorStop(1, 'rgba(120,80,255,0)');
          ctx.globalAlpha = Math.min(1, shot.life * 2); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(shot.x, shot.y); ctx.lineTo(tx, ty); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    const start = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const onVis = () => (document.hidden ? stop() : start());
    resize(); start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    return () => { stop(); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
