"use client";

// A thing's close-up in EP.2's rooms: the picture the server sends once its card is held, else its painted close-up
// (public/puzzle-mansion/ev/obj-*.webp, the thing as anyone in the room would see it), else the room's picture zoomed
// in on it. What a thing proves comes with its card.
import { useContext, useEffect, useState } from 'react';
import type { Room, RoomObject } from '@/lib/missingStudy/types';
import { CardArtContext } from '@/lib/missingStudy/cardArt';

const ART = '/puzzle-mansion';

/** compact: a short strip of the picture, when what was inside the thing (an opened box) is the focus below it. */
export function ObjectArt({ room, obj, heldArt, onTap, label, compact }: { room: Room; obj: RoomObject; heldArt: (code: string) => string | null; onTap?: () => void; label: string; compact?: boolean }) {
  const load = useContext(CardArtContext);
  // obj.art.held is an opaque code; the held card that carries it (artAt) names the picture to ask for
  const heldCard = obj.art?.held ? heldArt(obj.art.held) : null;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { let alive = true; if (heldCard && load) void load(heldCard).then((u) => { if (alive) setSrc(u); }); return () => { alive = false; }; }, [heldCard, load]);
  const frame = `relative block ${compact ? 'aspect-[3/1]' : 'aspect-[4/3]'} w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10`;
  let inner: React.ReactNode;
  if (heldCard && src) {
    // eslint-disable-next-line @next/next/no-img-element -- a data URL from the server
    inner = <img src={src} alt="" className="h-full w-full object-cover" />;
  } else if (obj.art?.pic) {
    inner = <>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
      <img src={`${ART}/ev/${obj.art.pic}.webp`} alt="" className="h-full w-full object-cover" />
      {obj.art.hands && <Hands {...obj.art.hands} />}
    </>;
  } else {
    inner = <span className="block h-full w-full" style={{ backgroundImage: `url(${ART}/bg/${room.bg}.webp)`, backgroundSize: '300%', backgroundPosition: `${obj.x}% ${obj.y}%`, backgroundRepeat: 'no-repeat' }} />;
  }
  if (!onTap) return <div className={`ms-zoom-in ${frame}`} role="img" aria-label={obj.label}>{inner}</div>;
  return <button type="button" onClick={onTap} aria-label={label} className={`ms-zoom-in ms-press ${frame}`}>
    {inner}
    <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black text-[#ffe29a] ring-1 ring-[#ffe29a]/40">{label}</span>
  </button>;
}

/** Clock hands over a face painted without them (100 × 75 frame). */
function Hands({ x, y, r, at }: { x: number; y: number; r: number; at: string }) {
  const [h, m] = at.split(':').map(Number);
  const deg = (turn: number) => (turn * 360 - 90) * (Math.PI / 180);
  const ha = deg(((h % 12) + m / 60) / 12), ma = deg(m / 60);
  return <svg viewBox="0 0 100 75" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
    <line x1={x} y1={y} x2={x + r * 0.52 * Math.cos(ha)} y2={y + r * 0.52 * Math.sin(ha)} stroke="#1d160f" strokeWidth={r * 0.075} strokeLinecap="round" />
    <line x1={x} y1={y} x2={x + r * 0.8 * Math.cos(ma)} y2={y + r * 0.8 * Math.sin(ma)} stroke="#1d160f" strokeWidth={r * 0.045} strokeLinecap="round" />
    <circle cx={x} cy={y} r={r * 0.06} fill="#7a5a2a" />
  </svg>;
}
