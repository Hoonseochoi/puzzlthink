import { at, range } from '@/components/titleScreen/LogicScenes';

// 퍼즐의 탑 key art, built like the title screens' (src/components/titleScreen): a server SVG whose parts run the
// one-shot .ka-* classes of globals.css at their own delay, restarted by KeyArtStage. The theme is a galaxy night: a deep
// navy sky with a violet nebula and the Milky Way, a crescent moon, stars that twinkle and now and then a shooting star.
// The tower rises out of a sea of cloud into that sky: ten tiers in the five band colours, its windows lighting up floor
// by floor, a little stone climbing, and a star on the spire that flares with rays, close to the moon. It reads at 64px
// (the banner) and at full width (the hub's hero). The looping twinkle and shooting star are in the SVG's own <style>,
// off when `still` and under reduced motion.

const BANDS = ['#9fb3c8', '#46d3b4', '#9b7bff', '#ffb547', '#ff4d5e'] as const;
/** Tiers bottom → top: centre y, half width, height. */
const TIERS = range(10).map((i) => ({ y: 258 - i * 21, w: 70 - i * 5, h: 17, band: BANDS[Math.floor(i / 2)] }));
const TOP = TIERS[TIERS.length - 1];
const BEACON = { x: 150, y: TOP.y - 34 };
const MOON = { x: 234, y: 58, r: 20 };
/** Two decimals: server and browser trig differ in the last digits (a hydration mismatch). */
const r2d = (v: number) => Math.round(v * 100) / 100;
/** A four-point sparkle. */
const sparkle = (x: number, y: number, s: number) => {
  const k = r2d(s * 0.22);
  return `M${x} ${r2d(y - s)}L${r2d(x + k)} ${r2d(y - k)}L${r2d(x + s)} ${y}L${r2d(x + k)} ${r2d(y + k)}L${x} ${r2d(y + s)}L${r2d(x - k)} ${r2d(y + k)}L${r2d(x - s)} ${y}L${r2d(x - k)} ${r2d(y - k)}Z`;
};
/** Small stars, scattered by a fixed rule (identical on server and browser). */
const DUST = range(46).map((i) => ({ x: 8 + ((i * 97) % 284), y: 8 + ((i * 53 + (i % 7) * 11) % 190), r: [0.6, 0.9, 0.7, 1.2, 0.8][i % 5], o: 0.3 + ((i * 7) % 6) * 0.1 }));
/** Bright sparkles that twinkle: x, y, size, colour (gold or silver), delay. */
const GLINTS: [number, number, number, string, number][] = [
  [42, 40, 5, '#ffe9a8', 0], [92, 22, 3.6, '#dfe8ff', 1.1], [188, 30, 3.2, '#dfe8ff', 2.3], [268, 118, 4.4, '#ffe9a8', 0.6],
  [30, 132, 3.4, '#dfe8ff', 1.8], [262, 182, 3, '#dfe8ff', 2.9], [70, 92, 2.6, '#ffe9a8', 3.4], [212, 104, 2.8, '#dfe8ff', 0.3],
];

export default function TowerArt({ still = false, id = 'tw' }: { still?: boolean; id?: string }) {
  const g = (n: string) => `${id}-${n}`;
  const cls = (c: string) => (still ? undefined : c);
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={g('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04061a" /><stop offset=".45" stopColor="#0e1546" /><stop offset=".8" stopColor="#25175a" /><stop offset="1" stopColor="#120c2e" />
        </linearGradient>
        <radialGradient id={g('neb1')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#8a5cff" stopOpacity=".55" /><stop offset=".5" stopColor="#5b3bd6" stopOpacity=".22" /><stop offset="1" stopColor="#5b3bd6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('neb2')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#3f8cff" stopOpacity=".4" /><stop offset="1" stopColor="#3f8cff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('neb3')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ff6fc2" stopOpacity=".28" /><stop offset="1" stopColor="#ff6fc2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('milky')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#dfe4ff" stopOpacity=".26" /><stop offset=".55" stopColor="#a99cff" stopOpacity=".1" /><stop offset="1" stopColor="#a99cff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('moonGlow')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6d8" stopOpacity=".5" /><stop offset=".45" stopColor="#ffe9a8" stopOpacity=".14" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('moon')} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fffdf2" /><stop offset=".6" stopColor="#ffeeb8" /><stop offset="1" stopColor="#d9b66a" />
        </radialGradient>
        <mask id={g('crescent')}>
          <rect x="0" y="0" width="300" height="300" fill="#fff" />
          <circle cx={MOON.x - 9} cy={MOON.y - 6} r={MOON.r - 1} fill="#000" />
        </mask>
        <radialGradient id={g('glow')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff8dc" stopOpacity=".95" /><stop offset=".35" stopColor="#f5c451" stopOpacity=".45" /><stop offset="1" stopColor="#f5c451" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('aura')} cx="50%" cy="60%" r="50%">
          <stop offset="0" stopColor="#8f7cff" stopOpacity=".35" /><stop offset="1" stopColor="#8f7cff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('beam')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0" /><stop offset=".6" stopColor="#ffe9a8" stopOpacity=".24" /><stop offset="1" stopColor="#fff" stopOpacity=".04" />
        </linearGradient>
        <linearGradient id={g('shoot')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".95" />
        </linearGradient>
        <radialGradient id={g('gold')} cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#fffbe6" /><stop offset=".45" stopColor="#ffd35a" /><stop offset="1" stopColor="#a8670c" />
        </radialGradient>
        <clipPath id={g('frame')}><rect x="0" y="0" width="300" height="300" rx="28" /></clipPath>
        <linearGradient id={g('cloud')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9c2ff" stopOpacity=".26" /><stop offset="1" stopColor="#6d5fc9" stopOpacity=".08" />
        </linearGradient>
        {BANDS.map((c, i) => (
          <linearGradient key={c} id={g(`b${i}`)} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0a0b22" /><stop offset=".22" stopColor={c} stopOpacity=".5" /><stop offset=".5" stopColor={c} stopOpacity=".95" /><stop offset=".78" stopColor={c} stopOpacity=".5" /><stop offset="1" stopColor="#0a0b22" />
          </linearGradient>
        ))}
      </defs>
      {!still && (
        <style>{`
          .${g('tw')}{transform-box:fill-box;transform-origin:center;animation:${g('tw')} 3.6s ease-in-out infinite}
          @keyframes ${g('tw')}{0%,100%{opacity:.35;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}
          .${g('sh')}{animation:${g('sh')} 7s ease-in 2.6s infinite;opacity:0}
          @keyframes ${g('sh')}{0%{opacity:0;transform:translate(0,0)}3%{opacity:1}14%{opacity:0;transform:translate(-120px,62px)}100%{opacity:0;transform:translate(-120px,62px)}}
          @media (prefers-reduced-motion: reduce){.${g('tw')},.${g('sh')}{animation:none}.${g('sh')}{opacity:0}}
        `}</style>
      )}
      {/* the night sky, a nebula and the Milky Way */}
      <rect x="0" y="0" width="300" height="300" rx="28" fill={`url(#${g('sky')})`} />
      <g clipPath={`url(#${g('frame')})`}>
      <ellipse cx="78" cy="96" rx="120" ry="92" fill={`url(#${g('neb1')})`} />
      <ellipse cx="246" cy="168" rx="96" ry="80" fill={`url(#${g('neb2')})`} />
      <ellipse cx="196" cy="54" rx="80" ry="54" fill={`url(#${g('neb3')})`} />
      <ellipse cx="150" cy="104" rx="210" ry="30" transform="rotate(-24 150 104)" fill={`url(#${g('milky')})`} />
      </g>
      {DUST.map((s, i) => <circle key={`d${i}`} className={cls('ka-fade')} style={at(0.05 + (i % 6) * 0.08)} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={r2d(s.o)} />)}
      {GLINTS.map(([x, y, s, c, d], i) => (
        <path key={`gl${i}`} className={still ? undefined : g('tw')} style={still ? undefined : { animationDelay: `${d}s` }} d={sparkle(x, y, s)} fill={c} />
      ))}
      {/* the moon, a crescent with a soft halo, near the summit */}
      <circle cx={MOON.x} cy={MOON.y} r={MOON.r * 2.4} fill={`url(#${g('moonGlow')})`} />
      <g className={cls('ka-fade')} style={at(0.3)} mask={`url(#${g('crescent')})`}>
        <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill={`url(#${g('moon')})`} />
        <circle cx={MOON.x + 8} cy={MOON.y + 6} r={2.6} fill="#d9b66a" opacity=".35" />
        <circle cx={MOON.x + 12} cy={MOON.y - 4} r={1.6} fill="#d9b66a" opacity=".3" />
      </g>
      {/* a shooting star now and then */}
      {!still && (
        <g className={g('sh')}>
          <line x1="250" y1="18" x2="292" y2="-4" stroke={`url(#${g('shoot')})`} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="250" cy="18" r="1.8" fill="#fff" />
        </g>
      )}
      {/* the beam from the summit and a violet aura round the tower */}
      <path className={cls('ka-fade')} style={at(2.4)} d={`M${BEACON.x - 20} 0 L${BEACON.x + 20} 0 L${BEACON.x + 7} ${BEACON.y} L${BEACON.x - 7} ${BEACON.y} Z`} fill={`url(#${g('beam')})`} />
      <ellipse cx="150" cy="170" rx="110" ry="128" fill={`url(#${g('aura')})`} clipPath={`url(#${g('frame')})`} />
      {/* tiers: a ring per floor band */}
      {TIERS.map((t, i) => (
        <g key={i} className={cls('ka-pop')} style={at(0.15 + i * 0.13)}>
          <rect x={150 - t.w} y={t.y - t.h / 2} width={t.w * 2} height={t.h} rx={t.h / 2} fill={`url(#${g(`b${Math.floor(i / 2)}`)})`} />
          <rect x={150 - t.w} y={t.y - t.h / 2} width={t.w * 2} height={t.h} rx={t.h / 2} fill="none" stroke="#e6e9ff" strokeOpacity=".3" />
          <rect x={150 - t.w + 6} y={t.y - t.h / 2 + 2.5} width={t.w * 2 - 12} height={2.6} rx={1.3} fill="#fff" opacity=".3" />
          {/* windows */}
          {range(Math.max(1, Math.round(t.w / 18))).map((k, _a, arr) => {
            const n = arr.length, x = 150 + (k - (n - 1) / 2) * 15;
            return <circle key={k} className={cls('ka-fade')} style={at(1.4 + i * 0.09 + k * 0.03)} cx={x} cy={t.y + 1.5} r={2.5} fill={i >= 6 ? '#fff3c4' : '#e8ecff'} opacity={0.92} />;
          })}
        </g>
      ))}
      {/* the sea of cloud the tower rises out of */}
      <g opacity=".95" clipPath={`url(#${g('frame')})`}>
        <ellipse cx="52" cy="284" rx="86" ry="22" fill={`url(#${g('cloud')})`} />
        <ellipse cx="250" cy="286" rx="92" ry="22" fill={`url(#${g('cloud')})`} />
        <ellipse cx="150" cy="292" rx="140" ry="18" fill={`url(#${g('cloud')})`} />
      </g>
      {/* the climber: a little go stone hopping up the left side */}
      <g className={cls('ka-move')} style={{ ['--dx' as string]: '0px', ['--dy' as string]: '-150px', ['--dur' as string]: '1.9s', animationDelay: '0.9s' }}>
        <circle cx={150 - TIERS[0].w + 12} cy={TIERS[0].y - 16} r={8} fill="#141633" stroke="#fff" strokeWidth={1.6} />
        <circle cx={150 - TIERS[0].w + 9.5} cy={TIERS[0].y - 17} r={1.4} fill="#fff" /><circle cx={150 - TIERS[0].w + 14.5} cy={TIERS[0].y - 17} r={1.4} fill="#fff" />
      </g>
      {/* spire + the summit star */}
      <path className={cls('ka-pop')} style={at(1.5)} d={`M${BEACON.x - 9} ${TOP.y - 8} L${BEACON.x} ${BEACON.y + 12} L${BEACON.x + 9} ${TOP.y - 8} Z`} fill={`url(#${g('gold')})`} stroke="#fff3c4" strokeOpacity=".6" />
      <circle className={cls('ka-fade')} style={at(2.2)} cx={BEACON.x} cy={BEACON.y} r={44} fill={`url(#${g('glow')})`} />
      <g className={cls('ka-pop')} style={at(2.1)}>
        {range(12).map((i) => {
          const a = (i * Math.PI) / 6, r1 = 16, r2 = i % 2 ? 28 : 38;
          return <line key={i} x1={r2d(BEACON.x + Math.cos(a) * r1)} y1={r2d(BEACON.y + Math.sin(a) * r1)} x2={r2d(BEACON.x + Math.cos(a) * r2)} y2={r2d(BEACON.y + Math.sin(a) * r2)} stroke="#ffe9a8" strokeWidth={i % 2 ? 1.3 : 2} strokeLinecap="round" opacity=".8" />;
        })}
        <path d={sparkle(BEACON.x, BEACON.y, 17)} fill={`url(#${g('gold')})`} stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={BEACON.x} cy={BEACON.y} r={3.4} fill="#fff" />
      </g>
    </svg>
  );
}
