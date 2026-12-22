// The same cube held another of the 24 ways, with its colours renamed to the faces their centres now sit on: what the
// server does to a numbered cube before it deals it (cube_orient, SQL). g is an engine rotation (0…23).
import { HOME, ROT_INV, ROT_MUL, rotVec, type Cube } from '../../src/lib/cube/engine';

export function heldAs(cube: Cube, g: number): Cube {
  const out = new Uint8Array(26);
  for (let c = 0; c < 26; c++) {
    const h = rotVec(g, HOME[c]), to = HOME.findIndex((x) => x.every((v, i) => v === h[i]));
    out[to] = ROT_MUL[g][ROT_MUL[cube[c]][ROT_INV[g]]];
  }
  return out;
}
