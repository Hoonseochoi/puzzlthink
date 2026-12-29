"use client";

import { type CSSProperties, useCallback, useSyncExternalStore } from 'react';
import { accentVars } from '@/components/ui/gameUi';
import { NIGHT_FRAME, NIGHT_PAPER, WOOD_FRAME, WOOD_PAPER } from '@/lib/boardPaper';
import { GALAXY, GALAXY_FRAME, GALAXY_PAPER, galaxyShell } from '@/lib/galaxyTheme';
import { GALAXY_FROM } from '@/lib/season';
import { STAR_TINTS } from '@/lib/starbattle';
import { useAfter, useSeason } from '@/lib/useSeason';
import { useXmas, xmasShell } from '@/lib/xmasTheme';

/**
 * Board skins for the logic puzzles: 기본, 원목 (wood), 밤하늘 (night sky) and 은하 (galaxy), picked in the header and kept
 * per browser. A season (season.ts) only sets the default: in its season the Christmas look (xmasTheme.ts) is one more
 * choice and is drawn until the player picks another; in January Galaxy is drawn for everyone who has picked nothing
 * (somebody who switched Christmas off asked for the everyday board and keeps it), and stays in the list afterwards.
 * Looks only: a skin must show exactly what the everyday board shows, never more about the answer (maps are ranked).
 * 슬리더링크 has the same two looks in its own table (slitherTheme.ts).
 */
export type BoardSkinId = 'classic' | 'wood' | 'night' | 'galaxy' | 'xmas';

export type BoardSkin = {
  id: 'wood' | 'night' | 'galaxy';
  /** CSS background of the board, and the shadow with its frame. */
  paper: string; frame: string;
  grid: string; grid5: string; dot: string; cross: string;
  /** Printed numbers and the strips behind them (노노그램); `done` = a clue already met. */
  ink: string; clue: string; done: string;
  /** The player's line, a soft glow under it, a piece of line without a colour yet (컬러 잇기) and the revealed answer. */
  line: string; glow: string | null; loose: string; solution: string;
  /** Tint of a coloured line's cells (컬러 잇기). */
  tint: number;
  /** A light rim round dark stones, where the board itself is dark. */
  rim?: string;
  star: { edge: string; grid: string; tints: string[]; cross: string; stone: 'black' | 'white' };
  nono: { stone: [string, string, string]; hover: string };
  binairo: { bg: string; cells: [string, string]; fixed: string; ring: string };
  hex: { cells: [string, string, string]; frame: string; dot: string; num: string; line: string; cross: string; grid: string };
  /** Red marks of a broken rule, where the everyday red is too dark for the board. */
  wrong?: string;
};

/** Mix two #rrggbb colours (k = share of the second). */
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

export const BOARD_SKINS: Record<BoardSkin['id'], BoardSkin> = {
  wood: {
    id: 'wood', paper: WOOD_PAPER, frame: WOOD_FRAME,
    grid: 'rgba(92,52,18,.34)', grid5: 'rgba(92,52,18,.75)', dot: 'rgba(92,52,18,.6)', cross: 'rgba(92,52,18,.72)',
    ink: '#3a1d0c', clue: 'rgba(255,240,208,.42)', done: '#2f6b2a',
    line: '#a3211c', glow: null, loose: '#7a5a34', solution: '#1f6fd1', tint: 0.24,
    star: { edge: '#4a2810', grid: 'rgba(74,40,16,.2)', tints: STAR_TINTS.map((c) => mix(c, '#d9a55c', 0.3)), cross: 'rgba(58,29,12,.5)', stone: 'black' },
    nono: { stone: ['#5a4632', '#2c1c10', '#140b05'], hover: '#2f8f4e' },
    binairo: { bg: '#8a5a2c', cells: ['#ecc88c', '#e6bf80'], fixed: '#cf9f60', ring: '#a3211c' },
    hex: { cells: ['#eeca8e', '#e6bd7c', '#f3d5a0'], frame: '#8a5526', dot: '#6b3f1c', num: '#3a1d0c', line: '#3a1d0c', cross: '#94683a', grid: '#c99a58' },
  },
  night: {
    id: 'night', paper: NIGHT_PAPER, frame: NIGHT_FRAME,
    grid: 'rgba(143,166,230,.20)', grid5: 'rgba(143,166,230,.52)', dot: 'rgba(160,182,240,.55)', cross: '#7d8cc2',
    ink: '#e3eaff', clue: 'rgba(143,166,230,.12)', done: '#7fe0a8',
    line: '#74dcff', glow: '#74dcff', loose: '#8794bf', solution: '#ffc94d', tint: 0.3,
    rim: 'rgba(196,214,255,.78)',
    star: { edge: '#c3d1ff', grid: 'rgba(195,209,255,.13)', tints: STAR_TINTS.map((c) => mix(c, '#101836', 0.46)), cross: 'rgba(227,234,255,.55)', stone: 'white' },
    nono: { stone: ['#ffffff', '#d5e0ff', '#93a8df'], hover: '#74dcff' },
    binairo: { bg: '#0b1129', cells: ['#1c2750', '#182145'], fixed: '#34437c', ring: '#74dcff' },
    hex: { cells: ['#1c2750', '#182145', '#222e5c'], frame: '#4c62ad', dot: '#a0b6f0', num: '#e3eaff', line: '#74dcff', cross: '#7d8cc2', grid: '#33427a' },
  },
  galaxy: {
    id: 'galaxy', paper: GALAXY_PAPER, frame: GALAXY_FRAME,
    grid: 'rgba(196,170,255,.22)', grid5: 'rgba(222,196,255,.62)', dot: 'rgba(204,184,255,.62)', cross: GALAXY.cross,
    ink: '#fbf3ff', clue: 'rgba(206,160,255,.15)', done: '#6ff0b6',
    line: GALAXY.line, glow: GALAXY.glow, loose: '#8d97ad', solution: GALAXY.gold, tint: 0.24, // loose is grey: a lilac one passed for the violet pair
    rim: GALAXY.rim, wrong: GALAXY.wrong,
    star: { edge: '#ecdcff', grid: 'rgba(236,220,255,.13)', tints: ['#9c2149', '#984b0b', '#7d6406', '#156c41', '#0d6374', '#234dac', '#6333ba', '#a02d8c', '#504c68', '#4a7617'], cross: 'rgba(255,250,255,.66)', stone: 'white' },
    nono: { stone: ['#ffe3fb', '#e673ff', '#7a2be2'], hover: '#ff7ad9' },
    binairo: { bg: '#0a0424', cells: ['#271258', '#1f0e48'], fixed: '#553399', ring: '#e04ccf' },
    hex: { cells: ['#2a1360', '#210e4d', '#34196f'], frame: '#5d3cc4', dot: '#cdbbff', num: GALAXY.num, line: GALAXY.line, cross: '#b3a2ee', grid: '#4b3389' },
  },
};

const KEY = 'puzzlthink_board_skin';
const EVENT = 'puzzlthink-board-skin';
/** The logic puzzles with skins (the others keep one look for now). */
const SKIN_GAMES: ReadonlySet<string> = new Set(['masyu', 'colorlink', 'onestroke', 'starbattle', 'binairo', 'nonogram', 'hexslither']);

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
};
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** The look of one logic game: `skin` (null = the everyday or the Christmas board), `festive` for Christmas, `motion` for the moving parts of a season's look, `pick` to change it. */
export function useBoardSkin(game: string) {
  const { available: xmas, on: festive, off: xmasOff, setOn, reduced } = useXmas(game);
  const season = useSeason();
  const galaxyOut = useAfter(GALAXY_FROM);
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const available = SKIN_GAMES.has(game);
  const own: BoardSkinId = saved === 'classic' || saved === 'wood' || saved === 'night' || saved === 'galaxy' ? saved : season === 'galaxy' && !xmasOff ? 'galaxy' : 'classic';
  const id: BoardSkinId = festive ? 'xmas' : available ? own : 'classic';
  const pick = useCallback((next: BoardSkinId) => {
    // In season Christmas is a switch of its own: any other choice turns it off.
    if (next === 'xmas') { setOn(true); return; }
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
    window.dispatchEvent(new Event(EVENT));
    if (xmas) setOn(false);
  }, [xmas, setOn]);
  const options: BoardSkinId[] = !available ? [] : [...(xmas ? ['xmas' as const] : []), ...(galaxyOut || id === 'galaxy' ? ['galaxy' as const] : []), 'classic', 'wood', 'night'];
  return { id, options, pick, festive, motion: (festive || id === 'galaxy') && !reduced, skin: id === 'classic' || id === 'xmas' ? null : BOARD_SKINS[id] };
}

/** The page behind a skinned board; the game keeps its own accent. `plain` is the everyday background. */
export function skinShell(id: BoardSkinId, accent: string, ink: string, plain: string): CSSProperties {
  if (id === 'xmas') return xmasShell(accent, ink);
  if (id === 'galaxy') return galaxyShell(accent, ink);
  const page = id === 'wood' ? 'radial-gradient(ellipse 70% 45% at 50% 14%, rgba(230, 185, 114, .16), transparent 70%), linear-gradient(180deg, #1b130c 0%, #120d09 55%, #0d0b0a 100%)'
    : id === 'night' ? 'radial-gradient(ellipse 70% 45% at 50% 12%, rgba(110, 150, 255, .18), transparent 70%), linear-gradient(180deg, #0b1126 0%, #090d1c 55%, #0a0b12 100%)' : plain;
  return { ...accentVars(accent, ink), backgroundImage: page };
}
