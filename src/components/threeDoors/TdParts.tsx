// 3개의 문 pictures outside the game: the home / ORIGINAL card tile and the title screen's key art. One 300×300 scene:
// three doors of three themes (wooden gate, sun temple, neon alley); in the key art the middle one trembles, swings
// open on a gold light and a 퍼띵 바둑알 pops out, then the odds climb.
import type { CSSProperties } from 'react';
import { at } from '@/components/titleScreen/LogicScenes';

const DOORS = [
  { x: 22, face: '#8a5a33', line: '#3a2212', frame: '#4a3020', arch: true, trim: '#d9a640' },
  { x: 113, face: '#d4a73a', line: '#8a6414', frame: '#e6cf95', arch: false, trim: '#ffe27a' },
  { x: 204, face: '#140a24', line: '#36e6ff', frame: '#0c0716', arch: false, trim: '#ff8fcf' },
] as const;
const W = 74, TOP = 104, H = 132;

function DoorShape({ d, open, anim }: { d: (typeof DOORS)[number]; open: boolean; anim: boolean }) {
  const x = d.x, y = TOP;
  const hole = d.arch ? `M${x + 8} ${y + H} V${y + 28} Q${x + 8} ${y + 10} ${x + W / 2} ${y + 10} Q${x + W - 8} ${y + 10} ${x + W - 8} ${y + 28} V${y + H} Z` : `M${x + 8} ${y + H} V${y + 12} H${x + W - 8} V${y + H} Z`;
  const outer = d.arch ? `M${x} ${y + H} V${y + 24} Q${x} ${y} ${x + W / 2} ${y} Q${x + W} ${y} ${x + W} ${y + 24} V${y + H} Z` : `M${x} ${y + H} V${y} H${x + W} V${y + H} Z`;
  const leafW = W - 16, leafX = x + 8;
  return (
    <g>
      <path d={outer} fill={d.frame} stroke="#000" strokeOpacity=".45" strokeWidth="2" />
      {d.x === 204 && <path d={outer} fill="none" stroke={d.trim} strokeWidth="2.5" />}
      <path d={hole} fill="#07050a" />
      {open && <>
        <path d={hole} fill="url(#td-ka-light)" className={anim ? 'ka-fade' : ''} style={anim ? at(1.55) : undefined} />
        <g className={anim ? 'ka-pop' : ''} style={anim ? at(1.8) : undefined}>
          <circle cx={x + W / 2} cy={y + H - 26} r="17" fill="url(#td-ka-stone)" stroke="#6b7385" strokeWidth="1.5" />
          <rect x={x + W / 2 - 7} y={y + H - 33} width="4.5" height="9" rx="2.25" fill="#1c2130" /><rect x={x + W / 2 + 2.5} y={y + H - 33} width="4.5" height="9" rx="2.25" fill="#1c2130" />
          <ellipse cx={x + W / 2 - 7} cy={y + H - 38} rx="5" ry="2.5" fill="#fff" opacity=".9" transform={`rotate(-28 ${x + W / 2 - 7} ${y + H - 38})`} />
        </g>
      </>}
      {open ? (
        // the leaf swung in on its hinge (left), seen edge-on
        <path className={anim ? 'td-ka-leaf' : ''} d={`M${leafX} ${y + 12} L${leafX + 13} ${y + 22} L${leafX + 13} ${y + H - 6} L${leafX} ${y + H} Z`} fill={d.face} stroke={d.line} strokeWidth="1.2" />
      ) : (
        <g>
          <path d={hole} fill={d.face} />
          {d.x === 22 && [1, 2, 3, 4].map((k) => <path key={k} d={`M${leafX + (leafW / 5) * k} ${y + 12} V${y + H}`} stroke={d.line} strokeWidth="1.3" opacity=".7" />)}
          {d.x === 22 && <><rect x={leafX} y={y + 40} width={leafW} height="5" fill="#2b2b30" /><rect x={leafX} y={y + 100} width={leafW} height="5" fill="#2b2b30" /><circle cx={leafX + leafW - 10} cy={y + 76} r="5" fill="none" stroke={d.trim} strokeWidth="2" /></>}
          {d.x === 204 && [0, 1, 2, 3].map((k) => <path key={k} d={`M${leafX} ${y + 34 + k * 26} L${leafX + leafW} ${y + 22 + k * 26}`} stroke={d.line} strokeWidth="1.6" opacity=".75" />)}
          {d.x === 204 && <path d={`M${x + W / 2} ${y + 12} V${y + H}`} stroke={d.line} strokeWidth="2.5" />}
          {d.x === 204 && <circle cx={x + W / 2 + 8} cy={y + 76} r="2.2" fill="#ff2448" className={anim ? 'td-ka-glint' : ''} />}
        </g>
      )}
    </g>
  );
}

/** The scene; `anim` runs the key-art timeline (title screen), off for the still tile. */
export function TdScene({ anim = false }: { anim?: boolean }) {
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id="td-ka-bg" cx="50%" cy="45%" r="70%"><stop offset="0" stopColor="#3d2617" /><stop offset=".7" stopColor="#140c07" /><stop offset="1" stopColor="#07050a" /></radialGradient>
        <radialGradient id="td-ka-light" cx="50%" cy="75%" r="75%"><stop offset="0" stopColor="#fff6cf" /><stop offset=".45" stopColor="#ffd75a" /><stop offset="1" stopColor="#ffd75a" stopOpacity=".15" /></radialGradient>
        <radialGradient id="td-ka-stone" cx="35%" cy="28%" r="78%"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#e8ebf1" /><stop offset="1" stopColor="#9aa3b4" /></radialGradient>
        <radialGradient id="td-ka-spot" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd75a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd75a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#td-ka-bg)" />
      <ellipse cx="150" cy="246" rx="150" ry="26" fill="#000" opacity=".45" />
      <ellipse cx="150" cy="170" rx="70" ry="90" fill="url(#td-ka-spot)" className={anim ? 'ka-fade' : ''} style={anim ? at(1.55) : undefined} />
      {DOORS.map((d, i) => (
        <g key={d.x} className={anim ? `ka-drop${i === 1 ? ' td-ka-shake' : ''}` : ''} style={anim ? at(0.15 + i * 0.12) : undefined}>
          <DoorShape d={d} open={i === 1} anim={anim} />
        </g>
      ))}
      <g className={anim ? 'ka-pop' : ''} style={anim ? at(2.35) : undefined}>
        <rect x="96" y="30" width="108" height="40" rx="20" fill="#000" fillOpacity=".55" stroke="#ffe27a" strokeOpacity=".6" />
        <text x="150" y="57" textAnchor="middle" fontSize="20" fontWeight="900" fill="#ffe27a">1/130</text>
      </g>
      {anim && <style>{`
        .td-ka-leaf{transform-box:fill-box;transform-origin:0 50%;animation:tdKaLeaf .5s cubic-bezier(.55,0,.25,1) 1.3s both}
        @keyframes tdKaLeaf{from{transform:scaleX(4.5)}to{transform:none}}
        .td-ka-shake{animation:kaDrop .45s cubic-bezier(.3,1.4,.5,1) .27s both,tdKaShake .09s linear .9s 4}
        @keyframes tdKaShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
        .td-ka-glint{animation:tdKaGlint 1.2s ease-in-out 2.6s 2}
        @keyframes tdKaGlint{50%{r:4;opacity:.4}}
      `}</style>}
    </svg>
  );
}

/** Home / ORIGINAL card tile. */
export function TdTile() {
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#2a1a10] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl" style={{ background: '#07050a' } as CSSProperties}>
      <TdScene />
    </div>
  );
}

/** Title screen key art. */
export function TdKeyArt() {
  return <TdScene anim />;
}
