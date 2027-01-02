// PUZZLSTAGE profile icons (st-*), same 100×100 stone box as the crowns: go stones with a trait of the game, never medals.
//   st-debut   a first stage: a mint stone holding a microphone, in a spotlight
//   st-5b/a/s  B, A, S on a chart of five stones: one performer, bigger each time, the five red stones always with it
//                b 「앙코르」 a coral stone in headphones · a 「헤드라이너」 an electric blue stone in star shades between speakers
//                s 「전설의 무대」 a gold stone in crown and headphones on a turning record, equalizer wings of light
//   st-{음반}  A on an album's hard chart: a stone made of that album, its record sliding out behind it
// The composer's icon (someone whose song became an album) is not here and keeps the notes, pens and sheet music for itself.
// A new album: its id in STAGE_ALBUM_TIERS and its colours in RAMPS, a branch in the drawing, its words in the messages (st_, stLine_, stDesc_), a
// migration (copy 20280101015300_stage_stardust_promise.sql). scripts/stage/check.ts says so if one is missing.
// This file is drawn all over the site, so it must not import songs.ts (every chart would come with it).
export const STAGE_GRADE_TIERS = ['debut', '5b', '5a', '5s'] as const;
export const STAGE_ALBUM_TIERS = ['orange-summer', 'velocity-of-hammer', 'our-galaxy', 'puzzle-panic', 'kings-gambit', 'stage-never-end', 'knock-knock', 'ride-the-light', 'glass-violin', 'the-duel', 'only-you', 'clever-fool', 'blue-sky', 'golden-floor', 'sunlight', 'bell-of-destiny', 'rhapsody', 'stardust-promise'] as const;
export const STAGE_TIERS = [...STAGE_GRADE_TIERS, ...STAGE_ALBUM_TIERS] as const;
export type StageTier = (typeof STAGE_TIERS)[number];
export const isStageTier = (s: string): s is StageTier => (STAGE_TIERS as readonly string[]).includes(s);
export const stageIconNameKey = (tier: StageTier) => `st_${tier}` as const;

const K = '#120f1c', CX = 50, CY = 57, R = 34, GOLD = '#ffd45e', RED = '#e4203a';
type Ramp = readonly [string, string, string];
const RAMPS: Record<StageTier, Ramp> = {
  debut: ['#d9ffe9', '#35c98e', '#0b6148'], '5b': ['#ffd2bd', '#ff7a4d', '#a3300f'], '5a': ['#c8f0ff', '#2f8cff', '#0b2f9c'], '5s': ['#fffbe0', '#ffc93c', '#b06400'],
  'orange-summer': ['#ffe9a0', '#ff9a3d', '#d4451a'], 'velocity-of-hammer': ['#7d7a9c', '#2b2840', '#0a0812'], 'our-galaxy': ['#f6ecff', '#b89bff', '#5a3ac0'],
  'puzzle-panic': ['#ffb3ba', '#f0263f', '#7d0418'], 'kings-gambit': ['#e6f5ff', '#3f8fe0', '#0c2a66'],
  'stage-never-end': ['#ffd0f4', '#e83cc0', '#6a0f8a'], 'knock-knock': ['#fff0f6', '#ff9cc4', '#c4286a'],
  'ride-the-light': ['#f4fbff', '#9fd4ff', '#3956cf'], 'glass-violin': ['#f4f6ff', '#8f9bf2', '#2b2478'],
  'the-duel': ['#ffd0da', '#e8274f', '#5c0620'], 'only-you': ['#fffdf4', '#ffe0cc', '#d98a7c'], 'clever-fool': ['#ff8ec6', '#b3206c', '#4a0a34'], 'blue-sky': ['#d9f3ff', '#45adff', '#0f4fc0'], 'golden-floor': ['#fff8da', '#f3c460', '#9a5a1c'], 'sunlight': ['#ffffff', '#fff1bd', '#f2ab3c'], 'bell-of-destiny': ['#e6fff8', '#4fd6bd', '#0b6e68'], 'rhapsody': ['#eef0ff', '#aab4ff', '#4a50c8'], 'stardust-promise': ['#8fe6dc', '#1d7f8c', '#0a2f55'],
};
const n = (v: number) => Math.round(v * 10) / 10;
const star = (x: number, y: number, r: number, thin = 0.24) => `M${x} ${n(y - r)} L${n(x + r * thin)} ${n(y - r * thin)} L${n(x + r)} ${y} L${n(x + r * thin)} ${n(y + r * thin)} L${x} ${n(y + r)} L${n(x - r * thin)} ${n(y + r * thin)} L${n(x - r)} ${y} L${n(x - r * thin)} ${n(y - r * thin)} Z`;
const five = (x: number, y: number, r: number) => `${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; return `${i ? 'L' : 'M'}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join(' ')} Z`;
const Eyes = ({ c = K, y = 53, gap = 11 }: { c?: string; y?: number; gap?: number }) => <>{[-1, 1].map((s) => <g key={s}><rect x={CX + s * gap - 3.4} y={y} width="6.8" height="12.5" rx="3.4" fill={c} /><circle cx={CX + s * gap - 1} cy={y + 3.6} r="1.5" fill={c === K ? '#fff' : K} /></g>)}</>;
const Smile = ({ c = K, y = 72, w = 7 }: { c?: string; y?: number; w?: number }) => <path d={`M${CX - w} ${y} Q${CX} ${y + 6} ${CX + w} ${y}`} fill="none" stroke={c} strokeWidth="2.9" strokeLinecap="round" />;
/** 돌 다섯: the difficulty mark of the game, along the foot of the stone. */
const FiveStones = ({ lit = RED, rim = K }: { lit?: string; rim?: string }) => <>{[-2, -1, 0, 1, 2].map((i) => { const x = CX + i * 14.4, y = 92 - Math.abs(i) * Math.abs(i) * 1.7; return <g key={i}><circle cx={x} cy={y} r="6.9" fill={lit} stroke={rim} strokeWidth="2" /><path d={`M${n(x - 0.6)} ${n(y - 2.6)} l.8 2.4 M${n(x + 2.8)} ${n(y - 3.2)} l.8 2.4`} stroke="#fff" strokeWidth="1.7" strokeLinecap="round" /></g>; })}</>;
const Headphones = ({ band, cup, glow }: { band: string; cup: string; glow: string }) => (
  <>
    <path d="M15 56 Q14 17 50 17 Q86 17 85 56" fill="none" stroke={K} strokeWidth="9.6" strokeLinecap="round" /><path d="M15 56 Q14 17 50 17 Q86 17 85 56" fill="none" stroke={band} strokeWidth="5.4" strokeLinecap="round" />
    {[-1, 1].map((s) => <g key={s}><rect x={s < 0 ? 6 : 78} y="45" width="16" height="25" rx="7.6" fill={cup} stroke={K} strokeWidth="2.3" /><rect x={s < 0 ? 10 : 85} y="51" width="5" height="13" rx="2.5" fill={glow} /></g>)}
  </>);
/** The album's record, half out of its sleeve behind the stone. */
const Record = ({ label, line }: { label: string; line: string }) => <g><circle cx="67" cy="38" r="31" fill="#17151f" stroke={K} strokeWidth="2.2" />{[26, 21.5, 17].map((r) => <circle key={r} cx="67" cy="38" r={r} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.2" />)}<path d="M67 38 L88 16 A31 31 0 0 1 97 30 Z" fill="#fff" opacity=".2" /><circle cx="67" cy="38" r="30" fill="none" stroke={line} strokeWidth="1.8" /><circle cx="67" cy="38" r="12.4" fill={label} /></g>;

/** Five notched petals, a cherry blossom. */
const Blossom = ({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${n(r / 10 * 100) / 100})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 0 C-7.4 -3 -6.6 -10.6 -2.2 -11.2 L0 -8.8 L2.2 -11.2 C6.6 -10.6 7.4 -3 0 0 Z" transform={`rotate(${a})`} fill="#ffc2d8" stroke={K} strokeWidth="1.9" strokeLinejoin="round" />)}<circle r="2.9" fill="#ff5c92" /><circle r="1.2" fill="#ffe08a" /></g>;
/** A daisy. */
const Daisy = ({ x, y, r }: { x: number; y: number; r: number }) => <g transform={`translate(${x} ${y}) scale(${n(r / 10 * 100) / 100})`}><g stroke={K} strokeWidth="4.2">{[0, 45, 90, 135].map((a) => <ellipse key={a} rx="10" ry="3.5" transform={`rotate(${a})`} fill={K} />)}</g>{[0, 45, 90, 135].map((a) => <ellipse key={a} rx="10" ry="3.5" transform={`rotate(${a})`} fill="#fff" />)}<circle r="4" fill={GOLD} stroke="#c98a00" strokeWidth="1.2" /></g>;

/** Stained glass round a stone's rim: each pane runs from the lead line round the face out to the edge. */
const PANES = (() => {
  const turn = [0, 31, 70, 104, 140, 172, 214, 246, 287, 322], deep = [23.5, 26, 23, 26.5, 24, 26, 23.5, 21, 20.5, 21.5], at = (a: number, r: number) => `${n(CX + Math.cos((a * Math.PI) / 180) * r)} ${n(CY + Math.sin((a * Math.PI) / 180) * r)}`;
  return turn.map((a, i) => { const j = (i + 1) % turn.length, b = j ? turn[j] : 360; return `M${at(a, deep[i])} L${at(a + (i % 2 ? 5 : -5), 46)} L${at((a + b) / 2, 50)} L${at(b + (j % 2 ? 5 : -5), 46)} L${at(b, deep[j])} Z`; });
})();

/** Fur around a hood, as puffs on a circle, from one cheek over the head to the other. */
const FUR = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (0.8 + i * 0.0875); return [n(CX + Math.cos(a) * 34), n(CY + Math.sin(a) * 34)] as const; });

const CSS = `.st-s-spin{animation:st-s-spin 9s linear infinite;transform-origin:50px 50px;transform-box:view-box}@keyframes st-s-spin{to{transform:rotate(360deg)}}
.st-s-bar{animation:st-s-bar .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 50%}@keyframes st-s-bar{from{transform:scaleY(.72)}to{transform:scaleY(1.08)}}
.st-s-glint{animation:st-s-glint 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes st-s-glint{0%,100%{opacity:.3;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
@media (prefers-reduced-motion:reduce){.st-s-spin,.st-s-bar,.st-s-glint{animation:none}}`;
const BARS = [[-46, 22, '#ff5a8a'], [-40, 38, '#ffb03f'], [40, 38, '#4fd8ff'], [46, 22, '#a06bff']] as const;

export function StageIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: StageTier }) {
  const u = `sti${id}`, ramp = RAMPS[tier];
  const stone = (<><circle cx={CX} cy={CY + 3} r={R} fill={ramp[2]} stroke={K} strokeWidth="2.2" /><circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} stroke={K} strokeWidth="2.2" /></>);
  const shine = (o = 0.8) => <ellipse cx="33" cy="38" rx="8.6" ry="4.2" fill="#fff" opacity={o} transform="rotate(-38 33 38)" />;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs><radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="38" cy="40" r="54"><stop offset="0%" stopColor={ramp[0]} /><stop offset="44%" stopColor={ramp[1]} /><stop offset="100%" stopColor={ramp[2]} /></radialGradient></defs>
      {tier === 'debut' ? (
        <>
          <defs><linearGradient id={`${u}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff3b0" stopOpacity=".95" /><stop offset="100%" stopColor="#ffd45e" stopOpacity=".25" /></linearGradient></defs>
          <path d="M42 -2 H58 L92 92 H8 Z" fill={`url(#${u}l)`} /><ellipse cx={CX} cy="92" rx="43" ry="7" fill="#ffd45e" stroke={K} strokeWidth="2" />
          {stone}{shine(0.7)}
          <Eyes y={47} gap={12} /><path d="M43 67 Q50 79 57 67 Z" fill="#7a1420" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><circle cx="30.4" cy="64" r="3.9" fill="#ff7a8a" opacity=".75" /><circle cx="66.6" cy="63" r="3.9" fill="#ff7a8a" opacity=".75" />
          {/* the microphone, held up to the mouth */}
          <g transform="translate(66 74) rotate(38)"><path d="M-5 5 H5 L3.4 30 H-3.4 Z" fill="#2a3050" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><rect x="-6.4" y="2.4" width="12.8" height="5" rx="2" fill={GOLD} stroke={K} strokeWidth="2" /><circle cy="-6" r="10" fill="#e8f1ff" stroke={K} strokeWidth="2.3" /><path d="M-8 -9 L6 1 M-4 -14 L9 -4 M8 -9 L-6 1 M4 -14 L-9 -4" stroke="#8fa3c8" strokeWidth="1.5" /></g>
        </>
      ) : tier === '5b' ? (
        <g transform="translate(0 -4)">
          {stone}{shine()}<Headphones band="#fff3e0" cup="#8a2f12" glow="#ffd45e" />
          <path d="M33.6 57 Q39 50.4 44.4 57 M55.6 57 Q61 50.4 66.4 57" fill="none" stroke={K} strokeWidth="3.4" strokeLinecap="round" /><path d="M42 66 Q50 78 58 66 Z" fill="#7a1420" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
          <g transform="translate(0 6)"><FiveStones /></g>
        </g>
      ) : tier === '5a' ? (
        <g transform="translate(0 -4)">
          <circle cx={CX} cy={CY - 4} r="48" fill="#35c8ff" opacity=".24" />
          {[-1, 1].map((s) => <g key={s} transform={s > 0 ? 'translate(100 0) scale(-1 1)' : undefined}><rect x="-3" y="30" width="24" height="54" rx="5" fill="#2a3050" stroke={K} strokeWidth="2.2" /><circle cx="9" cy="43" r="6" fill="#8fe9ff" stroke={K} strokeWidth="2" /><circle cx="9" cy="65" r="9" fill="#8fe9ff" stroke={K} strokeWidth="2" /><circle cx="9" cy="65" r="3.6" fill="#2a3050" /></g>)}
          {stone}{shine(0.9)}
          {[-1, 1].map((s) => <path key={s} d={five(CX + s * 14, 55, 14)} fill="#ff4fae" stroke={K} strokeWidth="2.6" strokeLinejoin="round" />)}<path d="M46 53 Q50 51 54 53" fill="none" stroke={K} strokeWidth="3" /><path d="M30 50 l5 -3 M58 50 l5 -3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <Smile y={73} w={7.5} />
          <path d="M31 28 L29 10 L40 19 L50 4 L60 19 L71 10 L69 28 Q50 21 31 28 Z" fill="#eaf6ff" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><circle cx={CX} cy="17.6" r="3.4" fill="#35c8ff" stroke={K} strokeWidth="1.6" />
          <g transform="translate(0 6)"><FiveStones /></g>
          <path d={star(11, 14, 7)} fill="#fff" stroke="#2f8cff" strokeWidth="1.2" /><path d={star(90, 16, 5.6)} fill="#fff" stroke="#2f8cff" strokeWidth="1.2" />
        </g>
      ) : tier === '5s' ? (
        <>
          <style>{CSS}</style>
          <defs>
            <radialGradient id={`${u}h`}><stop offset="50%" stopColor="#ffe07a" stopOpacity=".9" /><stop offset="100%" stopColor="#ff8a2a" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fffbe0" /><stop offset="100%" stopColor="#f0a000" /></linearGradient>
          </defs>
          <circle cx={CX} cy={CX} r="60" fill={`url(#${u}h)`} />
          {BARS.map(([x, h, c]) => <rect key={x} className="st-s-bar" style={{ animationDelay: `${Math.abs(x) * 13 - 900}ms` }} x={CX + x - 2.7} y={CX - h / 2} width="5.4" height={h} rx="2.7" fill={c} stroke={K} strokeWidth="1.5" />)}
          <g className="st-s-spin"><circle cx={CX} cy={CX} r="42" fill="#1a1426" stroke={GOLD} strokeWidth="2.6" />{[38, 34.6].map((r) => <circle key={r} cx={CX} cy={CX} r={r} fill="none" stroke="#fff" strokeOpacity=".26" strokeWidth="1.2" />)}{[20, 200].map((a) => <path key={a} d="M50 50 L90 41 A41 41 0 0 1 90 59 Z" fill="#fff" opacity=".3" transform={`rotate(${a} 50 50)`} />)}</g>
          <g transform="translate(50 60) scale(.84) translate(-50 -58)">
            {stone}{shine(0.95)}
            <Eyes y={53} gap={11.5} /><circle cx="31.6" cy="69" r="4.2" fill="#ff5a5a" opacity=".6" /><circle cx="68.4" cy="69" r="4.2" fill="#ff5a5a" opacity=".6" /><path d="M42 69 Q50 79 58 69 Z" fill="#7a1420" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
            {[-1, 1].map((s) => <g key={s}><rect x={s < 0 ? 8 : 77} y="46" width="15" height="24" rx="7.2" fill={RED} stroke={K} strokeWidth="2.3" /><path d={star(s < 0 ? 15.5 : 84.5, 58, 5.4)} fill="#fff6c8" /></g>)}
            <path d="M24 38 L18 4 L35 19 L50 -6 L65 19 L82 4 L76 38 Q50 28 24 38 Z" fill={`url(#${u}c)`} stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M25 33 Q50 23.6 75 33" fill="none" stroke="#fff6c8" strokeWidth="2" />
            <circle cx="18" cy="3" r="4.2" fill="#4fd8ff" stroke={K} strokeWidth="1.8" /><circle cx="82" cy="3" r="4.2" fill="#ff5a8a" stroke={K} strokeWidth="1.8" /><circle cx={CX} cy="-7" r="5" fill="#fff" stroke={K} strokeWidth="2" /><path d={five(50, 20, 7)} fill={RED} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
          <g transform="translate(0 3)"><FiveStones rim="#7a4300" /></g>
          <path className="st-s-glint" d={star(9, 17, 8)} fill="#fff" /><path className="st-s-glint" style={{ animationDelay: '-1.3s' }} d={star(92, 14, 6.6)} fill="#fff" />
        </>
      ) : tier === 'orange-summer' ? (
        <>
          <Record label="#ff9a3d" line="#35c8ff" />
          <g transform="translate(-6 5)">
            {stone}
            <clipPath id={`${u}k`}><circle cx={CX} cy={CY} r={R - 1.2} /></clipPath>
            <g clipPath={`url(#${u}k)`}><path d="M12 72 q6.4 -5 12.7 0 t12.7 0 t12.7 0 t12.7 0 t12.7 0 t12.7 0 V96 H12 Z" fill="#1f9fd6" stroke="#fff" strokeWidth="2.4" /><path d="M20 83 q5 -3.6 10 0 t10 0 t10 0 t10 0 t10 0 t10 0" fill="none" stroke="#bff0ff" strokeWidth="2.2" /></g>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />{shine(0.9)}
            <path d="M21 47 H79 L77 53 Q75 65 64 65 Q54 65 52.4 53 H47.6 Q46 65 36 65 Q25 65 23 53 Z" fill="#23151a" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M28 52 l7 -1.6 M57 52 l7 -1.6" stroke="#ffd45e" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          {[0, 1, 2, 3, 4].map((i) => { const a = Math.PI * (1.02 + i * 0.115); return <path key={i} d={`M${n(44 + Math.cos(a) * 39)} ${n(62 + Math.sin(a) * 39)} L${n(44 + Math.cos(a) * 47)} ${n(62 + Math.sin(a) * 47)}`} stroke="#ff9a3d" strokeWidth="4" strokeLinecap="round" />; })}
        </>
      ) : tier === 'velocity-of-hammer' ? (
        <>
          <Record label="#ff2fa0" line="#1fe5ee" />
          {/* a light rim, or the black body is lost on a dark page */}
          <circle cx="67" cy="38" r="31.8" fill="none" stroke="#1fe5ee" strokeWidth="2.4" />
          <g transform="translate(-6 5)">
            <circle cx={CX} cy={CY + 1.5} r={R + 4} fill="#f3f0ff" />{stone}
            {shine(0.45)}
            <path d="M30 49 L45 55 L44 61 Q35 63 30 49 Z" fill="#1fe5ee" /><path d="M70 49 L55 55 L56 61 Q65 63 70 49 Z" fill="#ff2fa0" /><path d="M42 74 H58" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            {/* piano keys along the foot of the stone */}
            <clipPath id={`${u}k`}><circle cx={CX} cy={CY} r={R - 1.2} /></clipPath>
            <g clipPath={`url(#${u}k)`}><rect x="14" y="80" width="72" height="14" fill="#fff" />{[24, 33, 42, 51, 60, 69, 78].map((x) => <path key={x} d={`M${x} 80 V94`} stroke={K} strokeWidth="1.6" />)}{[24, 33, 51, 60, 69].map((x) => <rect key={x} x={x - 2.6} y="80" width="5.2" height="6" fill={K} />)}</g><circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />
          </g>
          {/* the felt hammer of a piano, coming down */}
          <g transform="rotate(-28 30 22)"><rect x="26.6" y="-2" width="6.8" height="24" rx="3" fill="#e9c08a" stroke={K} strokeWidth="2" /><path d="M14 18 H46 Q49 34 30 36 Q11 34 14 18 Z" fill="#fff" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M16 24 H44" stroke="#ff2fa0" strokeWidth="4.4" /></g>
          <path d="M8 44 L1 40 M9 52 L1 53 M50 13 L55 5 M57 18 L64 12" stroke="#1fe5ee" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : tier === 'puzzle-panic' ? (
        <>
          <Record label="#f0263f" line="#ff5a6e" />
          <g transform="translate(-6 5)">
            {stone}{shine(0.75)}
            {/* a piece has come out of the head: its hole, and the piece in the air */}
            <path d="M58 25.5 L56 34 Q61 33 62 37 Q62 42 56.6 41.4 L55 49 L63 50 Q62 44.6 67 44.6 Q72 45 70.6 51 L80 52.4 Q80 34 58 25.5 Z" fill="#2a0810" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="36" cy="55" r="8.4" fill="#fff" stroke={K} strokeWidth="2.3" /><circle cx="37" cy="56" r="2.9" fill={K} /><circle cx="60" cy="61" r="6.6" fill="#fff" stroke={K} strokeWidth="2.3" /><circle cx="60.6" cy="61.6" r="2.4" fill={K} />
            <path d="M34 75 l4.6 -4.4 l4.6 4.4 l4.6 -4.4 l4.6 4.4 l4.6 -4.4 l4.6 4.4" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g transform="translate(72 21) rotate(20)"><path d="M-12 -11 H-4 Q-6 -19 1 -19 Q8 -19 6 -11 H13 V-3 Q21 -5 21 2 Q21 9 13 7 V13 H-12 V7 Q-5 8 -5 2 Q-5 -4 -12 -3 Z" fill="#ff8a97" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M-8 -7 H-2" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></g>
          <path d="M8 36 L1 30 M16 26 L11 17 M29 20 L28 11" stroke="#ff5a6e" strokeWidth="3.6" strokeLinecap="round" />
        </>
      ) : tier === 'kings-gambit' ? (
        <>
          <Record label="#1f9dff" line="#5cc4ff" />
          <g transform="translate(-6 5)">
            {stone}
            {/* a chessboard along the foot */}
            <clipPath id={`${u}k`}><circle cx={CX} cy={CY} r={R - 1.2} /></clipPath>
            <g clipPath={`url(#${u}k)`}><rect x="14" y="76" width="72" height="18" fill="#f2f8ff" />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={14 + i * 9} y={i % 2 ? 76 : 84} width="9" height="8" fill="#12203f" />)}<path d="M14 76 H86" stroke={K} strokeWidth="2.2" /></g><circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />{shine(0.85)}
            <path d="M31 50 L43 54 M69 50 L57 54" stroke={K} strokeWidth="3.4" strokeLinecap="round" /><Eyes y={55} gap={11} /><Smile y={71} w={5} />
            {/* the king's crown of a chess piece, cross on top */}
            <path d="M27 36 Q21 19 34 20 Q42 21 50 30 Q58 21 66 20 Q79 19 73 36 Q50 26 27 36 Z" fill="#d6e6f7" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M28.6 34 Q50 24.6 71.4 34" fill="none" stroke="#1f7fe0" strokeWidth="3" strokeLinecap="round" />
            <path d="M50 24 V4 M43 10.5 H57" stroke={K} strokeWidth="9" strokeLinecap="round" /><path d="M50 24 V4 M43 10.5 H57" stroke="#eaf6ff" strokeWidth="4.8" strokeLinecap="round" />
          </g>
          <path d="M12 26 L20 34 L13 36 L22 47" fill="none" stroke={K} strokeWidth="6.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(-9 -8)" /><path d="M12 26 L20 34 L13 36 L22 47" fill="none" stroke="#5cc4ff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" transform="translate(-9 -8)" />
        </>
      ) : tier === 'stage-never-end' ? (
        <>
          <Record label="#ff4fc8" line="#a66bff" />
          {/* a light rim, as on 망치의 속도: the hair and the record are dark */}
          <circle cx="67" cy="38" r="31.8" fill="none" stroke="#a66bff" strokeWidth="2.4" />
          <g transform="translate(-6 5)">
            <circle cx={CX} cy={CY + 1.5} r={R + 4} fill="#f6eaff" />{stone}
            {/* the singer's fringe, one lock dyed */}
            <path d="M16.6 57 Q11 20 50 18.6 Q89 20 83.4 57 L76 41 L71 48 L64 36 L57 45 L48 34 L41 45 L34 37 L28 48 L23.6 41 Z" fill="#2b1546" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M56 21 Q69 25 71 43 L64 33 Q62 26 56 21 Z" fill="#ff7ad8" /><path d="M27 31 Q34 24 44 23" fill="none" stroke="#b48cff" strokeWidth="3" strokeLinecap="round" />
            <rect x="35.6" y="48" width="6.8" height="11.5" rx="3.4" fill={K} /><circle cx="38" cy="51.4" r="1.5" fill="#fff" /><path d="M57 55.5 Q61.6 49.4 66.4 55.5" fill="none" stroke={K} strokeWidth="3.4" strokeLinecap="round" /><path d="M42 60 Q50 73 58 60 Z" fill="#5a0838" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
          {/* an electric guitar across the front */}
          <g transform="translate(33 84.5) rotate(-19) scale(.86)">
            <rect x="10" y="-3.4" width="38" height="6.8" fill="#ffd9a0" stroke={K} strokeWidth="2.2" /><path d="M23 -3 V3 M31 -3 V3 M39 -3 V3" stroke={K} strokeWidth="1.4" /><path d="M46 -4 L59 -9 Q62 -3 58 4 L46 4 Z" fill="#8a4bff" stroke={K} strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M12 -4 Q21 -11 14 -14 Q5 -16 -2 -10 Q-13 -17 -21 -10 Q-27 0 -21 10 Q-13 17 -2 10 Q5 16 14 14 Q21 11 12 4 Z" fill="#8a4bff" stroke={K} strokeWidth="2.5" strokeLinejoin="round" /><path d="M-19 -7 Q-13 -12 -6 -8.6" fill="none" stroke="#dcc8ff" strokeWidth="2.6" strokeLinecap="round" /><path d="M-11 0 H16" stroke="#fff" strokeWidth="1.6" /><path d="M-11 -5 V5 M-3 -4.6 V4.6 M5 -4.6 V4.6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </g>
          <path d="M9 34 L2 29 M16 24 L11 15 M28 18 L27 9" stroke="#ff4fc8" strokeWidth="3.6" strokeLinecap="round" />
        </>
      ) : tier === 'knock-knock' ? (
        <>
          <Record label="#ff8dbd" line="#86e4c6" />
          {/* the mint door, ajar on the right */}
          <path d="M77 9 L99 3 V97 L77 91 Z" fill="#86e4c6" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M82 17 L94 14 V40 L82 40 Z M82 62 L94 63 V87 L82 84 Z" fill="#5fc9a8" stroke="#23705c" strokeWidth="1.8" strokeLinejoin="round" />
          <g transform="translate(-8 5)">
            {stone}{shine(0.95)}
            <Eyes y={51} gap={11} /><circle cx="31.4" cy="67" r="4.4" fill="#ff4f8f" opacity=".6" /><circle cx="68.6" cy="67" r="4.4" fill="#ff4f8f" opacity=".6" /><path d="M43.6 67 Q50 77 56.4 67 Z" fill="#7a1440" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
            {/* a lavender ribbon */}
            <g transform="translate(35 25) rotate(-24)"><path d="M0 0 Q-9 -13 -17 -8 Q-20 0 -17 8 Q-9 12 0 0 Z M0 0 Q9 -13 17 -8 Q20 0 17 8 Q9 12 0 0 Z" fill="#c9a8ff" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><circle r="4.6" fill="#efe2ff" stroke={K} strokeWidth="2.2" /></g>
          </g>
          {/* the hand that knocks */}
          <circle cx="75" cy="50" r="8.6" fill="#ffc4dc" stroke={K} strokeWidth="2.4" /><path d="M76 45.4 h4 M77 50 h4.4 M76 54.6 h4" stroke={K} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M73 36 L70 29 M81 35 L82 27 M88 40 L94 34" stroke={K} strokeWidth="6.4" strokeLinecap="round" /><path d="M73 36 L70 29 M81 35 L82 27 M88 40 L94 34" stroke="#ffe27a" strokeWidth="3.2" strokeLinecap="round" />
          {/* the door knob and its heart */}
          <circle cx="86" cy="66" r="4.8" fill={GOLD} stroke={K} strokeWidth="2" /><path d="M86 71 V76" stroke={K} strokeWidth="2" /><path d="M86 92 Q74 83 77.4 77.4 Q82 72.6 86 78.4 Q90 72.6 94.6 77.4 Q98 83 86 92 Z" fill="#ff4f9a" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M81 79.4 l1.6 -1" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : tier === 'ride-the-light' ? (
        <>
          <Record label="#ffa9d4" line="#8fd0ff" />
          {/* the ray of light it rides */}
          <path d="M2 80 Q44 97 98 60 L97 74 Q48 106 4 91 Z" fill={GOLD} stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M9 86 Q46 97 91 69" fill="none" stroke="#fffbe0" strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(3 5) scale(.82)">
            {/* a pink hood with a fur rim */}
            <path d="M4 72 Q-3 34 22 17 Q38 5 62 4 Q76 1 86 -5 Q86 7 82 16 Q103 38 96 72 Q90 92 50 96 Q10 92 4 72 Z" fill="#ff8fc6" stroke={K} strokeWidth="2.7" strokeLinejoin="round" /><path d="M12 38 Q20 20 40 14" fill="none" stroke="#ffd6ea" strokeWidth="4" strokeLinecap="round" />
            {stone}
            {FUR.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill={K} />)}{FUR.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#fff" />)}
            <Eyes c="#14245c" y={52} gap={11} /><circle cx="31.6" cy="68" r="4.4" fill="#ff7ab8" opacity=".75" /><circle cx="68.4" cy="68" r="4.4" fill="#ff7ab8" opacity=".75" /><path d="M43 67 Q50 78 57 67 Z" fill="#7a1440" stroke="#14245c" strokeWidth="2.4" strokeLinejoin="round" />
            {/* the bow under the chin */}
            <g transform="translate(50 88)"><path d="M0 0 Q-8 -10 -15 -6 Q-18 0 -15 7 Q-8 10 0 0 Z M0 0 Q8 -10 15 -6 Q18 0 15 7 Q8 10 0 0 Z" fill="#ff5fae" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><circle r="4.2" fill="#ffd6ea" stroke={K} strokeWidth="2.1" /></g>
          </g>
          {/* snow */}
          {[[10, 12, 8], [90, 87, 7]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y})`}>{[[K, 5.6], ['#d6efff', 2.6]].map(([c, w]) => <path key={c} d={[0, 60, 120].map((d) => { const a = (d * Math.PI) / 180 + Math.PI / 2, X = n(Math.cos(a) * r), Y = n(Math.sin(a) * r); return `M${-X} ${-Y} L${X} ${Y}`; }).join(' ')} stroke={c as string} strokeWidth={w} strokeLinecap="round" />)}</g>)}
        </>
      ) : tier === 'glass-violin' ? (
        <>
          <Record label="#6b5be0" line="#9fe6ff" />
          {/* the full moon */}
          <circle cx="16" cy="17" r="12.4" fill="#fff1b0" stroke={K} strokeWidth="2.3" /><path d="M16 4.6 A12.4 12.4 0 0 1 16 29.4 A17 17 0 0 0 16 4.6 Z" fill={GOLD} /><circle cx="11.6" cy="14" r="2" fill="#f0c33c" /><circle cx="14" cy="22" r="1.5" fill="#f0c33c" />
          <g transform="translate(-8 5)">
            {stone}{shine(0.95)}
            {/* the crack in the glass */}
            <path d="M55 24 L51 33 L58 38 L54 46 M58 38 L66 37" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M55 24 L51 33 L58 38 L54 46 M58 38 L66 37" fill="none" stroke="#e8fbff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            {/* lost in the music: eyes closed */}
            <path d="M28 56 Q34 63 40 56 M49 56 Q55 63 61 56" fill="none" stroke={K} strokeWidth="3.8" strokeLinecap="round" /><circle cx="27" cy="67" r="4.4" fill="#ff7ad8" opacity=".75" /><Smile c={K} y={67} w={5} />
          </g>
          {/* the glass violin */}
          <g transform="translate(75 65) rotate(13) scale(1.12)">
            <path d="M-3 -16 V-43 H3 V-16 Z" fill="#2b2478" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M-8 -45 H8 M-7.4 -39 H7.4" stroke={K} strokeWidth="5.4" strokeLinecap="round" /><path d="M-8 -45 H8 M-7.4 -39 H7.4" stroke="#ff9be6" strokeWidth="2.6" strokeLinecap="round" /><circle cy="-49" r="4.8" fill="#9fe6ff" stroke={K} strokeWidth="2.2" />
            <path d="M0 -22 C11 -22 15 -14 11 -7 C7 -4 7 1 11 4 C19 10 16 27 0 27 C-16 27 -19 10 -11 4 C-7 1 -7 -4 -11 -7 C-15 -14 -11 -22 0 -22 Z" fill="#9fe6ff" stroke={K} strokeWidth="2.6" strokeLinejoin="round" /><path d="M10 6 C17 12 14 25 0 25 L4 12 Z" fill="#6f8cff" /><path d="M8 -19 C13 -14 11 -9 6 -6 L4 -12 Z" fill="#ff9be6" /><path d="M-9 -13 C-7 -18 -4 -18.6 -2 -18.8 M-12 12 C-13 19 -9 22.6 -5 23.6" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M-6.4 1 q-3 4 0 8 M6.4 1 q3 4 0 8" fill="none" stroke={K} strokeWidth="2.4" strokeLinecap="round" /><path d="M-1.5 -38 V17 M1.5 -38 V17" stroke="#fff" strokeWidth="1.2" />
          </g>
          {/* the bow across it */}
          <path d="M27 92 L95 62" stroke={K} strokeWidth="7" strokeLinecap="round" /><path d="M27 92 L95 62" stroke={GOLD} strokeWidth="3.6" strokeLinecap="round" />
        </>
      ) : tier === 'the-duel' ? (
        <>
          <Record label="#a3123c" line="#6f9bff" />
          <defs><clipPath id={`${u}l`}><path d="M53 0 L45 38 L55 58 L43 78 L47 110 H-10 V0 Z" /></clipPath><radialGradient id={`${u}b`} gradientUnits="userSpaceOnUse" cx="64" cy="38" r="54"><stop offset="0%" stopColor="#f2f8ff" /><stop offset="44%" stopColor="#5b8cff" /><stop offset="100%" stopColor="#0f2a78" /></radialGradient></defs>
          <g transform="translate(0 2)">
            {/* one stone, two players: silver blue on the right, crimson on the left */}
            <circle cx={CX} cy={CY + 3} r={R} fill="#0f2a78" stroke={K} strokeWidth="2.2" /><circle cx={CX} cy={CY} r={R} fill={`url(#${u}b)`} stroke={K} strokeWidth="2.2" /><g clipPath={`url(#${u}l)`}>{stone}</g>
            <path d="M52 23 L45 38 L55 58 L43 78 L45 93" fill="none" stroke={K} strokeWidth="5.6" strokeLinejoin="round" /><path d="M52 23 L45 38 L55 58 L43 78 L45 93" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
            {shine(0.85)}
            {/* glaring at each other */}
            <path d="M25 47 L41 53 M75 47 L61 53" stroke={K} strokeWidth="4.4" strokeLinecap="round" /><rect x="31" y="54" width="7.4" height="12" rx="3.7" fill={K} /><rect x="62" y="54" width="7.4" height="12" rx="3.7" fill={K} /><circle cx="36.2" cy="57.6" r="1.7" fill="#fff" /><circle cx="64.4" cy="57.6" r="1.7" fill="#fff" />
          </g>
          {/* the crossed bows and the spark between them */}
          {([['M8 96 L66 73', '#ff5c86'], ['M92 96 L34 73', '#9fc4ff']] as const).map(([d, c]) => <g key={d}><path d={d} stroke={K} strokeWidth="8" strokeLinecap="round" /><path d={d} stroke={c} strokeWidth="4.2" strokeLinecap="round" /></g>)}
          <circle cx="11" cy="95" r="4.6" fill={GOLD} stroke={K} strokeWidth="2.1" /><circle cx="89" cy="95" r="4.6" fill={GOLD} stroke={K} strokeWidth="2.1" />
          <path className="st-s-glint" d={star(50, 79, 14, 0.26)} fill="#fff" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 30 L4 23 M18 20 L14 11" stroke="#ff5c86" strokeWidth="3.6" strokeLinecap="round" />
        </>
      ) : tier === 'only-you' ? (
        <>
          <Record label="#bf2f5c" line="#a8e0c4" />
          <g transform="translate(-5 4)">
            {/* the ribbon's tails, blown back */}
            <path d="M24 34 Q8 40 3 58 L11 55 L13 63 Q17 47 30 39 Z M31 36 Q20 50 21 66 L27 60 L33 65 Q31 50 38 39 Z" fill="#ff6f9c" stroke={K} strokeWidth="2.3" strokeLinejoin="round" />
            {stone}{shine(0.95)}
            {/* only looking at you: eyes wide, a heart in each */}
            {[38, 62].map((x) => <g key={x}><ellipse cx={x} cy="56" rx="6.2" ry="7.4" fill={K} /><path d={`M${x} 61 q-5.2 -3.6 -3.9 -6.6 q1.9 -2.5 3.9 .4 q2 -2.9 3.9 -.4 q1.3 3 -3.9 6.6 Z`} fill="#ff6f9c" /><circle cx={x - 2.2} cy="51.6" r="1.7" fill="#fff" /></g>)}
            <circle cx="28" cy="67" r="4.6" fill="#ff7d9f" opacity=".7" /><circle cx="72" cy="67" r="4.6" fill="#ff7d9f" opacity=".7" /><Smile y={66} w={4.6} />
            {/* the bow, and the blossom pinned to it */}
            <g transform="translate(30 31) rotate(-32)"><path d="M0 0 Q-10 -15 -20 -10 Q-24 0 -20 10 Q-10 14 0 0 Z M0 0 Q10 -15 20 -10 Q24 0 20 10 Q10 14 0 0 Z" fill="#ff8fb3" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M-5 -2 Q-12 -7 -17 -6 M5 -2 Q12 -7 17 -6" fill="none" stroke="#ffd3e0" strokeWidth="2.6" strokeLinecap="round" /></g>
            <Blossom x={30} y={31} r={9} turn={10} />
          </g>
          {/* the daisies it holds out */}
          <g transform="translate(18 17) scale(.82)">
            <path d="M54 76 L74 98 L95 74 Z" fill="#bfe8cf" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M63 82 L74 95 L80 84" fill="none" stroke="#6fb78f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <Daisy x={60} y={73} r={9.4} /><Daisy x={88} y={71} r={9.4} /><Daisy x={74} y={66} r={11} />
          </g>
          {/* petals on the wind */}
          <path className="st-s-glint" d="M90 14 q7 -5 9 2 q-4 6 -9 -2 Z" fill="#ffc2d8" stroke={K} strokeWidth="1.7" strokeLinejoin="round" /><path d="M8 84 q7 -6 10 1 q-4 7 -10 -1 Z" fill="#ffc2d8" stroke={K} strokeWidth="1.7" strokeLinejoin="round" />
        </>
      ) : tier === 'clever-fool' ? (
        <>
          <Record label="#ffd98a" line="#ff8fc0" />
          <g transform="translate(-5 3)">
            {/* the ribbon's tails, thrown back by the turn */}
            <path d="M25 30 Q8 31 0 47 L9 47 L8 56 Q16 42 31 36 Z M29 35 Q15 46 11 63 L19 59 L24 66 Q25 49 37 38 Z" fill="#ff6fae" stroke={K} strokeWidth="2.3" strokeLinejoin="round" />
            {stone}{shine(0.7)}
            {/* the glitter of the jacket */}
            {([[24, 62, 1.5], [30, 76, 1.9], [41, 83, 1.4], [55, 86, 1.8], [47, 33, 1.5], [60, 31, 1.9], [72, 41, 1.4], [79, 52, 1.7], [22, 52, 1.2], [36, 79, 1], [66, 35, 1]] as const).map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#ffd9ee" opacity=".85" />)}
            {/* one eye on you, the other one in on it */}
            <ellipse cx="38" cy="55" rx="6" ry="7.6" fill="#fff" stroke={K} strokeWidth="1.6" /><ellipse cx="39.4" cy="56" rx="3.9" ry="5.6" fill={K} /><circle cx="37.6" cy="53" r="1.7" fill="#fff" /><path d="M32 50 L27.5 47.5 M34.6 47.4 L31.6 43.6" stroke={K} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M54 57 Q61 49.5 69 54.5" fill="none" stroke="#fff" strokeWidth="6.2" strokeLinecap="round" /><path d="M54 57 Q61 49.5 69 54.5 M67.6 52 L71.6 48.6 M63.6 50.4 L65.6 45.8" fill="none" stroke={K} strokeWidth="3.1" strokeLinecap="round" />
            <circle cx="28" cy="67" r="4.4" fill="#ff8fc0" opacity=".85" /><path d="M41 69 Q48 75.5 56.5 67.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
            {/* the bow, and the gold star pinned beside it */}
            <g transform="translate(31 28) rotate(-28)"><path d="M0 0 Q-10 -16 -21 -11 Q-25 0 -21 11 Q-10 15 0 0 Z M0 0 Q10 -16 21 -11 Q25 0 21 11 Q10 15 0 0 Z" fill="#ff8fc4" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M-5 -2 Q-12 -8 -17 -6.5 M5 -2 Q12 -8 17 -6.5" fill="none" stroke="#ffd6ea" strokeWidth="2.8" strokeLinecap="round" /><rect x="-4.6" y="-5.4" width="9.2" height="10.8" rx="3.6" fill="#ff5ca5" stroke={K} strokeWidth="2.2" /></g>
            <path d={five(58, 30, 8.6)} fill={GOLD} stroke={K} strokeWidth="2.1" strokeLinejoin="round" />
          </g>
          {/* the old chrome microphone it leans on */}
          <g transform="translate(79 73) rotate(16)">
            <path d="M0 14 V31" stroke={K} strokeWidth="8.4" strokeLinecap="round" /><path d="M0 14 V31" stroke="#c9cede" strokeWidth="4" strokeLinecap="round" />
            <rect x="-11.5" y="-17" width="23" height="33" rx="11" fill="#dfe4f0" stroke={K} strokeWidth="2.4" /><path d="M-7.4 -8 H7.4 M-8 -2.6 H8 M-8 8 H8" stroke="#4a4f63" strokeWidth="2.6" strokeLinecap="round" /><rect x="-11.5" y="0.4" width="23" height="4.6" fill="#ff5ca5" stroke={K} strokeWidth="1.6" /><path d="M-6.4 -12 Q-2 -15 3 -13.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          {/* gold confetti */}
          <path className="st-s-glint" d={star(91, 15, 9.5)} fill="#fff3c4" stroke={K} strokeWidth="1.8" strokeLinejoin="round" /><path d="M6 78 l8 -4 l2 5 l-8 4 Z M14 92 l6 1.5 l-1.4 4.6 l-6 -1.5 Z" fill={GOLD} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
        </>
      ) : tier === 'blue-sky' ? (
        <>
          <Record label="#ffd257" line="#3fd6dc" />
          {/* the sun over the rooftop */}
          {[6.4, 3].map((w) => <path key={w} d="M17 7.6 V3 M5.6 19 H1.4 M8.6 10.6 L5.4 7.4 M25.4 10.6 L28.6 7.4 M8.6 27.4 L5.4 30.6" stroke={w > 4 ? K : GOLD} strokeWidth={w} strokeLinecap="round" />)}<circle cx="17" cy="19" r="8.8" fill={GOLD} stroke={K} strokeWidth="2.3" />
          <g transform="translate(-5 3)">
            {stone}
            {/* clouds along the foot of the sky */}
            <path d="M17.6 62 Q19 54.6 26 57.4 Q31 50 38.6 56 Q45 60.6 43 65 Q50 61 54.6 66 Q61 59.6 67.4 64.6 Q73.6 57 82.6 61.6 A34 34 0 0 1 17.6 62 Z" fill="#fff" /><path d="M24 72 Q31 66 38 71.6 M56 74.6 Q62.6 69.6 69 74" fill="none" stroke="#b9dcfb" strokeWidth="2.8" strokeLinecap="round" /><circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />
            {shine(0.9)}
            <path d="M32 47.6 Q37 40.6 42 47.6 M57 47.6 Q62 40.6 67 47.6" fill="none" stroke={K} strokeWidth="3.3" strokeLinecap="round" /><path d="M42.4 53 Q50 51 57.6 53 Q56.6 64.6 49.8 64.6 Q43.4 64.6 42.4 53 Z" fill="#7a1420" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M45.6 61.8 Q50 58.2 54.4 61.8 Q52.4 64 49.8 64 Q47.2 64 45.6 61.8 Z" fill="#ff7a8a" />
            <circle cx="31" cy="55.6" r="3.9" fill="#ff8f9f" opacity=".8" /><circle cx="68.6" cy="55.6" r="3.9" fill="#ff8f9f" opacity=".8" />
          </g>
          {/* her ribbon, the tails flying */}
          <g transform="translate(66 23) rotate(24)"><path d="M3 2 Q16 8 18 20 L24 15 L31 19 Q27 4 8 -1 Z" fill="#19b6d2" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M0 0 Q-8 -14 -18 -10 Q-22 0 -18 9 Q-8 13 0 0 Z M0 0 Q8 -14 18 -10 Q22 0 18 9 Q8 13 0 0 Z" fill="#35d3ea" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M-4.6 -2.4 Q-10 -7.4 -14.6 -6 M4.6 -2.4 Q10 -7.4 14.6 -6" fill="none" stroke="#c9f7ff" strokeWidth="2.5" strokeLinecap="round" /><rect x="-4.2" y="-5" width="8.4" height="10" rx="3.3" fill="#0f93b4" stroke={K} strokeWidth="2.1" /></g>
          {/* the turquoise guitar, its white plate and a maple neck reaching up */}
          <g transform="translate(40 87.4) rotate(-28) scale(.86)">
            <rect x="10" y="-3.3" width="38" height="6.6" fill="#7a4a2c" stroke={K} strokeWidth="2.2" /><path d="M21 -3 V3 M28 -3 V3 M35 -3 V3 M42 -3 V3" stroke="#ffe9c4" strokeWidth="1.3" /><path d="M46 -3.6 Q52 -9.6 61 -7.6 Q63.6 -3 58.6 .4 Q54 4 46 3.6 Z" fill="#ffd9a0" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M51.4 -9.4 v-3 M56 -10.4 v-3 M60.4 -10 v-3" stroke={K} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M22 -12.6 Q15 -13.4 9 -8.6 Q2 -12.6 -6 -12 Q-22 -12.4 -24 0 Q-23 14 -8 13.4 Q1 13.4 8 8.6 Q13 12.4 19 10.6 Q20.4 6.4 13.6 4 L13.6 -4.4 Q20 -7.4 22 -12.6 Z" fill="#1fc7bd" stroke={K} strokeWidth="2.5" strokeLinejoin="round" /><path d="M13.4 -4 Q4 -8.6 -3 -6.4 Q-9 -2 -6 4.6 Q-4 9.6 3 7.4 Q9 6 13.4 3.6 Z" fill="#fff" stroke={K} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-13 -4.6 V4.6" stroke={K} strokeWidth="4.2" strokeLinecap="round" /><path d="M-2 -3.6 V3.6 M5.4 -3.4 V3.4" stroke="#4a4f63" strokeWidth="2.8" strokeLinecap="round" /><path d="M-19.6 -4.4 Q-16 -9.4 -8 -9.2" fill="none" stroke="#c6fff6" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <path className="st-s-glint" d={star(91, 84, 8.5)} fill="#fff" stroke={K} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      ) : tier === 'golden-floor' ? (
        <>
          <Record label="#8f1539" line="#ffcb57" />
          {/* the lit dance floor under him */}
          <path d="M14 80 H86 L98 99 H2 Z" fill="#6b1238" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => { const at = (y: number, k: number) => n(50 + (k / 5 - 0.5) * (74 + (y - 80) * 1.2)); return <path key={i} d={`M${at(90.6, i) + 0.9} 90.6 H${at(90.6, i + 1) - 0.9} L${at(97.4, i + 1) - 0.9} 97.4 H${at(97.4, i) + 0.9} Z`} fill={i % 2 ? '#fff0bd' : GOLD} />; })}
          <g transform="translate(-5 1)">
            {stone}
            {/* the mirror tiles, bent round the stone */}
            <defs><clipPath id={`${u}m`}><circle cx={CX} cy={CY} r={R - 1} /></clipPath></defs>
            <g clipPath={`url(#${u}m)`}>
              {[[38, 27, '#fff'], [55, 24, '#fff3c0'], [22, 40, '#fff3c0'], [68, 34, '#ffe08a'], [20, 64, '#c98734'], [75, 58, '#a8642a'], [72, 72, '#ffe08a'], [30, 78, '#ffe08a']].map(([x, y, c]) => <rect key={`${x}-${y}`} x={Number(x) - 4.6} y={Number(y) - 4.4} width="9.6" height="9" fill={String(c)} opacity=".85" />)}
              <path d="M14 30 Q50 21 86 30 M12 41 Q50 34 88 41 M10 53 Q50 50 90 53 M10 65 Q50 68 90 65 M12 76 Q50 83 88 76 M50 20 V94 M37 20 Q27 56 37 94 M63 20 Q73 56 63 94 M26 24 Q8 56 26 92 M74 24 Q92 56 74 92" fill="none" stroke="#8a4f18" strokeOpacity=".62" strokeWidth="1.5" />
            </g>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />
            {/* amber shades, pushed down a little so one eye winks over them */}
            <path d="M41 50.6 Q50 46.6 59 50.6" fill="none" stroke={K} strokeWidth="3.4" /><path d="M23.6 47.4 H44.6 Q45.6 62.4 34.6 62.4 Q23.6 61.4 23.6 47.4 Z M55.4 47.4 H76.4 Q76.4 61.4 65.4 62.4 Q54.4 62.4 55.4 47.4 Z" fill="#ffb21f" stroke={K} strokeWidth="2.8" strokeLinejoin="round" /><path d="M27.6 56.6 L35 49.8 M59.4 56.6 L66.8 49.8" stroke="#fff6c8" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M40.6 67.4 Q50 70.6 60.4 65.6 Q59.4 77 50.6 77 Q42.4 76.6 40.6 67.4 Z" fill="#7a1420" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M43.4 69.2 Q50.6 71 57.8 67.8 L57 70.8 Q50.6 73.4 44.2 71.8 Z" fill="#fff" />
          </g>
          {/* the burgundy jacket, its cream lapels, and a hand thrown up to the lights */}
          <path d="M13 72 Q22 84 45 89 Q68 84 77 71.6 Q82.4 78 81 86 Q46 103 10 86 Q8.6 78 13 72 Z" fill="#a31a44" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M25 79.6 L44.6 92.4 L37.6 82.6 Z M65 79.6 L45.4 92.4 L52.4 82.6 Z" fill="#fff3da" stroke={K} strokeWidth="2" strokeLinejoin="round" /><path d="M45 84 l-5.6 -3.2 v7.6 Z M45 84 l5.6 -3.2 v7.6 Z" fill={GOLD} stroke={K} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M77 77 Q89 69 88 55" fill="none" stroke={K} strokeWidth="11.6" strokeLinecap="round" /><path d="M77 77 Q89 69 88 55" fill="none" stroke="#a31a44" strokeWidth="7.4" strokeLinecap="round" /><path d="M83.6 54.4 H92.6" stroke={K} strokeWidth="6.6" strokeLinecap="round" /><path d="M84.2 54.4 H92" stroke="#fff3da" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M84.4 51 Q81.6 44.6 84.6 42.4 L86.4 44 L86.8 33.6 Q89 31 91 33.6 L91.2 43 Q96 43.6 94.6 48.6 Q93.4 52 91.6 52 Z" fill="#ffe2c0" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          <path className="st-s-glint" d={star(14, 17, 10)} fill="#fff3c4" stroke={K} strokeWidth="1.8" strokeLinejoin="round" /><path className="st-s-glint" style={{ animationDelay: '-1.3s' }} d={star(93, 18, 6.6)} fill="#fff" stroke={K} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      ) : tier === 'sunlight' ? (
        <>
          <Record label="#ff6fa8" line="#4fd9c8" />
          {/* the sun coming up behind */}
          {[7, 3.4].map((w) => <path key={w} d="M9 46 H2.6 M10.6 33 L4 29.6 M17 21.6 L11.6 15.6 M28 14 L25 6.6 M41 10.6 L40.6 3.4" stroke={w > 4 ? K : GOLD} strokeWidth={w} strokeLinecap="round" />)}
          <g transform="translate(-4 2)">
            {stone}
            <defs><clipPath id={`${u}g`}><circle cx={CX} cy={CY} r={R - 0.8} /></clipPath></defs>
            <g clipPath={`url(#${u}g)`}>{PANES.map((d, i) => <path key={d} d={d} fill={['#ff7fb0', '#ffd84a', '#48cfe0', '#ff9ec4', '#5fe0b8', '#ffc53a', '#ff6fa8', '#4fc4f5', '#ffe16b', '#4fdcc8'][i]} stroke="#5a3a22" strokeWidth="2" strokeLinejoin="round" />)}</g>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />
            <path d="M25 40 Q32 29.6 43 27" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
            <Eyes y={48} gap={10} /><circle cx="33.6" cy="65" r="3.7" fill="#ff7a8a" opacity=".8" /><circle cx="66.4" cy="65" r="3.7" fill="#ff7a8a" opacity=".8" /><path d="M42.6 64 Q50 66 57.4 64 Q57 75.6 50 75.6 Q43 75.6 42.6 64 Z" fill="#7a1420" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M45.4 72.4 Q50 69 54.6 72.4 Q52.8 75 50 75 Q47.2 75 45.4 72.4 Z" fill="#ff7a8a" />
          </g>
          {/* the mint scarf tied on top, its ends in the breeze */}
          <g transform="translate(62 25) rotate(18)"><path d="M2 2 Q14 2 20 10 Q26 16 35 13 L31 24 Q20 26 13 17 Q8 10 0 7 Z" fill="#35b892" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M14 9.4 L18 15.4 M23 15.6 L23.4 21.6" stroke="#fff4c9" strokeWidth="2.2" strokeLinecap="round" /><path d="M0 0 Q-7 -13 -17 -9 Q-21 1 -16 9 Q-7 11 0 0 Z M0 0 Q5 -14 15 -12 Q20 -4 15 3 Q8 6 0 0 Z" fill="#62dcb4" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M-5 -2.4 Q-9 -6.6 -13.6 -5 M4.6 -4 Q8.6 -8.6 13 -7.6" fill="none" stroke="#dffff2" strokeWidth="2.4" strokeLinecap="round" /><circle r="4.8" fill="#35b892" stroke={K} strokeWidth="2.1" /></g>
          {/* the coloured light on the pavement */}
          <path d="M14 95.4 L24 88.6 L35 94 L26 99 Z" fill="#ff8fbc" stroke={K} strokeWidth="1.9" strokeLinejoin="round" /><path d="M64 94 L75 88 L87 93.4 L76 99 Z" fill="#62d8ea" stroke={K} strokeWidth="1.9" strokeLinejoin="round" /><path d="M39 95.6 L50 90.6 L60.4 95.4 L50 99.4 Z" fill="#ffd84a" stroke={K} strokeWidth="1.9" strokeLinejoin="round" />
          <path className="st-s-glint" d={star(91, 74, 8)} fill="#fff" stroke={K} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      ) : tier === 'bell-of-destiny' ? (
        <>
          <Record label="#ffd36b" line="#5fe8cf" />
          {/* her long rose hair, tied with a mint ribbon */}
          <g transform="translate(3.4 4.2) scale(.92)">
          <path d="M24 52 Q3 52 5 68 Q6.4 77 1.6 83 Q10 84.6 13.6 78 Q13.4 89 8 97 Q24 94.4 28 80 Z" fill="#ff9fc0" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M14 61 Q9.6 65 11 72 M20.6 70 Q20.4 80 17.4 88" fill="none" stroke="#ffd9e6" strokeWidth="2.6" strokeLinecap="round" />
          <g transform="translate(50 69) scale(.84) translate(-50 -57)">
            {stone}
            <Eyes y={50} gap={12.4} /><path d={star(36, 54.6, 3.4)} fill="#fff6c8" /><path d={star(60.8, 54.6, 3.4)} fill="#fff6c8" />
            <circle cx="28.6" cy="67" r="4.4" fill="#ff8fb4" opacity=".85" /><circle cx="71.4" cy="67" r="4.4" fill="#ff8fb4" opacity=".85" /><path d="M39.6 65.6 Q50 68.4 60.4 65.6 Q59 82 50 82 Q41 82 39.6 65.6 Z" fill="#7a1420" stroke={K} strokeWidth="2.6" strokeLinejoin="round" /><path d="M44 78 Q50 73 56 78 Q53.4 81.4 50 81.4 Q46.6 81.4 44 78 Z" fill="#ff7a8a" />
          </g>
          {/* the golden bell she wears: the stone is its clapper */}
          <g transform="rotate(-5 50 30)">
            <circle cx="50" cy="2.6" r="4.6" fill="none" stroke={K} strokeWidth="6.4" /><circle cx="50" cy="2.6" r="4.6" fill="none" stroke={GOLD} strokeWidth="2.7" />
            <path d="M13 50 Q29 41 30.6 24 Q32 6.6 50 6.6 Q68 6.6 69.4 24 Q71 41 87 50 Z" fill="#ffc93c" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M60 8.6 Q68.6 12 69.4 24 Q71 41 87 50 L70 50 Q62 34 60 8.6 Z" fill="#e08e10" opacity=".8" /><path d="M36 30 Q36.4 16 43.6 12.4" fill="none" stroke="#fffbe0" strokeWidth="3.8" strokeLinecap="round" />
            <path d="M31.6 21.4 Q50 27 68.4 21.4 M26.4 38 Q50 45 73.6 38" fill="none" stroke="#9a5a00" strokeWidth="2.1" /><path d={star(50, 32.6, 6.6, 0.3)} fill="#fffdf0" stroke="#9a5a00" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M12 46.4 Q50 57 88 46.4 Q92.4 48.6 90 54.4 Q50 65.6 10 54.4 Q7.6 48.6 12 46.4 Z" fill="#ffe07a" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M16 50.6 Q30 54.4 44 55.2" fill="none" stroke="#fffdf0" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g transform="translate(17 53) rotate(-24) scale(.9)"><path d="M0 0 Q-7 -12 -15 -9 Q-18 0 -15 8 Q-7 11 0 0 Z M0 0 Q7 -12 15 -9 Q18 0 15 8 Q7 11 0 0 Z" fill="#5fe8cf" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><rect x="-3.8" y="-4.6" width="7.6" height="9.2" rx="3" fill="#16a58c" stroke={K} strokeWidth="2" /></g>
          </g>
          {/* it rings */}
          {[6.2, 2.8].map((w) => <path key={w} d="M19.6 29 Q16.4 20 20.6 11.6 M10.4 32 Q5.4 19.4 11.6 6.6" fill="none" stroke={w > 4 ? K : '#ffd36b'} strokeWidth={w} strokeLinecap="round" />)}
          <path className="st-s-glint" d={star(91, 82, 8.5)} fill="#fff" stroke={K} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      ) : tier === 'rhapsody' ? (
        <>
          {/* the record over the city lights */}
          <g transform="translate(-14 -4)"><Record label="#ff8fc8" line="#62c8ff" /></g>
          <path d="M3 62 V40 H11 V33 H20 V62 Z M83 60 V27 H92 V37 H98 V60 Z" fill="#35359a" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /><path d="M13.6 38 h3.4 M6 45.4 h3 M86 32 h3.4 M92.4 42 h2.8" stroke="#ffe07a" strokeWidth="3.4" />
          {/* him: the night-blue stone, hair blown back */}
          <g transform="translate(67 57) scale(.74) translate(-50 -57)">
            {stone}
            <path d="M15.4 51 Q11 34 20 27 L16 20 Q26 21 30 20 L31 12 Q39 18 44 17 Q50 10 58 11 L57 17 Q70 15 78 23 L90 20 Q86 26 86 31 Q91 36 95 44 L86 43 Q86 48 84.6 52 Q78 46 73 36 Q70 42 62 44 L63 36 Q54 46 42 46 L46 37 Q36 48 26 46 L28 39 Q19 44 15.4 51 Z" fill="#2b318f" stroke={K} strokeWidth="2.6" strokeLinejoin="round" /><path d="M26 31 Q34 23 46 23 M62 24 Q71 24 77 30" fill="none" stroke="#8d9bff" strokeWidth="3" strokeLinecap="round" />
            <Eyes y={51} gap={11} /><circle cx="31" cy="68" r="4" fill="#ff8fb4" opacity=".85" /><circle cx="69" cy="68" r="4" fill="#ff8fb4" opacity=".85" /><path d="M41 67.6 Q50 69.8 59 67.6 Q58 80 50 80 Q42 80 41 67.6 Z" fill="#7a1420" stroke={K} strokeWidth="2.7" strokeLinejoin="round" />
          </g>
          {/* her: the white stone with the pink ribbon */}
          <g transform="translate(33 63) scale(.72) translate(-50 -57)">
            <defs><radialGradient id={`${u}w`} gradientUnits="userSpaceOnUse" cx="38" cy="40" r="54"><stop offset="0%" stopColor="#ffffff" /><stop offset="52%" stopColor="#fff0f6" /><stop offset="100%" stopColor="#f5a3c8" /></radialGradient></defs>
            <circle cx={CX} cy={CY + 3} r={R} fill="#e07aac" stroke={K} strokeWidth="2.7" /><circle cx={CX} cy={CY} r={R} fill={`url(#${u}w)`} stroke={K} strokeWidth="2.7" />
            <path d="M33 54.6 Q38.6 46.4 44.2 54.6 M56 54.6 Q61.6 46.4 67.2 54.6" fill="none" stroke={K} strokeWidth="4" strokeLinecap="round" /><circle cx="30.6" cy="64.6" r="4.4" fill="#ff7fae" opacity=".8" /><circle cx="69.6" cy="64.6" r="4.4" fill="#ff7fae" opacity=".8" /><path d="M41 63.4 Q50 65.6 59 63.4 Q58 77 50 77 Q42 77 41 63.4 Z" fill="#7a1420" stroke={K} strokeWidth="2.7" strokeLinejoin="round" />
            <g transform="translate(33 26) rotate(-20)"><path d="M-3 3 Q-16 10 -20 24 L-26 18 L-33 23 Q-28 6 -8 -1 Z" fill="#ff7fb8" stroke={K} strokeWidth="2.7" strokeLinejoin="round" /><path d="M0 0 Q-8 -15 -19 -11 Q-23 0 -19 10 Q-8 14 0 0 Z M0 0 Q8 -15 19 -11 Q23 0 19 10 Q8 14 0 0 Z" fill="#ff9fd0" stroke={K} strokeWidth="2.8" strokeLinejoin="round" /><path d="M-5 -3 Q-10 -8 -15 -6.6 M5 -3 Q10 -8 15 -6.6" fill="none" stroke="#ffe3f1" strokeWidth="2.8" strokeLinecap="round" /><rect x="-4.6" y="-5.4" width="9.2" height="10.8" rx="3.6" fill="#f0569c" stroke={K} strokeWidth="2.5" /></g>
          </g>
          {/* hand in hand, and the light in between */}
          <path d="M31 88 Q39 96.4 48 90.6 M70 84 Q62 95 51 91" fill="none" stroke={K} strokeWidth="10" strokeLinecap="round" /><path d="M31 88 Q39 96.4 47 91" fill="none" stroke="#fff" strokeWidth="5.6" strokeLinecap="round" /><path d="M70 84 Q62 95 52 91.4" fill="none" stroke="#3d45c0" strokeWidth="5.6" strokeLinecap="round" />
          <path className="st-s-glint" d={star(49.4, 90.6, 10)} fill="#ffe07a" stroke={K} strokeWidth="1.8" strokeLinejoin="round" />
          <Blossom x={13} y={18} r={9} turn={-14} /><Blossom x={90} y={88} r={7.4} turn={20} />
        </>
      ) : tier === 'stardust-promise' ? (
        <>
          <g transform="translate(2 -3)"><Record label="#8f7bff" line="#ffdf9a" /></g>
          {/* a star falls past the record */}
          <path d="M97 3 L74 17.6 L79.4 23.4 Z" fill="#ffe9a8" stroke={K} strokeWidth="1.9" strokeLinejoin="round" /><path d={star(74, 21.4, 9.4, 0.32)} fill="#fff3c4" stroke={K} strokeWidth="2" strokeLinejoin="round" />
          <g transform="translate(-2 2)">
            {/* the stone is the night itself: the Milky Way runs across it */}
            {stone}
            <clipPath id={`${u}n`}><circle cx={CX} cy={CY} r={R - 1.4} /></clipPath>
            <g clipPath={`url(#${u}n)`}><path d="M14 74 Q38 58 52 42 Q66 26 88 22 L92 40 Q74 46 62 60 Q46 80 24 92 Z" fill="#8f6bff" opacity=".5" /><path d="M16 82 Q42 64 56 48 Q70 32 90 28 L92 34 Q74 40 60 54 Q44 74 20 88 Z" fill="#e3d4ff" opacity=".32" /><path d="M10 92 Q50 74 90 92 V100 H10 Z" fill="#062236" opacity=".55" /></g>
            {[[27, 44, 2.9], [41, 33, 2.3], [77, 72, 2.6], [75, 42, 2.4], [22, 73, 2.2], [56, 30, 3.2]].map(([x, y, r]) => <path key={x} d={star(x, y, r * 1.5, 0.3)} fill="#fff6d2" />)}
            {/* eyes shut, making a wish */}
            <path d="M31 51.4 Q37.4 59.4 43.8 51.4 M56.2 51.4 Q62.6 59.4 69 51.4" fill="none" stroke={K} strokeWidth="7.4" strokeLinecap="round" /><path d="M31 51.4 Q37.4 59.4 43.8 51.4 M56.2 51.4 Q62.6 59.4 69 51.4" fill="none" stroke="#fff6e0" strokeWidth="3.8" strokeLinecap="round" /><circle cx="27.6" cy="61" r="4.4" fill="#ff8fa6" /><circle cx="72.4" cy="61" r="4.4" fill="#ff8fa6" />
            <path d="M43 60 Q50 62 57 60 Q56 70.4 50 70.4 Q44 70.4 43 60 Z" fill="#7a1420" stroke={K} strokeWidth="2.5" strokeLinejoin="round" /><path d="M45.6 67 Q50 64.6 54.4 67 Q53 70 50 70 Q47 70 45.6 67 Z" fill="#ff8fa6" />
            {/* the gold-edged ribbon and its star */}
            <g transform="translate(25 28) rotate(-26) scale(1.04)"><path d="M-2 3 Q-13 12 -13 25 L-19.4 20 L-25 26 Q-23 9 -8 0 Z" fill="#d9c8ff" stroke={K} strokeWidth="2.3" strokeLinejoin="round" /><path d="M0 0 Q-8 -13.6 -18 -10.4 Q-22 0 -18 9.4 Q-8 13 0 0 Z M0 0 Q8 -13.6 18 -10.4 Q22 0 18 9.4 Q8 13 0 0 Z" fill="#fff6e4" stroke={K} strokeWidth="2.5" strokeLinejoin="round" /><path d="M-6 -3 Q-11 -7 -15 -5.6 M6 -3 Q11 -7 15 -5.6" fill="none" stroke="#c9b2ff" strokeWidth="2.4" strokeLinecap="round" /><path d={star(0, 0, 9, 0.36)} fill={GOLD} stroke={K} strokeWidth="1.9" strokeLinejoin="round" /></g>
          </g>
          <g transform="translate(13 89) rotate(-22) scale(.72)">{[-64, 64, -32, 32, 0].map((a) => <path key={a} d="M0 4 Q-7.4 -6 0 -19 Q7.4 -6 0 4 Z" transform={`rotate(${a})`} fill="#fffdf4" stroke={K} strokeWidth="2.3" strokeLinejoin="round" />)}<path d="M0 1 V-8 M-2.6 1 L-6 -6 M2.6 1 L6 -6" stroke="#f0a92c" strokeWidth="2.2" strokeLinecap="round" /></g><g transform="translate(87 88) rotate(24) scale(.76)">{[-64, 64, -32, 32, 0].map((a) => <path key={a} d="M0 4 Q-7.4 -6 0 -19 Q7.4 -6 0 4 Z" transform={`rotate(${a})`} fill="#fffdf4" stroke={K} strokeWidth="2.3" strokeLinejoin="round" />)}<path d="M0 1 V-8 M-2.6 1 L-6 -6 M2.6 1 L6 -6" stroke="#f0a92c" strokeWidth="2.2" strokeLinecap="round" /></g>
          {/* the promise: a star held in both hands */}
          <path className="st-s-glint" d={star(48, 86, 13, 0.34)} fill={GOLD} stroke={K} strokeWidth="2.1" strokeLinejoin="round" /><path d={star(48, 86, 5.6, 0.36)} fill="#fffdf0" />
          <ellipse cx="34.6" cy="90.4" rx="6.6" ry="5.4" transform="rotate(28 34.6 90.4)" fill="#fff6e4" stroke={K} strokeWidth="2.3" /><ellipse cx="61.4" cy="90.4" rx="6.6" ry="5.4" transform="rotate(-28 61.4 90.4)" fill="#fff6e4" stroke={K} strokeWidth="2.3" />
        </>
      ) : (
        <>
          <Record label="#a48bff" line="#ff9be6" />
          <g transform="translate(-6 5)">
            {stone}
            <clipPath id={`${u}k`}><circle cx={CX} cy={CY} r={R - 1.2} /></clipPath>
            <g clipPath={`url(#${u}k)`}><path d="M14 80 Q34 62 52 78 T88 70 V98 H14 Z" fill="#3a1f9c" /><path d="M14 86 Q34 70 52 84 T88 78" fill="none" stroke="#ff9be6" strokeWidth="2.8" /><circle cx="33" cy="84" r="1.6" fill="#fff" /><circle cx="60" cy="87" r="1.8" fill="#fff" /><circle cx="70" cy="80" r="1.3" fill="#fff" /></g>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke={K} strokeWidth="2.2" />{shine(0.95)}
            <Eyes c="#2a1466" y={51} gap={12} /><circle cx="31" cy="67" r="4" fill="#ff7ad8" opacity=".7" /><circle cx="69" cy="67" r="4" fill="#ff7ad8" opacity=".7" /><Smile c="#2a1466" y={67} w={5} />
            {/* a tiara of starlight */}
            <path d="M22 41 Q50 21 78 41" fill="none" stroke={K} strokeWidth="6.4" strokeLinecap="round" /><path d="M22 41 Q50 21 78 41" fill="none" stroke="#e8f4ff" strokeWidth="3" strokeLinecap="round" />
            <path d={star(50, 20, 17, 0.2)} fill="#fff" stroke={K} strokeWidth="2" strokeLinejoin="round" /><path d={star(50, 20, 8, 0.24)} fill="#9fd8ff" /><path d={star(29, 31, 8, 0.24)} fill="#ffd9f6" stroke={K} strokeWidth="1.6" strokeLinejoin="round" /><path d={star(71, 31, 8, 0.24)} fill="#ffd9f6" stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
          <path d="M-1 74 Q18 104 88 74" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" /><path d="M-1 74 Q18 104 88 74" fill="none" stroke="#ff9be6" strokeWidth="2.4" strokeLinecap="round" /><circle cx="88" cy="74" r="4.6" fill="#ffd45e" stroke={K} strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}
