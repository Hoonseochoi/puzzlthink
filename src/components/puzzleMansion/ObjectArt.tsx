"use client";

// A thing's close-up in EP.2's rooms: the picture the server sends once its card is held, else a public close-up, else
// a drawing in code (like EP.1's desk, safe and laptop), else the room's picture zoomed in on it. The drawings show the
// thing as anyone in the room would see it, nothing it hides: what it proves comes with the card.
import { useContext, useEffect, useState } from 'react';
import type { DrawnThing, Room, RoomObject } from '@/lib/missingStudy/types';
import { CardArtContext } from '@/lib/missingStudy/cardArt';

const ART = '/puzzle-mansion';
const WOOD = '#5a3d24', DARK = '#2a1c12', BRASS = '#d4b06a', PAPER = '#f3ecdc', SNOW = '#e6edf5';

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
function Night() {
  return <><linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b2740" /><stop offset=".55" stopColor="#3a4a66" /><stop offset="1" stopColor="#c9d4e4" /></linearGradient>
    <rect width="400" height="300" fill="url(#night)" /><path d="M0 190 Q120 170 220 188 T400 182 V300 H0Z" fill={SNOW} />
    {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 180} r={i % 3 ? 1 : 1.6} fill="#fff" opacity=".7" />)}</>;
}

function Drawn({ thing }: { thing: DrawnThing }) {
  return <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden>{DRAW[thing]()}</svg>;
}

const DRAW: Record<DrawnThing, () => React.ReactNode> = {
  stone: () => <><Night />
    <rect x="110" y="96" width="180" height="120" rx="6" fill="#8d877b" stroke="#5d584f" strokeWidth="3" />
    <rect x="126" y="112" width="148" height="88" rx="3" fill="none" stroke="#6f695f" strokeWidth="2" />
    <path d="M104 100 Q150 78 200 92 T296 98 L296 108 Q200 96 104 110Z" fill={SNOW} />
    <path d="M140 150 h120 M150 170 h100" stroke="#6f695f" strokeWidth="3" strokeLinecap="round" opacity=".55" />
    <rect x="96" y="214" width="208" height="14" fill="#6f695f" /></>,
  snow: () => <><Night />
    {[[90, 250], [130, 232], [168, 246], [205, 228], [246, 240], [285, 222], [320, 236]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="5" fill="#b9c6d8" />)}
    <rect x="186" y="208" width="16" height="4" rx="2" fill="#d9d2c2" transform="rotate(-18 194 210)" /><circle cx="186" cy="212" r="2.2" fill="#6a5a48" />
    <rect x="40" y="120" width="320" height="40" fill="#7a6a5a" /><rect x="40" y="110" width="320" height="12" fill={SNOW} /></>,
  lockers: () => <><Wall />
    <rect x="70" y="40" width="260" height="190" rx="6" fill={WOOD} stroke={DARK} strokeWidth="4" />
    {[0, 1, 2].flatMap((c) => [0, 1].map((r) => <g key={`${c}${r}`}><rect x={84 + c * 80} y={54 + r * 86} width="72" height="76" rx="4" fill="#6b4a2c" stroke={DARK} strokeWidth="2" />
      <rect x={110 + c * 80} y={64 + r * 86} width="20" height="12" rx="2" fill={BRASS} /><text x={120 + c * 80} y={74 + r * 86} fontSize="9" fontWeight="900" textAnchor="middle" fill={DARK}>{r * 3 + c + 1}</text>
      <circle cx={146 + c * 80} cy={96 + r * 86} r="3.5" fill={BRASS} /></g>))}</>,
  hooks: () => <><Wall />
    <rect x="70" y="80" width="260" height="46" rx="6" fill={WOOD} stroke={DARK} strokeWidth="3" />
    {[110, 170, 230, 290].map((x, i) => <g key={x}><path d={`M${x} 112 v16 q0 10 10 10`} fill="none" stroke={BRASS} strokeWidth="4" strokeLinecap="round" />
      {i !== 2 && <g><circle cx={x + 10} cy={150} r="8" fill="none" stroke="#c9c2b2" strokeWidth="3" /><rect x={x + 6} y={156} width="8" height="34" rx="3" fill={i === 0 ? '#7a2a2a' : i === 1 ? '#2a3a5a' : '#3a3a3a'} /></g>}</g>)}</>,
  table: () => <><rect width="400" height="300" fill="#2a1c12" />
    <rect x="40" y="50" width="320" height="200" rx="10" fill="#6b4a2c" stroke={DARK} strokeWidth="5" />
    <rect x="120" y="90" width="150" height="110" rx="4" fill={PAPER} transform="rotate(-4 195 145)" />
    {[0, 1, 2, 3].map((i) => <line key={i} x1="140" y1={115 + i * 22} x2="250" y2={110 + i * 22} stroke="#a89a82" strokeWidth="3" />)}
    <circle cx="300" cy="96" r="22" fill="#e8dcc0" stroke="#8a7a5a" strokeWidth="3" /><path d="M300 96 V80 M300 96 L312 100" stroke={DARK} strokeWidth="3" strokeLinecap="round" />
    <rect x="70" y="190" width="40" height="28" rx="3" fill="#8a6a3a" /><rect x="76" y="196" width="28" height="16" fill="#a88a5a" /></>,
  ampoules: () => <><rect width="400" height="300" fill="#e8e0d0" />
    <rect x="30" y="80" width="340" height="190" rx="8" fill="#f3efe6" stroke="#b9ad96" strokeWidth="4" />
    <rect x="46" y="98" width="308" height="150" rx="4" fill="#d9cfbd" />
    {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={62 + i * 42} y={112} width="22" height="120" rx="10" fill="#7a4a1e" opacity=".9" /><rect x={66 + i * 42} y={112} width="14" height="22" rx="6" fill="#b98a4a" />
      <rect x={62 + i * 42} y={170} width="22" height="22" fill="#f6eedd" opacity=".85" /></g>)}
    <circle cx="200" cy="262" r="8" fill={BRASS} /></>,
  floorplan: () => <><rect width="400" height="300" fill="#3b2a1c" />
    {[[60, 50, -6], [160, 44, 3], [262, 52, -2], [70, 150, 4], [170, 148, -3], [268, 152, 5], [168, 238, -1]].map(([x, y, r], i) => <g key={i} transform={`rotate(${r} ${x + 40} ${y + 40})`}>
      <path d={`M${x} ${y} h86 l-6 16 6 14 v50 h-86 l8 -20 -8 -18Z`} fill={PAPER} stroke="#a89a82" strokeWidth="2" />
      <path d={`M${x + 12} ${y + 20} h50 v34 h-50Z M${x + 37} ${y + 20} v34`} fill="none" stroke="#8a7a62" strokeWidth="2" /></g>)}</>,
  door: () => <><rect width="400" height="300" fill="#1c140e" />
    <rect x="110" y="20" width="170" height="280" fill="#4a3220" stroke={DARK} strokeWidth="4" />
    {[50, 130, 210].map((y) => <rect key={y} x="128" y={y} width="134" height="62" rx="3" fill="none" stroke="#3a2616" strokeWidth="3" />)}
    <rect x="280" y="20" width="10" height="280" fill="#ffd98a" opacity=".85" /><rect x="290" y="20" width="60" height="280" fill="#ffd98a" opacity=".12" />
    <circle cx="262" cy="170" r="7" fill={BRASS} /></>,
  bed: () => <><Wall tone="#30241a" />
    <rect x="40" y="70" width="40" height="190" rx="6" fill={WOOD} /><rect x="50" y="120" width="310" height="110" rx="8" fill="#efe6d2" />
    <rect x="60" y="110" width="70" height="40" rx="14" fill="#fbf6ea" stroke="#d8cdb4" strokeWidth="2" />
    <path d="M130 170 Q190 132 260 150 T360 160 V230 H130Z" fill="#d9ccb0" /><path d="M130 200 H360" stroke="#c8b892" strokeWidth="4" /></>,
  'under-bed': () => <><rect width="400" height="300" fill="#140e0a" />
    <rect x="0" y="40" width="400" height="60" fill={WOOD} /><rect x="0" y="100" width="400" height="12" fill="#efe6d2" opacity=".85" />
    <rect x="20" y="112" width="26" height="150" fill={WOOD} /><rect x="0" y="230" width="400" height="70" fill="#3a2616" />
    <path d="M0 262 H400" stroke="#8a2a1e" strokeWidth="10" /><path d="M0 274 H400" stroke="#c9a35a" strokeWidth="3" strokeDasharray="6 5" /></>,
  rug: () => <><rect width="400" height="300" fill="#3a2616" />
    <rect x="50" y="30" width="300" height="240" fill="#7a2a1e" stroke="#c9a35a" strokeWidth="6" />
    <rect x="72" y="52" width="256" height="196" fill="none" stroke="#e2c9a0" strokeWidth="3" strokeDasharray="10 6" />
    <path d="M200 90 L250 150 L200 210 L150 150Z" fill="#a5432a" stroke="#e2c9a0" strokeWidth="3" /><circle cx="200" cy="150" r="14" fill="#e2c9a0" />
    {[[110, 90], [290, 90], [110, 210], [290, 210]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill="#a5432a" stroke="#e2c9a0" strokeWidth="2" />)}</>,
  nightstand: () => <><Wall tone="#30241a" />
    <rect x="120" y="120" width="160" height="130" rx="6" fill={WOOD} stroke={DARK} strokeWidth="4" />
    <rect x="136" y="136" width="128" height="44" rx="3" fill="#6b4a2c" stroke={DARK} strokeWidth="2" /><circle cx="200" cy="158" r="5" fill={BRASS} /><rect x="198" y="164" width="4" height="7" fill={DARK} />
    <rect x="136" y="190" width="128" height="44" rx="3" fill="#6b4a2c" stroke={DARK} strokeWidth="2" /><circle cx="200" cy="212" r="5" fill={BRASS} />
    <path d="M150 120 V80 M135 80 h30 l-6 -40 h-18Z" fill="#f3d79a" stroke="#c9a35a" strokeWidth="3" /><rect x="236" y="96" width="22" height="24" rx="3" fill="#cfe3ea" opacity=".7" /></>,
  coat: () => <><Wall />
    <rect x="130" y="60" width="140" height="18" rx="6" fill={WOOD} /><rect x="150" y="78" width="12" height="190" fill={WOOD} /><rect x="238" y="78" width="12" height="190" fill={WOOD} />
    <path d="M140 70 Q200 50 260 70 L280 250 Q200 266 120 250Z" fill="#2b2f38" />
    <path d="M200 66 L186 140 M200 66 L214 140" stroke="#1d2026" strokeWidth="4" /><rect x="222" y="170" width="44" height="12" rx="3" fill="#1d2026" /><path d="M222 182 h44" stroke="#3a3f4a" strokeWidth="2" /></>,
  bin: () => <><Wall />
    <path d="M130 120 L150 270 H250 L270 120Z" fill="#a8844e" stroke="#6b5230" strokeWidth="4" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${134 + i * 2} ${140 + i * 22} H${266 - i * 2}`} stroke="#6b5230" strokeWidth="2" />)}
    {[[160, 110], [200, 100], [236, 112], [184, 118]].map(([x, y], i) => <path key={i} d={`M${x - 18} ${y} l8 -14 14 6 12 -8 6 16 -10 12 -16 -2Z`} fill={PAPER} stroke="#b9ad96" strokeWidth="2" />)}</>,
  skibag: () => <><Wall />
    <rect x="70" y="120" width="280" height="64" rx="30" fill="#1f2a36" stroke="#0e141a" strokeWidth="4" transform="rotate(-8 210 152)" />
    <path d="M90 150 L330 118" stroke="#c9c2b2" strokeWidth="3" strokeDasharray="5 4" />
    <rect x="300" y="138" width="34" height="40" rx="5" fill={BRASS} stroke="#8a6a2a" strokeWidth="3" /><path d="M306 138 v-12 a11 11 0 0 1 22 0 v12" fill="none" stroke="#8a8a8a" strokeWidth="5" />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={303 + i * 7.5} y="152" width="6" height="12" rx="1" fill={DARK} />)}</>,
  panel: () => <><rect width="400" height="300" fill="#2c3440" /><rect y="210" width="400" height="90" fill={SNOW} />
    <rect x="130" y="60" width="140" height="130" rx="8" fill="#d9dde2" stroke="#8a929c" strokeWidth="4" />
    <rect x="148" y="78" width="104" height="46" rx="3" fill="#1a2a1e" /><text x="200" y="107" fontSize="16" fontWeight="900" textAnchor="middle" fill="#8ff0a0" fontFamily="monospace">LOG ▸</text>
    {[0, 1, 2].map((i) => <circle key={i} cx={166 + i * 34} cy="152" r="9" fill="#a8b0ba" stroke="#6a727c" strokeWidth="2" />)}</>,
  fireplace: () => <><Wall tone="#2e2418" />
    <rect x="80" y="60" width="240" height="190" fill="#cfc4ae" stroke="#8a7f6a" strokeWidth="4" /><rect x="70" y="52" width="260" height="18" fill="#bdb29b" />
    <rect x="120" y="110" width="160" height="140" fill="#1a1410" /><path d="M140 250 Q170 214 200 236 Q226 206 262 250Z" fill="#5a4a3e" />
    {[[170, 232], [204, 226], [236, 236]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#ff8a3a" opacity=".75" />)}</>,
  'kim-desk': () => <><Wall />
    <rect x="30" y="140" width="340" height="24" fill={WOOD} stroke={DARK} strokeWidth="3" /><rect x="50" y="164" width="40" height="100" fill={WOOD} /><rect x="310" y="164" width="40" height="100" fill={WOOD} />
    {[0, 1, 2].map((i) => <rect key={i} x={110 + i * 12} y={96 - i * 6} width="110" height="44" fill={PAPER} stroke="#b9ad96" strokeWidth="2" />)}
    <rect x="270" y="112" width="44" height="28" rx="3" fill="#3a2a1c" /><rect x="276" y="98" width="32" height="22" fill="#f6f2ea" stroke="#b9ad96" /></>,
  briefcase: () => <><Wall />
    <rect x="90" y="110" width="220" height="140" rx="10" fill="#5a3418" stroke="#2a180a" strokeWidth="4" /><path d="M170 110 v-22 h60 v22" fill="none" stroke="#2a180a" strokeWidth="8" />
    <rect x="170" y="150" width="60" height="28" rx="4" fill={BRASS} stroke="#8a6a2a" strokeWidth="2" />
    {[0, 1, 2].map((i) => <rect key={i} x={178 + i * 15} y="156" width="12" height="16" rx="2" fill={DARK} />)}</>,
  safe: () => <><Wall tone="#2a2a2e" />
    <rect x="100" y="50" width="200" height="200" rx="8" fill="#4a4a50" stroke="#2a2a2e" strokeWidth="5" /><rect x="118" y="68" width="164" height="164" rx="4" fill="#5a5a62" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={132 + (i % 4) * 36} y={82 + Math.floor(i / 4) * 36} width="30" height="30" rx="3" fill="#d9d2c2" stroke="#8a8478" />)}
    <path d="M200 82 V226 M132 154 H274" stroke={BRASS} strokeWidth="2" opacity=".7" /></>,
  'desk-drawer': () => <><Wall />
    <rect x="50" y="90" width="300" height="24" fill={WOOD} stroke={DARK} strokeWidth="3" /><rect x="70" y="114" width="260" height="110" fill="#6b4a2c" stroke={DARK} strokeWidth="3" />
    <rect x="110" y="140" width="180" height="56" rx="4" fill="#7a5634" stroke={DARK} strokeWidth="2" /><rect x="176" y="156" width="48" height="24" rx="3" fill="#1a2a1e" />
    <text x="200" y="173" fontSize="12" fontWeight="900" textAnchor="middle" fill="#8ff0a0" fontFamily="monospace">● ● ●</text></>,
  vanity: () => <><Wall tone="#3a2426" />
    <rect x="60" y="150" width="280" height="20" fill={WOOD} /><rect x="120" y="30" width="160" height="116" rx="60" fill="#c9d4dc" stroke={BRASS} strokeWidth="6" opacity=".85" />
    <rect x="96" y="120" width="22" height="30" rx="4" fill="#d9a0a8" /><rect x="100" y="110" width="14" height="12" fill={BRASS} />
    <g transform="rotate(-72 250 148)"><rect x="236" y="120" width="28" height="36" rx="6" fill="#e8d6b8" opacity=".9" /><rect x="243" y="110" width="14" height="12" fill={BRASS} /></g>
    <rect x="150" y="130" width="40" height="16" rx="3" fill="#7a2a2a" /></>,
  'closet-floor': () => <><rect width="400" height="300" fill="#2a1c12" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={20 + i * 42} y="20" width="30" height="140" rx="10" fill={i % 2 ? '#2b2f38' : '#3a3530'} />)}
    <rect x="0" y="170" width="400" height="130" fill="#4a3220" />{Array.from({ length: 6 }, (_, i) => <line key={i} x1="0" y1={186 + i * 20} x2="400" y2={186 + i * 20} stroke="#3a2616" strokeWidth="2" />)}
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={300} y={176 + i * 20} width="100" height="6" fill="#ffd98a" opacity=".22" />)}</>,
  archive: () => <><rect width="400" height="300" fill="#1e1610" />
    {[0, 1, 2].map((r) => <g key={r}><rect x="20" y={40 + r * 80} width="150" height="8" fill={WOOD} />
      {[0, 1, 2].map((c) => <rect key={c} x={26 + c * 48} y={8 + r * 80} width="42" height="32" fill="#b9a27a" stroke="#6b5230" strokeWidth="2" />)}</g>)}
    <rect x="240" y="170" width="100" height="90" fill="#5a3d24" stroke={DARK} strokeWidth="3" /><rect x="226" y="160" width="128" height="14" fill="#6b4a2c" />
    <ellipse cx="290" cy="160" rx="34" ry="5" fill="#ffd98a" opacity=".25" /><circle cx="300" cy="40" r="10" fill="#ffd98a" opacity=".6" /></>,
  'study-desk': () => <><Wall />
    <rect x="30" y="150" width="340" height="22" fill={WOOD} stroke={DARK} strokeWidth="3" /><rect x="60" y="172" width="70" height="90" fill={WOOD} /><rect x="270" y="172" width="70" height="90" fill={WOOD} />
    <rect x="70" y="112" width="90" height="38" rx="3" fill="#4a2a1a" stroke="#2a180a" strokeWidth="2" /><rect x="174" y="118" width="70" height="32" fill={PAPER} stroke="#b9ad96" />
    <path d="M300 150 V100 M282 100 h36 l-8 -30 h-20Z" fill="#2e7a4a" stroke="#1d4a2e" strokeWidth="3" /><path d="M300 150 h-20 h40" stroke={BRASS} strokeWidth="4" /></>,
  frame: () => <><Wall tone="#3a3424" />
    <rect x="110" y="40" width="180" height="220" fill="#2a2018" stroke={BRASS} strokeWidth="10" /><rect x="130" y="60" width="140" height="180" fill="#8a7f6a" />
    <circle cx="175" cy="120" r="18" fill="#6a5f4a" /><circle cx="225" cy="120" r="18" fill="#6a5f4a" /><rect x="152" y="140" width="46" height="80" fill="#5a4f3a" /><rect x="202" y="140" width="46" height="80" fill="#5a4f3a" /></>,
  toolbox: () => <><Wall />
    <rect x="90" y="120" width="220" height="120" rx="6" fill="#7a5634" stroke={DARK} strokeWidth="4" /><rect x="84" y="104" width="232" height="26" rx="5" fill="#8a6440" stroke={DARK} strokeWidth="3" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={168 + (i % 3) * 22} y={150 + Math.floor(i / 3) * 22} width="18" height="18" rx="2" fill="#e8dcc0" stroke="#8a7a5a" />)}
    <rect x="186" y="96" width="28" height="10" rx="3" fill={BRASS} /></>,
  goboard: () => <><Wall />
    <rect x="80" y="110" width="240" height="150" rx="6" fill="#c9974e" stroke="#7a5a2a" strokeWidth="5" />
    {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={110 + i * 45} y1="130" x2={110 + i * 45} y2="240" stroke="#5a3d1a" strokeWidth="2" /><line x1="110" y1={130 + i * 27.5} x2="290" y2={130 + i * 27.5} stroke="#5a3d1a" strokeWidth="2" /></g>)}
    <rect x="160" y="262" width="80" height="18" rx="3" fill="#a87a3e" stroke="#7a5a2a" strokeWidth="2" /><circle cx="200" cy="271" r="3" fill={BRASS} /></>,
  bookshelf: () => <><rect width="400" height="300" fill={DARK} />
    {[0, 1, 2, 3].map((r) => <g key={r}><rect x="40" y={60 + r * 62} width="320" height="10" fill={WOOD} />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={46 + i * 22} y={16 + r * 62} width="18" height="44" fill={['#6a2a2a', '#2a3a5a', '#3a5a3a', '#7a6a3a'][(i + r) % 4]} />)}</g>)}
    <rect x="150" y="200" width="100" height="56" fill="#3a2616" stroke={BRASS} strokeWidth="3" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={158 + (i % 4) * 22} y={206 + Math.floor(i / 4) * 12} width="20" height="10" fill="#5a3d24" stroke="#2a1c12" />)}</>,
};
