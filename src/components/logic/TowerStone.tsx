import BlockTower, { type TowerTier, towerCubes } from './BlockTower';

/** Rim and sky per tier: bronze → silver → gold as the tower grows. */
const LOOK: Record<TowerTier, { rim: [string, string]; sky: [string, string]; s: number; cy: number }> = {
  1: { rim: ['#ffd9b5', '#b06a2e'], sky: ['#6e5ad8', '#24195e'], s: 27, cy: 58 },
  3: { rim: ['#ffffff', '#8f9ab0'], sky: ['#7a5ce8', '#26196a'], s: 19, cy: 63 },
  5: { rim: ['#fff3b8', '#d39a0a'], sky: ['#8a5cf0', '#2a1670'], s: 15, cy: 69 },
};

/**
 * 「내 블록 탑」 (bt-1 / bt-3 / bt-5): a 블록쌓기 profile icon. The block characters the player has earned, stacked —
 * one cube for the first clear, three for 5 clears, five for 20 — in a round frame that turns bronze, silver, gold.
 * Big shapes and faces so it still reads at 24 px.
 */
export function TowerStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: TowerTier }) {
  const k = LOOK[tier];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`tsk-${id}`} cx="40%" cy="28%" r="80%"><stop offset="0%" stopColor={k.sky[0]} /><stop offset="100%" stopColor={k.sky[1]} /></radialGradient>
        <linearGradient id={`trm-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={k.rim[0]} /><stop offset="100%" stopColor={k.rim[1]} /></linearGradient>
      </defs>
      <circle cx="50" cy="53" r="44" fill="rgba(0,0,0,.3)" />
      <circle cx="50" cy="50" r="44" fill={`url(#tsk-${id})`} stroke={`url(#trm-${id})`} strokeWidth="5" />
      <ellipse cx="50" cy={k.cy + k.s * 1.15} rx={tier === 5 ? 32 : 26} ry="5" fill="#000000" opacity=".25" />
      <BlockTower idPrefix={`ts${id}`} cubes={towerCubes(tier)} s={k.s} cx={50} cy={k.cy} mood={tier === 5 ? 'cheer' : 'happy'} />
      {tier === 5 && <path d="M80 18 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z M20 26 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#fff3b8" />}
      <text x="50" y="95" textAnchor="middle" fontSize="13" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={k.rim[0]} stroke={k.rim[1]} strokeWidth="3" paintOrder="stroke">{tier}</text>
    </svg>
  );
}
