"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { type Variant, getTerritory } from '@/lib/wallgo';
import TitleActions from '../titleScreen/TitleActions';
import { accentVars } from '../ui/gameUi';
import LookBoard from './LookBoard';
import { SEATS } from './LookPiece';
import { demoFrames } from './scenes';
import { readTurns } from './turns';
import type { LookId } from './types';

/** The page's words for the start screen, from the site's own messages. */
export type TitleWords = { name: string; en: string; hook: ReactNode; kind: string; facts: { label: string; value: string }[] };

export const ACCENT: Record<LookId, Record<Variant, [string, string]>> = {
  rise: { 1: ['#d8401f', '#ffffff'], 2: ['#b8263a', '#ffffff'] },
  print: { 1: ['#15161a', '#ffd02e'], 2: ['#2a1210', '#ffb7a2'] },
  lamp: { 1: ['#ffb45e', '#20130a'], 2: ['#f0705f', '#1d0d0a'] },
};

const TAIL = 9; // turns shown before the board starts over
const STEP = 950, REST = 3200;

/** The game's own board playing the end of a game by itself. Off screen it stops; with reduced motion it shows the end. */
function DemoBoard({ look, variant }: { look: LookId; variant: Variant }) {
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
  return <div ref={ref} aria-hidden className="wgl-demo"><LookBoard look={look} variant={variant} pieces={frame.pieces} walls={walls} owners={land.cellOwners} turns={shown} /></div>;
}

/** One look's start screen: the same parts and buttons as TitleScreen, the board itself as the picture. */
export default function LookTitle({ look, variant, words }: { look: LookId; variant: Variant; words: TitleWords }) {
  const [accent, ink] = ACCENT[look][variant], seats = SEATS[look][variant];
  return (
    <div className="wgl wgl-start" data-look={look} data-v={variant} style={{ ...accentVars(accent, ink), '--p0': seats[0], '--p1': seats[1], '--p2': seats[2] } as CSSProperties}>
      <section>
        <DemoBoard key={variant} look={look} variant={variant} />
        <div className="wgl-words">
          <p className="wgl-kind">{words.kind}</p>
          <h1 data-text={words.name}>{words.name}</h1>
          {words.en !== words.name && <p aria-hidden className="wgl-en">{words.en}</p>}
          <p className="wgl-hook">{words.hook}</p>
          <TitleActions guide={variant === 2 ? '/wallgo-2/guide' : '/wallgo/guide'} dark={look === 'lamp'} />
          <dl>{words.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
        </div>
      </section>
    </div>
  );
}
