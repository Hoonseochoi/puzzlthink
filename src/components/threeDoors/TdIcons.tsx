/**
 * 3개의 문 profile icons: the lucky set. Four reach badges (td-5 … td-20, kept for good) and the #1 crown
 * (c-three_doors, moves with #1). The site's stone family, like the #1 crowns (CrownIcons) and the 퍼즐의 탑 / 초이스
 * 홀덤 sets: a round glossy stone with its two eyes, and the luck planted in it. The rarer the room, the finer the stone:
 *
 * td-5   「네잎클로버」   1 in 7.6   a fresh mint stone hugging a little four-leaf clover, one spark
 * td-10  「행운의 열쇠」  1 in 58    a honey-gold stone, a gold key with a clover bow held across it, a warm glow
 * td-15  「문틈의 별빛」  1 in 438   a night-violet stone full of gold stars, standing in the light of a door left ajar,
 *                                  a pair of lucky dice (double six) at its foot, rays round it
 * td-20  「무지개 행운」  1 in 3,325 a holographic stone whose rainbow sheen drifts across it, a rainbow clover in front,
 *                                  slowly turning gold rays and twinkling sparks (motion only from td-20 up)
 * td-curse 「지옥의 네잎클로버」 1 in 243 (5 first-door 헬 endings in a row, TD_CURSE_STREAK): the 헬 바둑알 itself —
 *                                  a crimson-black stone with little horns and burning slanted eyes, grinning, a
 *                                  black-red four-leaf clover glowing in front, flames licking up behind, embers.
 *                                  "악운도 운이에요!" Flames flicker (bad luck burns).
 * c-three_doors 「행운의 왕관」 the #1: a rainbow stone set in a gold crowned bezel, an emerald four-leaf clover
 *                                  in the crown, a tall door of light behind it, turning rays and sparks
 * Never a medal, seal or ribbon. Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34, as
 * PieceStone's ICON_BODY); gradient ids are suffixed with the instance `id`.
 */
import type { ReactNode } from 'react';

export const TD_BADGE_ROOMS = [5, 10, 15, 20] as const;
export type TdBadgeRooms = (typeof TD_BADGE_ROOMS)[number];
export const isTdBadgeRooms = (n: number): n is TdBadgeRooms => (TD_BADGE_ROOMS as readonly number[]).includes(n);
/** The Icons message key of a badge's name ('td_5'). */
export const tdIconNameKey = (rooms: TdBadgeRooms) => `td_${rooms}`;

const CX = 50, CY = 57, R = 34;
const f1 = (n: number) => Math.round(n * 10) / 10;
const rad = (d: number) => (d * Math.PI) / 180;
const sparkD = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * .26)} ${f1(y - s * .26)}L${f1(x + s)} ${y}L${f1(x + s * .26)} ${f1(y + s * .26)}L${x} ${f1(y + s)}L${f1(x - s * .26)} ${f1(y + s * .26)}L${f1(x - s)} ${y}L${f1(x - s * .26)} ${f1(y - s * .26)}Z`;
const starD = (x: number, y: number, r: number) => Array.from({ length: 10 }, (_, i) => {
  const a = rad(-90 + i * 36), rr = i % 2 ? r * .45 : r;
  return `${i ? 'L' : 'M'}${f1(x + rr * Math.cos(a))} ${f1(y + rr * Math.sin(a))}`;
}).join('') + 'Z';
const raysD = (n: number, r0: number, r1: number, half: number, cy = CY) => {
  let d = '';
  const p = (deg: number, r: number) => `${f1(CX + r * Math.cos(rad(deg)))} ${f1(cy + r * Math.sin(rad(deg)))}`;
  for (let i = 0; i < n; i++) { const a = (i / n) * 360 - 90 + 180 / n; d += `M${p(a - half, r0)}L${p(a, r1)}L${p(a + half, r0)}Z`; }
  return d;
};
const RAYS_12 = raysD(12, R + 2, R + 13, 3);
const RAYS_16 = raysD(16, R + 3, R + 16, 2.6);

/** A four-leaf clover: four heart leaves round (x, y), leaf size s, a little stem. */
function Clover({ x, y, s, fill, line, rot = 0, vein = '#ffffff' }: { x: number; y: number; s: number; fill: string; line: string; rot?: number; vein?: string }) {
  const leaf = `M0 0 C${f1(-s * .9)} ${f1(-s * .35)} ${f1(-s * 1.05)} ${f1(-s * 1.25)} ${f1(-s * .45)} ${f1(-s * 1.3)} C${f1(-s * .15)} ${f1(-s * 1.32)} 0 ${f1(-s * 1.1)} 0 ${f1(-s * .9)} C0 ${f1(-s * 1.1)} ${f1(s * .15)} ${f1(-s * 1.32)} ${f1(s * .45)} ${f1(-s * 1.3)} C${f1(s * 1.05)} ${f1(-s * 1.25)} ${f1(s * .9)} ${f1(-s * .35)} 0 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M0 0 Q${f1(s * .5)} ${f1(s * 1.2)} ${f1(s * .2)} ${f1(s * 2)}`} fill="none" stroke={line} strokeWidth={f1(s * .32)} strokeLinecap="round" />
      {[45, 135, 225, 315].map((a) => <path key={a} d={leaf} transform={`rotate(${a})`} fill={fill} stroke={line} strokeWidth={f1(s * .14)} strokeLinejoin="round" />)}
      {[45, 135, 225, 315].map((a) => <path key={`v${a}`} d={`M0 0 L0 ${f1(-s * .75)}`} transform={`rotate(${a})`} stroke={vein} strokeOpacity=".55" strokeWidth={f1(s * .1)} strokeLinecap="round" />)}
      <circle r={f1(s * .18)} fill={line} />
    </g>
  );
}

/** A small die showing six (or five) pips. */
function Die({ x, y, s, rot, pips = 6 }: { x: number; y: number; s: number; rot: number; pips?: 5 | 6 }) {
  const p = s * .26, at = pips === 6 ? [[-p, -p], [-p, 0], [-p, p], [p, -p], [p, 0], [p, p]] : [[-p, -p], [p, -p], [0, 0], [-p, p], [p, p]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * .2} fill="#fffdf6" stroke="#2a1d05" strokeWidth="1.1" />
      <rect x={-s / 2 + 1} y={-s / 2 + 1} width={s - 2} height={s * .35} rx={s * .16} fill="#ffffff" opacity=".7" />
      {at.map(([px, py], i) => <circle key={i} cx={f1(px)} cy={f1(py)} r={f1(s * .085)} fill={pips === 6 && i % 3 === 1 ? '#2a1d05' : '#d4223f'} />)}
    </g>
  );
}

/** The gold key of td-10: a clover bow, a shaft, two teeth. */
function Key({ id }: { id: string }) {
  return (
    <g transform="translate(70 79) rotate(-38)">
      <rect x="-1.8" y="-1.6" width="31" height="5.4" rx="2.4" fill={`url(#tdk${id})`} stroke="#6a4400" strokeWidth="1" transform="translate(5 -1)" />
      <path d="M26 2.6 v6 h4 v-3.4 h3 v3.4 h3 v-6" fill={`url(#tdk${id})`} stroke="#6a4400" strokeWidth="1" strokeLinejoin="round" transform="translate(-2 -1)" />
      <g transform="translate(-2 1)">
        {[0, 90, 180, 270].map((a) => <circle key={a} cx={f1(5 * Math.cos(rad(a)))} cy={f1(5 * Math.sin(rad(a)))} r="5" fill={`url(#tdk${id})`} stroke="#6a4400" strokeWidth="1" />)}
        <circle r="3.4" fill="#1f8a4a" stroke="#6a4400" strokeWidth=".9" /><circle cx="-1" cy="-1" r="1" fill="#ffffff" opacity=".8" />
      </g>
    </g>
  );
}

/** Two eyes like every stone icon; `shine` adds a star glint in each. */
function Eyes({ c, line, shine }: { c: string; line?: string; shine?: string }) {
  const y = f1(CY - R * .38), w = f1(R * .2), h = f1(R * .37);
  return (
    <g>
      {[f1(CX - R * .33), f1(CX + R * .13)].map((x) => (
        <g key={x}>
          {line && <rect x={f1(x - 1)} y={f1(y - .6)} width={f1(w + 2)} height={f1(h + 1.6)} rx={f1(w / 2 + 1)} fill={line} />}
          <rect x={x} y={y} width={w} height={h} rx={f1(w / 2)} fill={c} />
          {shine ? <path d={sparkD(f1(x + w * .55), f1(y + h * .3), 2.2)} fill={shine} /> : <circle cx={f1(x + w * .6)} cy={f1(y + h * .28)} r="1.4" fill="#ffffff" opacity=".85" />}
        </g>
      ))}
    </g>
  );
}

/** The glossy stone shell: body gradient (or holographic fill), vignette, gloss. */
function Body({ id, fill, children }: { id: string; fill: string; children?: ReactNode }) {
  return (
    <g>
      <circle cx={CX} cy={CY + 3} r={R + 1} fill="rgba(0,0,0,.3)" />
      <circle cx={CX} cy={CY} r={R} fill={fill} />
      <g clipPath={`url(#tdc${id})`}>{children}</g>
      <circle cx={CX} cy={CY} r={R} fill={`url(#tdv${id})`} />
      <ellipse cx="37" cy={CY - 21} rx="11" ry="4.4" fill="#ffffff" opacity=".5" transform={`rotate(-30 37 ${CY - 21})`} />
    </g>
  );
}

const SHELL_DEFS = (id: string) => (
  <>
    <radialGradient id={`tdv${id}`} cx="42%" cy="36%" r="66%">
      <stop offset="0%" stopColor="#ffffff" stopOpacity=".2" /><stop offset="55%" stopColor="#ffffff" stopOpacity="0" /><stop offset="88%" stopColor="#000000" stopOpacity=".14" /><stop offset="100%" stopColor="#000000" stopOpacity=".42" />
    </radialGradient>
    <clipPath id={`tdc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
  </>
);

/** A drifting rainbow: a wide gradient whose stops slide, for the holographic stones. */
function HoloDefs({ id, pearl = false }: { id: string; pearl?: boolean }) {
  const stops = pearl
    ? ['#fff6fb', '#ffd6ec', '#d9f2ff', '#e8ffe0', '#fff1c4', '#f3dcff', '#fff6fb']
    : ['#ff7ab0', '#ffd25e', '#7dffb0', '#6fd6ff', '#b58cff', '#ff7ab0', '#ffd25e'];
  return (
    <>
      <linearGradient id={`tdh${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="100" y2="94" spreadMethod="reflect">
        {stops.map((c, i) => <stop key={i} offset={f1(i / (stops.length - 1))} stopColor={c} />)}
        <animateTransform attributeName="gradientTransform" type="translate" values="-40 -30; 40 30; -40 -30" dur="6s" repeatCount="indefinite" />
      </linearGradient>
      <linearGradient id={`tds${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".45" stopColor="#ffffff" stopOpacity="0" /><stop offset=".5" stopColor="#ffffff" stopOpacity=".75" /><stop offset=".55" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        <animateTransform attributeName="gradientTransform" type="translate" values="-1 -1; 1 1; 1 1" keyTimes="0;.45;1" dur="3.6s" repeatCount="indefinite" />
      </linearGradient>
    </>
  );
}

const Twinkle = ({ pts, fill, line }: { pts: [number, number, number][]; fill: string; line: string }) => (
  <>{pts.map(([x, y, s], i) => (
    <path key={i} d={sparkD(x, y, s)} fill={fill} stroke={line} strokeOpacity=".4" strokeWidth=".5">
      <animate attributeName="opacity" values="1;.15;1" dur="2.4s" begin={`${f1(i * .5)}s`} repeatCount="indefinite" />
    </path>
  ))}</>
);

/** One of the four reach badges. */
export function TdIconStone({ id, name, size, rooms }: { id: string; name: string; size: number; rooms: TdBadgeRooms }) {
  let art: ReactNode;
  if (rooms === 5) {
    art = (
      <>
        <defs>
          {SHELL_DEFS(id)}
          <radialGradient id={`tdb${id}`} cx="36%" cy="28%" r="80%"><stop offset="0%" stopColor="#f2fff6" /><stop offset="52%" stopColor="#8fe8b0" /><stop offset="100%" stopColor="#2a8a55" /></radialGradient>
        </defs>
        <Body id={id} fill={`url(#tdb${id})`}>
          {[[26, 74], [62, 86], [76, 50]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill="#ffffff" opacity=".35" />)}
        </Body>
        <Eyes c="#0f3a22" />
        <ellipse cx="32" cy="64" rx="4" ry="2.4" fill="#ff8fa8" opacity=".5" /><ellipse cx="60" cy="64" rx="4" ry="2.4" fill="#ff8fa8" opacity=".5" />
        <path d="M42 68 q4 3.6 8 0" fill="none" stroke="#0f3a22" strokeWidth="2" strokeLinecap="round" />
        <Clover x={72} y={78} s={8} fill="#3fcf6e" line="#145c2e" rot={-14} />
        <path d={sparkD(84, 32, 4.4)} fill="#ffe27a" stroke="#a87a00" strokeOpacity=".5" strokeWidth=".6" />
      </>
    );
  } else if (rooms === 10) {
    art = (
      <>
        <defs>
          {SHELL_DEFS(id)}
          <radialGradient id={`tdb${id}`} cx="36%" cy="28%" r="80%"><stop offset="0%" stopColor="#fffbe8" /><stop offset="50%" stopColor="#ffc94a" /><stop offset="100%" stopColor="#a86200" /></radialGradient>
          <radialGradient id={`tdg${id}`}><stop offset="45%" stopColor="#ffd25e" stopOpacity=".55" /><stop offset="100%" stopColor="#ffd25e" stopOpacity="0" /></radialGradient>
          <linearGradient id={`tdk${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3b8" /><stop offset=".5" stopColor="#f0b62a" /><stop offset="1" stopColor="#a86a00" /></linearGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R + 15} fill={`url(#tdg${id})`} />
        <Body id={id} fill={`url(#tdb${id})`}>
          {[[24, 72, 0], [64, 90, 30], [78, 46, 60]].map(([x, y, r]) => <Clover key={`${x}${y}`} x={x} y={y} s={4} fill="#ffffff" line="#ffffff" rot={r} vein="#ffc94a" />)}
        </Body>
        <Eyes c="#4a2a00" />
        <path d="M42 68 q4 3.6 8 0" fill="none" stroke="#4a2a00" strokeWidth="2" strokeLinecap="round" />
        <Key id={id} />
        {[[16, 30, 4], [86, 28, 3.4], [88, 64, 2.8]].map(([x, y, s], i) => <path key={i} d={sparkD(x, y, s)} fill="#fff3b0" stroke="#a87a00" strokeOpacity=".5" strokeWidth=".6" />)}
      </>
    );
  } else if (rooms === 15) {
    art = (
      <>
        <defs>
          {SHELL_DEFS(id)}
          <radialGradient id={`tdb${id}`} cx="36%" cy="30%" r="80%"><stop offset="0%" stopColor="#b9a2ff" /><stop offset="48%" stopColor="#4a2aa8" /><stop offset="100%" stopColor="#140838" /></radialGradient>
          <linearGradient id={`tdd${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe6" stopOpacity=".95" /><stop offset=".45" stopColor="#ffe08a" stopOpacity=".7" /><stop offset="1" stopColor="#ff9f3a" stopOpacity=".15" /></linearGradient>
          <radialGradient id={`tdg${id}`}><stop offset="40%" stopColor="#ffd25e" stopOpacity=".55" /><stop offset="100%" stopColor="#8a5cff" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R + 17} fill={`url(#tdg${id})`} />
        <path d={RAYS_12} fill="#ffe08a" opacity=".7" />
        {/* a wide door of light behind the stone: the archway it just stepped through */}
        <path d="M12 100 V38 Q12 1 50 1 Q88 1 88 38 V100 Z" fill={`url(#tdd${id})`} stroke="#ffd25e" strokeWidth="1.8" />
        <path d="M17 100 V39 Q17 6 50 6 Q83 6 83 39 V100" fill="none" stroke="#fff3b0" strokeOpacity=".6" strokeWidth=".8" />
        <Body id={id} fill={`url(#tdb${id})`}>
          {[[24, 70, 3.4], [36, 86, 2.4], [62, 88, 3], [78, 66, 2.6], [72, 42, 2.2], [30, 46, 2]].map(([x, y, r], i) => <path key={i} d={starD(x, y, r)} fill="#ffd25e" opacity=".9" />)}
          <path d="M16 60 Q50 44 84 60" fill="none" stroke="#ffe9a0" strokeOpacity=".25" strokeWidth="6" />
        </Body>
        <Eyes c="#ffffff" line="rgba(20,8,56,.55)" shine="#ffd25e" />
        <path d="M43 68 q3.5 3 7 0" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <path d={starD(76, 30, 8)} fill="#ffd25e" stroke="#8a5a00" strokeWidth="1" strokeLinejoin="round" />
        <Die x={24} y={86} s={13} rot={-16} /><Die x={36} y={92} s={11} rot={12} />
        <Clover x={76} y={84} s={5.4} fill="#3fcf6e" line="#145c2e" rot={10} />
        {[[14, 30, 3.6], [88, 50, 3], [60, 12, 2.6]].map(([x, y, s], i) => <path key={i} d={sparkD(x, y, s)} fill="#fff3b0" stroke="#a87a00" strokeOpacity=".5" strokeWidth=".6" />)}
      </>
    );
  } else {
    art = (
      <>
        <defs>
          {SHELL_DEFS(id)}
          <HoloDefs id={id} />
          <radialGradient id={`tdg${id}`}><stop offset="40%" stopColor="#ffffff" stopOpacity=".6" /><stop offset="70%" stopColor="#c08cff" stopOpacity=".35" /><stop offset="100%" stopColor="#6fd6ff" stopOpacity="0" /></radialGradient>
          <linearGradient id={`tdr${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7ab0" /><stop offset=".33" stopColor="#ffd25e" /><stop offset=".66" stopColor="#7dffb0" /><stop offset="1" stopColor="#6fd6ff" /></linearGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R + 17} fill={`url(#tdg${id})`} />
        <g><path d={RAYS_16} fill={`url(#tdr${id})`} opacity=".8" /><animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="24s" repeatCount="indefinite" /></g>
        <circle cx={CX} cy={CY} r={R + 4} fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1" strokeDasharray="1.5 3" />
        <Body id={id} fill={`url(#tdh${id})`}>
          <rect x="0" y="0" width="100" height="100" fill={`url(#tds${id})`} />
          {[[26, 74, 3], [66, 88, 2.4], [78, 48, 2.6]].map(([x, y, r], i) => <path key={i} d={starD(x, y, r)} fill="#ffffff" opacity=".8" />)}
        </Body>
        <Eyes c="#2a1450" shine="#ffffff" />
        <path d="M42 67 q4 4 8 0" fill="none" stroke="#2a1450" strokeWidth="2" strokeLinecap="round" />
        <Clover x={73} y={79} s={8.4} fill={`url(#tdr${id})`} line="#3a1a6a" rot={-12} />
        <Twinkle pts={[[14, 26, 4.4], [86, 24, 3.6], [90, 62, 3], [10, 66, 3], [50, 8, 3.4]]} fill="#ffffff" line="#8a5cff" />
      </>
    );
  }
  return <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>{art}</svg>;
}

// The #1 crown: a gold crowned bezel like the other #1 crowns, a step above them all here (the door of light, the rays).
const RI = 37;
const CROWN = 'M30 22 L26 6 L39 15 L50 2 L61 15 L74 6 L70 22 Q50 16 30 22Z';

export function TdCrownStone({ id, name, size }: { id: string; name: string; size: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        {SHELL_DEFS(id)}
        <HoloDefs id={id} />
        <linearGradient id={`tdm${id}`} gradientUnits="userSpaceOnUse" x1="22" y1="0" x2="78" y2="100">
          <stop offset="0" stopColor="#fff6c8" /><stop offset=".3" stopColor="#ffd25e" /><stop offset=".55" stopColor="#c98a10" /><stop offset=".8" stopColor="#ffe48a" /><stop offset="1" stopColor="#9a6200" />
        </linearGradient>
        <linearGradient id={`tdd${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe6" stopOpacity=".95" /><stop offset=".6" stopColor="#ffe08a" stopOpacity=".55" /><stop offset="1" stopColor="#ffcf5a" stopOpacity="0" /></linearGradient>
        <radialGradient id={`tdg${id}`}><stop offset="35%" stopColor="#fff3b0" stopOpacity=".85" /><stop offset="70%" stopColor="#7dffb0" stopOpacity=".45" /><stop offset="100%" stopColor="#7dffb0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`tdr${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7ab0" /><stop offset=".33" stopColor="#ffd25e" /><stop offset=".66" stopColor="#7dffb0" /><stop offset="1" stopColor="#6fd6ff" /></linearGradient>
      </defs>
      <circle cx="50" cy="52" r="56" fill={`url(#tdg${id})`} />
      {/* the door of light the #1 walked out of */}
      <path d="M10 100 V40 Q10 4 50 4 Q90 4 90 40 V100 Z" fill={`url(#tdd${id})`} stroke="#ffe48a" strokeWidth="1.6" />
      <g><path d={raysD(16, RI + 3, RI + 15, 2.8, CY)} fill={`url(#tdr${id})`} opacity=".85" /><animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`-360 ${CX} ${CY}`} dur="30s" repeatCount="indefinite" /></g>
      <circle cx={CX} cy={CY + 3} r={RI + 3} fill="rgba(0,0,0,.28)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#tdh${id})`} />
      <g clipPath={`url(#tdc${id})`}>
        <rect x="0" y="0" width="100" height="100" fill={`url(#tds${id})`} />
        {[[26, 72], [70, 86], [78, 52], [34, 88]].map(([x, y], i) => <Clover key={i} x={x} y={y} s={3.6} fill="#ffffff" line="#ffffff" rot={i * 30} vein="#7dffb0" />)}
      </g>
      <circle cx={CX} cy={CY} r={R} fill={`url(#tdv${id})`} />
      <ellipse cx="37" cy={CY - 22} rx="11" ry="4.4" fill="#ffffff" opacity=".55" transform={`rotate(-30 37 ${CY - 22})`} />
      <Eyes c="#2a1450" line="rgba(255,255,255,.7)" shine="#ffffff" />
      <path d="M43 68 q3.5 3.2 7 0" fill="none" stroke="#3a1a6a" strokeWidth="2" strokeLinecap="round" />
      {/* the setting: bezel and crown in gold */}
      <circle cx={CX} cy={CY} r={RI} fill="none" stroke={`url(#tdm${id})`} strokeWidth="5" />
      <circle cx={CX} cy={CY} r={RI + 2.5} fill="none" stroke="#7a4a00" strokeWidth="1" />
      <circle cx={CX} cy={CY} r={RI - 2.5} fill="none" stroke="#7a4a00" strokeOpacity=".7" strokeWidth=".8" />
      {[0, 60, 120, 180, 240, 300].map((a) => { const x = CX + RI * Math.cos(rad(a + 30)), y = CY + RI * Math.sin(rad(a + 30)); return <circle key={a} cx={f1(x)} cy={f1(y)} r="2" fill={['#3fcf6e', '#ff7ab0', '#6fd6ff'][(a / 60) % 3]} stroke="#7a4a00" strokeWidth=".8" />; })}
      <path d={CROWN} fill={`url(#tdm${id})`} stroke="#7a4a00" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M31 20 Q50 14.5 69 20" fill="none" stroke="#7a4a00" strokeOpacity=".5" strokeWidth="1" />
      <circle cx="26" cy="6" r="2" fill="#ffd25e" stroke="#7a4a00" strokeWidth=".9" /><circle cx="74" cy="6" r="2" fill="#ffd25e" stroke="#7a4a00" strokeWidth=".9" />
      <Clover x={50} y={5} s={3.4} fill="#2fd06a" line="#0d5a2a" vein="#c9ffd9" />
      <Twinkle pts={[[12, 30, 4.4], [88, 30, 4], [92, 70, 3.2], [8, 74, 3.2], [50, 98, 3]]} fill="#fffbe6" line="#c98a10" />
    </svg>
  );
}

// ─── 지옥의 네잎클로버: bad luck is luck too ──────────────────────────────────────────────────────────────────────

/** A flame tongue standing at (x, y), h tall, w wide. */
const flameD = (x: number, y: number, h: number, w: number) =>
  `M${x} ${y} C${f1(x - w)} ${f1(y - h * .35)} ${f1(x - w * .2)} ${f1(y - h * .65)} ${f1(x + w * .15)} ${f1(y - h)} C${f1(x + w * .1)} ${f1(y - h * .6)} ${f1(x + w)} ${f1(y - h * .45)} ${x} ${y}Z`;
const FLAMES: [number, number, number, number][] = [[22, 52, 26, 9], [33, 34, 30, 10], [50, 28, 34, 11], [67, 34, 30, 10], [78, 52, 26, 9], [14, 72, 18, 7], [86, 72, 18, 7]];

export function TdCurseStone({ id, name, size }: { id: string; name: string; size: number }) {
  const ey = CY - 9;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        {SHELL_DEFS(id)}
        <radialGradient id={`tdb${id}`} cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#7a1628" /><stop offset=".55" stopColor="#22050c" /><stop offset="1" stopColor="#060103" /></radialGradient>
        <radialGradient id={`tdg${id}`}><stop offset="35%" stopColor="#ff2448" stopOpacity=".6" /><stop offset="70%" stopColor="#ff6a2a" stopOpacity=".25" /><stop offset="100%" stopColor="#ff2448" stopOpacity="0" /></radialGradient>
        <linearGradient id={`tdf${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff2448" /><stop offset=".6" stopColor="#ff6a2a" /><stop offset="1" stopColor="#ffd25e" stopOpacity=".9" /></linearGradient>
        <linearGradient id={`tdhn${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff2448" /><stop offset="1" stopColor="#fff1c2" /></linearGradient>
        <linearGradient id={`tdcl${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a0a1a" /><stop offset=".55" stopColor="#1a0207" /><stop offset="1" stopColor="#8a1024" /></linearGradient>
        <filter id={`tdbl${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>
      <circle cx={CX} cy={CY} r={R + 17} fill={`url(#tdg${id})`} />
      {/* the fire behind it */}
      <g>
        {FLAMES.map(([x, y, h, w], i) => <path key={i} d={flameD(x, y, h, w)} fill={`url(#tdf${id})`} opacity=".9" />)}
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.4; 0 .6; 0 0" dur="1.6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;.8;1" dur="1.1s" repeatCount="indefinite" />
      </g>
      {FLAMES.filter((_, i) => i < 5).map(([x, y, h, w], i) => <path key={`in${i}`} d={flameD(x, y + 2, h * .55, w * .5)} fill="#ffe08a" opacity=".75" />)}
      {/* horns */}
      <path d="M33 34 C25 30 19 21 21 9 C26 18 33 21 42 26 Z" fill={`url(#tdhn${id})`} stroke="#3a0610" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M67 34 C75 30 81 21 79 9 C74 18 67 21 58 26 Z" fill={`url(#tdhn${id})`} stroke="#3a0610" strokeWidth="1.4" strokeLinejoin="round" />
      <Body id={id} fill={`url(#tdb${id})`}>
        <path d="M16 78 Q50 64 84 78 V100 H16Z" fill="#ff2448" opacity=".14" />
      </Body>
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#ff2448" strokeWidth="2" />
      {/* burning slanted eyes and a grin, like the 헬 바둑알 */}
      <g filter={`url(#tdbl${id})`}><path d={`M33 ${ey - 5} L45 ${ey} L45 ${ey + 9} L33 ${ey + 6} Z`} fill="#ff3355" /><path d={`M67 ${ey - 5} L55 ${ey} L55 ${ey + 9} L67 ${ey + 6} Z`} fill="#ff3355" /></g>
      <path d={`M34 ${ey - 3.4} L44 ${ey + .6} L44 ${ey + 7.4} L34 ${ey + 4.8} Z`} fill="#fff4f6" />
      <path d={`M66 ${ey - 3.4} L56 ${ey + .6} L56 ${ey + 7.4} L66 ${ey + 4.8} Z`} fill="#fff4f6" />
      <path d={`M38 ${CY + 11} q12 7 24 0`} fill="none" stroke="#ff6b80" strokeWidth="2.2" strokeLinecap="round" />
      <path d={`M43 ${CY + 13.4} l2 3 2 -2.4 M53 ${CY + 13.4} l2 2.4 2 -3`} fill="none" stroke="#fff4f6" strokeWidth="1.3" strokeLinejoin="round" />
      {/* the cursed clover: black-red leaves, glowing veins */}
      <g filter={`url(#tdbl${id})`}><circle cx="73" cy="78" r="13" fill="#ff2448" opacity=".55" /></g>
      <Clover x={73} y={79} s={8.6} fill={`url(#tdcl${id})`} line="#ff3355" rot={-14} vein="#ff9a5c" />
      {/* embers */}
      {[[16, 30, 1.6], [86, 26, 1.4], [90, 50, 1.2], [10, 50, 1.3], [60, 8, 1.2]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#ffb347">
          <animate attributeName="cy" values={`${y};${y - 6};${y}`} dur={`${2 + i * .3}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;.2;1" dur={`${2 + i * .3}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}
