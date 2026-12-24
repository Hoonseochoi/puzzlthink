// 산타의 빙판 배달: the season's look in one place. The engine (src/lib/ice), the stage's motion and the server know
// nothing of Santa: a later theme (a penguin courier in January, say) swaps this file, art.ts and the music, keeps the
// rest. `snow` is the normal look, `space` the 우주산타 one.
import {
  asteroidSvg, hatSvg, houseSvg, planetSvg, presentSvg, rudolphFlySvg, rudolphSvg, santaSvg, sleighSvg, treeSvg,
  type Arms, type Eyes, type Face, type RudolphPose,
} from './art';

export type Look = 'snow' | 'space';

export const THEME = {
  id: 'christmas',
  /** the courier in the sprites (front / back / side, poses) */
  courier: (face: Face, arms: Arms, eyes: Eyes, look: Look, p: string) => santaSvg({ face, arms, eyes, suit: look === 'space' }, p),
  /** the helper beside the board (normal look) */
  helper: (pose: RudolphPose, p: string) => rudolphSvg(pose, p),
  /** 우주산타: the sleigh and its puller */
  vehicle: (eyes: Eyes, p: string) => sleighSvg(p, eyes),
  puller: (frame: number, p: string) => rudolphFlySvg(p, frame),
  obstacle: (look: Look, n: number, p: string) => (look === 'space' ? asteroidSvg(n, p) : treeSvg(n, p)),
  house: (look: Look, lit: boolean, n: number, p: string) => (look === 'space' ? planetSvg(lit, n, p) : houseSvg(lit, n, p)),
  gift: (n: number, p: string) => presentSvg(n, p),
  hat: (p: string) => hatSvg(p),
  music: { snow: '/audio/ice-delivery/winter-puzzle-waltz.m4a', space: '/audio/ice-delivery/over-the-snowy-roofs.m4a' },
  musicTitle: { snow: 'Winter Puzzle Waltz', space: 'Over the Snowy Roofs' },
  colors: {
    snow: { page: '#0c1a38', accent: '#ff5a5f', ink: '#0d1b36', trail: '#f2fdff', trailGlow: '#9fe3ff', blade: 'rgba(80,140,200,', spark: '#ffffff' },
    space: { page: '#050716', accent: '#ffd25e', ink: '#070a20', trail: '#fff1b8', trailGlow: '#ff8fd0', blade: 'rgba(255,200,120,', spark: '#fff6cf' },
  },
  /** last day the season's icons can be earned (KST, inclusive) */
  seasonEnds: '2026-12-31',
} as const;
