/**
 * Earned profile icons beyond the 피스 경쟁전 champion stones (those live in StoneAvatar):
 * - h{week}-{place}: 블랙피스 경쟁전 weekly top three — obsidian stones with horns and a hellfire halo.
 * - m{block}: made that block in 2048 (m2048, m4096 … m131072) — the block's tile with our two eyes; each tier adds finery.
 * - o-{place}: 오픈 대전 total-wins top three — a duelist stone over crossed swords with a laurel; held while in that place.
 * - c-{game}: a game's ranking #1 — drawn in CrownIcons: the game built into the stone's body, set in a crowned bezel.
 * All drawn in a 100×100 box like the stones, so they swap in anywhere a stone is shown.
 */
import type { GameId } from '@/lib/stats';
import { CERT_GAMES } from '@/lib/hardClear';
import { liarEmblem } from './hiddenWordLiar/LiarArt';
import { type DetectiveTier, isDetectiveTier } from './DetectiveIcons';
import { type MansionTier, isMansionTier } from './MansionIcons';
import { type ContestTier, isContestTier } from './ContestIcons';
import { type RegionTier, isRegionTier } from './SlitherRegionIcons';
import { type GsbTier, isGsbTier } from './goldSilverBronze/GsbIcons';
import { type ChTier, isChTier } from './choiceHoldem/ChIcons';
import { type PkTier, isPkTier } from './parking/ParkingIcons';
import type { HpTier } from './HallPerkIcons';
import { type HfTier, isHfTier } from './puzzleHalf/HalfIcons';
import { type OxTier, isOxTier } from './oxQuiz/OxIcons';
import { type StageTier, isStageTier } from './puzzleStage/StageIcons';
import { type CbTier, isCbTier } from './puzzleCube/CubeIcons';
import { type PsTier, isPsTier } from './puzzleSnug/SnugIcons';
import { type SdTier, isSdTier } from './iceDelivery/IceIcons';
import type { TowerIconFloor } from './puzzleTower/TowerIcons';
import type { TdBadgeRooms } from './threeDoors/TdIcons';

export { CrownStone } from './CrownIcons';

export type IconRef =
  | { kind: 'piece'; week: number; place: 1 | 2 | 3 }
  | { kind: 'hell'; week: number; place: 1 | 2 | 3 }
  | { kind: 'm2048'; tier: number }
  | { kind: 'open'; place: 1 | 2 | 3 }
  | { kind: 'crown'; game: GameId }
  | { kind: 'hard'; game: GameId } // x-{game}: cleared on 어려움
  | { kind: 'friendWin' } // fw
  | { kind: 'openWin' } // ow
  | { kind: 'hellClear' } // hc: cleared any game on 매우 어려움
  | { kind: 'play'; hours: number } // t10 … t100
  | { kind: 'mission'; mission: 'hard' | 'hell' | 'rank' } // hm-*: HIDDEN MISSION
  | { kind: 'tester'; tier: 'tester' | '14d' | 'founder' } // pt-*: Google Play app testers
  | { kind: 'liar' } // lw: won 히든 워드: 라이어 as the liar
  | { kind: 'tower'; tier: 1 | 3 | 5 } // bt-1 / bt-3 / bt-5: 블록쌓기 「내 블록 탑」 (1, 5, 20 clears)
  | { kind: 'detective'; tier: DetectiveTier } // pc-*: 퍼즐 크라임 EP.1 clear, TRUE END, grades C–S, ranking (DetectiveIcons)
  | { kind: 'mansion'; tier: MansionTier } // pm-*: 퍼즐 크라임 EP.2 「퍼즐 저택」 clear, TRUE END, grades, ranking, bonus badges (MansionIcons)
  | { kind: 'contest'; tier: ContestTier } // pg-*: 퍼즐 크라임 EP.3 「퍼즐대회 살인사건」, the same steps (ContestIcons)
  | { kind: 'region'; tier: RegionTier } // rw-*: 슬리더링크 대항전 badge, winning region, 지역왕, 왕좌 (SlitherRegionIcons)
  | { kind: 'gsb'; tier: GsbTier } // gs-*: 금은동 first win, kill weight, open-match win, 3-player final (GsbIcons)
  | { kind: 'choice'; tier: ChTier } // ch-*: 초이스 홀덤 first win, open-match win, all five 어려움 regulars beaten (ChIcons)
  | { kind: 'half'; tier: HfTier } // hf-*: 퍼즐하프, a day's ten cuts, a day's 1st place, an exact half on a hard shape (puzzleHalf/HalfIcons)
  | { kind: 'ox'; tier: OxTier } // ox-*: OX:실력과운, 12 / 16 / all 20 passed, a day's 1st place, right answers in solo (oxQuiz/OxIcons)
  | { kind: 'cube'; tier: CbTier } // cb-*: 퍼즐띵크 큐브, a numbered cube solved (kept) and the last period's 1st place (3 days) (CubeIcons)
  | { kind: 'santa'; tier: SdTier } // sd-*: 산타의 빙판 배달, a challenge house delivered and a day's 1st place, until 2026-12-31 (iceDelivery/IceIcons)
  | { kind: 'snug'; tier: PsTier } // ps-*: 퍼즐 스너그 maps won (1/10/50/100), a 블랙홀 owned, a clear under a minute (SnugIcons)
  | { kind: 'parking'; tier: PkTier } // pk-*: 오늘의 주차장 lots won (1/10/50/100), a lot locked at the fewest, a special clear (ParkingIcons)
  | { kind: 'ptower'; floor: TowerIconFloor } // tw-10 … tw-100: 퍼즐의 탑, one per ten floors cleared (puzzleTower/TowerIcons)
  | { kind: 'luck'; rooms: TdBadgeRooms } // td-5 … td-20: 3개의 문, reached room 5 / 10 / 15 / 20 (threeDoors/TdIcons)
  | { kind: 'curse' } // td-curse: 3개의 문 「지옥의 네잎클로버」, first-door 헬 endings in a row (threeDoors/TdIcons)
  | { kind: 'event'; event: 'share' | 'shareA' } // 공유 이벤트 (2026-12 ~ 2027-01-04, ShareEventIcon): ev-share-a (A) every verified post, ev-share (S) 우수 게시글
  | { kind: 'stage'; tier: StageTier } // st-*: PUZZLSTAGE, B / A / S on a five-stone chart, a first stage, A on an album's hard chart (puzzleStage/StageIcons)
  | { kind: 'perk'; tier: HpTier } // hp-500 / hp-1000: 명예의 전당 특전, 500 / 1,000 누적 종합 points (HallPerkIcons)
  | { kind: 'composer' } // stage-composer: a song of theirs plays in PUZZLSTAGE, granted by hand (puzzleStage/ComposerIcon)
  | { kind: 'app' } // app-welcome: the welcome gift found inside the Google Play app (playApp/AppWelcomeStone)
  | { kind: 'dev'; tier: 'founder' }; // dev-founder: the site's maker only, never listed (DevIcons)

/** The 2048 block icons, smallest first: one per block from 2048 up to the biggest a 4×4 board can hold. */
export const M2048_TIERS = [2048, 4096, 8192, 16384, 32768, 65536, 131072] as const;

/** 'w2-1' / 'h1-3' / 'm4096' / 'c-wallgo' / 'x-janggi' / 'fw' / 'ow' / 'hc' / 't30' → what it is; null for a plain colour or anything unknown. */
export function parseIcon(stone: string | null | undefined): IconRef | null {
  if (!stone) return null;
  const m = /^m(\d{4,6})$/.exec(stone);
  if (m) return (M2048_TIERS as readonly number[]).includes(Number(m[1])) ? { kind: 'm2048', tier: Number(m[1]) } : null;
  const wh = /^([wh])(\d{1,3})-([123])$/.exec(stone);
  if (wh) return { kind: wh[1] === 'w' ? 'piece' : 'hell', week: Number(wh[2]), place: Number(wh[3]) as 1 | 2 | 3 };
  const o = /^o-([123])$/.exec(stone);
  if (o) return { kind: 'open', place: Number(o[1]) as 1 | 2 | 3 };
  const c = /^([cx])-([a-z0-9_]+)$/.exec(stone);
  if (c && c[2] in CERT_GAMES) return { kind: c[1] === 'c' ? 'crown' : 'hard', game: c[2] as GameId };
  if (stone === 'fw') return { kind: 'friendWin' };
  if (stone === 'ow') return { kind: 'openWin' };
  if (stone === 'hc') return { kind: 'hellClear' };
  if (stone === 'lw') return { kind: 'liar' };
  const bt = /^bt-([135])$/.exec(stone);
  if (bt) return { kind: 'tower', tier: Number(bt[1]) as 1 | 3 | 5 };
  if (stone.startsWith('pc-') && isDetectiveTier(stone.slice(3))) return { kind: 'detective', tier: stone.slice(3) as DetectiveTier };
  if (stone.startsWith('pm-') && isMansionTier(stone.slice(3))) return { kind: 'mansion', tier: stone.slice(3) as MansionTier };
  if (stone.startsWith('pg-') && isContestTier(stone.slice(3))) return { kind: 'contest', tier: stone.slice(3) as ContestTier };
  if (stone.startsWith('rw-') && isRegionTier(stone.slice(3))) return { kind: 'region', tier: stone.slice(3) as RegionTier };
  if (stone.startsWith('gs-') && isGsbTier(stone.slice(3))) return { kind: 'gsb', tier: stone.slice(3) as GsbTier };
  if (stone.startsWith('ch-') && isChTier(stone.slice(3))) return { kind: 'choice', tier: stone.slice(3) as ChTier };
  if (stone.startsWith('pk-') && isPkTier(stone.slice(3))) return { kind: 'parking', tier: stone.slice(3) as PkTier };
  if (stone.startsWith('hf-') && isHfTier(stone.slice(3))) return { kind: 'half', tier: stone.slice(3) as HfTier };
  if (stone.startsWith('ox-') && isOxTier(stone.slice(3))) return { kind: 'ox', tier: stone.slice(3) as OxTier };
  if (stone.startsWith('cb-') && isCbTier(stone.slice(3))) return { kind: 'cube', tier: stone.slice(3) as CbTier };
  if (stone.startsWith('sd-') && isSdTier(stone.slice(3))) return { kind: 'santa', tier: stone.slice(3) as SdTier };
  if (stone.startsWith('ps-') && isPsTier(stone.slice(3))) return { kind: 'snug', tier: stone.slice(3) as PsTier };
  const tw = /^tw-(10|20|30|40|50|60|70|80|90|100)$/.exec(stone);
  if (tw) return { kind: 'ptower', floor: Number(tw[1]) as TowerIconFloor };
  const td = /^td-(5|10|15|20)$/.exec(stone);
  if (td) return { kind: 'luck', rooms: Number(td[1]) as TdBadgeRooms };
  if (stone === 'td-curse') return { kind: 'curse' };
  const hm = /^hm-(hard|hell|rank)$/.exec(stone);
  if (hm) return { kind: 'mission', mission: hm[1] as 'hard' | 'hell' | 'rank' };
  const pt = /^pt-(tester|14d|founder)$/.exec(stone);
  if (pt) return { kind: 'tester', tier: pt[1] as 'tester' | '14d' | 'founder' };
  if (stone === 'dev-founder') return { kind: 'dev', tier: 'founder' };
  if (stone === 'ev-share') return { kind: 'event', event: 'share' };
  if (stone === 'ev-share-a') return { kind: 'event', event: 'shareA' };
  if (stone.startsWith('st-') && isStageTier(stone.slice(3))) return { kind: 'stage', tier: stone.slice(3) as StageTier };
  if (stone === 'hp-500' || stone === 'hp-1000') return { kind: 'perk', tier: stone === 'hp-500' ? 500 : 1000 };
  if (stone === 'stage-composer') return { kind: 'composer' };
  if (stone === 'app-welcome') return { kind: 'app' };
  const t = /^t(\d{2,3})$/.exec(stone);
  if (t && Number(t[1]) % 10 === 0 && Number(t[1]) >= 10 && Number(t[1]) <= 100) return { kind: 'play', hours: Number(t[1]) };
  return null;
}

// ─── 블랙피스 (hell) ────────────────────────────────────────────────────────────────────────────────────────────

type HellLook = { stone: [string, string, string]; rim: string; eye: string; horn: [string, string]; halo: [string, string] };
export const HELL_LOOKS: Record<1 | 2 | 3, HellLook> = {
  1: { stone: ['#5a1020', '#1c0409', '#050102'], rim: '#ff2448', eye: '#ff3355', horn: ['#fff1c2', '#ff2448'], halo: ['#ffb02e', '#ff2448'] },
  2: { stone: ['#4a0f3a', '#19041a', '#050106'], rim: '#ff2bd6', eye: '#ff6bea', horn: ['#ffd9f6', '#c8126f'], halo: ['#ff7ad9', '#8a1cff'] },
  3: { stone: ['#4a1a10', '#1a0805', '#060201'], rim: '#ff7a2a', eye: '#ff9a4a', horn: ['#ffe0c2', '#a8401a'], halo: ['#ffb27a', '#7a1430'] },
};

export function HellStone({ id, name, size, place }: { id: string; name: string; size: number; place: 1 | 2 | 3 }) {
  const k = HELL_LOOKS[place];
  const cy = 58, r = 39;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`hs-${id}`} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor={k.stone[0]} /><stop offset="55%" stopColor={k.stone[1]} /><stop offset="100%" stopColor={k.stone[2]} />
        </radialGradient>
        <linearGradient id={`hh-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={k.horn[1]} /><stop offset="100%" stopColor={k.horn[0]} />
        </linearGradient>
        <linearGradient id={`hf-${id}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor={k.halo[1]} /><stop offset="100%" stopColor={k.halo[0]} />
        </linearGradient>
        <filter id={`hg-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {/* hellfire halo: a ring with flame tongues */}
      <circle cx="50" cy={cy} r={r + 7} fill="none" stroke={`url(#hf-${id})`} strokeOpacity=".75" strokeWidth="5" strokeDasharray="7 4" />
      <path d={`M14 ${cy + 6} q-6 -12 2 -22 q-1 8 6 10 z M86 ${cy + 6} q6 -12 -2 -22 q1 8 -6 10 z`} fill={k.halo[0]} opacity=".85" />
      {/* horns */}
      <path d="M33 30 C24 26 17 16 19 2 C25 12 33 16 44 21 Z" fill={`url(#hh-${id})`} stroke={k.stone[2]} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M67 30 C76 26 83 16 81 2 C75 12 67 16 56 21 Z" fill={`url(#hh-${id})`} stroke={k.stone[2]} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="50" cy={cy + 3} r={r} fill="rgba(0,0,0,.35)" />
      <circle cx="50" cy={cy} r={r} fill={`url(#hs-${id})`} stroke={k.rim} strokeWidth="2.4" />
      <path d={`M24 ${cy + 22} q8 -6 14 2 q6 -9 12 -1 q6 -8 12 1 q6 -8 14 -2`} fill="none" stroke={k.rim} strokeOpacity=".35" strokeWidth="1.6" />
      {place === 1 && <path d="M41 25 L44 13 L50 20 L56 13 L59 25 Z" fill="#ffd36b" stroke="#7a1430" strokeWidth="1.4" strokeLinejoin="round" />}
      {/* slanted glowing eyes */}
      <g filter={`url(#hg-${id})`} opacity=".9">
        <path d={`M34 ${cy - 12} L46 ${cy - 7} L46 ${cy + 3} L34 ${cy} Z`} fill={k.eye} />
        <path d={`M66 ${cy - 12} L54 ${cy - 7} L54 ${cy + 3} L66 ${cy} Z`} fill={k.eye} />
      </g>
      <path d={`M35 ${cy - 10} L45 ${cy - 6} L45 ${cy + 1} L35 ${cy - 1.5} Z`} fill="#fff4f6" />
      <path d={`M65 ${cy - 10} L55 ${cy - 6} L55 ${cy + 1} L65 ${cy - 1.5} Z`} fill="#fff4f6" />
      <path d="M88 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill={k.halo[0]} opacity=".9" />
    </svg>
  );
}

// ─── 2048 ──────────────────────────────────────────────────────────────────────────────────────────────────────

type TileLook = { tile: [string, string, string]; rim: string; glow: string; eye: string; text: string; crown: [string, string]; gem?: string; spark: string; stars?: boolean };
// 2048 gold · 4096 black king (silver crown) · 8192 white king · 16384 aurora · then three cosmic tiles.
const TILE_LOOKS: Record<number, TileLook> = {
  2048: { tile: ['#fff3a8', '#f2cf3c', '#c98f06'], rim: '#8a6206', glow: '#ffe066', eye: '#3b2604', text: '#ffffff', crown: ['#ffd23f', '#7d5306'], spark: '#ffffff' },
  4096: { tile: ['#6a6e78', '#24262d', '#050507'], rim: '#c9ced8', glow: '#aab4c8', eye: '#ffffff', text: '#ffffff', crown: ['#e6e9ef', '#5b616c'], spark: '#ffffff', stars: true },
  8192: { tile: ['#ffffff', '#f1eee6', '#c2bdb0'], rim: '#b8860b', glow: '#ffd76a', eye: '#17201e', text: '#17201e', crown: ['#ffd23f', '#7d5306'], gem: '#e5484d', spark: '#ffe9a6' },
  16384: { tile: ['#c9fff0', '#b48cff', '#4b3ab8'], rim: '#2c1f86', glow: '#b48cff', eye: '#ffffff', text: '#ffffff', crown: ['#fff3b8', '#6d3fc4'], gem: '#3ee6c1', spark: '#fff3b8', stars: true },
  32768: { tile: ['#7cf3ff', '#1e6fd9', '#0a1550'], rim: '#06103c', glow: '#4fc3ff', eye: '#ffffff', text: '#ffffff', crown: ['#bff6ff', '#0b3f8f'], gem: '#ffd23f', spark: '#e2fbff', stars: true },
  65536: { tile: ['#ffd0f4', '#e0399a', '#4a0a55'], rim: '#33063c', glow: '#ff5fc4', eye: '#ffffff', text: '#ffffff', crown: ['#ffe3f8', '#8c1466'], gem: '#7cf3ff', spark: '#fff0fb', stars: true },
  131072: { tile: ['#fff3a8', '#ff6b4a', '#6a1bd1'], rim: '#2a0a5c', glow: '#ff9d5c', eye: '#ffffff', text: '#ffffff', crown: ['#ffffff', '#b8860b'], gem: '#3ee6c1', spark: '#ffffff', stars: true },
};

/**
 * A 2048 block tile. Each step up the ladder adds one more piece of finery, so a bigger block always looks
 * grander: 2048 is the plain gold tile; 4096 gains a crown; 8192 a jewel; 16384 a sunburst; 32768 a metal
 * frame; 65536 a fuller sunburst; 131072 all of it at full size. (The ranking #1 sits above all of them.)
 */
export function Tile2048({ id, name, size, tier = 2048 }: { id: string; name: string; size: number; tier?: number }) {
  const k = TILE_LOOKS[tier] ?? TILE_LOOKS[2048];
  const lv = Math.max(0, (M2048_TIERS as readonly number[]).indexOf(tier));
  const digits = String(tier).length;
  const cs = 0.78 + lv * 0.07; // crown scale
  const rays = lv >= 3 ? [0, 0, 0, 8, 10, 12, 16][lv] : 0;
  const rayPath = Array.from({ length: rays }, (_, i) => {
    const a = (i * 2 * Math.PI) / rays + Math.PI / rays, w = 0.11, L = 49;
    return `M50 55L${(50 + L * Math.cos(a - w)).toFixed(1)} ${(55 + L * Math.sin(a - w)).toFixed(1)}L${(50 + L * Math.cos(a + w)).toFixed(1)} ${(55 + L * Math.sin(a + w)).toFixed(1)}Z`;
  }).join('');
  const stars = [[24, 46, 1.4], [77, 42, 1.7], [71, 60, 1.1], [29, 62, 1.2], [62, 30, 1], [36, 30, 1.1]].slice(0, lv >= 1 ? 2 + lv : 0);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <linearGradient id={`tg-${id}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={k.tile[0]} /><stop offset="45%" stopColor={k.tile[1]} /><stop offset="100%" stopColor={k.tile[2]} />
        </linearGradient>
        <radialGradient id={`tl-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={k.glow} stopOpacity={0.35 + lv * 0.07} /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>
        {lv >= 1 && (
          <linearGradient id={`tc-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" /><stop offset="45%" stopColor={k.crown[0]} /><stop offset="100%" stopColor={k.crown[1]} />
          </linearGradient>
        )}
      </defs>
      <circle cx="50" cy="55" r={38 + lv * 2} fill={`url(#tl-${id})`} />
      {rays > 0 && <path d={rayPath} fill={k.glow} opacity={0.22 + lv * 0.05} />}
      {lv >= 4 && <rect x="7" y="13" width="86" height="86" rx="22" fill="none" stroke={`url(#tc-${id})`} strokeWidth={lv >= 6 ? 3.2 : 2.4} />}
      <rect x="12" y="21" width="76" height="76" rx="18" fill="rgba(0,0,0,.2)" />
      <rect x="12" y="18" width="76" height="76" rx="18" fill={`url(#tg-${id})`} stroke={k.rim} strokeWidth="2.2" />
      <path d="M22 30 Q24 24 32 23 L52 23" fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      {stars.length > 0 && <g fill={k.spark} opacity=".85">{stars.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>}
      <rect x="37" y="36" width="8" height="15" rx="4" fill={k.eye} />
      <rect x="55" y="36" width="8" height="15" rx="4" fill={k.eye} />
      <text x="50" y={digits > 5 ? 80 : digits > 4 ? 81 : 82} textAnchor="middle" fontSize={digits > 5 ? 14.5 : digits > 4 ? 17.5 : 21} fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={k.text} stroke={k.text === '#ffffff' ? k.rim : '#ffffff'} strokeWidth="1.2" paintOrder="stroke" letterSpacing="-0.5">{tier}</text>
      {lv >= 1 && (
        <g transform={`translate(50 19) scale(${cs.toFixed(2)}) translate(-50 -19)`}>
          <path d="M36 19 L33 6 L42 12 L50 2 L58 12 L67 6 L64 19 Z" fill={`url(#tc-${id})`} stroke={k.crown[1]} strokeWidth="1.5" strokeLinejoin="round" />
          {lv >= 2 && <circle cx="50" cy="13" r="2.4" fill={k.gem ?? '#ffffff'} stroke={k.crown[1]} strokeWidth=".8" />}
          {lv >= 5 && <><circle cx="33" cy="6" r="1.6" fill={k.gem ?? '#ffffff'} /><circle cx="67" cy="6" r="1.6" fill={k.gem ?? '#ffffff'} /></>}
        </g>
      )}
      <path d="M87 24 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill={k.spark} />
      {lv >= 1 && <path d="M8 60 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z" fill={k.spark} />}
      {lv >= 5 && <path d="M90 76 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2z" fill={k.spark} />}
    </svg>
  );
}

// ─── 오픈 대전 (open match) ──────────────────────────────────────────────────────────────────────────────────────

type OpenLook = { metal: [string, string, string]; rim: string; stone: [string, string, string]; eye: string; band: string; glow: string };
export const OPEN_LOOKS: Record<1 | 2 | 3, OpenLook> = {
  1: { metal: ['#fff3b0', '#f2c53d', '#a8740c'], rim: '#6b4a06', stone: ['#8fa2ff', '#3b47c9', '#141a5c'], eye: '#ffffff', band: '#ffd23f', glow: '#ffd76a' },
  2: { metal: ['#ffffff', '#c9d0dc', '#7c8594'], rim: '#4c5563', stone: ['#7fd4ff', '#2277c4', '#0c2f5c'], eye: '#ffffff', band: '#dfe5ee', glow: '#bcd4ff' },
  3: { metal: ['#ffd9b5', '#d18a52', '#8a4f24'], rim: '#5a3113', stone: ['#b79bff', '#6a3fc4', '#28135c'], eye: '#ffffff', band: '#e0a070', glow: '#e5b48a' },
};

/**
 * The open-match champion: a chubby stone in the place's colour wearing a little laurel wreath, a champion belt
 * across the front with the place on its plate, and a glow behind.
 */
export function OpenStone({ id, name, size, place }: { id: string; name: string; size: number; place: 1 | 2 | 3 }) {
  const k = OPEN_LOOKS[place];
  const cy = 54, r = 34;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <linearGradient id={`om-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={k.metal[0]} /><stop offset="50%" stopColor={k.metal[1]} /><stop offset="100%" stopColor={k.metal[2]} />
        </linearGradient>
        <radialGradient id={`os-${id}`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor={k.stone[0]} /><stop offset="55%" stopColor={k.stone[1]} /><stop offset="100%" stopColor={k.stone[2]} />
        </radialGradient>
        <radialGradient id={`og-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={k.glow} stopOpacity=".7" /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy={cy} r="50" fill={`url(#og-${id})`} />
      {/* stars around */}
      <path d="M12 24 l1.8 4.3 4.3 1.8 -4.3 1.8 -1.8 4.3 -1.8 -4.3 -4.3 -1.8 4.3 -1.8z" fill={k.glow} />
      <path d="M88 30 l1.4 3.4 3.4 1.4 -3.4 1.4 -1.4 3.4 -1.4 -3.4 -3.4 -1.4 3.4 -1.4z" fill="#ffffff" />
      <ellipse cx="50" cy={cy + r - 1} rx={r * 0.8} ry="4" fill="rgba(0,0,0,.25)" />
      <circle cx="50" cy={cy} r={r} fill={`url(#os-${id})`} stroke={k.rim} strokeWidth="2" />
      <ellipse cx={50 - r * 0.36} cy={cy - r * 0.5} rx={r * 0.26} ry={r * 0.12} fill="#ffffff" opacity=".5" transform={`rotate(-30 ${50 - r * 0.36} ${cy - r * 0.5})`} />
      {/* proud eyes, blush and a grin */}
      <rect x={50 - r * 0.34} y={cy - r * 0.3} width={r * 0.21} height={r * 0.36} rx={r * 0.105} fill={k.eye} />
      <rect x={50 + r * 0.13} y={cy - r * 0.3} width={r * 0.21} height={r * 0.36} rx={r * 0.105} fill={k.eye} />
      <ellipse cx={50 - r * 0.55} cy={cy + r * 0.16} rx={r * 0.14} ry={r * 0.08} fill="#ff8fb0" opacity=".55" />
      <ellipse cx={50 + r * 0.55} cy={cy + r * 0.16} rx={r * 0.14} ry={r * 0.08} fill="#ff8fb0" opacity=".55" />
      <path d={`M${50 - r * 0.16} ${cy + r * 0.16} Q50 ${cy + r * 0.36} ${50 + r * 0.16} ${cy + r * 0.16} Z`} fill="#ffffff" stroke={k.eye} strokeWidth="1" strokeLinejoin="round" />
      {/* laurel wreath worn on the head */}
      <g fill={k.band} stroke={k.rim} strokeWidth=".9">
        {[0, 1, 2, 3, 4].map((i) => {
          const a = Math.PI * (1.12 + i * 0.075);
          const x = 50 + (r + 1) * Math.cos(a), y = cy + (r + 1) * Math.sin(a);
          return <ellipse key={`l${i}`} cx={x} cy={y} rx="3.4" ry="6.4" transform={`rotate(${(a * 180) / Math.PI + 60} ${x} ${y})`} />;
        })}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = Math.PI * (1.88 - i * 0.075);
          const x = 50 + (r + 1) * Math.cos(a), y = cy + (r + 1) * Math.sin(a);
          return <ellipse key={`r${i}`} cx={x} cy={y} rx="3.4" ry="6.4" transform={`rotate(${(a * 180) / Math.PI + 120} ${x} ${y})`} />;
        })}
      </g>
      <circle cx="50" cy={cy - r - 1} r="3" fill={k.glow} stroke={k.rim} strokeWidth="1" />
      {/* champion belt */}
      <path d={`M14 ${cy + 18} Q50 ${cy + 30} 86 ${cy + 18} L86 ${cy + 27} Q50 ${cy + 39} 14 ${cy + 27} Z`} fill="#2a1a3a" stroke={k.rim} strokeWidth="1.4" strokeLinejoin="round" />
      <path d={`M14 ${cy + 21.5} Q50 ${cy + 33.5} 86 ${cy + 21.5}`} fill="none" stroke={k.band} strokeWidth="1.2" strokeDasharray="2 2.4" />
      <rect x="35" y={cy + 18} width="30" height="22" rx="7" fill={`url(#om-${id})`} stroke={k.rim} strokeWidth="1.8" />
      <rect x="38.5" y={cy + 21.5} width="23" height="15" rx="5" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="1" />
      <text x="50" y={cy + 34.6} textAnchor="middle" fontSize="13.5" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={k.rim}>{place}</text>
      <circle cx="30" cy={cy + 28} r="2.4" fill={`url(#om-${id})`} stroke={k.rim} strokeWidth=".8" />
      <circle cx="70" cy={cy + 28} r="2.4" fill={`url(#om-${id})`} stroke={k.rim} strokeWidth=".8" />
    </svg>
  );
}

// ─── Per-game #1 ───────────────────────────────────────────────────────────────────────────────────────────────

const K = '#17201e';
const W = '#ffffff';
const txt = (x: number, y: number, s: string, size: number, fill: string) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fontFamily="system-ui, sans-serif" fill={fill}>{s}</text>
);

/** Each game's emblem in a 24×24 box; `c` is the game's colour. */
export const EMBLEMS: Record<GameId, (c: string) => React.ReactNode> = {
  // 히든 워드: 라이어: a little masked face with a "?" bubble.
  hidden_word_liar: liarEmblem,
  // 명제 바둑: a 4×4 board with two coloured stones and a ✓ proposition chip above it.
  proposition_go: (c) => <><rect x="3" y="8" width="18" height="14" rx="2" fill="#2c1470" stroke={K} strokeWidth="1" /><path d="M7.5 8v14M12 8v14M16.5 8v14M3 11.5h18M3 15h18M3 18.5h18" stroke={W} strokeOpacity=".35" strokeWidth=".6" /><circle cx="9.75" cy="13.25" r="2" fill="#ff4d5e" stroke={K} strokeWidth=".6" /><circle cx="14.25" cy="16.75" r="2" fill="#3f8cff" stroke={K} strokeWidth=".6" /><rect x="5" y="1.5" width="14" height="5" rx="2" fill={c} stroke={K} strokeWidth=".8" /><path d="M9 4l1.6 1.4L14 2.6" fill="none" stroke={K} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></>,
  // 확장판: the sealed card stacked on a second one, a gold "+" seal on its corner.
  hidden_word_plus: (c) => <><rect x="5" y="1.5" width="17" height="11" rx="2.4" fill={c} fillOpacity=".45" stroke={K} strokeWidth=".8" /><rect x="2" y="4" width="17" height="11" rx="2.4" fill={K} />{txt(10.5, 12.8, '?', 9, c)}<rect x="2" y="17.2" width="17" height="2.1" rx="1.05" fill={c} stroke={K} strokeWidth=".7" /><rect x="2" y="20.4" width="10" height="2.1" rx="1.05" fill={c} fillOpacity=".55" stroke={K} strokeWidth=".7" /><circle cx="19.6" cy="17.6" r="3.9" fill="#ffd66b" stroke={K} strokeWidth="1" /><path d="M19.6 15.6v4M17.6 17.6h4" stroke={K} strokeWidth="1.5" strokeLinecap="round" /></>,
  hidden_word: (c) => <><rect x="3" y="2.5" width="18" height="11.5" rx="2.5" fill={K} />{txt(12, 11.6, '?', 9.5, c)}<rect x="3" y="16.2" width="18" height="2.2" rx="1.1" fill={c} stroke={K} strokeWidth=".7" /><rect x="3" y="19.8" width="11" height="2.2" rx="1.1" fill={c} fillOpacity=".55" stroke={K} strokeWidth=".7" /></>,
  gradation: (c) => <><rect x="1.5" y="8" width="6.4" height="12" rx="1.6" fill="#26262d" stroke={K} strokeWidth="1" /><rect x="16.1" y="8" width="6.4" height="12" rx="1.6" fill="#26262d" stroke={K} strokeWidth="1" /><rect x="8.6" y="6" width="6.8" height="14" rx="1.8" fill="#f1f2f4" stroke={K} strokeWidth="1.1" /><rect x="9.6" y="11.5" width="4.8" height="4.8" rx="1" fill={c} stroke="#0f5a25" strokeWidth=".7" />{txt(12, 15.4, '9', 4.4, W)}</>,
  card_janggi: (c) => <><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill={W} stroke={K} strokeWidth="1.6" />{txt(12, 16.5, '將', 10, c)}</>,
  color_link_duel: (c) => <><path d="M5 6 C15 6 9 18 19 18" fill="none" stroke={K} strokeWidth="2.6" strokeLinecap="round" /><circle cx="5" cy="6" r="3.6" fill={c} stroke={K} strokeWidth="1.2" /><circle cx="19" cy="18" r="3.6" fill="#ff5b6e" stroke={K} strokeWidth="1.2" /></>,
  sniper_holdem: (c) => <><rect x="6" y="4" width="12" height="16" rx="2" fill={W} stroke={K} strokeWidth="1.5" /><circle cx="12" cy="12" r="6.2" fill="none" stroke={c} strokeWidth="2" /><path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5" stroke={c} strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="1.6" fill={c} /></>,
  hit_stay: (c) => <><rect x="3" y="5" width="11" height="15" rx="2" fill={W} stroke={K} strokeWidth="1.5" transform="rotate(-12 8 12)" /><rect x="10" y="4" width="11" height="15" rx="2" fill={c} stroke={K} strokeWidth="1.5" transform="rotate(10 15 11)" />{txt(15.5, 15, 'H', 8, W)}</>,
  time_auction: (c) => <><circle cx="12" cy="13" r="8.5" fill={W} stroke={K} strokeWidth="1.6" /><rect x="10" y="1.8" width="4" height="3" rx="1" fill={K} /><path d="M12 13 L12 7.5 A5.5 5.5 0 0 1 17.2 11.3 Z" fill={c} stroke={K} strokeWidth="1.1" /><circle cx="12" cy="13" r="1.3" fill={K} /></>,
  // 오늘의 주차장: the pearl hypercar leaving the neon lot through the magenta light gate.
  parking: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#141230" stroke={K} strokeWidth="1.3" /><path d="M7 4.5 V7.6 M11 4.5 V7.6 M7 16.4 V19.5 M11 16.4 V19.5" stroke="#3ee8ff" strokeWidth="1.1" strokeLinecap="round" /><rect x="16.2" y="8.2" width="1.6" height="7.6" rx=".8" fill="#ff4fd8" /><rect x="3.6" y="9.4" width="11.4" height="5.2" rx="2.2" fill="#f6f2ff" stroke={K} strokeWidth="1" /><rect x="7.6" y="10.3" width="4" height="3.4" rx="1.1" fill="#1c2340" /><path d="M14.6 10.4 V13.6" stroke={c} strokeWidth="1" strokeLinecap="round" /><path d="M18.8 10 l2 2 -2 2" fill="none" stroke="#3ee8ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></>,
  // 산타의 빙판 배달: a present sliding over the ice, skid lines behind it.
  ice_delivery: (c) => <><path d="M2 13 H7 M3 17 H8" stroke={K} strokeWidth="1.8" strokeLinecap="round" /><rect x="8.5" y="8" width="13" height="12" rx="2" fill={c} stroke={K} strokeWidth="1.5" /><path d="M15 8 V20" stroke={W} strokeWidth="2.2" /><path d="M15 8 c-3 -4 -6 -1 -3 0.6 M15 8 c3 -4 6 -1 3 0.6" fill="none" stroke={K} strokeWidth="1.4" strokeLinecap="round" /><path d="M3 21.5 H22" stroke={K} strokeWidth="1.3" strokeLinecap="round" /></>,
  // 퍼즐띵크 큐브: the cube from its corner, a stone in each face.
  puzzle_stage: (c) => <><path d="M9 17.4 V5.6 L19 3.4 V15.2" fill="none" stroke={K} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" /><path d="M9 17.4 V5.6 L19 3.4 V15.2" fill="none" stroke={c} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" /><circle cx="6.6" cy="17.8" r="3.4" fill={c} stroke={K} strokeWidth="1.4" /><circle cx="16.6" cy="15.6" r="3.4" fill={c} stroke={K} strokeWidth="1.4" /></>,
  ox_quiz: (c) => <><circle cx="7.4" cy="12" r="4.6" fill="none" stroke={K} strokeWidth="5" /><circle cx="7.4" cy="12" r="4.6" fill="none" stroke={c} strokeWidth="2.8" /><path d="M14.4 8 L21 16 M21 8 L14.4 16" stroke={K} strokeWidth="5" strokeLinecap="round" /><path d="M14.4 8 L21 16 M21 8 L14.4 16" stroke="#2f57ff" strokeWidth="2.8" strokeLinecap="round" /></>,
  puzzle_half: (c) => <><path d="M10.4 3 A9.2 9.2 0 0 0 7.2 20.4 Z" transform="translate(-.6 .4)" fill={c} stroke={K} strokeWidth="1.6" strokeLinejoin="round" /><path d="M13.6 3 A9.2 9.2 0 0 1 10.6 21 Z" transform="translate(1 0)" fill="#3f8cff" stroke={K} strokeWidth="1.6" strokeLinejoin="round" /><path d="M14 1 L8 23" stroke={K} strokeWidth="1.4" strokeLinecap="round" /></>,
  puzzle_cube: (c) => <><path d="M12 2 L21 7 V17 L12 22 L3 17 V7 Z" fill={K} /><path d="M12 3.8 L19 7.7 L12 11.6 L5 7.7 Z" fill={W} /><path d="M4.6 9.2 L11.2 12.9 V20 L4.6 16.4 Z" fill={c} /><path d="M19.4 9.2 L12.8 12.9 V20 L19.4 16.4 Z" fill="#ffd21a" /><ellipse cx="12" cy="7.7" rx="2.6" ry="1.5" fill="#e0202f" /></>,
  // 퍼즐 스너그: an L of three planet balls snug in a corner of the star pane.
  puzzle_snug: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="#120f3e" stroke={K} strokeWidth="1.3" /><path d="M8 8 V16 H16" stroke={c} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8" cy="8" r="3.4" fill="#ffc23d" stroke={K} strokeWidth="1" /><circle cx="8" cy="16" r="3.4" fill="#8fdcf5" stroke={K} strokeWidth="1" /><circle cx="16" cy="16" r="3.4" fill="#ff7fb4" stroke={K} strokeWidth="1" /><circle cx="17" cy="7" r="1.1" fill={W} /></>,
  // 3개의 문: three arched doors, the middle one open on a gold light with a little stone in it.
  three_doors: (c) => <>{[2.2, 15.8].map((x) => <g key={x}><path d={`M${x} 21 V9 Q${x} 5.5 ${x + 3} 5.5 Q${x + 6} 5.5 ${x + 6} 9 V21 Z`} fill={K} /><circle cx={x + 4.6} cy="14" r=".7" fill={c} /></g>)}<path d="M8.6 21.5 V8 Q8.6 3.2 12 3.2 Q15.4 3.2 15.4 8 V21.5 Z" fill={c} stroke={K} strokeWidth="1.3" /><circle cx="12" cy="17" r="2.6" fill={W} stroke={K} strokeWidth=".9" /><rect x="10.9" y="16" width=".8" height="1.5" rx=".4" fill={K} /><rect x="12.3" y="16" width=".8" height="1.5" rx=".4" fill={K} /></>,
  // 안개 슬리더: a lamp on a lit path through a wisp of fog.
  fog_slither: (c) => <><path d="M3 19 H9 V13 H15 V19 H21" fill="none" stroke={K} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M3 19 H9 V13 H15 V19 H21" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><rect x="9.2" y="3" width="5.6" height="7.4" rx="1.2" fill={c} stroke={K} strokeWidth="1.1" /><path d="M12 5 c1 1.1 1.3 1.8 1.3 2.4 a1.3 1.3 0 0 1-2.6 0 c0-.6.3-1.3 1.3-2.4z" fill={W} /><path d="M2 9.5 Q6 7.6 9 9 M15 9 Q18.5 7.4 22 9.2" stroke="#9fb6d6" strokeWidth="1.2" fill="none" strokeLinecap="round" /></>,
  // 미스터리 사인: a neon question mark whose dot is a 네모 stone with two eyes.
  mystery_sign: (c) => <><path d="M8.4 8.6 C8.4 5.4 10.2 3.4 12.3 3.4 C14.7 3.4 16.1 5 16.1 7 C16.1 9 14.6 9.9 13.4 10.8 C12.6 11.4 12.3 12 12.3 13.2 V13.8" fill="none" stroke={K} strokeWidth="3.6" strokeLinecap="round" /><path d="M8.4 8.6 C8.4 5.4 10.2 3.4 12.3 3.4 C14.7 3.4 16.1 5 16.1 7 C16.1 9 14.6 9.9 13.4 10.8 C12.6 11.4 12.3 12 12.3 13.2 V13.8" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" /><rect x="7.6" y="15.6" width="9.4" height="7.4" rx="2.2" fill="#1a0f24" stroke="#62f3ff" strokeWidth="1.1" /><rect x="10.3" y="17.4" width="1.3" height="2.8" rx=".65" fill={W} transform="rotate(-18 10.95 18.8)" /><rect x="13.2" y="17" width="1.3" height="2.7" rx=".65" fill={W} transform="rotate(-18 13.85 18.35)" /></>,
  choice_holdem: (c) => <><rect x="2.5" y="5" width="10.5" height="15" rx="2" fill={W} stroke={K} strokeWidth="1.5" transform="rotate(-10 7.7 12.5)" /><circle cx="7.6" cy="12.4" r="2.6" fill={c} stroke={K} strokeWidth=".9" /><rect x="11" y="4" width="10.5" height="15" rx="2" fill="#1d2a4a" stroke={K} strokeWidth="1.5" transform="rotate(10 16.2 11.5)" /><path d="M14.6 11.6 a2.6 2.6 0 0 1 2.6 -2.6 v5.2 a2.6 2.6 0 0 1 -2.6 -2.6z" fill={W} transform="rotate(10 16.2 11.5)" /><path d="M17.8 9 a2.6 2.6 0 0 1 0 5.2z" fill={K} stroke={c} strokeWidth=".5" transform="rotate(10 16.2 11.5)" /></>,
  three_story_omok: (c) => <><path d="M4 18.5A8 3.6 0 0 0 20 18.5V20.6A8 3.6 0 0 1 4 20.6Z" fill="#b9b3a6" /><ellipse cx="12" cy="18.5" rx="8" ry="3.6" fill={W} stroke={K} strokeWidth="1.2" /><path d="M4 13.5A8 3.6 0 0 0 20 13.5V15.6A8 3.6 0 0 1 4 15.6Z" fill={K} /><ellipse cx="12" cy="13.5" rx="8" ry="3.6" fill={K} /><path d="M4 8.5A8 3.6 0 0 0 20 8.5V10.6A8 3.6 0 0 1 4 10.6Z" fill={K} /><ellipse cx="12" cy="8.5" rx="8" ry="3.6" fill={K} stroke={c} strokeWidth="1.8" /></>,
  mine_oblivion: (c) => <><g stroke={K} strokeWidth="2.4" strokeLinecap="round"><path d="M12 14 L4.8 14 M12 14 L19.2 14 M12 14 L6.6 19.4 M12 14 L17.4 19.4 M12 14 L12 21.6 M12 14 L6.8 8.8 M12 14 L17.2 8.8" /></g><rect x="10" y="4.2" width="4" height="3" rx=".8" fill={K} /><path d="M10.2 4.6 a1.8 1.8 0 0 1 3.6 0z" fill={c} /><circle cx="12" cy="14" r="5.6" fill={K} /><rect x="9.6" y="12" width="1.5" height="2.8" rx=".75" fill={W} /><rect x="12.9" y="12" width="1.5" height="2.8" rx=".75" fill={W} /></>,
  // 금은동: a brass scale, three stones on one pan, a lid on the other.
  gold_silver_bronze: (c) => <><path d="M5 10.6 L19 9.4" stroke={K} strokeWidth="2.4" strokeLinecap="round" /><path d="M12 10 V20 M8.4 20.6 H15.6" stroke={K} strokeWidth="2.2" strokeLinecap="round" /><path d="M1.6 14.6 Q5 17.8 8.4 14.6Z M15.6 13.4 Q19 16.6 22.4 13.4Z" fill={c} stroke={K} strokeWidth="1.3" /><circle cx="3.6" cy="13.4" r="1.25" fill="#f6cd45" stroke={K} strokeWidth=".6" /><circle cx="5.8" cy="13.2" r="1.1" fill="#dfe6f0" stroke={K} strokeWidth=".6" /><circle cx="7.6" cy="13.5" r="1" fill="#c97a3d" stroke={K} strokeWidth=".6" /><path d="M16.4 13.5 Q19 9.6 21.6 13.5Z" fill={W} stroke={K} strokeWidth="1.1" /></>,
  point_omok: (c) => <><circle cx="8" cy="13" r="5.5" fill={K} /><circle cx="16" cy="13" r="5.5" fill={W} stroke={K} strokeWidth="1.4" /><circle cx="19" cy="5" r="4" fill={c} />{txt(19, 7.2, 'P', 6, W)}</>,
  merge2048: () => <><rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#edc22e" stroke={K} strokeWidth="1.5" />{txt(12, 15.6, '2048', 6.6, W)}</>,
  magicswap: (c) => <><rect x="3" y="3" width="18" height="18" rx="2" fill={W} stroke={K} strokeWidth="1.5" /><path d="M9 3 V21 M15 3 V21 M3 9 H21 M3 15 H21" stroke={K} strokeWidth="1" /><rect x="3.8" y="3.8" width="4.4" height="4.4" fill={c} /><rect x="15.8" y="15.8" width="4.4" height="4.4" fill={c} /><path d="M7 12 Q12 7 17 12" fill="none" stroke={c} strokeWidth="1.6" /></>,
  blockstack: (c) => <><path d="M12 2.5 L20.5 7 L12 11.5 L3.5 7 Z" fill={c} stroke={K} strokeWidth="1.4" strokeLinejoin="round" /><path d="M3.5 7 L12 11.5 V21.5 L3.5 17 Z" fill="#ffd84d" stroke={K} strokeWidth="1.4" strokeLinejoin="round" /><path d="M20.5 7 L12 11.5 V21.5 L20.5 17 Z" fill="#36c5f0" stroke={K} strokeWidth="1.4" strokeLinejoin="round" /></>,
  blockglass: (c) => <><path d="M12 2.5 L20.5 7 L12 11.5 L3.5 7 Z" fill={c} stroke={K} strokeWidth="1.4" strokeLinejoin="round" /><path d="M3.5 7 L12 11.5 V21.5 L3.5 17 Z" fill="#cdefff" fillOpacity=".7" stroke={K} strokeWidth="1.4" strokeLinejoin="round" /><path d="M20.5 7 L12 11.5 V21.5 L20.5 17 Z" fill="#36c5f0" stroke={K} strokeWidth="1.4" strokeLinejoin="round" /></>,
  binairo: (c) => <><rect x="2" y="6" width="9.5" height="12" rx="2" fill={K} />{txt(6.75, 15.5, '0', 8, W)}<rect x="12.5" y="6" width="9.5" height="12" rx="2" fill={c} stroke={K} strokeWidth="1.2" />{txt(17.25, 15.5, '1', 8, W)}</>,
  onestroke: (c) => <><path d="M4 19 V5 H12 V19 H20 V5" fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /><circle cx="4" cy="19" r="2.6" fill={K} /><path d="M20 5 l-2.5 3.5 h5z" fill={K} /></>,
  colorlink: (c) => <><path d="M4 6 H12 V18 H20" fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M4 18 H8" stroke="#ff8a2b" strokeWidth="4" strokeLinecap="round" /><circle cx="4" cy="6" r="2.8" fill={K} /><circle cx="20" cy="18" r="2.8" fill={K} /></>,
  starbattle: (c) => <path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z" fill={c} stroke={K} strokeWidth="1.5" strokeLinejoin="round" />,
  nurikabe: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="3" fill={c} stroke={K} strokeWidth="1.5" /><path d="M3.3 9.5 H14.5 V3.3 M14.5 9.5 V15 H20.7 M9 15 V20.7" fill="none" stroke={K} strokeWidth="4" strokeLinejoin="round" /><circle cx="8" cy="5.8" r="3.2" fill={W} stroke={K} strokeWidth="1.1" />{txt(8, 7.9, '3', 5, K)}</>,
  hitori: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="3" fill={c} stroke={K} strokeWidth="1.5" /><circle cx="8" cy="8" r="3.6" fill={K} /><circle cx="16" cy="8" r="3.6" fill={W} stroke={K} strokeWidth="1.1" />{txt(16, 10.1, '2', 5, K)}<circle cx="8" cy="16" r="3.6" fill={W} stroke={K} strokeWidth="1.1" />{txt(8, 18.1, '2', 5, K)}<circle cx="16" cy="16" r="3.6" fill={K} /></>,
  hexslither: (c) => <><path d="M12 2.2 L20.5 7.1 V16.9 L12 21.8 L3.5 16.9 V7.1 Z" fill={c} stroke={K} strokeWidth="1.4" strokeLinejoin="round" /><path d="M12 2.2 L20.5 7.1 V16.9" fill="none" stroke="#1e6b47" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /><circle cx="16.25" cy="4.65" r="1.5" fill="#e23c52" stroke={W} strokeWidth=".6" /><circle cx="20.5" cy="12" r="1.5" fill="#ffc23d" stroke={W} strokeWidth=".6" />{txt(11, 15.6, '3', 9, '#d7263d')}</>,
  // 라이트업: a black numbered cell with a glowing bulb beside it and its light down the row.
  lightup: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="3" fill={c} stroke={K} strokeWidth="1.5" /><rect x="3.3" y="3.3" width="8.2" height="8.2" fill={K} />{txt(7.4, 9.4, '1', 6, W)}<circle cx="16.2" cy="7.4" r="4.4" fill="#fff3a0" opacity=".75" /><circle cx="16.2" cy="7.4" r="2.9" fill="#ffd23f" stroke={K} strokeWidth="1" /><path d="M16.2 12.4V20" stroke="#fff3a0" strokeWidth="2.4" strokeLinecap="round" /></>,
  // 카쿠로: a clue cell split by its diagonal with two sums, and a white number stone.
  kakuro: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="3" fill={c} stroke={K} strokeWidth="1.5" /><rect x="3.3" y="3.3" width="8.7" height="8.7" fill={K} /><path d="M3.3 3.3L12 12" stroke={c} strokeWidth=".8" />{txt(9.4, 7.2, '4', 4.4, c)}{txt(5.8, 11.2, '3', 4.4, c)}<circle cx="16.4" cy="16.4" r="3.6" fill={W} stroke={K} strokeWidth="1.1" />{txt(16.4, 18.5, '1', 5, K)}</>,
  kenken: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="3" fill={c} stroke={K} strokeWidth="1.5" /><path d="M12 2.5V12H21.5" stroke={K} strokeWidth="1.6" fill="none" /><circle cx="7.5" cy="8.4" r="3.3" fill={W} stroke={K} strokeWidth="1.1" />{txt(7.5, 10.4, '3', 4.8, K)}<circle cx="16.5" cy="16.6" r="3.3" fill={W} stroke={K} strokeWidth="1.1" />{txt(16.5, 18.6, '4', 4.8, K)}{txt(16, 7.6, '×', 6, K)}</>,
  masyu: (c) => <><rect x="5" y="5" width="14" height="14" rx="3" fill="none" stroke={c} strokeWidth="2.4" /><circle cx="5" cy="12" r="3.6" fill={K} /><circle cx="19" cy="12" r="3.6" fill={W} stroke={K} strokeWidth="1.5" /></>,
  nonogram: (c) => <>{[[0, 1, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 0]].flatMap((row, y) => row.map((on, x) => <rect key={`${x}${y}`} x={3 + x * 4.6} y={3 + y * 4.6} width="4" height="4" rx=".6" fill={on ? c : W} stroke={K} strokeWidth=".6" />))}</>,
  two_sided_poker: (c) => <><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill={W} stroke={K} strokeWidth="1.5" /><path d="M5.8 21 L18.2 3.2 V19 a2 2 0 0 1 -2 2 Z" fill={c} />{txt(9, 10, 'A', 6, K)}</>,
  monorail: (c) => <><rect x="3" y="5" width="18" height="14" rx="7" fill="none" stroke={K} strokeWidth="2.4" /><rect x="3" y="5" width="18" height="14" rx="7" fill="none" stroke={W} strokeWidth="1" strokeDasharray="1.5 2" /><rect x="9" y="2" width="6" height="5" rx="1.5" fill={c} stroke={K} strokeWidth="1.2" /></>,
  four_three: (c) => <><circle cx="5" cy="19" r="3.4" fill={c} stroke={K} strokeWidth="1" /><circle cx="12" cy="12" r="3.4" fill={c} stroke={K} strokeWidth="1" /><circle cx="19" cy="5" r="3.4" fill={c} stroke={K} strokeWidth="1" /><circle cx="19" cy="19" r="3" fill="#3f8cff" /><circle cx="5" cy="5" r="3" fill="#3fcf6a" /></>,
  flip_omok: (c) => <><path d="M12 3 a9 9 0 0 0 0 18 Z" fill={K} /><path d="M12 3 a9 9 0 0 1 0 18 Z" fill={W} stroke={K} strokeWidth="1.4" /><path d="M5 3.5 Q12 -1 19 3.5" fill="none" stroke={c} strokeWidth="1.8" /><path d="M19 3.5 l-3.4 -0.6 1.6 2.8z" fill={c} /></>,
  nine_mens_morris: (c) => <><rect x="2.5" y="2.5" width="19" height="19" fill="none" stroke={K} strokeWidth="1.3" /><rect x="6.5" y="6.5" width="11" height="11" fill="none" stroke={K} strokeWidth="1.3" /><path d="M12 2.5 V6.5 M12 17.5 V21.5 M2.5 12 H6.5 M17.5 12 H21.5" stroke={K} strokeWidth="1.3" /><circle cx="2.5" cy="2.5" r="2.4" fill={c} /><circle cx="12" cy="6.5" r="2.4" fill={c} /><circle cx="21.5" cy="21.5" r="2.4" fill={K} /></>,
  wallgo2: (c) => <><path d="M3 15 H15 V3" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" /><circle cx="9" cy="9" r="4" fill={c} stroke={K} strokeWidth="1.2" />{txt(18.5, 22, 'II', 8, c)}</>,
  slitherlink: (c) => <><path d="M4 4 H14 V9 H20 V20 H4 Z" fill="none" stroke={c} strokeWidth="2.4" strokeLinejoin="round" />{[4, 9.33, 14.67, 20].flatMap((y) => [4, 9.33, 14.67, 20].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" fill={K} />))}</>,
  gyulhap: (c) => <><path d="M6 3 L11 12 H1 Z" fill={c} stroke={K} strokeWidth="1.2" strokeLinejoin="round" /><circle cx="18" cy="7.5" r="4.5" fill={K} /><rect x="7" y="14" width="9" height="8" rx="1" fill={W} stroke={K} strokeWidth="1.4" /></>,
  indian_poker: (c) => <><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill={W} stroke={K} strokeWidth="1.5" />{txt(12, 16.5, '?', 12, c)}</>,
  wallgo: (c) => <><path d="M3 15 H15 V3" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" /><path d="M9 21 H21 V9" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" strokeOpacity=".35" /><circle cx="9" cy="9" r="4.2" fill={c} stroke={K} strokeWidth="1.2" /></>,
  heavy13: (c) => <><path d="M8 8 a4 4 0 0 1 8 0" fill="none" stroke={K} strokeWidth="2.6" /><circle cx="12" cy="15" r="7.5" fill={c} stroke={K} strokeWidth="1.5" />{txt(12, 18.2, '13', 8, W)}</>,
  janggi: (c) => <><path d="M8 2.5 H16 L21.5 8 V16 L16 21.5 H8 L2.5 16 V8 Z" fill="#f6e2b8" stroke={K} strokeWidth="1.5" />{txt(12, 16, '王', 10, c)}</>,
  russian_janggi: (c) => <><path d="M8 2.5 H16 L21.5 8 V16 L16 21.5 H8 L2.5 16 V8 Z" fill={c} stroke={K} strokeWidth="1.5" /><path d="M12 6 L13.6 10.2 L18 10.4 L14.6 13.2 L15.7 17.6 L12 15.2 L8.3 17.6 L9.4 13.2 L6 10.4 L10.4 10.2 Z" fill={W} /></>,
  russian_roulette: (c) => <><circle cx="12" cy="12" r="9.5" fill={K} />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={(12 + 5.4 * Math.sin((i * Math.PI) / 3)).toFixed(2)} cy={(12 - 5.4 * Math.cos((i * Math.PI) / 3)).toFixed(2)} r="2.1" fill={i === 0 ? c : W} />)}<circle cx="12" cy="12" r="1.3" fill={W} /></>,
  blind_gomoku: (c) => <><circle cx="12" cy="12" r="9" fill={K} /><path d="M2 10 Q12 6 22 10 V14 Q12 10 2 14 Z" fill={c} /><path d="M20 12 l3 4 M21 11 l3 1" stroke={c} strokeWidth="1.6" strokeLinecap="round" /></>,
  laser_janggi: (c) => <><path d="M2 20 L10 12 L16 16 L22 4" fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><path d="M2 20 L10 12 L16 16 L22 4" fill="none" stroke={W} strokeWidth=".8" /><path d="M8 10 L12 14" stroke={K} strokeWidth="2.4" strokeLinecap="round" /><rect x="1" y="17" width="5" height="5" rx="1" fill={K} /></>,
  nemo_count: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="2" fill="none" stroke={K} strokeWidth="1.8" /><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill={c} stroke={K} strokeWidth="1.4" /><rect x="10" y="10" width="4" height="4" fill={W} /></>,
  black_white: () => <><rect x="2" y="5" width="9.5" height="14" rx="2" fill={K} />{txt(6.75, 15.5, '8', 8, W)}<rect x="12.5" y="5" width="9.5" height="14" rx="2" fill={W} stroke={K} strokeWidth="1.3" />{txt(17.25, 15.5, '3', 8, K)}</>,
  black_white_2: (c) => <><rect x="2" y="5" width="9.5" height="14" rx="2" fill={K} />{txt(6.75, 15.5, '8', 8, W)}<rect x="12.5" y="5" width="9.5" height="14" rx="2" fill={W} stroke={K} strokeWidth="1.3" />{txt(17.25, 15.5, '3', 8, K)}<rect x="2" y="20.5" width="20" height="2.2" rx="1" fill={c} /></>,
  hexagon: (c) => <path d="M12 2 L20.7 7 V17 L12 22 L3.3 17 V7 Z" fill={c} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />,
  // A signal head on its side: green, yellow, red lamps (the game's own colours).
  equation_signal: (c) => <><rect x="1.5" y="7" width="21" height="10" rx="5" fill={K} stroke={c} strokeWidth="1.2" /><circle cx="6.3" cy="12" r="2.7" fill="#2fbf71" /><circle cx="12" cy="12" r="2.7" fill="#f2c230" /><circle cx="17.7" cy="12" r="2.7" fill="#e5484d" /></>,
  // Three stacked blocks, a plain number on top.
  equation_tower: (c) => <><rect x="3" y="15.5" width="18" height="6" rx="1.6" fill="#3b3f52" stroke={K} strokeWidth="1.2" /><rect x="5" y="9" width="14" height="6" rx="1.6" fill="#3b3f52" stroke={K} strokeWidth="1.2" /><rect x="7" y="2.5" width="10" height="6" rx="1.6" fill={c} stroke={K} strokeWidth="1.2" />{txt(12, 7.4, '7', 5.4, K)}{txt(12, 13.8, '×2', 4.8, W)}{txt(12, 20.3, '+3', 4.8, W)}</>,
  piggy_bank: (c) => <><ellipse cx="12" cy="13.5" rx="8.5" ry="6.5" fill={c} stroke={K} strokeWidth="1.4" /><path d="M7 8 L8 4.5 L10.5 7.5" fill={c} stroke={K} strokeWidth="1.2" strokeLinejoin="round" /><rect x="19" y="11.5" width="3.2" height="4" rx="1.4" fill={c} stroke={K} strokeWidth="1.2" /><path d="M10 8.5 H14" stroke={K} strokeWidth="1.6" strokeLinecap="round" /><circle cx="16.5" cy="11.5" r="1" fill={K} /><path d="M8 19 V22 M15 19 V22" stroke={K} strokeWidth="2" strokeLinecap="round" /></>,
  sudoku: (c) => <><rect x="2.5" y="2.5" width="19" height="19" rx="2" fill={W} stroke={K} strokeWidth="1.5" /><path d="M8.8 2.5 V21.5 M15.2 2.5 V21.5 M2.5 8.8 H21.5 M2.5 15.2 H21.5" stroke={K} strokeWidth=".9" />{txt(12, 14.8, '9', 6.5, c)}{txt(5.7, 8.2, '1', 5, K)}{txt(18.3, 20.6, '5', 5, K)}</>,
};

/** The emblem alone (used by the ranking page's #1 card too). */
export function GameEmblem({ game, size = 24 }: { game: GameId; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} className="block shrink-0" aria-hidden>{EMBLEMS[game](CERT_GAMES[game].color)}</svg>;
}
