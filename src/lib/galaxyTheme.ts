import type { CSSProperties } from 'react';
import { accentVars } from '@/components/ui/gameUi';

/**
 * The January look, 은하 / Galaxy: violet deep space with magenta and teal nebulae, plasma lines, neon-gold numbers and
 * planets for stones. (The 밤하늘 / Night skin is a plain navy sky with a cyan line; 퍼즐 스너그 has the same planets.)
 * Colours, board background and page only; the drawn pieces are in components/galaxy.
 */
export const GALAXY = {
  accent: '#e58bff', ink: '#23063d',
  /** The player's line and the plasma round it. */
  line: '#ffd3fb', glow: '#ff3fd2',
  num: '#ffdf96', core: '#fffaf0', dot: '#b9a5ff', cross: '#a896ea', gold: '#ffc53d', wrong: '#ff5d68',
  rim: 'rgba(232,212,255,.9)',
} as const;

/** Jewel colours of the worlds: sun, rose nebula, comet, amethyst, emerald. */
export const GEMS = ['#ffcf4d', '#ff7ad9', '#58dcff', '#b18aff', '#5fecb0'] as const;

const dust = (x: number, y: number, r: number, a: number, rgb = '255,255,255') => `radial-gradient(circle at ${x}% ${y}%, rgba(${rgb},${a}) 0 ${r}px, transparent ${r + 0.5}px)`;
/** Star dust: far smaller and fainter than any dot or mark of a board. */
const DUST = [dust(7, 22, 0.6, 0.6), dust(18, 71, 0.5, 0.5), dust(29, 9, 0.7, 0.55, '255,226,170'), dust(37, 47, 0.5, 0.45), dust(46, 88, 0.6, 0.5, '190,225,255'), dust(58, 27, 0.5, 0.5), dust(66, 63, 0.6, 0.45), dust(77, 41, 0.5, 0.5, '255,200,245'), dust(88, 79, 0.7, 0.55), dust(94, 13, 0.6, 0.6)].join(', ');

/** The board: a window on deep space, nebulae at its corners and dark in the middle. */
export const GALAXY_PAPER = `${DUST}, radial-gradient(ellipse 62% 50% at 92% 4%, rgba(236,58,206,.36), transparent 72%), radial-gradient(ellipse 60% 48% at 4% 98%, rgba(24,190,214,.30), transparent 72%), radial-gradient(ellipse 56% 44% at 22% 20%, rgba(116,66,255,.30), transparent 74%), linear-gradient(155deg, #1c0b48 0%, #110634 50%, #090422 100%)`;
/** An iridescent rim: rose on the lit side, ice on the other, amethyst between. Same width as the Christmas frame. */
export const GALAXY_FRAME = '-1.5px -1.5px 0 3px #ff9bee, 1.5px 1.5px 0 3px #4fd6ff, 0 0 0 5px #7a3df0, 0 0 0 6.5px rgba(255,224,150,.6), 0 0 48px rgba(186,70,255,.42), 0 18px 50px rgba(0,0,0,.5)';

const FAR = (rgb: string, a: number, x: number, y: number, r: number) => `radial-gradient(${r}px ${r}px at ${x}px ${y}px, rgba(${rgb},${a}), transparent)`;
/** The page behind the board: nebulae over black violet, with two still layers of stars. */
export const GALAXY_PAGE = 'radial-gradient(ellipse 46% 40% at 88% 10%, rgba(222,54,200,.34), transparent 72%), radial-gradient(ellipse 44% 42% at 6% 36%, rgba(96,58,240,.36), transparent 72%), radial-gradient(ellipse 52% 36% at 76% 96%, rgba(22,170,204,.28), transparent 72%), linear-gradient(180deg, #0a0422 0%, #0d0630 46%, #070318 100%)';
export const galaxyShell = (accent: string, ink: string): CSSProperties => ({
  ...accentVars(accent, ink),
  backgroundImage: `${[FAR('255,255,255', 0.8, 24, 36, 1.1), FAR('223,232,255', 0.75, 110, 142, 1), FAR('255,243,196', 0.95, 184, 64, 1.5), FAR('255,255,255', 0.6, 238, 198, 1), FAR('255,205,245', 0.9, 292, 22, 1.2), FAR('255,255,255', 0.55, 64, 252, 1), FAR('190,232,255', 0.8, 330, 288, 1.3)].join(', ')}, ${GALAXY_PAGE}`,
  backgroundSize: `${Array(7).fill('360px 320px').join(', ')}, auto, auto, auto, auto`,
});

/** The frame of a puzzle's home card in January (Christmas: candy stripes). */
export const GALAXY_CARD: CSSProperties = {
  background: `${[dust(6, 12, 0.9, 0.95), dust(24, 4, 0.7, 0.8), dust(52, 3, 0.9, 0.9, '255,226,170'), dust(97, 44, 0.8, 0.9), dust(3, 58, 0.8, 0.85, '190,225,255'), dust(70, 97, 0.9, 0.9), dust(30, 96.5, 0.7, 0.8), dust(95, 88, 0.8, 0.9, '255,205,245')].join(', ')}, radial-gradient(circle at 92% 6%, #ff5fd6 0%, rgba(255,95,214,0) 52%), radial-gradient(circle at 6% 96%, #2fd0ee 0%, rgba(47,208,238,0) 50%), linear-gradient(140deg, #5a2be0 0%, #2a0f7a 55%, #1b0a55 100%)`,
  boxShadow: 'inset 0 0 0 1px rgba(255,205,245,.45)',
};
