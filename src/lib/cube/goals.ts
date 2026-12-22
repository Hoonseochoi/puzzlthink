// The shape to aim for at each step of the guide, as 54 stickers ('.' = does not matter yet, 'o' = in place, turned any
// way), and how the cube is held in the picture. Read off a solved cube, so a goal can never show an impossible one.
import { FACELET, IN_LAYER, cubieKind, faceletText, solvedCube, viewWith, type View } from './engine';
import type { StageId } from './guide';

const SOLVED = faceletText(solvedCube()), W = 0, Y = 3;
const on = (c: number, f: number) => IN_LAYER[f][c];
/** `shown(cubie, face)` picks the stickers to colour. */
const pick = (shown: (c: number, f: number) => boolean | 'o') => FACELET.map(({ slot, face }, i) => { const s = shown(slot, face); return s === 'o' ? 'o' : s ? SOLVED[i] : '.'; }).join('');
const centre = (c: number) => cubieKind(c) === 1, edge = (c: number) => cubieKind(c) === 2;
const whiteCross = (c: number) => centre(c) || (edge(c) && on(c, W)), firstLayer = (c: number) => centre(c) || on(c, W), twoLayers = (c: number) => centre(c) || !on(c, Y);

export const GOAL: Record<StageId, { stickers: string; view: View }> = {
  // white edges round the yellow middle: the one goal that is not part of a solved cube
  petals: { stickers: FACELET.map(({ slot, face }, i) => (centre(slot) ? SOLVED[i] : face === Y && edge(slot) ? 'U' : '.')).join(''), view: viewWith(Y, 2) },
  cross: { stickers: pick(whiteCross), view: 0 },
  corners: { stickers: pick(firstLayer), view: 0 },
  middle: { stickers: pick(twoLayers), view: viewWith(Y, 2) },
  ycross: { stickers: pick((c, f) => twoLayers(c) || (edge(c) && f === Y)), view: viewWith(Y, 2) },
  yedges: { stickers: pick((c) => twoLayers(c) || edge(c)), view: viewWith(Y, 2) },
  yplaces: { stickers: pick((c) => twoLayers(c) || edge(c) || 'o'), view: viewWith(Y, 2) },
  yfaces: { stickers: SOLVED, view: viewWith(Y, 2) },
};
