"use client";

// Paper from both lower corners, in the two colours of the halves and gold, over everything and never in the way of a tap.
// Drawn once on a canvas and gone after two seconds. `burst` = a new number throws again; 0 throws nothing.
import { useEffect, useRef } from 'react';

const COLORS = ['#ff6b57', '#3f8cff', '#ffd84a', '#ffffff', '#7ef0a8'];

export default function HalfConfetti({ burst }: { burst: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!burst || !cv || !c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; c.scale(dpr, dpr);
    const up = Math.sqrt(H) * 0.052, bits = Array.from({ length: 110 }, (_, i) => { const l = i % 2 === 0; return { x: l ? -6 : W + 6, y: H * (0.62 + Math.random() * 0.16), vx: (l ? 1 : -1) * (0.08 + Math.random() * 0.5) * Math.min(1.3, W / 520), vy: -(0.35 + Math.random() * 0.75) * up, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.02, w: 5 + Math.random() * 6, h: 7 + Math.random() * 8, color: COLORS[i % COLORS.length], late: Math.random() * 140 }; });
    const t0 = performance.now(); let last = t0, id = 0;
    const draw = (now: number) => {
      const dt = Math.min(40, now - last), age = now - t0; last = now; c.clearRect(0, 0, W, H);
      for (const b of bits) {
        if (age < b.late) continue;
        b.vy += 0.0016 * dt; b.vx *= 1 - 0.0011 * dt; b.vy = Math.min(b.vy, 0.42); b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, Math.abs(Math.cos(age / 170 + b.late))); c.globalAlpha = Math.max(0, Math.min(1, (2100 - age) / 500)); c.fillStyle = b.color; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
      }
      if (age < 2100) id = requestAnimationFrame(draw); else c.clearRect(0, 0, W, H);
    };
    id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); };
  }, [burst]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[220] h-full w-full" />;
}
