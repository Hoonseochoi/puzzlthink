// 퍼즐띵크 큐브: the 3×3 cube itself, without any drawing. Pure and synchronous, shared by the page, the guide solver,
// the columns and the tests; the SQL replay (cube_* functions) uses the same facelet order.
//
// Axes: x → R, y → U, z → F (towards the player). A cube is 26 cubies; each cubie holds one of the 24 rotations of the
// cube, saying how it has turned since it sat solved in its home slot (every turn is a rotation about the middle, so
// where a cubie is and which way it faces are the same thing). Faces are numbered U R F D L B = 0…5, and a colour is
// the number of the face it belongs to. Facelets are the usual 54-letter string: U1…U9 R1…R9 F1…F9 D1…D9 L1…L9 B1…B9.

export type Vec = readonly [number, number, number];
export const FACES = 'URFDLB';
export type FaceName = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export const NORMAL: readonly Vec[] = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
export const opposite = (f: number) => (f + 3) % 6;
export const faceOfNormal = (v: Vec) => NORMAL.findIndex((n) => n[0] === v[0] && n[1] === v[1] && n[2] === v[2]);

// ── the 24 rotations ──
export type Mat = readonly number[]; // 3×3, row by row
const mulM = (a: Mat, b: Mat): number[] => {
  const o = new Array<number>(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
const applyM = (m: Mat, v: Vec): Vec => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]].map((x) => x + 0) as unknown as Vec;
/** A quarter turn clockwise as seen from outside face f (−90° about its normal). */
const quarter = (f: number): Mat => {
  const [x, y, z] = NORMAL[f];
  // v → (n·v)n + v×n  (cos −90° = 0, sin −90° = −1)
  return [x * x, x * y + z, x * z - y, x * y - z, y * y, y * z + x, x * z + y, y * z - x, z * z];
};
const QUARTER: Mat[] = [0, 1, 2, 3, 4, 5].map(quarter);
export const ROT: Mat[] = (() => {
  const id: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const seen = new Map<string, Mat>([[id.join(), id]]);
  const list: Mat[] = [id];
  for (let i = 0; i < list.length; i++) for (const q of QUARTER) {
    const m = mulM(q, list[i]).map((x) => x + 0);
    if (!seen.has(m.join())) { seen.set(m.join(), m); list.push(m); }
  }
  return list;
})();
const ROT_INDEX = new Map(ROT.map((m, i) => [m.map((x) => x + 0).join(), i]));
const rotIndex = (m: Mat) => ROT_INDEX.get(m.map((x) => x + 0).join())!;
/** ROT_MUL[a][b]: rotation b, then rotation a. */
export const ROT_MUL: Uint8Array[] = ROT.map((a) => Uint8Array.from(ROT, (b) => rotIndex(mulM(a, b))));
export const ROT_INV: Uint8Array = Uint8Array.from(ROT, (m) => rotIndex([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]));
/** The rotation of a clockwise quarter turn of face f (as seen from outside), and of k of them. */
export const FACE_ROT: Uint8Array = Uint8Array.from(QUARTER, rotIndex);
export const faceRot = (f: number, k: number) => { let r = 0; for (let i = 0; i < ((k % 4) + 4) % 4; i++) r = ROT_MUL[FACE_ROT[f]][r]; return r; };
export const rotVec = (r: number, v: Vec): Vec => applyM(ROT[r], v);
/** Where rotation r sends face f. */
export const ROT_FACE: Uint8Array[] = ROT.map((m) => Uint8Array.from(NORMAL, (n) => faceOfNormal(applyM(m, n))));

// ── slots and cubies ──
export const HOME: Vec[] = (() => {
  const out: Vec[] = [];
  for (let y = 1; y >= -1; y--) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) if (x || y || z) out.push([x, y, z]);
  return out;
})();
const slotKey = (v: Vec) => (v[0] + 1) * 9 + (v[1] + 1) * 3 + v[2] + 1;
const SLOT = new Int8Array(27).fill(-1);
HOME.forEach((v, i) => { SLOT[slotKey(v)] = i; });
/** SLOT_OF[r][c]: the slot cubie c sits in once turned by r. */
const SLOT_OF: Uint8Array[] = ROT.map((_, r) => Uint8Array.from(HOME, (h) => SLOT[slotKey(rotVec(r, h))]));
/** Whether a slot is in the layer of face f. */
export const IN_LAYER: boolean[][] = NORMAL.map((n) => HOME.map((h) => h[0] * n[0] + h[1] * n[1] + h[2] * n[2] === 1));
export const cubieKind = (c: number) => HOME[c].filter((x) => x !== 0).length as 1 | 2 | 3; // centre, edge, corner

/** A cube: the rotation index (0…23) of each cubie, by home slot. */
export type Cube = Uint8Array;
export const solvedCube = (): Cube => new Uint8Array(26);
export const slotOf = (cube: Cube, c: number) => SLOT_OF[cube[c]][c];
export const cubiesInLayer = (cube: Cube, f: number) => { const out: number[] = []; for (let c = 0; c < 26; c++) if (IN_LAYER[f][SLOT_OF[cube[c]][c]]) out.push(c); return out; };

// ── moves ──
/** A turn: face * 3 + (quarters clockwise − 1): 0 = U, 1 = U2, 2 = U', 3 = R, … */
export type Move = number;
export const mv = (f: number, q: number): Move => f * 3 + (((q % 4) + 4) % 4) - 1;
export const moveFace = (m: Move) => Math.floor(m / 3);
export const moveQ = (m: Move) => (m % 3) + 1; // 1, 2, 3
export const invMove = (m: Move): Move => moveFace(m) * 3 + (2 - (m % 3));
export const invMoves = (ms: readonly Move[]) => [...ms].reverse().map(invMove);
export const moveName = (m: Move) => FACES[moveFace(m)] + ['', '2', "'"][m % 3];
export const movesText = (ms: readonly Move[]) => ms.map(moveName).join(' ');
export function parseMoves(s: string): Move[] {
  return s.replace(/[()[\],]/g, ' ').replace(/[’‘`]/g, "'").trim().split(/\s+/).filter(Boolean).map((w) => {
    const f = FACES.indexOf(w[0]);
    const tail = w.slice(1);
    const q = tail === '' ? 1 : tail === '2' || tail === "2'" ? 2 : tail === "'" ? 3 : 0;
    if (f < 0 || !q) throw new Error(`not a turn: ${w}`);
    return mv(f, q);
  });
}

/** Turns the cube in place. */
export function turn(cube: Cube, m: Move): Cube {
  const f = moveFace(m), layer = IN_LAYER[f], r = ROT_MUL[faceRot(f, moveQ(m))];
  for (let c = 0; c < 26; c++) if (layer[SLOT_OF[cube[c]][c]]) cube[c] = r[cube[c]];
  return cube;
}
export const applied = (cube: Cube, ms: readonly Move[]): Cube => { const c = cube.slice(); for (const m of ms) turn(c, m); return c; };

// ── facelets ──
/** Slot and outward face of each of the 54 stickers. */
export const FACELET: { slot: number; face: number }[] = (() => {
  const out: { slot: number; face: number }[] = [];
  const at = (f: number, r: number, c: number): Vec => {
    const a = c - 1, b = 1 - r;
    return ([[a, 1, -b], [1, b, -a], [a, b, 1], [a, -1, b], [-1, b, a], [-a, b, -1]] as Vec[])[f];
  };
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push({ slot: SLOT[slotKey(at(f, r, c))], face: f });
  return out;
})();
const FACELET_AT: Int8Array[] = HOME.map((_, s) => Int8Array.from([0, 1, 2, 3, 4, 5], (f) => FACELET.findIndex((x) => x.slot === s && x.face === f)));
export const faceletAt = (slot: number, face: number) => FACELET_AT[slot][face];

/** Colours (0…5) of the 54 stickers. */
export function facelets(cube: Cube): Uint8Array {
  const out = new Uint8Array(54);
  for (let c = 0; c < 26; c++) {
    const r = cube[c], s = SLOT_OF[r][c];
    for (let f = 0; f < 6; f++) if (IN_LAYER[f][c]) out[FACELET_AT[s][ROT_FACE[r][f]]] = f;
  }
  return out;
}
export const faceletText = (cube: Cube) => Array.from(facelets(cube), (f) => FACES[f]).join('');

/** The cube a facelet string shows, or null if it names a piece that does not exist or uses one twice. */
export function fromFacelets(s: string): Cube | null {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  const col = Array.from(s, (ch) => FACES.indexOf(ch));
  const cube = new Uint8Array(26).fill(255);
  for (let slot = 0; slot < 26; slot++) {
    let hit = false;
    for (let c = 0; c < 26 && !hit; c++) {
      if (cube[c] !== 255) continue;
      for (let r = 0; r < 24 && !hit; r++) {
        if (SLOT_OF[r][c] !== slot) continue;
        let ok = true;
        for (let f = 0; f < 6 && ok; f++) if (IN_LAYER[f][c]) ok = col[FACELET_AT[slot][ROT_FACE[r][f]]] === f;
        if (ok) { cube[c] = r; hit = true; }
      }
    }
    if (!hit) return null;
  }
  return cube;
}

/** Solved: every face shows one colour (centres never leave their faces, so nothing else needs to be asked). */
export function isSolved(cube: Cube): boolean {
  for (let c = 0; c < 26; c++) if (cube[c] !== 0 && cubieKind(c) !== 1) return false;
  return true;
}

/** Facelet permutation of a clockwise quarter of face f: after the turn, sticker i shows what sticker perm[i] did. */
export const FACELET_PERM: Uint8Array[] = [0, 1, 2, 3, 4, 5].map((f) => {
  const inv = ROT_INV[FACE_ROT[f]];
  return Uint8Array.from(FACELET, (x, i) => (IN_LAYER[f][x.slot] ? FACELET_AT[SLOT_OF[inv][x.slot]][ROT_FACE[inv][x.face]] : i));
});

// ── how the player holds it ──
/** A view is the rotation (0…23) that takes the cube's own faces to the faces of the screen (U on top, R right, F front). */
export type View = number;
/** The cube's face the player sees at screen face s. */
export const faceInView = (view: View, s: number) => ROT_FACE[ROT_INV[view]][s];
/** The screen face where the cube's face f is seen. */
export const viewOfFace = (view: View, f: number) => ROT_FACE[view][f];
export const moveInView = (view: View, screenMove: Move): Move => mv(faceInView(view, moveFace(screenMove)), moveQ(screenMove));
export const moveOnScreen = (view: View, bodyMove: Move): Move => mv(viewOfFace(view, moveFace(bodyMove)), moveQ(bodyMove));
/** Turning the whole cube the way screen face s turns, q quarters clockwise (x = R, y = U, z = F). */
export const turnView = (view: View, s: number, q: number): View => ROT_MUL[faceRot(s, q)][view];
/** The view with colour `up` on top and colour `front` in front. */
export const viewWith = (up: number, front: number): View => { const v = ROT.findIndex((_, r) => ROT_FACE[r][up] === 0 && ROT_FACE[r][front] === 2); if (v < 0) throw new Error('no such view'); return v; };

// ── scrambles for practice ──
/** n random turns, never the same face twice running, nor three in a row on one axis. */
export function randomMoves(n: number, rnd: () => number = Math.random): Move[] {
  const out: Move[] = [];
  while (out.length < n) {
    const f = Math.floor(rnd() * 6);
    const a = out.length ? moveFace(out[out.length - 1]) : -1, b = out.length > 1 ? moveFace(out[out.length - 2]) : -1;
    if (f === a || (f === opposite(a) && b === f)) continue;
    out.push(mv(f, 1 + Math.floor(rnd() * 3)));
  }
  return out;
}

/** Joins neighbouring turns of one face (also across a turn of the opposite face): how many turns a person made. */
export function mergedLength(ms: readonly Move[]): number {
  const st: { f: number; q: number }[] = [];
  for (const m of ms) {
    const f = moveFace(m);
    let k = st.length - 1;
    if (k >= 0 && st[k].f === opposite(f) && k > 0 && st[k - 1].f === f) k--;
    if (k >= 0 && st[k].f === f) { st[k].q = (st[k].q + moveQ(m)) % 4; if (!st[k].q) st.splice(k, 1); } else st.push({ f, q: moveQ(m) });
  }
  return st.length;
}
