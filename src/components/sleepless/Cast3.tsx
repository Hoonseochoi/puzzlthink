"use client";

// Faces of EP.3: one painted portrait each (public/puzzle-contest/char/<id>.webp, 3:4, no text in it), and for the
// people who speak most a few painted expressions (public/puzzle-contest/expr/<id>-<face>.webp, same frame). An
// expression with no picture falls back to the portrait, and a portrait with none to a coloured medallion, so a part
// of the cast that is not painted yet still plays. The earlier draft's people keep their own folder so its seed and
// its saved runs still draw.
import { useState } from 'react';
import type { CharId, Ep3CharId, Expr } from '@/lib/missingStudy/types';

export const SLEEPLESS_ART = '/puzzle-contest';
/** The earlier draft's people: their pictures stay under /sleepless. */
const OLD_ART = '/sleepless';
const OLD = new Set<CharId>(['serin', 'jaeyoon', 'hyunji', 'minhyuk', 'gibeom', 'narae', 'moa']);
const EP3 = new Set<CharId>(['dogyeom', 'yoonjae', 'sea', 'siu', 'seoyul', 'rahee', 'seoyun', ...OLD]);
export const isEp3Char = (id: CharId): id is Ep3CharId => EP3.has(id);
const NAME: Record<Ep3CharId, string> = { dogyeom: '백도겸', yoonjae: '도윤재', sea: '유세아', siu: '반시우', seoyul: '한서율', rahee: '윤라희', seoyun: '강서윤',
  serin: '차세린', jaeyoon: '오재윤', hyunji: '마현지', minhyuk: '류민혁', gibeom: '탁기범', narae: '채나래', moa: '모아' };
const COLOR: Record<Ep3CharId, string> = { dogyeom: '#2f6b4f', yoonjae: '#3d6bd6', sea: '#c96a8a', siu: '#8a6a3c', seoyul: '#9b7bd8', rahee: '#4a8a6a', seoyun: '#3c9aa8',
  serin: '#9b7bd8', jaeyoon: '#3d7bd6', hyunji: '#c9573c', minhyuk: '#4a8a6a', gibeom: '#8a6a3c', narae: '#6a6fd8', moa: '#58c8e8' };
/** The engine's expressions → the painted faces we ship. Only faces the game shows are here (and under public/). */
const FACE: Partial<Record<Ep3CharId, Partial<Record<Expr, string>>>> = {
  seoyun: { neutral: 'cool', cold: 'cool', stern: 'serious', worried: 'serious', think: 'stare' },
  jaeyoon: { neutral: 'charm', smile: 'smug', nervous: 'nervous', sad: 'nervous', worried: 'nervous', angry: 'irritated', cold: 'irritated' },
  moa: { neutral: 'smile', smile: 'smile' },
};
const faceSrc = (id: Ep3CharId, expr?: Expr) => {
  const base = OLD.has(id) ? OLD_ART : SLEEPLESS_ART;
  const f = FACE[id]?.[expr ?? 'neutral'];
  return f ? `${base}/expr/${id}-${f}.webp` : `${base}/char/${id}.webp`;
};
export const ep3Name = (id: Ep3CharId) => NAME[id];
export const ep3Color = (id: Ep3CharId) => COLOR[id];

function Img({ src, alt, className, style, fallback }: { src: string; alt: string; className?: string; style?: React.CSSProperties; fallback: React.ReactNode }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- static webp under public/, sized by CSS
  return <img src={src} alt={alt} draggable={false} loading="lazy" decoding="async" onError={() => setBad(true)} className={className} style={style} />;
}

export function SleeplessPortrait({ id, expr, size = 64, className, title }: { id: CharId; expr?: Expr; size?: number; className?: string; title?: string }) {
  const pid = id as Ep3CharId;
  const fb = <span role="img" aria-label={title ?? NAME[pid]} className={`grid shrink-0 place-items-center rounded-full font-black text-white ${className ?? ''}`}
    style={{ width: size, height: size, fontSize: size * 0.42, background: `radial-gradient(circle at 35% 30%, ${COLOR[pid] ?? '#888'}, #0b1020)` }}>{(NAME[pid] ?? '?').slice(-2, -1)}</span>;
  return <Img key={faceSrc(pid, expr)} src={faceSrc(pid, expr)} alt={title ?? NAME[pid] ?? ''} fallback={fb}
    className={`block shrink-0 rounded-full object-cover object-[50%_18%] ${className ?? ''}`} style={{ width: size, height: size }} />;
}

export function SleeplessHalfBody({ id, expr, height = 220, className }: { id: CharId; expr?: Expr; height?: number; className?: string }) {
  const pid = id as Ep3CharId;
  return <Img key={faceSrc(pid, expr)} src={faceSrc(pid, expr)} alt={NAME[pid] ?? ''} fallback={<SleeplessPortrait id={id} size={height * 0.45} />}
    className={`block w-auto max-w-none ${className ?? ''}`} style={{ height }} />;
}
