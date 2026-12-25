"use client";

// The cast of 「퍼즐 저택 살인사건」 (퍼즐 크라임 EP.2): illustrated sheets, a full body and four round medallion faces
// each, exported to public/puzzle-mansion/characters/<id>/<expr>.webp and full.webp. No text in any image. Until an
// image is there (or when it fails to load) a plain medallion with the person's colour and first syllable stands in.
import { useState } from 'react';
import { crimeLang, say } from '@/lib/missingStudy/say';
import type { CharId, Ep2CharId, Expr } from '@/lib/missingStudy/types';
import { CAST2 } from '@/lib/missingStudy/cast2';

export const MANSION_ART = '/puzzle-mansion';

/** The four drawn faces of each sheet; the game's other expressions map onto them. */
const FACES: Record<Ep2CharId, Partial<Record<Expr, string>>> = {
  choi: { smile: 'smile', stern: 'stern', angry: 'stern', think: 'think' },
  kim: { smile: 'smile', nervous: 'nervous', shock: 'nervous', cold: 'cold', angry: 'cold' },
  park: { nervous: 'nervous', sad: 'sad', shock: 'shock', smile: 'neutral' },
  son: { smile: 'smile', shock: 'shock', sad: 'sad', nervous: 'shock' },
  ahn: { smile: 'smile', worried: 'worried', nervous: 'worried', sad: 'sad', shock: 'worried' },
  lee: {},
};
export const mansionFace = (id: Ep2CharId, expr: Expr = 'neutral') => `${MANSION_ART}/characters/${id}/${FACES[id]?.[expr] ?? 'neutral'}.webp`;

function Img({ src, alt, className, style, fallback }: { src: string; alt?: string; className?: string; style?: React.CSSProperties; fallback: React.ReactNode }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element -- static webp under public/, sized by CSS
  return <img src={src} alt={alt ?? ''} draggable={false} loading="lazy" decoding="async" onError={() => setBad(true)} className={className} style={style} />;
}

function Medallion({ id, size, className, title }: { id: Ep2CharId; size: number; className?: string; title?: string }) {
  const c = CAST2[id];
  return (
    <span role="img" aria-label={title ?? say(c?.name ?? '')} className={`grid shrink-0 place-items-center rounded-full font-black text-white ${className ?? ''}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `radial-gradient(circle at 35% 30%, ${c?.color ?? '#888'}, #1a1410)` }}>
      {(crimeLang() === 'en' ? say(c?.name ?? '?').split(' ').pop() : c?.initial ?? c?.name ?? '?')!.slice(0, 1)}
    </span>
  );
}

export function MansionPortrait({ id, expr = 'neutral', size = 64, className, title }: { id: CharId; expr?: Expr; size?: number; className?: string; title?: string }) {
  const pid = id as Ep2CharId;
  const fb = <Medallion id={pid} size={size} className={className} title={title} />;
  return <Img src={mansionFace(pid, expr)} alt={title ?? say(CAST2[pid]?.name ?? '')} fallback={fb} className={`block shrink-0 rounded-full object-cover ${className ?? ''}`} style={{ width: size, height: size }} />;
}

export function MansionHalfBody({ id, expr = 'neutral', height = 220, className }: { id: CharId; expr?: Expr; height?: number; className?: string }) {
  const pid = id as Ep2CharId;
  const fb = <span className={`flex items-end justify-center ${className ?? ''}`} style={{ height, width: height * 0.5 }}><Medallion id={pid} size={height * 0.45} /></span>;
  // the full body stands in for every expression; the face changes in the medallion beside the line
  void expr;
  return <Img src={`${MANSION_ART}/characters/${pid}/full.webp`} alt={say(CAST2[pid]?.name ?? '')} fallback={fb} className={`block w-auto max-w-none ${className ?? ''}`} style={{ height }} />;
}
