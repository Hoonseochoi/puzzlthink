"use client";

// Faces of EP.3: one painted portrait each (public/puzzle-contest/char/<id>.webp, 3:4, no text in it), and for the
// people who speak most a few painted expressions (public/puzzle-contest/expr/<id>-<face>.webp, same frame). An
// expression with no picture falls back to the portrait, and a portrait with none to a coloured medallion, so a part
// of the cast that is not painted yet still plays.
import { useState } from 'react';
import type { CharId, Ep3CharId, Expr } from '@/lib/missingStudy/types';

export const SLEEPLESS_ART = '/puzzle-contest';
const EP3 = new Set<CharId>(['dogyeom', 'yoonjae', 'sea', 'siu', 'seoyul', 'rahee', 'seoyun']);
export const isEp3Char = (id: CharId): id is Ep3CharId => EP3.has(id);
const NAME: Record<Ep3CharId, string> = { dogyeom: '백도겸', yoonjae: '도윤재', sea: '유세아', siu: '반시우', seoyul: '한서율', rahee: '윤라희', seoyun: '강서윤' };
const COLOR: Record<Ep3CharId, string> = { dogyeom: '#2f6b4f', yoonjae: '#3d6bd6', sea: '#c96a8a', siu: '#8a6a3c', seoyul: '#9b7bd8', rahee: '#4a8a6a', seoyun: '#3c9aa8' };
/** The engine's expressions → the painted faces we ship. Only faces the game shows are here (and under public/). */
const FACE: Partial<Record<Ep3CharId, Partial<Record<Expr, string>>>> = {
  seoyun: { neutral: 'cool', cold: 'cool', stern: 'serious', worried: 'serious', think: 'stare' },
};
const faceSrc = (id: Ep3CharId, expr?: Expr) => {
  const f = FACE[id]?.[expr ?? 'neutral'];
  return f ? `${SLEEPLESS_ART}/expr/${id}-${f}.webp` : `${SLEEPLESS_ART}/char/${id}.webp`;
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
  const cls = `block shrink-0 rounded-full object-cover object-[50%_18%] ${className ?? ''}`;
  const box = { width: size, height: size };
  const face = faceSrc(pid, expr);
  const plain = `${SLEEPLESS_ART}/char/${pid}.webp`;
  // An expression whose file is not there must not drop the person to a letter in a circle: fall back to their own
  // portrait first, and only then to the letter. Every face we have is reached that way, drawn for that expression
  // or not.
  const person = <Img key={plain} src={plain} alt={title ?? NAME[pid] ?? ''} fallback={fb} className={cls} style={box} />;
  return <Img key={face} src={face} alt={title ?? NAME[pid] ?? ''} fallback={face === plain ? fb : person} className={cls} style={box} />;
}

export function SleeplessHalfBody({ id, expr, height = 220, className }: { id: CharId; expr?: Expr; height?: number; className?: string }) {
  const pid = id as Ep3CharId;
  return <Img key={faceSrc(pid, expr)} src={faceSrc(pid, expr)} alt={NAME[pid] ?? ''} fallback={<SleeplessPortrait id={id} size={height * 0.45} />}
    className={`block w-auto max-w-none ${className ?? ''}`} style={{ height }} />;
}
