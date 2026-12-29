"use client";

import './wallgo.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Variant, getTerritory } from '@/lib/wallgo';
import { demoFrames } from './demo';
import { readTurns } from './turns';
import WallBoard from './WallBoard';

const TAIL = 9; // turns shown before the board starts over
const STEP = 950, REST = 3200;

/** The start screen's picture: the game's own board playing the end of a game. Off screen it stops; with reduced motion it shows the end. */
export default function WallDemo({ variant }: { variant: Variant }) {
  const { frames, mode } = useMemo(() => demoFrames(variant), [variant]);
  const turns = useMemo(() => readTurns(frames, mode), [frames, mode]);
  const end = frames.length - 1;
  const [at, setAt] = useState(end - TAIL);
  const [seen, setSeen] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm && at === end) return;
    const timer = window.setTimeout(() => setAt(calm ? end : at >= end ? end - TAIL : at + 1), calm ? 0 : at >= end ? REST : STEP);
    return () => window.clearTimeout(timer);
  }, [at, end, seen]);
  const frame = frames[at], walls = useMemo(() => new Set(frame.walls), [frame]);
  const land = useMemo(() => getTerritory(frame.pieces, walls, mode.totalPieces), [frame, walls, mode]);
  const shown = useMemo(() => turns.filter((x) => x.end <= at), [turns, at]);
  return <div ref={ref} aria-hidden className="wgl-demo"><WallBoard variant={variant} pieces={frame.pieces} walls={walls} owners={land.cellOwners} turns={shown} /></div>;
}
