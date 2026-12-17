import { at, range } from '@/components/titleScreen/LogicScenes';

// 퍼즐의 탑 key art, built like the title screens' (src/components/titleScreen): server SVG whose parts run the one-shot
// .ka-* classes of globals.css at their own delay, restarted by KeyArtStage. Five bands of floors rise from slate to
// crimson, each a ring of go stones; windows light up floor by floor, a little stone climbs, and the summit's beacon
// (a gold stone with a star) flares with rays. It reads at 64px (banner) and at full width (the hub's hero).

const BANDS = ['#9fb3c8', '#46d3b4', '#9b7bff', '#ffb547', '#ff4d5e'] as const;
/** Tiers bottom → top: centre y, half width, height. */
const TIERS = range(10).map((i) => ({ y: 262 - i * 21.5, w: 74 - i * 5.2, h: 18, band: BANDS[Math.floor(i / 2)] }));
const TOP = TIERS[TIERS.length - 1];
const BEACON = { x: 150, y: TOP.y - 34 };
/** Two decimals: server and browser trig differ in the last digits (a hydration mismatch). */
const r2d = (v: number) => Math.round(v * 100) / 100;

export default function TowerArt({ still = false, id = 'tw' }: { still?: boolean; id?: string }) {
  const g = (n: string) => `${id}-${n}`;
  const cls = (c: string) => (still ? undefined : c);
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={g('sky')} cx="50%" cy="22%" r="75%">
          <stop offset="0" stopColor="#3a2a6b" /><stop offset=".55" stopColor="#140f2a" /><stop offset="1" stopColor="#07060d" />
        </radialGradient>
        <radialGradient id={g('glow')} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff4c2" stopOpacity=".95" /><stop offset=".35" stopColor="#f5c451" stopOpacity=".45" /><stop offset="1" stopColor="#f5c451" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('beam')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0" /><stop offset=".6" stopColor="#ffe9a8" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <radialGradient id={g('gold')} cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#fffbe6" /><stop offset=".45" stopColor="#ffd35a" /><stop offset="1" stopColor="#a8670c" />
        </radialGradient>
        {BANDS.map((c, i) => (
          <linearGradient key={c} id={g(`b${i}`)} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0d0b16" /><stop offset=".22" stopColor={c} stopOpacity=".55" /><stop offset=".5" stopColor={c} stopOpacity=".95" /><stop offset=".78" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor="#0d0b16" />
          </linearGradient>
        ))}
      </defs>
      <rect x="0" y="0" width="300" height="300" rx="28" fill={`url(#${g('sky')})`} />
      {/* stars */}
      {range(16).map((i) => (
        <circle key={`s${i}`} className={cls('ka-fade')} style={at(0.1 + (i % 5) * 0.12)} cx={18 + ((i * 67) % 264)} cy={14 + ((i * 41) % 120)} r={i % 3 ? 1 : 1.6} fill="#fff" opacity={0.35 + (i % 4) * 0.15} />
      ))}
      {/* the beam from the summit */}
      <path className={cls('ka-fade')} style={at(2.4)} d={`M${BEACON.x - 22} 0 L${BEACON.x + 22} 0 L${BEACON.x + 8} ${BEACON.y} L${BEACON.x - 8} ${BEACON.y} Z`} fill={`url(#${g('beam')})`} />
      {/* ground glow */}
      <ellipse cx="150" cy="282" rx="120" ry="16" fill="#f5c451" opacity=".12" />
      {/* tiers: a stone ring per floor band */}
      {TIERS.map((t, i) => (
        <g key={i} className={cls('ka-pop')} style={at(0.15 + i * 0.13)}>
          <rect x={150 - t.w} y={t.y - t.h / 2} width={t.w * 2} height={t.h} rx={t.h / 2} fill={`url(#${g(`b${Math.floor(i / 2)}`)})`} />
          <rect x={150 - t.w} y={t.y - t.h / 2} width={t.w * 2} height={t.h} rx={t.h / 2} fill="none" stroke="#fff" strokeOpacity=".22" />
          <rect x={150 - t.w + 6} y={t.y - t.h / 2 + 2.5} width={t.w * 2 - 12} height={3} rx={1.5} fill="#fff" opacity=".28" />
          {/* windows */}
          {range(Math.max(1, Math.round(t.w / 18))).map((k, _a, arr) => {
            const n = arr.length, x = 150 + (k - (n - 1) / 2) * 15;
            return <circle key={k} className={cls('ka-fade')} style={at(1.4 + i * 0.09 + k * 0.03)} cx={x} cy={t.y + 1.5} r={2.6} fill="#fff6d6" opacity={0.9} />;
          })}
        </g>
      ))}
      {/* the climber: a little go stone hopping up the left side */}
      <g className={cls('ka-move')} style={{ ['--dx' as string]: '0px', ['--dy' as string]: '-150px', ['--dur' as string]: '1.9s', animationDelay: '0.9s' }}>
        <circle cx={150 - TIERS[0].w + 12} cy={TIERS[0].y - 16} r={8} fill="#17151f" stroke="#fff" strokeWidth={1.6} />
        <circle cx={150 - TIERS[0].w + 9.5} cy={TIERS[0].y - 17} r={1.4} fill="#fff" /><circle cx={150 - TIERS[0].w + 14.5} cy={TIERS[0].y - 17} r={1.4} fill="#fff" />
      </g>
      {/* spire + beacon */}
      <path className={cls('ka-pop')} style={at(1.5)} d={`M${BEACON.x - 9} ${TOP.y - 8} L${BEACON.x} ${BEACON.y + 12} L${BEACON.x + 9} ${TOP.y - 8} Z`} fill={`url(#${g('gold')})`} stroke="#fff3c4" strokeOpacity=".6" />
      <circle className={cls('ka-fade')} style={at(2.2)} cx={BEACON.x} cy={BEACON.y} r={46} fill={`url(#${g('glow')})`} />
      <g className={cls('ka-pop')} style={at(2.1)}>
        {range(12).map((i) => {
          const a = (i * Math.PI) / 6, r1 = 17, r2 = i % 2 ? 30 : 40;
          return <line key={i} x1={r2d(BEACON.x + Math.cos(a) * r1)} y1={r2d(BEACON.y + Math.sin(a) * r1)} x2={r2d(BEACON.x + Math.cos(a) * r2)} y2={r2d(BEACON.y + Math.sin(a) * r2)} stroke="#ffe9a8" strokeWidth={i % 2 ? 1.4 : 2.2} strokeLinecap="round" opacity=".85" />;
        })}
        <circle cx={BEACON.x} cy={BEACON.y} r={13} fill={`url(#${g('gold')})`} stroke="#fff" strokeWidth={1.8} />
        <path d={`M${BEACON.x} ${BEACON.y - 7} L${BEACON.x + 2} ${BEACON.y - 2} L${BEACON.x + 7} ${BEACON.y - 1.5} L${BEACON.x + 3} ${BEACON.y + 2} L${BEACON.x + 4.3} ${BEACON.y + 7} L${BEACON.x} ${BEACON.y + 4} L${BEACON.x - 4.3} ${BEACON.y + 7} L${BEACON.x - 3} ${BEACON.y + 2} L${BEACON.x - 7} ${BEACON.y - 1.5} L${BEACON.x - 2} ${BEACON.y - 2} Z`} fill="#fff" />
      </g>
    </svg>
  );
}
