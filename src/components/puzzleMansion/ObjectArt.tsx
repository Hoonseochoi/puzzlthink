"use client";

// A thing's close-up in EP.2's rooms: the picture the server sends once its card is held, else a public close-up, else
// a drawing in code (like EP.1's desk, safe and laptop), else the room's picture zoomed in on it. The drawings show the
// thing as anyone in the room would see it, nothing it hides: what it proves comes with the card.
import { useContext, useEffect, useState } from 'react';
import type { DrawnThing, Room, RoomObject } from '@/lib/missingStudy/types';
import { CardArtContext } from '@/lib/missingStudy/cardArt';

const ART = '/puzzle-mansion';
const DARK = '#2a1c12', BRASS = '#d4b06a';

export function ObjectArt({ room, obj, held, onTap, label }: { room: Room; obj: RoomObject; held: (id: string) => boolean; onTap?: () => void; label: string }) {
  const load = useContext(CardArtContext);
  const heldCard = obj.art?.held && held(obj.art.held) ? obj.art.held : null;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { let alive = true; if (heldCard && load) void load(heldCard).then((u) => { if (alive) setSrc(u); }); return () => { alive = false; }; }, [heldCard, load]);
  const frame = 'relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10';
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
  } else if (obj.art?.draw) {
    inner = <Drawn thing={obj.art.draw} />;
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

// ── The drawings (400 × 300) ─────────────────────────────────────────────────────────────────────────────────────
function Wall({ tone = '#3a2a1c' }: { tone?: string }) {
  return <><rect width="400" height="300" fill={tone} /><rect y="215" width="400" height="85" fill="#4a3220" />
    {Array.from({ length: 8 }, (_, i) => <line key={i} x1={i * 52} y1="215" x2={i * 52 - 30} y2="300" stroke="#3a2616" strokeWidth="2" />)}
    <radialGradient id="lamp" cx="50%" cy="35%" r="70%"><stop offset="0" stopColor="#ffd98a" stopOpacity=".22" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></radialGradient>
    <rect width="400" height="300" fill="url(#lamp)" /></>;
}

function Drawn({ thing }: { thing: DrawnThing }) {
  return <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>{DRAW[thing]()}</svg>;
}

const DRAW: Record<DrawnThing, () => React.ReactNode> = {
  ampoules: () => <><rect width="400" height="300" fill="#e8e0d0" />
    <rect x="30" y="80" width="340" height="190" rx="8" fill="#f3efe6" stroke="#b9ad96" strokeWidth="4" />
    <rect x="46" y="98" width="308" height="150" rx="4" fill="#d9cfbd" />
    {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={62 + i * 42} y={112} width="22" height="120" rx="10" fill="#7a4a1e" opacity=".9" /><rect x={66 + i * 42} y={112} width="14" height="22" rx="6" fill="#b98a4a" />
      <rect x={62 + i * 42} y={170} width="22" height="22" fill="#f6eedd" opacity=".85" /></g>)}
    <circle cx="200" cy="262" r="8" fill={BRASS} /></>,
  fireplace: () => <><Wall tone="#2e2418" />
    <rect x="80" y="60" width="240" height="190" fill="#cfc4ae" stroke="#8a7f6a" strokeWidth="4" /><rect x="70" y="52" width="260" height="18" fill="#bdb29b" />
    <rect x="120" y="110" width="160" height="140" fill="#1a1410" /><path d="M140 250 Q170 214 200 236 Q226 206 262 250Z" fill="#5a4a3e" />
    {[[170, 232], [204, 226], [236, 236]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#ff8a3a" opacity=".75" />)}</>,
  briefcase: () => <><Wall />
    <rect x="90" y="110" width="220" height="140" rx="10" fill="#5a3418" stroke="#2a180a" strokeWidth="4" /><path d="M170 110 v-22 h60 v22" fill="none" stroke="#2a180a" strokeWidth="8" />
    <rect x="170" y="150" width="60" height="28" rx="4" fill={BRASS} stroke="#8a6a2a" strokeWidth="2" />
    {[0, 1, 2].map((i) => <rect key={i} x={178 + i * 15} y="156" width="12" height="16" rx="2" fill={DARK} />)}</>,
  'closet-floor': () => <><rect width="400" height="300" fill="#2a1c12" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={20 + i * 42} y="20" width="30" height="140" rx="10" fill={i % 2 ? '#2b2f38' : '#3a3530'} />)}
    <rect x="0" y="170" width="400" height="130" fill="#4a3220" />{Array.from({ length: 6 }, (_, i) => <line key={i} x1="0" y1={186 + i * 20} x2="400" y2={186 + i * 20} stroke="#3a2616" strokeWidth="2" />)}
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={300} y={176 + i * 20} width="100" height="6" fill="#ffd98a" opacity=".22" />)}</>,
  frame: () => <><Wall tone="#3a3424" />
    <rect x="110" y="40" width="180" height="220" fill="#2a2018" stroke={BRASS} strokeWidth="10" /><rect x="130" y="60" width="140" height="180" fill="#8a7f6a" />
    <circle cx="175" cy="120" r="18" fill="#6a5f4a" /><circle cx="225" cy="120" r="18" fill="#6a5f4a" /><rect x="152" y="140" width="46" height="80" fill="#5a4f3a" /><rect x="202" y="140" width="46" height="80" fill="#5a4f3a" /></>,
};
