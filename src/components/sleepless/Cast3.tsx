"use client";

// Faces of EP.3 (draft): one painted portrait each (public/sleepless/char/<id>.webp, 3:4, no text in it). The face is
// cropped round for a medallion; the expressions all use the one portrait until the expression sets come in.
import { useState } from 'react';
import type { CharId, Ep3CharId, Expr } from '@/lib/missingStudy/types';

export const SLEEPLESS_ART = '/sleepless';
const EP3 = new Set<CharId>(['serin', 'jaeyoon', 'hyunji', 'minhyuk', 'gibeom', 'narae', 'seoyun', 'moa']);
export const isEp3Char = (id: CharId): id is Ep3CharId => EP3.has(id);
const NAME: Record<Ep3CharId, string> = { serin: '차세린', jaeyoon: '오재윤', hyunji: '마현지', minhyuk: '류민혁', gibeom: '탁기범', narae: '채나래', seoyun: '강서윤', moa: '모아' };
const COLOR: Record<Ep3CharId, string> = { serin: '#9b7bd8', jaeyoon: '#3d7bd6', hyunji: '#c9573c', minhyuk: '#4a8a6a', gibeom: '#8a6a3c', narae: '#6a6fd8', seoyun: '#3c9aa8', moa: '#58c8e8' };
export const ep3Name = (id: Ep3CharId) => NAME[id];
export const ep3Color = (id: Ep3CharId) => COLOR[id];

function Img({ src, alt, className, style, fallback }: { src: string; alt: string; className?: string; style?: React.CSSProperties; fallback: React.ReactNode }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- static webp under public/, sized by CSS
  return <img src={src} alt={alt} draggable={false} loading="lazy" decoding="async" onError={() => setBad(true)} className={className} style={style} />;
}

export function SleeplessPortrait({ id, size = 64, className, title }: { id: CharId; expr?: Expr; size?: number; className?: string; title?: string }) {
  const pid = id as Ep3CharId;
  const fb = <span role="img" aria-label={title ?? NAME[pid]} className={`grid shrink-0 place-items-center rounded-full font-black text-white ${className ?? ''}`}
    style={{ width: size, height: size, fontSize: size * 0.42, background: `radial-gradient(circle at 35% 30%, ${COLOR[pid] ?? '#888'}, #0b1020)` }}>{(NAME[pid] ?? '?').slice(-2, -1)}</span>;
  return <Img src={`${SLEEPLESS_ART}/char/${pid}.webp`} alt={title ?? NAME[pid] ?? ''} fallback={fb}
    className={`block shrink-0 rounded-full object-cover object-[50%_18%] ${className ?? ''}`} style={{ width: size, height: size }} />;
}

export function SleeplessHalfBody({ id, height = 220, className }: { id: CharId; expr?: Expr; height?: number; className?: string }) {
  const pid = id as Ep3CharId;
  return <Img src={`${SLEEPLESS_ART}/char/${pid}.webp`} alt={NAME[pid] ?? ''} fallback={<SleeplessPortrait id={id} size={height * 0.45} />}
    className={`block w-auto max-w-none ${className ?? ''}`} style={{ height }} />;
}
