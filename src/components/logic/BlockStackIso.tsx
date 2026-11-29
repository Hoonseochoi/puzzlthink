"use client";

import { useEffect, useRef } from 'react';
import { type FaceMood, paintFace } from '@/lib/blockFaces';
import { isoScene } from '@/lib/blockstackIso';

/**
 * 블록쌓기's live preview: the build drawn on a canvas from (theta, phi). Drag with one finger to turn it
 * (sideways = around, up and down = eye height); `onTurn` gets the drag in pixels. No 3D library: flat polygons
 * from isoScene, painted back to front.
 */
export default function BlockStackIso({ n, height, build, theta, phi, highlight = null, labels, onTurn, onGrab, mood = 'idle', className = '' }: {
  n: number; height: number; build: ArrayLike<number>; theta: number; phi: number; highlight?: number | null;
  /** Every block character's expression (happy when a view matches, cheering when solved). */
  mood?: FaceMood;
  /** Side names written on the floor (front, right, back, left). */
  labels: Record<'front' | 'right' | 'back' | 'left', string>;
  onTurn?: (dx: number, dy: number) => void;
  onGrab?: () => void;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const size = useRef({ w: 0, h: 0 });
  const props = useRef({ n, height, build, theta, phi, highlight, labels, mood });

  const draw = () => {
    const cv = canvas.current;
    const { w, h } = size.current;
    if (!cv || !w || !h) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const p = props.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const scene = isoScene(p.n, p.height, p.build, p.theta, p.phi, { highlight: p.highlight });
    const s = Math.min(w / scene.width, h / scene.height);
    const ox = (w - scene.width * s) / 2, oy = (h - scene.height * s) / 2;
    ctx.lineJoin = 'round';
    for (const poly of scene.polys) {
      ctx.beginPath();
      for (let k = 0; k < poly.pts.length; k += 2) {
        const x = ox + poly.pts[k] * s, y = oy + poly.pts[k + 1] * s;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.globalAlpha = poly.opacity;
      ctx.fillStyle = poly.fill;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (poly.stroke !== 'none') { ctx.strokeStyle = poly.stroke; ctx.lineWidth = poly.glass ? 1.1 : 0.8; ctx.stroke(); }
      if (poly.face) {
        // Map the unit square onto this side: origin at corner 3, x toward corner 2, y toward corner 0.
        const [x0, y0, , , x2, y2, x3, y3] = poly.pts;
        ctx.setTransform(dpr * (x2 - x3) * s, dpr * (y2 - y3) * s, dpr * (x0 - x3) * s, dpr * (y0 - y3) * s, dpr * (ox + x3 * s), dpr * (oy + y3 * s));
        paintFace(ctx, poly.face, p.mood, s > 14);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    ctx.font = `800 ${Math.max(9, Math.round(s * 0.34))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of scene.labels) {
      ctx.globalAlpha = l.facing > 0.05 ? 0.85 : 0.3;
      ctx.fillStyle = l.face === 'front' ? '#c9bcff' : '#8d8aa6';
      ctx.fillText(p.labels[l.face], ox + l.x * s, oy + l.y * s);
    }
    ctx.globalAlpha = 1;
  };

  useEffect(() => {
    props.current = { n, height, build, theta, phi, highlight, labels, mood };
    const id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }); // redraw after every render

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => { size.current = { w: entry.contentRect.width, h: entry.contentRect.height }; draw(); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []); // draw reads the latest props from a ref

  return (
    <div
      ref={wrap}
      className={`relative touch-none select-none ${onTurn ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      onPointerDown={(e) => {
        if (!onTurn) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        onGrab?.();
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        onTurn?.(e.clientX - d.x, e.clientY - d.y);
        d.x = e.clientX; d.y = e.clientY;
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
    </div>
  );
}
