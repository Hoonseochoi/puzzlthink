"use client";

// A shape as a small picture: whole (lists), or with its cut, the halves a little apart (the summary of a day).
import { useEffect, useRef } from 'react';
import { unpackRings, type Cut } from '@/lib/half/geometry';
import { fattest } from '@/lib/half/face';
import { makeHalf, makePiece, paintFace, place, readArt, readSkin } from './shapeArt';

export default function HalfThumb({ rings, skin, art, cut, size, seed = 1, className = '' }: { rings: string; skin: string; art?: string | null; cut?: Cut; size: number; seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = cut?.join();
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let gone = false;
    const paint = () => {
      if (gone) return;
      const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1)), c = cv.getContext('2d')!, k = px / 10000, sk = readSkin(skin), shape = unpackRings(rings), parts = readArt(art), piece = makePiece(shape, sk, px, seed, parts);
      cv.width = cv.height = px; c.setTransform(k, 0, 0, k, 0, 0);
      if (!cut) { place(c, piece.whole); const f = sk.face && (parts.face ?? fattest(shape)); if (f) paintFace(c, f, sk.tone, 'calm', [0, 0], 0, sk.temper); return; }
      const [ax, ay, bx, by] = cut, l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * 210, ny = ((bx - ax) / l) * 210;
      for (const left of [true, false]) { c.save(); c.translate(left ? nx : -nx, left ? ny : -ny); place(c, makeHalf(piece, cut, left, 0.8)); c.restore(); }
    };
    // only when it is about to be seen: a list of fifty costs nothing until it is scrolled to
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); paint(); } }, { rootMargin: '200px' });
    io.observe(cv);
    return () => { gone = true; io.disconnect(); };
  }, [rings, skin, art, key, size, seed]); // eslint-disable-line react-hooks/exhaustive-deps -- key stands for cut
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size }} className={`block ${className}`} />;
}
