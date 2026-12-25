"use client";

// EP.2's house map as a floor plan: 1층 (with 밖, the front yard and the garage) and 2층, drawn in code like an old
// architect's plan on the mansion's dark wood. Each room is a tap target showing its own picture faintly, its name and
// its state: a lock when its key is still missing, a calm dot while something in it is still unlooked at or
// unopened, a check once everything there is done. Only a room where something NEW has just turned up (or just
// opened and not yet entered) glows, blinks and wears a NEW tag; the floor tabs count only those. A room of a later
// act is a dark "???"; one with nothing to look at stays plain. Nine places: the dressing room is in the bedroom, the
// secret library in the study.
import { useState } from 'react';
import type { Room } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { say, sayX } from '@/lib/missingStudy/say';

const ART = '/puzzle-mansion';
type Box = { x: number; y: number; w: number; h: number; outside?: boolean };
/** Where each room sits on its floor's plan (viewBox 400 × 320). */
const PLAN: Record<1 | 2, Record<string, Box>> = {
  1: {
    'park-room': { x: 14, y: 28, w: 106, h: 107 }, 'kim-office': { x: 14, y: 135, w: 106, h: 107 },
    hall: { x: 120, y: 28, w: 120, h: 214 }, utility: { x: 240, y: 28, w: 80, h: 214 },
    porch: { x: 14, y: 254, w: 306, h: 54, outside: true },
  },
  2: {
    study: { x: 14, y: 28, w: 106, h: 214 }, 'son-room': { x: 120, y: 28, w: 96, h: 96 },
    stairs: { x: 120, y: 124, w: 96, h: 118 }, bedroom: { x: 216, y: 28, w: 104, h: 214 },
  },
};
const floorOf = (r: Room): 1 | 2 => (r.floor === 2 ? 2 : 1);

export type RoomState = 'later' | 'locked' | 'door' | 'hot' | 'new' | 'done' | 'empty';

export function FloorPlan({ rooms, stateOf, visited, onRoom, floor: floor0 }: {
  rooms: Room[]; stateOf: (r: Room) => RoomState; visited: (r: Room) => boolean; onRoom: (r: Room) => void; floor?: 1 | 2;
}) {
  const [floor, setFloor] = useState<1 | 2>(floor0 ?? 1);
  const shown = rooms.filter((r) => floorOf(r) === floor && PLAN[floor][r.id]);
  const news = (f: 1 | 2) => rooms.filter((r) => floorOf(r) === f && PLAN[f][r.id] && stateOf(r) === 'hot').length;
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="flex items-center gap-1.5">
        {([1, 2] as const).map((f) => (
          <button key={f} type="button" onClick={() => { play('tap'); buzz(5); setFloor(f); }} aria-pressed={floor === f}
            className={`ms-press relative rounded-full px-4 py-1.5 text-[13px] font-black ring-1 ${floor === f ? 'bg-[#e9c46a] text-[#1a1208] ring-[#e9c46a]' : 'bg-white/8 text-white/75 ring-white/15'}`}>
            {sayX('{0}층{1}', f, news(f) > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 place-items-center rounded-full bg-[#ff5a4e] px-1 text-[9px] tracking-[0.06em] text-white">NEW</span>)}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-2.5 text-[10.5px] font-bold text-white/55">
          <span className="flex items-center gap-1">{sayX('{0}새로', <span className="rounded-full bg-[#ff5a4e] px-1 text-[8.5px] font-black leading-[13px] text-white">NEW</span>)}</span>
          <span className="flex items-center gap-1">{sayX('{0}볼 것', <span className="h-2 w-2 rounded-full bg-[#ffd86b]/70" />)}</span>
          <span className="flex items-center gap-1"><LockGlyph size={10} />{say('잠김')}</span>
          <span className="flex items-center gap-1">{sayX('{0}다 봄', <span className="text-[#8ff0c0]">✓</span>)}</span>
        </span>
      </div>
      <svg viewBox={floor === 1 ? '-33 4 400 314' : '-33 4 400 252'} className="mt-2 w-full select-none rounded-[22px] bg-[#1c140e] ring-1 ring-white/10" role="group" aria-label={say('{0}층 평면도', floor)}>
        <defs>
          <pattern id="fp-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e9c46a" strokeOpacity=".06" strokeWidth=".6" /></pattern>
          <filter id="fp-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
          {shown.map((r) => { const b = PLAN[floor][r.id]; return <clipPath key={r.id} id={`fp-c-${r.id}`}><rect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} rx="3" /></clipPath>; })}
        </defs>
        <rect x="-40" width="480" height="320" fill="url(#fp-grid)" />
        {/* the outside: snow round the porch and the garage on 1층 */}
        {floor === 1 && <rect x="-40" y="246" width="480" height="74" fill="#dfe7f1" opacity=".08" />}
        {/* the house's outer wall */}
        <rect x="14" y="28" width="306" height="214" fill="#2a1f16" stroke="#c9a35a" strokeWidth="3" rx="2" />
        <text x="16" y="20" fontSize="11" fontWeight="900" fill="#e9c46a" opacity=".75" letterSpacing="2">{floor === 1 ? '1F' : '2F'}</text>
        {floor === 1 && <path d="M168 242 h26" stroke="#1c140e" strokeWidth="4" />}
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
            <g key={r.id} role="button" tabIndex={later ? -1 : 0} aria-label={`${name}${s === 'locked' ? say(' · 잠김') : s === 'hot' ? say(' · 새로 볼 것') : s === 'new' || s === 'door' ? say(' · 볼 것 남음') : s === 'done' ? say(' · 다 봄') : ''}`}
              aria-disabled={later} onClick={go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}
              className={later ? 'cursor-not-allowed' : 'cursor-pointer'} style={{ outline: 'none' }}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={later ? '#120d09' : b.outside ? '#26303a' : '#3a2a1c'} stroke="#c9a35a" strokeOpacity={later ? 0.25 : 0.6} strokeWidth="1.6" strokeDasharray={b.outside ? '5 4' : undefined} />
              {!later && !plain && r.bg && <image href={`${ART}/bg/${r.bg}.webp`} x={b.x} y={b.y} width={b.w} height={b.h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#fp-c-${r.id})`} opacity={s === 'locked' ? 0.16 : 0.42} />}
              {!later && !plain && <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#1c140e" opacity={s === 'locked' ? 0.45 : 0.25} />}
              {/* something just turned up inside: a glow round the room (only these rooms) */}
              {s === 'hot' && <rect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} rx="4" fill="none" stroke="#ff8a5e" strokeWidth="3.5" opacity=".9" filter="url(#fp-glow)" className="ms-blink" />}
              {s === 'hot' && <rect x={b.x + 1.5} y={b.y + 1.5} width={b.w - 3} height={b.h - 3} rx="3" fill="none" stroke="#ff8a5e" strokeWidth="1.6" />}
              <text x={cx} y={cy - (words.length - 1) * 7 + 2} textAnchor="middle" fontSize={later ? 14 : plain ? 11 : 12.5} fontWeight="900" fill={later ? '#6a5a4a' : plain ? '#a8987e' : '#fff4dc'} stroke="#1c140e" strokeWidth="3" paintOrder="stroke">
                {words.map((w, i) => <tspan key={i} x={cx} dy={i ? 14 : 0}>{w}</tspan>)}
              </text>
              {/* the state, as a small badge under the name */}
              {s === 'locked' && <g transform={`translate(${cx} ${cy + 16 + (words.length - 1) * 7})`}><LockMark /></g>}
              {(s === 'new' || s === 'door') && <circle cx={cx} cy={cy + 17 + (words.length - 1) * 7} r="3.6" fill="#ffd86b" fillOpacity=".7" stroke="#7a5a10" strokeWidth="1" />}
              {s === 'hot' && <g transform={`translate(${cx} ${cy + 19 + (words.length - 1) * 7})`}>
                <rect x="-15" y="-7" width="30" height="14" rx="7" fill="#ff5a4e" stroke="#1c140e" strokeWidth="1.2" />
                <text y="3.6" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#fff" letterSpacing="0.6">NEW</text></g>}
              {s === 'done' && <text x={cx} y={cy + 22 + (words.length - 1) * 7} textAnchor="middle" fontSize="12" fontWeight="900" fill="#8ff0c0">✓</text>}
              {later && <text x={cx} y={cy + 20} textAnchor="middle" fontSize="10" fontWeight="800" fill="#6a5a4a">{sayX('{0}막', r.act)}</text>}
              {/* footprints: rooms the player has stood in */}
              {visited(r) && !later && <circle cx={b.x + b.w - 9} cy={b.y + 9} r="3.4" fill="#e9c46a" opacity=".85" />}
            </g>
          );
        })}
        {/* the stairs between floors */}
        <g opacity=".55" stroke="#e9c46a" strokeWidth="1">{Array.from({ length: 5 }, (_, i) => <line key={i} x1={floor === 1 ? 214 : 192} y1={214 + i * 5} x2={floor === 1 ? 234 : 212} y2={214 + i * 5} />)}</g>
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
