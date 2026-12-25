"use client";

// The illustrated art of 「사라진 퍼즐 작가의 서재」 (public/missing-study/, original generated images with no text in
// them). Every name, number, time and sign is live text laid over the picture here. If an image fails to load, the
// code-drawn SVG it replaced is shown instead (the `fallback`).
import { useState, type CSSProperties, type ReactNode } from 'react';
import type { ArtId, Ep1CharId, Ep1Expr } from '@/lib/missingStudy/types';
import { sayAll } from '@/lib/missingStudy/say';

export const ART_BASE = '/missing-study';

/** An image that falls back to `fallback` when it cannot load. Lazy by default. */
export function Pic({ src, fallback, className, style, eager, alt = '' }: { src: string; fallback?: ReactNode; className?: string; style?: CSSProperties; eager?: boolean; alt?: string }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback ?? null}</>;
  // eslint-disable-next-line @next/next/no-img-element -- static webp under public/, sized by CSS; next/image adds nothing here
  return <img src={`${ART_BASE}/${src}`} alt={alt} draggable={false} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} className={className} style={style} />;
}

// ── Characters: 4 drawn expressions each; the game's 7 map onto them ─────────────────────────────────────────────
const EXPR: Record<Ep1CharId, Record<Ep1Expr, string>> = {
  doha: { neutral: 'neutral', smile: 'smile', sad: 'sad', nervous: 'sad', shock: 'sad', angry: 'neutral', think: 'think' },
  yunhee: { neutral: 'neutral', smile: 'smile', sad: 'sad', nervous: 'sad', shock: 'sad', angry: 'neutral', think: 'neutral' },
  jaemin: { neutral: 'neutral', smile: 'neutral', sad: 'sad', nervous: 'nervous', shock: 'shock', angry: 'nervous', think: 'neutral' },
  mikyung: { neutral: 'neutral', smile: 'neutral', sad: 'nervous', nervous: 'nervous', shock: 'shock', angry: 'angry', think: 'neutral' },
  haneul: { neutral: 'neutral', smile: 'neutral', sad: 'sad', nervous: 'nervous', shock: 'shock', angry: 'nervous', think: 'neutral' },
  no: { neutral: 'neutral', smile: 'smile', sad: 'nervous', nervous: 'nervous', shock: 'shock', angry: 'nervous', think: 'neutral' },
};
export const portraitSrc = (id: Ep1CharId, expr: Ep1Expr = 'neutral') => `characters/${id}/${EXPR[id]?.[expr] ?? 'neutral'}.webp`;
export const fullSrc = (id: Ep1CharId) => `characters/${id}/full.webp`;
/** Full-body images are 768 tall; their widths, so a figure can be laid out before it loads. */
export const FULL_RATIO: Record<Ep1CharId, number> = { doha: 268 / 768, yunhee: 244 / 768, jaemin: 256 / 768, mikyung: 257 / 768, haneul: 260 / 768, no: 285 / 768 };

// ── Photos (4:3) with their live text ────────────────────────────────────────────────────────────────────────────
type Box = [number, number, number, number];
/** `live`: the text comes from the server (a card's or a post's artText), so no code sits in the shipped bundle. */
type Label = { box: Box; text: string; cls: string; live?: string };
const stamp = (text: string): Label => ({ box: [62, 88, 35, 9], text, cls: 'justify-end font-mono font-bold text-[#ffb347] [text-shadow:0_0_3px_rgba(0,0,0,.95),0_1px_2px_rgba(0,0,0,.8)] text-[4.4cqw]' });
export const PHOTO: Partial<Record<ArtId, { src: string; labels?: Label[] }>> = {
  wedding: { src: 'evidence/photo-wedding.webp', labels: [stamp('1981')] },
  'seaside-house': { src: 'evidence/photo-seaside-house.webp', labels: [stamp('1987')] },
  'seaside-couple': { src: 'evidence/photo-seaside-couple.webp', labels: [stamp('2019')] },
  'seaside-memorial': { src: 'evidence/photo-seaside-memorial.webp', labels: [stamp('11/03')] },
  'launch-2019': { src: 'evidence/photo-launch-2019.webp', labels: [
    { box: [18, 1, 62, 8], text: '『도하의 퍼즐 8』 출간 기념회', cls: 'justify-center font-black text-white text-[4.2cqw] [text-shadow:0_1px_1px_rgba(0,0,0,.5)]' }, stamp('2019.03')] },
  'signing-2022': { src: 'evidence/photo-signing-2022.webp', labels: [
    { box: [21.5, 82, 13, 9], text: '', live: 'plate', cls: 'justify-center whitespace-nowrap font-black text-[#1d1d22] text-[2.7cqw] tracking-[-0.04em]' }, stamp('2022.09')] },
  'contest-2024': { src: 'evidence/photo-contest-2024.webp', labels: [
    { box: [4, 1, 50, 9], text: '전국 퍼즐 대회 시상식', cls: 'justify-center font-black text-[#2b2118] text-[4.2cqw]' }, stamp('2024.05')] },
  lounge: { src: 'evidence/photo-lounge.webp', labels: [
    { box: [3, 3, 22, 8], text: 'GATE 7', cls: 'rounded bg-[#ffd23a] px-1 font-mono font-black text-[#1d1d22] text-[3.6cqw] justify-center' }, stamp('00:40')] },
  convenience: { src: 'evidence/photo-convenience.webp', labels: [
    { box: [29, 27, 46, 10], text: '하루편의점 24', cls: 'justify-center font-black text-[#2f9e8f] text-[4.6cqw] [text-shadow:0_0_6px_rgba(120,255,220,.7)]' }, stamp('00:05')] },
  live: { src: 'evidence/photo-live.webp', labels: [
    { box: [3, 3, 13, 8], text: 'LIVE', cls: 'justify-center rounded bg-[#e0303a] font-black text-white text-[3.6cqw]' }] },
  manuscript: { src: 'evidence/photo-manuscript.webp', labels: [
    { box: [4, 88, 60, 9], text: '100번 — 아직 비워 둠', cls: 'font-black text-[#b8292c] text-[4cqw] italic' }] },
  cat: { src: 'evidence/photo-cat.webp' },
  'desk-note': { src: 'evidence/photo-desk-note.webp', labels: [
    { box: [28, 22, 43, 45], text: '중요한 건\n캡처해서\n보안 폴더에!', cls: 'justify-center whitespace-pre-line text-center font-black leading-snug text-[#3a2c22] text-[5.4cqw] [transform:rotate(-6deg)]' }] },
  'puzzle-cover': { src: 'evidence/photo-puzzle-cover.webp', labels: [
    { box: [15, 8, 54, 14], text: '마지막 퍼즐', cls: 'justify-center font-black text-white text-[7cqw] tracking-wider' },
    { box: [15, 82, 54, 8], text: '윤도하', cls: 'justify-center font-bold text-[#cfe8ff] text-[4cqw]' }] },
};

/**
 * A 4:3 photo that covers its box (like object-fit: cover), with its labels kept on the picture whatever the box's
 * shape (the feed's 4:3, the story's 3:4, the album's squares).
 */
export function PhotoPic({ art, fallback, className, text }: { art: ArtId; fallback: ReactNode; className?: string; text?: Record<string, string> }) {
  const p = sayAll(PHOTO)[art];
  const [bad, setBad] = useState(false);
  if (!p || bad) return <div className={className}>{fallback}</div>;
  return (
    <div className={`relative overflow-hidden ${className ?? ''}`} style={{ containerType: 'size' }}>
      <div className="absolute left-1/2 top-1/2 aspect-[4/3] -translate-x-1/2 -translate-y-1/2" style={{ width: 'max(100cqw, calc(100cqh * 4 / 3))', containerType: 'inline-size' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static webp under public/ */}
        <img src={`${ART_BASE}/${p.src}`} alt="" draggable={false} loading="lazy" decoding="async" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" />
        {p.labels?.map((l, i) => <span key={i} className={`absolute flex items-center ${l.cls}`} style={{ left: `${l.box[0]}%`, top: `${l.box[1]}%`, width: `${l.box[2]}%`, height: `${l.box[3]}%` }}>{l.live ? text?.[l.live] ?? '' : l.text}</span>)}
      </div>
    </div>
  );
}

// ── Scenes ───────────────────────────────────────────────────────────────────────────────────────────────────────
export type SceneId = 'study' | 'intro' | 'door' | 'seaside' | 'dawn' | 'night' | 'police' | 'wallpaper' | 'seaside-banner';
export const SCENE: Record<SceneId, string> = {
  study: 'bg/study.webp', intro: 'bg/intro.webp', door: 'bg/door.webp', seaside: 'bg/seaside.webp', dawn: 'bg/dawn.webp',
  night: 'bg/night.webp', police: 'bg/police.webp', wallpaper: 'bg/wallpaper.webp', 'seaside-banner': 'bg/seaside-banner.webp',
};

/** A close-up photo for a study spot (4:3, 1280 × 956), cropped by its box. Text goes on top as children. */
export function ZoomPic({ spot, className = 'aspect-[4/3]', children, fallback }: { spot: 'window' | 'coat' | 'log' | 'desk' | 'drawer' | 'bin' | 'shelf'; className?: string; children?: ReactNode; fallback?: ReactNode }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback ?? null}</>;
  return (
    <div className={`relative w-full overflow-hidden rounded-2xl bg-[#2a1f18] ring-1 ring-white/10 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static webp under public/ */}
      <img src={`${ART_BASE}/bg/zoom-${spot}.webp`} alt="" draggable={false} decoding="async" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" />
      {children}
    </div>
  );
}
