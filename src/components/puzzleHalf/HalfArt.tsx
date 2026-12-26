// 퍼즐하프 pictures outside the game (server-safe SVG): a heart cookie-cut in two for the title screen, the home tile and
// the entry cards. The numbers on them are measured from the drawn outline by the game's own geometry.
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import { pct, split, tenths, tidy, type Cut, type Rings } from '@/lib/half/geometry';

/** A heart, a donut and a star as rings of the 10000 stage. */
const curve = (f: (a: number) => [number, number], n: number, rev = false) => { const p = Array.from({ length: n }, (_, i) => f(((rev ? n - i : i) / n) * Math.PI * 2)); return p.flat().map(Math.round); };
export const HEART: Rings = [curve((a) => [5000 + 245 * 16 * Math.sin(a) ** 3, 4650 - 245 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))], 72)];
export const DONUT: Rings = [curve((a) => [5000 + 4000 * Math.cos(a), 5000 + 4000 * Math.sin(a)], 60), curve((a) => [5900 + 1350 * Math.cos(a), 4300 + 1350 * Math.sin(a)], 36, true)];
export const STAR: Rings = [Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 1900 : 4400, a = (i * Math.PI) / 5 - Math.PI / 2 + 0.16; return [Math.round(5000 + r * Math.cos(a)), Math.round(5200 + r * Math.sin(a))]; }).flat()];

export const pathOf = (rings: Rings) => rings.map((r) => { let d = ''; for (let i = 0; i < r.length; i += 2) d += `${i ? 'L' : 'M'}${r[i]} ${r[i + 1]}`; return `${d}Z`; }).join('');
type Look = { hi: string; mid: string; lo: string; rim: string };
export const LOOKS = { rose: { hi: '#ffc4d4', mid: '#ff5c86', lo: '#b01c4c', rim: '#5a0a26' }, amber: { hi: '#ffeeb0', mid: '#ffb92e', lo: '#c56f08', rim: '#5c2f02' }, teal: { hi: '#c2fff0', mid: '#2ecfb2', lo: '#0c7a70', rim: '#04363a' }, coral: { hi: '#ffd2c8', mid: '#ff6b57', lo: '#b02d20', rim: '#4f0f0a' }, blue: { hi: '#cfe2ff', mid: '#3f8cff', lo: '#1546a8', rim: '#081f52' } } satisfies Record<string, Look>;
const far = ([ax, ay, bx, by]: Cut) => { const l = Math.hypot(bx - ax, by - ay), ux = ((bx - ax) / l) * 20000, uy = ((by - ay) / l) * 20000; return { ux, uy, nx: -(by - ay) / l, ny: (bx - ax) / l }; };
const eyes = (x: number, y: number, r: number, glad = false) => glad
  ? <g fill="none" stroke="#1d1620" strokeWidth={r * 0.3} strokeLinecap="round"><path d={`M${x - r * 1.3} ${y} q${r * 0.4} ${-r * 0.55} ${r * 0.8} 0 M${x + r * 0.5} ${y} q${r * 0.4} ${-r * 0.55} ${r * 0.8} 0`} /></g>
  : <g fill="#1d1620"><rect x={x - r * 1.05} y={y - r * 0.6} width={r * 0.58} height={r * 1.2} rx={r * 0.29} /><rect x={x + r * 0.47} y={y - r * 0.6} width={r * 0.58} height={r * 1.2} rx={r * 0.29} /></g>;

/** Everything on one side of a cut, as a path to clip with. */
export function sideClip(cut: Cut, left: boolean): string {
  const { ux, uy, nx, ny } = far(cut), w = left ? 20000 : -20000, [ax, ay] = cut;
  return `M${[[ax - ux, ay - uy], [ax + ux, ay + uy], [ax + ux + nx * w, ay + uy + ny * w], [ax - ux + nx * w, ay - uy + ny * w]].map((p) => p.map(Math.round).join(' ')).join('L')}Z`;
}
/** A glossy slab; `side` keeps one half of a cut. */
function Slab({ rings, look, gid, cut, left, className, style, children }: { rings: Rings; look: Look; gid: string; cut?: Cut; left?: boolean; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const d = pathOf(rings);
  const clip = cut ? sideClip(cut, !!left) : null;
  return (
    <g className={className} style={style}>
      <defs>
        <radialGradient id={`${gid}g`} cx="34%" cy="26%" r="82%"><stop offset="0%" stopColor={look.hi} /><stop offset="42%" stopColor={look.mid} /><stop offset="100%" stopColor={look.lo} /></radialGradient>
        {clip && <clipPath id={`${gid}c`}><path d={clip} /></clipPath>}
      </defs>
      <g clipPath={clip ? `url(#${gid}c)` : undefined} transform="translate(0 300)"><path d={d} fill={look.rim} fillRule="evenodd" /></g>
      <g clipPath={clip ? `url(#${gid}c)` : undefined}>
        <path d={d} fill={`url(#${gid}g)`} fillRule="evenodd" stroke={look.rim} strokeWidth="110" strokeLinejoin="round" />
      </g>
      {children}
    </g>
  );
}
const Num = ({ x, y, v, size = 1150, color = '#fff' }: { x: number; y: number; v: number; size?: number; color?: string }) => <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fill={color} stroke="#140c1d" strokeWidth={size * 0.24} strokeLinejoin="round" paintOrder="stroke" style={{ fontVariantNumeric: 'tabular-nums' }}>{pct(v)}<tspan fontSize={size * 0.5}>%</tspan></text>;

export const HEART_CUT = tidy([3300, -600, 6500, 10800]), [HL, HR] = tenths(split(HEART, HEART_CUT).share);
/** Title-screen key art: the line crosses the heart, it falls in two, and the numbers come up. */
export function HalfKeyArt() {
  const { nx, ny } = far(HEART_CUT), go = (s: number) => ({ '--hx': `${Math.round(nx * 620 * s)}px`, '--hy': `${Math.round(ny * 620 * s)}px`, '--hr': `${-3 * s}deg` }) as CSSProperties;
  return (
    <div className="relative mx-auto aspect-square h-full max-w-full" aria-hidden>
      <span className="absolute inset-[2%] rounded-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,107,87,.4),transparent_55%),radial-gradient(circle_at_70%_50%,rgba(63,140,255,.42),transparent_55%)]" />
      <svg viewBox="-900 -900 11800 11800" className="absolute inset-0 h-full w-full overflow-visible">
        <g className="hf-ka-whole"><Slab rings={HEART} look={LOOKS.rose} gid="hfkw">{eyes(5000, 4700, 520)}</Slab></g>
        <Slab rings={HEART} look={LOOKS.coral} gid="hfkl" cut={HEART_CUT} left className="hf-ka-half" style={go(1)}>{eyes(2900, 3300, 380, true)}<g className="hf-ka-num"><Num x={3050} y={5350} v={HL} /></g></Slab>
        <Slab rings={HEART} look={LOOKS.blue} gid="hfkr" cut={HEART_CUT} left={false} className="hf-ka-half" style={go(-1)}>{eyes(6900, 3300, 380, true)}<g className="hf-ka-num"><Num x={6700} y={5350} v={HR} /></g></Slab>
        <path className="hf-ka-blade" pathLength="1" d={`M${HEART_CUT[0]} ${HEART_CUT[1]} L${HEART_CUT[2]} ${HEART_CUT[3]}`} stroke="#fff" strokeWidth="170" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** The home banner's picture: the same cut as the title screen, over and over (whole → the blade → two halves and their numbers → whole). */
export function HalfHeroArt({ className = '' }: { className?: string }) {
  const { nx, ny } = far(HEART_CUT), go = (s: number) => ({ '--hx': `${Math.round(nx * 560 * s)}px`, '--hy': `${Math.round(ny * 560 * s)}px`, '--hr': `${-3 * s}deg` }) as CSSProperties;
  const line = `M${HEART_CUT[0]} ${HEART_CUT[1]} L${HEART_CUT[2]} ${HEART_CUT[3]}`;
  return (
    <span className={`pointer-events-none block ${className}`} aria-hidden>
      <span className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,107,87,.45),transparent_58%),radial-gradient(circle_at_70%_50%,rgba(63,140,255,.5),transparent_58%)]" />
      <svg viewBox="-900 -900 11800 11800" className="absolute inset-0 h-full w-full overflow-visible">
        <g className="hf-float" opacity=".7"><g transform="translate(-500 8500) scale(.2) rotate(-14 5000 5000)"><Slab rings={STAR} look={LOOKS.amber} gid="hfhs" /></g></g>
        <g className="hf-float" style={{ animationDelay: '-2.4s' }} opacity=".7"><g transform="translate(7700 -1000) scale(.22)"><Slab rings={DONUT} look={LOOKS.teal} gid="hfhd" /></g></g>
        <g className="hf-hero-whole"><Slab rings={HEART} look={LOOKS.rose} gid="hfhw">{eyes(5000, 4700, 520)}</Slab></g>
        <Slab rings={HEART} look={LOOKS.coral} gid="hfhl" cut={HEART_CUT} left className="hf-hero-half" style={go(1)}>{eyes(2900, 3300, 380, true)}<g className="hf-hero-num"><Num x={3050} y={5350} v={HL} /></g></Slab>
        <Slab rings={HEART} look={LOOKS.blue} gid="hfhr" cut={HEART_CUT} left={false} className="hf-hero-half" style={go(-1)}>{eyes(6900, 3300, 380, true)}<g className="hf-hero-num"><Num x={6700} y={5350} v={HR} /></g></Slab>
        <path className="hf-hero-blade" pathLength="1" d={line} stroke="#fff" strokeOpacity=".35" strokeWidth="520" strokeLinecap="round" />
        <path className="hf-hero-blade" pathLength="1" d={line} stroke="#fff" strokeWidth="170" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** Any of the three shapes as a card's picture: whole, with a line on it, or cut. */
export function HalfPicture({ rings, look, gid, cut, state, className }: { rings: Rings; look: keyof typeof LOOKS; gid: string; cut?: Cut; state: 'whole' | 'line' | 'cut'; className?: string }) {
  const c = cut && tidy(cut), n = c && far(c), t = c && tenths(split(rings, c).share);
  return (
    <svg viewBox="-300 -300 10600 10800" className={className} aria-hidden>
      {state !== 'cut' || !c || !n || !t ? <Slab rings={rings} look={LOOKS[look]} gid={gid} /> : <>
        <g transform={`translate(${Math.round(n.nx * 330)} ${Math.round(n.ny * 330)})`}><Slab rings={rings} look={LOOKS.coral} gid={`${gid}l`} cut={c} left /></g>
        <g transform={`translate(${Math.round(-n.nx * 330)} ${Math.round(-n.ny * 330)})`}><Slab rings={rings} look={LOOKS.blue} gid={`${gid}r`} cut={c} left={false} /></g>
        <Num x={5000 + n.nx * 2300} y={5400 + n.ny * 2300} v={t[0]} size={1350} /><Num x={5000 - n.nx * 2300} y={5400 - n.ny * 2300} v={t[1]} size={1350} />
      </>}
      {state === 'line' && c && <><path d={`M${c[0]} ${c[1]} L${c[2]} ${c[3]}`} stroke="#140c1d" strokeOpacity=".6" strokeWidth="300" strokeLinecap="round" /><path d={`M${c[0]} ${c[1]} L${c[2]} ${c[3]}`} stroke="#fff" strokeWidth="140" strokeLinecap="round" />{[[c[0], c[1]], [c[2], c[3]]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="430" fill="#fff" stroke="#3b2a52" strokeWidth="130" />)}</>}
    </svg>
  );
}
export const STAR_CUT: Cut = [700, 3300, 9300, 7300], DONUT_CUT: Cut = [4300, 300, 5600, 9700];

/** The home card's picture. */
export function HalfPreview() {
  return (
    <div className="flex w-full items-center justify-center rounded-xl bg-[linear-gradient(115deg,#ff6b57_0%,#ff6b57_49.6%,#fff_49.7%,#fff_50.3%,#3f8cff_50.4%,#3f8cff_100%)] p-2 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-4 sm:shadow-2xl">
      <HalfPicture rings={STAR} look="amber" gid="hfprev" cut={STAR_CUT} state="line" className="block h-auto w-[84%]" />
    </div>
  );
}

const STEPS = {
  ko: [
    ['한 번에 싹둑', '도형 위를 쓱 그으면 그 선대로 곧게 잘려요. 도형 하나에 기회는 딱 한 번이에요.'],
    ['선을 놓고 잘라도 돼요', '「선 놓기」로 바꾸면 선을 옮기고 돌려 자리를 잡은 뒤 「자르기」를 눌러요.'],
    ['50 : 50에 가까울수록', '자르고 나면 양쪽 넓이가 나와요. 열 번의 평균이 반반에 가까울수록 순위가 높아요.'],
  ],
  en: [
    ['One clean cut', 'Swipe across the shape and it is cut straight along your line. One try for each shape.'],
    ['Or place a line first', 'Switch to Place a line, move and turn it into position, then press Cut.'],
    ['Closer to 50 : 50 wins', 'Both areas show after the cut. The closer your ten cuts are to half and half, the higher you rank.'],
  ],
} as const;
/** The entry screen's tutorial cards (server component). */
export function HalfTutorialSteps({ locale }: { locale: string }) {
  const pic = (node: ReactNode) => <div className="w-[170px] rounded-[22px] bg-[radial-gradient(circle_at_20%_50%,rgba(255,107,87,.35),transparent_60%),radial-gradient(circle_at_80%_50%,rgba(63,140,255,.35),transparent_60%),#1a1024] p-3">{node}</div>;
  const visuals = [
    pic(<HalfPicture rings={HEART} look="rose" gid="hft1" cut={HEART_CUT} state="cut" className="block h-auto w-full" />),
    pic(<HalfPicture rings={STAR} look="amber" gid="hft2" cut={STAR_CUT} state="line" className="block h-auto w-full" />),
    pic(<HalfPicture rings={DONUT} look="teal" gid="hft3" cut={DONUT_CUT} state="cut" className="block h-auto w-full" />),
  ];
  return <InlineSteps steps={STEPS[locale === 'en' ? 'en' : 'ko'].map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
