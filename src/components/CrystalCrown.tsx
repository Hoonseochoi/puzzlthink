/**
 * c-blockglass: 블록쌓기 유리 블록 mode's #1, a step above the other #1 crowns ('crystal' rarity, match/rarity.ts).
 * The same family as CrownIcons (a stone in a bezel, a crown on top, a "1" plaque) cut from crystal instead of metal:
 * a faceted ice stone holding a glass block character, a crown of crystal shards, a prism bezel splitting light into
 * a spectrum behind it. Drawn in the same 100×100 box; gradient ids are suffixed with the instance `id`.
 */
import BlockTower from './logic/BlockTower';

const CX = 50, CY = 57, R = 36, RI = 38;
const LINE = '#123a5c';
const f1 = (n: number) => Math.round(n * 10) / 10;
const pol = (deg: number, r: number, cx = CX, cy = CY) => { const a = (deg * Math.PI) / 180; return [f1(cx + r * Math.cos(a)), f1(cy + r * Math.sin(a))] as const; };
const spark = (x: number, y: number, s: number) => `M${x} ${y - s}L${f1(x + s * 0.28)} ${f1(y - s * 0.28)}L${x + s} ${y}L${f1(x + s * 0.28)} ${f1(y + s * 0.28)}L${x} ${y + s}L${f1(x - s * 0.28)} ${f1(y + s * 0.28)}L${x - s} ${y}L${f1(x - s * 0.28)} ${f1(y - s * 0.28)}Z`;
const SPECTRUM = ['#ff9aa8', '#ffc98a', '#fff0a0', '#a8f7c4', '#9af5ff', '#a8d2ff', '#d9bcff'];

/** One crystal shard standing on the bezel at `deg`: two facets (lit and shaded) meeting on a centre ridge. */
function shard(deg: number, h: number, w: number) {
  const a = (deg * Math.PI) / 180, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx; // outward, along the rim
  const bx = CX + (RI - 2) * nx, by = CY + (RI - 2) * ny;
  const L = [f1(bx - tx * w), f1(by - ty * w)], Rr = [f1(bx + tx * w), f1(by + ty * w)];
  const M = [f1(bx + nx * h * 0.55 - tx * w * 0.9), f1(by + ny * h * 0.55 - ty * w * 0.9)], N = [f1(bx + nx * h * 0.55 + tx * w * 0.9), f1(by + ny * h * 0.55 + ty * w * 0.9)];
  const tip = [f1(bx + nx * h), f1(by + ny * h)], mid = [f1(bx + nx * h * 0.2), f1(by + ny * h * 0.2)];
  return { lit: `M${L}L${M}L${tip}L${mid}Z`, dark: `M${Rr}L${N}L${tip}L${mid}Z`, edge: `M${L}L${M}L${tip}L${N}L${Rr}`, ridge: `M${mid}L${tip}` };
}
const SHARDS = [shard(-128, 13, 4.2), shard(-109, 17, 4.6), shard(-90, 23, 5.4), shard(-71, 17, 4.6), shard(-52, 13, 4.2)];
/** Loose shards behind the stone, pointing out. */
const BACK = [shard(-158, 15, 3.4), shard(-22, 15, 3.4), shard(150, 11, 3), shard(30, 11, 3)];

export default function CrystalCrown({ id, name, size }: { id: string; name: string; size: number }) {
  const ice = `url(#xm-${id})`;
  // Facets: rays from a point above centre to the rim, every other one lit.
  const facets = Array.from({ length: 10 }, (_, i) => {
    const [x1, y1] = pol(i * 36 - 90, R + 2), [x2, y2] = pol((i + 1) * 36 - 90, R + 2);
    return <path key={i} d={`M50 ${CY - 6}L${x1} ${y1}L${x2} ${y2}Z`} fill="#ffffff" fillOpacity={i % 2 ? 0.05 : 0.16} />;
  });
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`xh-${id}`} cx="50%" cy="52%" r="50%">
          <stop offset="35%" stopColor="#9fe9ff" stopOpacity=".7" /><stop offset="70%" stopColor="#c9a2ff" stopOpacity=".25" /><stop offset="100%" stopColor="#c9a2ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`xb-${id}`} cx="38%" cy="26%" r="82%">
          <stop offset="0%" stopColor="#f6feff" /><stop offset="38%" stopColor="#9fe6ff" /><stop offset="72%" stopColor="#2b7fb8" /><stop offset="100%" stopColor="#0a2442" />
        </radialGradient>
        <linearGradient id={`xm-${id}`} gradientUnits="userSpaceOnUse" x1="18" y1="4" x2="82" y2="100">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".22" stopColor="#bdf1ff" /><stop offset=".42" stopColor="#ffd6f2" />
          <stop offset=".6" stopColor="#9ad8ff" /><stop offset=".8" stopColor="#d9c6ff" /><stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`xs-${id}`} x1="0" y1="0" x2="1" y2="0">
          {SPECTRUM.map((c, i) => <stop key={c} offset={`${(i / (SPECTRUM.length - 1)) * 100}%`} stopColor={c} />)}
        </linearGradient>
        <radialGradient id={`xv-${id}`} cx="42%" cy="34%" r="66%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".25" /><stop offset="55%" stopColor="#ffffff" stopOpacity="0" /><stop offset="88%" stopColor="#001a33" stopOpacity=".18" /><stop offset="100%" stopColor="#001a33" stopOpacity=".5" />
        </radialGradient>
        <clipPath id={`xc-${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
        <radialGradient id={`xf-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="#ffffff" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <mask id={`xr-${id}`}><circle cx="50" cy="54" r="54" fill={`url(#xf-${id})`} /></mask>
      </defs>

      {/* halo and the light the prism splits: spectrum rays all around */}
      <circle cx="50" cy="52" r="52" fill={`url(#xh-${id})`} />
      <g opacity=".7" mask={`url(#xr-${id})`}>
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i * Math.PI) / 7 + 0.12, w = 0.07;
          return <path key={i} d={`M50 54L${f1(50 + 54 * Math.cos(a - w))} ${f1(54 + 54 * Math.sin(a - w))}L${f1(50 + 54 * Math.cos(a + w))} ${f1(54 + 54 * Math.sin(a + w))}Z`} fill={SPECTRUM[i % SPECTRUM.length]} />;
        })}
      </g>
      {BACK.map((s, i) => <g key={i} opacity=".9"><path d={s.lit} fill="#effcff" /><path d={s.dark} fill="#86cff5" /><path d={s.edge} fill="none" stroke={LINE} strokeWidth=".9" strokeLinejoin="round" /></g>)}
      <circle cx={CX} cy={CY + 3} r={RI + 3} fill="rgba(0,20,40,.3)" />

      {/* the stone: faceted ice, a spectrum band through it, a glass block character inside */}
      <circle cx={CX} cy={CY} r={R} fill={`url(#xb-${id})`} />
      <g clipPath={`url(#xc-${id})`}>
        {facets}
        <rect x="-10" y={CY + 4} width="120" height="9" fill={`url(#xs-${id})`} opacity=".42" transform={`rotate(-28 50 ${CY})`} />
        <BlockTower idPrefix={`xg${id}`} s={10.5} cx={50} cy={74} mood="happy" cubes={[{ x: -1, y: 0, z: 0, v: 9 }, { x: 0, y: -1, z: 0, v: 6 }, { x: 0, y: 0, z: 0, v: 9 }, { x: -0.5, y: -0.5, z: 1, v: 5 }]} />
      </g>
      <circle cx={CX} cy={CY} r={R} fill={`url(#xv-${id})`} />
      <ellipse cx="36" cy={CY - 22} rx="12" ry="4.6" fill="#ffffff" opacity=".6" transform={`rotate(-30 36 ${CY - 22})`} />
      <g fill="rgba(0,30,60,.45)"><rect x="37.6" y={CY - 13.5} width="9.4" height="16" rx="4.7" /><rect x="53" y={CY - 13.5} width="9.4" height="16" rx="4.7" /></g>
      <g fill="#ffffff"><rect x="38.8" y={CY - 13} width="7" height="13.5" rx="3.5" /><rect x="54.2" y={CY - 13} width="7" height="13.5" rx="3.5" /></g>
      <g fill="#7cf3ff"><circle cx="43.6" cy={CY - 9.6} r="1.5" /><circle cx="59" cy={CY - 9.6} r="1.5" /></g>

      {/* the setting: a prism bezel and a crown of crystal shards */}
      <circle cx={CX} cy={CY} r={RI} fill="none" stroke={ice} strokeWidth="5" />
      <circle cx={CX} cy={CY} r={RI + 2.5} fill="none" stroke={LINE} strokeWidth="1" />
      <circle cx={CX} cy={CY} r={RI - 2.5} fill="none" stroke={LINE} strokeOpacity=".6" strokeWidth=".8" />
      {Array.from({ length: 12 }, (_, i) => { const [x, y] = pol(i * 30 + 15, RI); return <circle key={i} cx={x} cy={y} r="1.1" fill="#ffffff" opacity=".9" />; })}
      {SHARDS.map((s, i) => (
        <g key={i}>
          <path d={s.lit} fill="#f4fdff" /><path d={s.dark} fill={i === 2 ? '#a98bff' : '#7fcdf5'} />
          <path d={s.ridge} stroke="#ffffff" strokeWidth=".9" strokeOpacity=".9" />
          <path d={s.edge} fill="none" stroke={LINE} strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      ))}
      {/* the centre jewel: a prism */}
      <path d={`M50 ${CY - 45.5}l5 6.5 -5 6.5 -5 -6.5z`} fill={`url(#xs-${id})`} stroke={LINE} strokeWidth="1.1" strokeLinejoin="round" />
      <path d={`M50 ${CY - 44.5}l2.2 3 -2.2 1.6 -2.2 -1.6z`} fill="#ffffff" opacity=".85" />

      {/* the 1 plaque, in crystal */}
      <path d={`M37 ${CY + 31}h26l3.2 5 -3.2 5h-26l-3.2 -5z`} fill={ice} stroke={LINE} strokeWidth="1.4" strokeLinejoin="round" />
      <text x="50" y={CY + 39.6} textAnchor="middle" fontSize="9.4" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={LINE}>1</text>

      {/* sparkles */}
      <path d={spark(89, 24, 5.4)} fill="#ffffff" />
      <path d={spark(11, 36, 3.8)} fill="#9ad8ff" />
      <path d={spark(84, 86, 3)} fill="#ffd6f2" />
      <path d={spark(17, 84, 2.6)} fill="#ffffff" opacity=".85" />
    </svg>
  );
}
