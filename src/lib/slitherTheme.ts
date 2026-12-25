"use client";

import { type CSSProperties, useCallback, useSyncExternalStore } from 'react';
import { NIGHT_FRAME, NIGHT_PAPER, WOOD_FRAME, WOOD_PAPER } from '@/lib/boardPaper';
import { GALAXY, GALAXY_FRAME, GALAXY_PAPER, GEMS, galaxyShell } from '@/lib/galaxyTheme';
import { GALAXY_FROM, type SeasonId } from '@/lib/season';
import { useAfter, useSeason } from '@/lib/useSeason';
import { accentVars, fog } from '@/components/ui/gameUi';

/**
 * 슬리더링크 board themes. Each theme is one entry in SLITHER_THEMES: the page colours, the board palette and which
 * drawing styles it uses (numerals, loop line). A later seasonal theme is one more entry here (and its name in
 * messages: Slitherlink.theme_<id>); the board, the share card and the picker read everything from this table.
 *
 * - numerals 'serif': the show's Georgia numbers (Classic). 'cute': the rounded hand-drawn digits in slitherGlyphs.ts.
 * - digits (cute numerals): 'candy' = a candy-cane stripe, 'neon' = a bright core inside the colour.
 * - line 'plain': one solid stroke. 'garland': a cord with fairy-light bulbs that switch on when the loop is solid. 'stars': the same with little stars.
 * - clueStates: colour a clue once its count is met (satisfied) or passed (over). Classic keeps the show's look, without.
 * - effects: what the optional effects layer may do: `sky` behind the board, and what tops the loop on a clear.
 */
export type SlitherThemeId = 'classic' | 'wood' | 'night' | SeasonId;

export type SlitherTheme = {
  id: SlitherThemeId;
  /** Page accent (buttons, tabs) and the ink on it. */
  accent: string; ink: string;
  /** The page background under the fog (CSS background), and the fog glow colour (r, g, b). */
  page: string | null; fogRgb: string;
  board: {
    /** `bg` / `bg2` paint the share card too; `css` is a richer background for the board on the page, `frame` its shadow. */
    bg: string; bg2?: string; css?: string; frame?: string; dot: string; num: string; line: string; cross: string;
    hint: string; solution: string; track: string; wrong: string;
    /** A soft light under the player's lines. */
    glow?: string;
    /** Clue colours for the satisfied / over states (themes with clueStates). */
    numDone?: string; numOver?: string;
    /** Fairy-light (or star) colours along a festive line, in turn. */
    bulbs?: readonly string[];
  };
  numerals: 'serif' | 'cute';
  digits?: 'candy' | 'neon';
  line: 'plain' | 'garland' | 'stars';
  clueStates: boolean;
  effects: { sky: 'snow' | 'space' | null; celebrate: 'star' | 'planet' | null };
  /** Share card colours: background gradient, accent, text. */
  card: { bg: [string, string]; glow: string; accent: string; text: string; sub: string };
};

export const SLITHER_THEMES: SlitherTheme[] = [
  {
    id: 'galaxy',
    accent: GALAXY.accent, ink: GALAXY.ink,
    page: null, fogRgb: '186, 70, 255', // its page is galaxyShell()
    board: {
      bg: '#1a0b42', bg2: '#0a0524', css: GALAXY_PAPER, frame: GALAXY_FRAME, dot: GALAXY.dot, num: GALAXY.num, line: GALAXY.line, cross: GALAXY.cross,
      hint: GALAXY.gold, solution: GALAXY.gold, track: '#2fd08a', wrong: GALAXY.wrong, glow: GALAXY.glow,
      numDone: '#ff9bee', bulbs: GEMS,
    },
    numerals: 'cute', digits: 'neon', line: 'stars', clueStates: false, // looks only, as with Christmas below
    effects: { sky: 'space', celebrate: 'planet' },
    card: { bg: ['#2a0f6b', '#070318'], glow: 'rgba(222,54,200,0.42)', accent: '#ffb3f3', text: '#fff6fe', sub: 'rgba(246,232,255,0.72)' },
  },
  {
    id: 'christmas',
    accent: '#e23c52', ink: '#ffffff',
    page: 'linear-gradient(180deg, #0c1d19 0%, #0a1411 55%, #0d0f14 100%)', fogRgb: '226, 60, 82',
    board: {
      bg: '#fffaf0', bg2: '#eef5f3', dot: '#2c5747', num: '#d7263d', line: '#1e6b47', cross: '#7f93a6',
      hint: '#e0a21c', solution: '#e0a21c', track: '#4fa8e8', wrong: '#e5484d',
      numDone: '#23935c', numOver: '#3d2b2b',
      bulbs: ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'],
    },
    numerals: 'cute', digits: 'candy', line: 'garland', clueStates: false, // off: showing met/over clues would give Christmas players an edge in ranked challenges
    effects: { sky: 'snow', celebrate: 'star' },
    card: { bg: ['#123528', '#0a1512'], glow: 'rgba(226,60,82,0.38)', accent: '#ffc23d', text: '#fffaf0', sub: 'rgba(255,250,240,0.66)' },
  },
  {
    id: 'classic',
    accent: '#8f7cff', ink: '#ffffff',
    page: null, fogRgb: '120, 100, 220',
    board: {
      bg: '#eceeff', dot: '#5b45c9', num: '#5b45c9', line: '#2c1f78', cross: '#8a83b8',
      hint: '#e0a21c', solution: '#e0a21c', track: '#2fb47c', wrong: '#e5484d',
    },
    numerals: 'serif', line: 'plain', clueStates: false,
    effects: { sky: null, celebrate: null },
    card: { bg: ['#1b1838', '#0b0b0e'], glow: 'rgba(143,124,255,0.42)', accent: '#8f7cff', text: '#f2f4f8', sub: 'rgba(242,244,248,0.6)' },
  },
  {
    id: 'wood',
    accent: '#e0a45c', ink: '#2a1708',
    page: 'linear-gradient(180deg, #1b130c 0%, #120d09 55%, #0d0b0a 100%)', fogRgb: '224, 164, 92',
    board: {
      bg: '#ecc582', bg2: '#dcab62', css: WOOD_PAPER, frame: WOOD_FRAME, dot: '#5a3416', num: '#4a2810', line: '#3a1d0c', cross: '#94632f',
      hint: '#1f6fd1', solution: '#1f6fd1', track: '#1c8a4d', wrong: '#c4222b',
    },
    numerals: 'serif', line: 'plain', clueStates: false,
    effects: { sky: null, celebrate: null },
    card: { bg: ['#3a2614', '#120d09'], glow: 'rgba(224,164,92,0.36)', accent: '#f0c07c', text: '#fff6e6', sub: 'rgba(255,246,230,0.62)' },
  },
  {
    id: 'night',
    accent: '#7fb0ff', ink: '#0a1230',
    page: 'linear-gradient(180deg, #0b1126 0%, #090d1c 55%, #0a0b12 100%)', fogRgb: '110, 150, 255',
    board: {
      bg: '#17214a', bg2: '#0d1430', css: NIGHT_PAPER, frame: NIGHT_FRAME, dot: '#8fa6e6', num: '#e3eaff', line: '#74dcff', cross: '#7686bd',
      hint: '#ffc94d', solution: '#ffc94d', track: '#2fd08a', wrong: '#ff6b72', glow: '#74dcff',
    },
    numerals: 'serif', line: 'plain', clueStates: false,
    effects: { sky: null, celebrate: null },
    card: { bg: ['#16204a', '#090d1c'], glow: 'rgba(110,150,255,0.40)', accent: '#9cc4ff', text: '#f0f4ff', sub: 'rgba(227,234,255,0.62)' },
  },
];

export const CLASSIC_THEME = SLITHER_THEMES.find((t) => t.id === 'classic')!;
/** The player's saved pick, or the season's theme (the show's look out of season): no theme is the default without an end. */
export const slitherTheme = (picked: string | null | undefined, season: SeasonId | null) => SLITHER_THEMES.find((t) => t.id === picked) ?? SLITHER_THEMES.find((t) => t.id === season) ?? CLASSIC_THEME;

const THEME_KEY = 'puzzlthink_slither_theme';
const FX_KEY = 'puzzlthink_slither_fx';
const EVENT = 'puzzlthink-slither-prefs';

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } window.dispatchEvent(new Event(EVENT)); };

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
};
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

const BEFORE_GALAXY = SLITHER_THEMES.filter((t) => t.id !== 'galaxy');

/**
 * The player's theme and effects switch, kept per browser (localStorage). `motion` is whether animated effects may
 * run: the switch is on and the system does not ask for reduced motion.
 */
export function useSlitherPrefs() {
  const themeId = useSyncExternalStore(subscribe, () => read(THEME_KEY), () => null);
  const fxOff = useSyncExternalStore(subscribe, () => read(FX_KEY) === 'off', () => false);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false);
  const setTheme = useCallback((id: SlitherThemeId) => write(THEME_KEY, id), []);
  const setEffects = useCallback((on: boolean) => write(FX_KEY, on ? 'on' : 'off'), []);
  const season = useSeason();
  const theme = slitherTheme(themeId, season);
  // Galaxy joins the list when its season starts and stays in it; Christmas stays too.
  const themes = useAfter(GALAXY_FROM) || theme.id === 'galaxy' ? SLITHER_THEMES : BEFORE_GALAXY;
  return { theme, themes, setTheme, effects: !fxOff, setEffects, reducedMotion: reduced, motion: !fxOff && !reduced };
}

/** The game page's shell style for a theme: accent variables and the background (Classic: exactly the old look). */
export function themeShellStyle(theme: SlitherTheme): CSSProperties {
  if (theme.id === 'galaxy') return galaxyShell(theme.accent, theme.ink);
  const fogLayer = fog(theme.fogRgb);
  return { ...accentVars(theme.accent, theme.ink), backgroundImage: theme.page ? `${fogLayer}, ${theme.page}` : fogLayer };
}
