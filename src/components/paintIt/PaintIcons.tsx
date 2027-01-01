// Paint it profile icons (pa-*), granted on the server (20280101014500_paint_it.sql). The site's stone family, same 100×100
// box as the crowns: a round glossy go stone with the game's trait growing out of it, so each reads by its outline alone at
// 22 px. Never a medal, ribbon or seal.
//   pa-clear  a challenge map painted: a violet sapphire stone with a great wet brush-tuft of nebula paint for a flame, the
//             same paint wrapped round its foot (kept for good)
//   pa-first  1st in a day's ranking when it closed: a black-opal stone holding a galaxy, in a gold bezel, seven gem-cut
//             spiral arms turning round it (kept for good)
export const PA_TIERS = ['clear', 'first'] as const;
export type PaTier = (typeof PA_TIERS)[number];
export const isPaTier = (s: string): s is PaTier => (PA_TIERS as readonly string[]).includes(s);
export const paNameKey = (tier: PaTier) => `pa_${tier}`;

const f = (n: number) => n.toFixed(1);
/** A four-point glint. */
const glint = (x: number, y: number, s: number) => `M${x} ${f(y - s)} Q${x} ${y} ${f(x + s)} ${y} Q${x} ${y} ${x} ${f(y + s)} Q${x} ${y} ${f(x - s)} ${y} Q${x} ${y} ${x} ${f(y - s)}z`;

export function PaIconStone({ id, name, size, tier }: { id: string; name?: string; size: number; tier: PaTier }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name} aria-hidden={name ? undefined : true}>
      {tier === 'first' ? <g transform="translate(4 4) scale(.92)"><First id={id} /></g> : <Clear id={id} />}
    </svg>
  );
}

// the tuft: a flame of paint leaning a little to the right, three licks
const TUFT = 'M50 -3 C55 7 66 11 67 24 C70 21 71.5 17 71 12.5 C79 21 79 34 72 43 H28 C20.5 35 20 24 27.5 15.5 C28 20 29.5 23.5 32.5 26 C34 13 47 10 50 -3z';

function Clear({ id }: { id: string }) {
  const CX = 50, CY = 62, R = 31;
  const u = (k: string) => `url(#pac${k}${id})`;
  return (
    <>
      <defs>
        <radialGradient id={`pacb${id}`} cx="36%" cy="26%" r="84%"><stop offset="0%" stopColor="#c9b6ff" /><stop offset="24%" stopColor="#7b57f0" /><stop offset="60%" stopColor="#3a1fa8" /><stop offset="100%" stopColor="#140a52" /></radialGradient>
        <linearGradient id={`pact${id}`} gradientUnits="userSpaceOnUse" x1="28" y1="42" x2="66" y2="0"><stop offset="0%" stopColor="#5fe6ff" /><stop offset="38%" stopColor="#c58bff" /><stop offset="68%" stopColor="#ff6fb4" /><stop offset="100%" stopColor="#ffd56a" /></linearGradient>
        <linearGradient id={`pacw${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#5fe6ff" /><stop offset="45%" stopColor="#c58bff" /><stop offset="75%" stopColor="#ff7cbc" /><stop offset="100%" stopColor="#ffcf6e" /></linearGradient>
        <linearGradient id={`pacg${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#ffe89a" /><stop offset="45%" stopColor="#ffc22e" /><stop offset="100%" stopColor="#c46f08" /></linearGradient>
        <radialGradient id={`paca${id}`}><stop offset="45%" stopColor="#c07bff" stopOpacity=".5" /><stop offset="100%" stopColor="#c07bff" stopOpacity="0" /></radialGradient>
        <clipPath id={`pacc${id}`}><circle cx={CX} cy={CY} r={R - 0.6} /></clipPath>
      </defs>
      <circle cx={CX} cy="52" r="52" fill={u('a')} />
      {/* the brush tuft, heavy with paint */}
      <path d={TUFT} fill="#1b0c4e" stroke="#1b0c4e" strokeWidth="5.4" strokeLinejoin="round" />
      <path d={TUFT} fill={u('t')} />
      <path d="M50 8 C53 18 60 21 60 32 M41 21 C37 27 37 33 39 38 M70 24 C72 30 70 35 67 39" stroke="#fff" strokeOpacity=".8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* the stone, and the gold band the brush is set in */}
      <path d="M29 33.5 Q50 24.5 71 33.5 L73 43 H27z" fill={u('g')} stroke="#1b0c4e" strokeWidth="2.6" strokeLinejoin="round" /><path d="M32 35.6 Q50 28.4 68 35.6" stroke="#fffbe0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r={R + 2.6} fill="#1b0c4e" /><circle cx={CX} cy={CY} r={R} fill={u('b')} />
      <g clipPath={u('c')}>
        {/* paint flowing round its foot, with its wet edge */}
        <path d="M17 70 C27 62 33 80 45 73 S62 66 70 74 S80 76 84 68 V100 H17z" fill="#1b0c4e" opacity=".45" />
        <path d="M17 73 C27 65 33 83 45 76 S62 69 70 77 S80 79 84 71 V100 H17z" fill={u('w')} />
        <path d="M21 75.5 C28 70 34 85 45 79 S61 72 69 80" stroke="#fff" strokeOpacity=".85" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <circle cx={CX} cy={CY} r={R - 2} fill="none" stroke="#e6dcff" strokeOpacity=".45" strokeWidth="1.1" />
      <path d="M26.5 55 C29 43.5 38 37.5 49 37 C41 41.5 33.5 46.5 30 57 C29 59.2 26 58 26.5 55z" fill="#fff" opacity=".88" />
      <g fill="#ffffff"><rect x="39.4" y="52" width="6.6" height="13" rx="3.3" /><rect x="54" y="52" width="6.6" height="13" rx="3.3" /></g>
      <g fill="#ffffff"><path d={glint(88, 30, 8)} /><path d={glint(12, 46, 6)} /></g>
    </>
  );
}

const GEMS: [string, string, string][] = [['#ffe27a', '#f59a12', '#8a4300'], ['#ff9ac6', '#ec2f83', '#7a0a45'], ['#dcb0ff', '#8d3df2', '#3f0f86'], ['#9fb8ff', '#3a5bf5', '#10237f'], ['#8ff3ff', '#12aee0', '#064a70'], ['#9ff5c8', '#12b47a', '#045039'], ['#ffc08f', '#f2622e', '#7c2205']];

function First({ id }: { id: string }) {
  const CX = 50, CY = 50, R = 24.5;
  const u = (k: string) => `url(#paf${k}${id})`;
  // one spiral arm: a curved blade from the bezel out to its tip, cut in a light and a dark half
  const arm = 'M43 27 C44 14 53 4 69 1.5 C64 9 63.5 17 65 30z', light = 'M43 27 C44 14 53 4 69 1.5 C58 9 54 18 54 28.5z';
  const spiral = (o: number) => Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = o + t * 3.5, d = 3 + t * 17; return <circle key={`${o}${i}`} cx={f(CX + Math.cos(a) * d)} cy={f(CY + 1 + Math.sin(a) * d * 0.72)} r={f(4.4 - t * 2.9)} fill={['#ffe9b0', '#ff9fd0', '#b79bff', '#7fe3ff'][Math.min(3, Math.floor(t * 4))]} />; });
  return (
    <>
      <defs>
        <radialGradient id={`pafb${id}`} cx="38%" cy="30%" r="80%"><stop offset="0%" stopColor="#4b3f9c" /><stop offset="40%" stopColor="#1b1457" /><stop offset="100%" stopColor="#060420" /></radialGradient>
        <linearGradient id={`pafr${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fffbd8" /><stop offset="30%" stopColor="#ffc93a" /><stop offset="55%" stopColor="#b45f06" /><stop offset="78%" stopColor="#ffd75e" /><stop offset="100%" stopColor="#8a4300" /></linearGradient>
        <radialGradient id={`pafh${id}`}><stop offset="40%" stopColor="#b98bff" stopOpacity=".65" /><stop offset="100%" stopColor="#ff7ad0" stopOpacity="0" /></radialGradient>
        <radialGradient id={`pafg${id}`}><stop offset="0%" stopColor="#fff" /><stop offset="35%" stopColor="#fff3cf" /><stop offset="100%" stopColor="#ffb7e6" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx={CX} cy={CY} r="58" fill={u('h')} />
      {GEMS.map(([l, m, d], i) => (
        <g key={i} transform={`rotate(${(i * 360) / 7} ${CX} ${CY})`} strokeLinejoin="round">
          <path d={arm} fill={m} stroke="#2a0f3e" strokeWidth="5.2" /><path d={arm} fill={m} stroke="#ffd75e" strokeWidth="2" />
          <path d={arm} fill={d} opacity=".55" /><path d={light} fill={l} /><path d="M46 25 C47 16 53 8.5 61 5.5" stroke="#fff" strokeOpacity=".95" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* the stone in its gold bezel */}
      <circle cx={CX} cy={CY} r={R + 5} fill="#3a1602" /><circle cx={CX} cy={CY} r={R + 3.7} fill={u('r')} /><circle cx={CX} cy={CY} r={R + 0.5} fill="#3a1602" />
      <circle cx={CX} cy={CY} r={R - 0.8} fill={u('b')} />
      {/* the galaxy inside it */}
      <g transform={`rotate(-24 ${CX} ${CY})`}>{spiral(0.4)}{spiral(3.54)}<circle cx={CX} cy={CY + 1} r="12" fill={u('g')} /></g>
      <path d="M31 44 C33.5 35 41 29.6 50.5 29.4 C43.5 32.6 37.4 37.4 34.2 45.4 C33.2 47.4 30.6 46.4 31 44z" fill="#fff" opacity=".7" />
      <path d={glint(50, 51, 13)} fill="#fff" opacity=".9" />
      <g fill="#ffffff"><path d={glint(90, 12, 6.5)} /><path d={glint(8, 84, 5.5)} /></g>
    </>
  );
}
