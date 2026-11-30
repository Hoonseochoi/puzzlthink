"use client";

// EP.2's house map as a floor plan: 1층 (with the porch and the garage outside) and 2층, drawn in code like an old
// architect's plan on the mansion's dark wood. Each room is a tap target showing its own picture faintly, its name and
// its state: a lock when its key is still missing, a glowing dot while something in it is still unlooked at or
// unopened, a check once everything there is done. A room of a later act is a dark "???"; a hidden room is not drawn
// until its key is held (it is then cut out of the wall).
import { useState } from 'react';
import type { Room } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';

const ART = '/puzzle-mansion';
type Box = { x: number; y: number; w: number; h: number; outside?: boolean };
/** Where each room sits on its floor's plan (viewBox 400 × 320). */
const PLAN: Record<1 | 2, Record<string, Box>> = {
  1: {
    maid: { x: 14, y: 28, w: 96, h: 86 }, 'park-room': { x: 110, y: 28, w: 106, h: 86 }, kitchen: { x: 216, y: 28, w: 104, h: 86 },
    'kim-office': { x: 14, y: 114, w: 96, h: 128 }, hall: { x: 110, y: 114, w: 106, h: 128 }, utility: { x: 216, y: 114, w: 104, h: 128 },
    porch: { x: 126, y: 250, w: 74, h: 58, outside: true }, garage: { x: 330, y: 114, w: 60, h: 128, outside: true },
  },
  2: {
    study: { x: 14, y: 28, w: 106, h: 118 }, 'son-room': { x: 120, y: 28, w: 96, h: 86 }, bedroom: { x: 216, y: 28, w: 104, h: 118 },
    library: { x: 14, y: 146, w: 106, h: 96 }, stairs: { x: 120, y: 114, w: 96, h: 128 }, dressroom: { x: 216, y: 146, w: 104, h: 96 },
  },
};
const floorOf = (r: Room): 1 | 2 => (r.floor === 2 ? 2 : 1);

export type RoomState = 'later' | 'locked' | 'door' | 'new' | 'done' | 'empty';

export function FloorPlan({ rooms, stateOf, visited, onRoom, floor: floor0 }: {
  rooms: Room[]; stateOf: (r: Room) => RoomState; visited: (r: Room) => boolean; onRoom: (r: Room) => void; floor?: 1 | 2;
}) {
  const [floor, setFloor] = useState<1 | 2>(floor0 ?? 1);
  const shown = rooms.filter((r) => floorOf(r) === floor && PLAN[floor][r.id]);
  const news = (f: 1 | 2) => rooms.filter((r) => floorOf(r) === f && PLAN[f][r.id] && (stateOf(r) === 'new' || stateOf(r) === 'door')).length;
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="flex items-center gap-1.5">
        {([1, 2] as const).map((f) => (
          <button key={f} type="button" onClick={() => { play('tap'); buzz(5); setFloor(f); }} aria-pressed={floor === f}
            className={`ms-press relative rounded-full px-4 py-1.5 text-[13px] font-black ring-1 ${floor === f ? 'bg-[#e9c46a] text-[#1a1208] ring-[#e9c46a]' : 'bg-white/8 text-white/75 ring-white/15'}`}>
            {f}층{news(f) > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#ff5a4e] px-1 text-[10px] text-white">{news(f)}</span>}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-2.5 text-[10.5px] font-bold text-white/55">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#ffd86b] shadow-[0_0_6px_#ffd86b]" />새로 볼 것</span>
          <span className="flex items-center gap-1"><LockGlyph size={10} />잠김</span>
          <span className="flex items-center gap-1"><span className="text-[#8ff0c0]">✓</span>다 봄</span>
        </span>
      </div>
      <svg viewBox={floor === 1 ? '0 0 400 318' : '-33 4 400 252'} className="mt-2 w-full select-none rounded-[22px] bg-[#1c140e] ring-1 ring-white/10" role="group" aria-label={`${floor}층 평면도`}>
        <defs>
          <pattern id="fp-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e9c46a" strokeOpacity=".06" strokeWidth=".6" /></pattern>
          <filter id="fp-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
          {shown.map((r) => { const b = PLAN[floor][r.id]; return <clipPath key={r.id} id={`fp-c-${r.id}`}><rect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} rx="3" /></clipPath>; })}
        </defs>
        <rect x="-40" width="480" height="320" fill="url(#fp-grid)" />
        {/* the outside: snow round the porch and the garage on 1층 */}
        {floor === 1 && <path d="M0 246 H122 V314 H204 V246 H326 V250 H400 V320 H0Z" fill="#dfe7f1" opacity=".08" />}
        {/* the house's outer wall */}
        <rect x="14" y="28" width="306" height="214" fill="#2a1f16" stroke="#c9a35a" strokeWidth="3" rx="2" />
        <text x="16" y="20" fontSize="11" fontWeight="900" fill="#e9c46a" opacity=".75" letterSpacing="2">{floor === 1 ? '1F · 현관 · 차고' : '2F'}</text>
        {floor === 1 && <path d="M150 242 h26" stroke="#1c140e" strokeWidth="4" />}
        {shown.map((r) => {
          const b = PLAN[floor][r.id];
          const s = stateOf(r);
          const later = s === 'later';
          // a room with nothing to look at stays plain and quiet (no picture, no badge)
          const plain = s === 'empty';
          const name = later ? '???' : r.name.split(' · ')[0];
          const words = name.length > 5 && name.includes(' ') ? name.split(' ') : [name];
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          const go = () => { if (later) { buzz(20); return; } onRoom(r); };
          return (
            <g key={r.id} role="button" tabIndex={later ? -1 : 0} aria-label={`${name}${s === 'locked' ? ' · 잠김' : s === 'new' || s === 'door' ? ' · 새로 볼 것 있음' : s === 'done' ? ' · 다 봄' : ''}`}
              aria-disabled={later} onClick={go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}
              className={later ? 'cursor-not-allowed' : 'cursor-pointer'} style={{ outline: 'none' }}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={later ? '#120d09' : b.outside ? '#26303a' : '#3a2a1c'} stroke="#c9a35a" strokeOpacity={later ? 0.25 : 0.6} strokeWidth="1.6" strokeDasharray={b.outside ? '5 4' : undefined} />
              {!later && !plain && r.bg && <image href={`${ART}/bg/${r.bg}.webp`} x={b.x} y={b.y} width={b.w} height={b.h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#fp-c-${r.id})`} opacity={s === 'locked' ? 0.16 : 0.42} />}
              {!later && !plain && <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#1c140e" opacity={s === 'locked' ? 0.45 : 0.25} />}
              {/* new things inside: a soft gold glow round the room */}
              {(s === 'new' || s === 'door') && <rect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} rx="4" fill="none" stroke="#ffd86b" strokeWidth="3" opacity=".75" filter="url(#fp-glow)" className="ms-blink" />}
              <text x={cx} y={cy - (words.length - 1) * 7 + 2} textAnchor="middle" fontSize={later ? 14 : plain ? 11 : 12.5} fontWeight="900" fill={later ? '#6a5a4a' : plain ? '#a8987e' : '#fff4dc'} stroke="#1c140e" strokeWidth="3" paintOrder="stroke">
                {words.map((w, i) => <tspan key={i} x={cx} dy={i ? 14 : 0}>{w}</tspan>)}
              </text>
              {/* the state, as a small badge under the name */}
              {s === 'locked' && <g transform={`translate(${cx} ${cy + 16 + (words.length - 1) * 7})`}><LockMark /></g>}
              {(s === 'new' || s === 'door') && <circle cx={cx} cy={cy + 17 + (words.length - 1) * 7} r="4.5" fill="#ffd86b" stroke="#7a5a10" strokeWidth="1" />}
              {s === 'done' && <text x={cx} y={cy + 22 + (words.length - 1) * 7} textAnchor="middle" fontSize="12" fontWeight="900" fill="#8ff0c0">✓</text>}
              {later && <text x={cx} y={cy + 20} textAnchor="middle" fontSize="10" fontWeight="800" fill="#6a5a4a">{r.act}막</text>}
              {/* footprints: rooms the player has stood in */}
              {visited(r) && !later && <circle cx={b.x + b.w - 9} cy={b.y + 9} r="3.4" fill="#e9c46a" opacity=".85" />}
            </g>
          );
        })}
        {/* a hidden room is a wall until it is found */}
        {floor === 2 && !shown.some((r) => r.id === 'library') && <rect x="14" y="146" width="106" height="96" fill="#2a1f16" stroke="#c9a35a" strokeOpacity=".35" strokeWidth="1.2" />}
        {/* the stairs between floors */}
        <g opacity=".55" stroke="#e9c46a" strokeWidth="1">{Array.from({ length: 5 }, (_, i) => <line key={i} x1={floor === 1 ? 192 : 196} y1={floor === 1 ? 214 + i * 5 : 214 + i * 5} x2={floor === 1 ? 212 : 214} y2={floor === 1 ? 214 + i * 5 : 214 + i * 5} />)}</g>
      </svg>
    </div>
  );
}

function LockMark() {
  return <g><rect x="-5.5" y="-2" width="11" height="9" rx="2" fill="#e9c46a" stroke="#7a5a10" strokeWidth="1" /><path d="M-3.4 -2 v-2.6 a3.4 3.4 0 0 1 6.8 0 v2.6" fill="none" stroke="#e9c46a" strokeWidth="1.8" /></g>;
}
function LockGlyph({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="-6 -6 12 13" aria-hidden><LockMark /></svg>;
}
