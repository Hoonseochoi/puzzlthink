// 퍼즐띵크 큐브: the guide. A beginner's layer method that always knows the next step from any cube: white petals round
// the yellow middle → white cross → white corners → middle layer → yellow cross → its edges, its corners' places, its
// corners' faces. The formulas were picked for a phone: only the middle layer and the yellow cross need the front face.
//
// nextStep(cube) reads the cube and gives one step: which turns, how to hold the cube, which blocks matter and what the
// cube looks like afterwards. GuideRun walks a player through a step turn by turn: the same face turned another way, or a
// few stray turns, are worked back in; anything else is read afresh. onScreen() says what the player does with a finger
// next: turn a layer they can reach, or turn the whole cube first.
import {
  HOME, IN_LAYER, ROT_FACE, applied, cubieKind, faceInView, invMove, isSolved, moveFace, moveInView, moveQ, mv, parseMoves, slotOf, solvedCube, turn, turnView, viewOfFace, viewWith,
  type Cube, type Move, type View,
} from './engine';

export type StageId = 'petals' | 'cross' | 'corners' | 'middle' | 'ycross' | 'yedges' | 'yplaces' | 'yfaces';
export const STAGES: StageId[] = ['petals', 'cross', 'corners', 'middle', 'ycross', 'yedges', 'yplaces', 'yfaces'];
/** What the player sees in front of them: which picture and sentence to show. */
export type CaseId =
  | 'petal' | 'drop'
  | 'corner.right' | 'corner.left' | 'corner.top' | 'corner.stuck'
  | 'middle.right' | 'middle.left' | 'middle.stuck'
  | 'ycross.dot' | 'ycross.angle' | 'ycross.line'
  | 'yedges.side' | 'yedges.across'
  | 'yplaces.none' | 'yplaces.one'
  | 'yfaces';
export type Step = {
  stage: StageId; case: CaseId;
  /** turns of the cube's own faces */
  moves: Move[];
  /** where each part of the turns begins: bringing a piece into place ('set'), then the formula ('formula') */
  parts: { at: number; kind: 'set' | 'formula'; name?: FormulaId; times?: number }[];
  /** how to hold the cube for the formula, or null when any way with yellow on top does */
  view: View | null;
  /** cubies this step is about, and those already done */
  focus: number[]; done: number[];
};

// ── formulas, as written with yellow on top ──
export const FORMULAS = {
  cornerRight: "R U R' U'", cornerLeft: "L' U' L U",
  middleRight: "U R U' R' U' F' U F", middleLeft: "U' L' U L U F U' F'",
  yellowCross: "F R U R' U' F'",
  yellowEdges: "R U R' U R U2 R'",
  yellowPlaces: "U R U' L' U R' U' L",
  yellowFaces: "R' D' R D",
} as const;
export type FormulaId = keyof typeof FORMULAS;
const ALG = Object.fromEntries(Object.entries(FORMULAS).map(([k, v]) => [k, parseMoves(v)])) as Record<FormulaId, Move[]>;

const W = 0, Y = 3; // white and yellow, by the faces they belong to
const SIDES = [2, 1, 5, 4]; // F R B L: once round, seen with yellow below
const faces = (c: number) => [0, 1, 2, 3, 4, 5].filter((f) => IN_LAYER[f][c]);
const cubie = (...f: number[]) => HOME.findIndex((_, c) => { const g = faces(c); return g.length === f.length && f.every((x) => g.includes(x)); });
const W_EDGES = SIDES.map((s) => cubie(W, s)), Y_EDGES = SIDES.map((s) => cubie(Y, s));
const M_EDGES = [[2, 1], [1, 5], [5, 4], [4, 2]].map(([a, b]) => cubie(a, b));
const W_CORNERS = [[2, 1], [1, 5], [5, 4], [4, 2]].map(([a, b]) => cubie(W, a, b)), Y_CORNERS = [[2, 1], [1, 5], [5, 4], [4, 2]].map(([a, b]) => cubie(Y, a, b));
const CENTRES = [0, 1, 2, 3, 4, 5].map((f) => cubie(f));
const ok = (cube: Cube, c: number) => cube[c] === 0 || cubieKind(c) === 1; // a middle may have spun in its place: nothing to see
/** The face where cubie c's sticker of colour f is now. */
const at = (cube: Cube, c: number, f: number) => ROT_FACE[cube[c]][f];
const inPlace = (cube: Cube, c: number) => slotOf(cube, c) === c;
const inFace = (cube: Cube, c: number, f: number) => IN_LAYER[f][slotOf(cube, c)];
const petal = (cube: Cube, c: number) => at(cube, c, W) === Y;
const yTurn = (q: number): Move[] => (((q % 4) + 4) % 4 ? [mv(Y, q)] : []);
const inView = (v: View, ms: readonly Move[]) => ms.map((m) => moveInView(v, m));
const yellowUp = (front: number) => viewWith(Y, front);
const repeat = <T,>(a: readonly T[], n: number) => Array.from({ length: n }, () => a).flat();

export function stageOf(cube: Cube): StageId | null {
  if (isSolved(cube)) return null;
  if (!W_EDGES.every((c) => ok(cube, c))) return W_EDGES.every((c) => ok(cube, c) || petal(cube, c)) ? 'cross' : 'petals';
  if (!W_CORNERS.every((c) => ok(cube, c))) return 'corners';
  if (!M_EDGES.every((c) => ok(cube, c))) return 'middle';
  if (!Y_EDGES.every((c) => at(cube, c, Y) === Y)) return 'ycross';
  if (!Y_EDGES.every((c) => ok(cube, c))) return 'yedges';
  if (!Y_CORNERS.every((c) => inPlace(cube, c))) return 'yplaces';
  return 'yfaces';
}

// ── 1. petals: the shortest way to bring one more white edge round the yellow middle, keeping those already there ──
const EDGE_NEXT: Uint8Array[] = (() => { // [move][rotation of an edge cubie] is all that matters per edge
  const out: Uint8Array[] = [];
  for (const c of W_EDGES) for (let m = 0; m < 18; m++) {
    const t = new Uint8Array(24);
    for (let r = 0; r < 24; r++) { const cube = solvedCube(); cube[c] = r; turn(cube, m); t[r] = cube[c]; }
    out.push(t);
  }
  return out;
})();
function petalMoves(cube: Cube): { moves: Move[]; edge: number } {
  const good = (i: number, r: number) => r === 0 || ROT_FACE[r][W] === Y;
  const start = W_EDGES.map((c) => cube[c]);
  const kept = start.map((r, i) => good(i, r));
  const key = (s: number[]) => s[0] + 24 * (s[1] + 24 * (s[2] + 24 * s[3]));
  const seen = new Set([key(start)]);
  let level: { s: number[]; path: Move[] }[] = [{ s: start, path: [] }];
  for (let d = 0; d < 7; d++) {
    const next: typeof level = [];
    for (const n of level) for (let m = 0; m < 18; m++) {
      if (n.path.length && moveFace(m) === moveFace(n.path[n.path.length - 1])) continue;
      const s = n.s.map((r, i) => EDGE_NEXT[i * 18 + m][r]), k = key(s);
      if (seen.has(k)) continue;
      seen.add(k);
      if (s.every((r, i) => !kept[i] || good(i, r))) { const i = s.findIndex((r, j) => !kept[j] && good(j, r)); if (i >= 0) return { moves: [...n.path, m], edge: W_EDGES[i] }; }
      next.push({ s, path: [...n.path, m] });
    }
    level = next;
  }
  throw new Error('petals');
}

/** The next step for this cube, or null when it is solved. */
export function nextStep(cube: Cube): Step | null {
  const stage = stageOf(cube);
  if (!stage) return null;
  const whiteDone = [...CENTRES, ...W_EDGES.filter((c) => ok(cube, c))];
  const formula = (name: FormulaId, times = 1, set: Move[] = [], view: View): Pick<Step, 'moves' | 'parts' | 'view'> => ({
    moves: [...set, ...inView(view, repeat(ALG[name], times))],
    parts: [...(set.length ? [{ at: 0, kind: 'set' as const }] : []), { at: set.length, kind: 'formula' as const, name, times }], view,
  });
  switch (stage) {
    case 'petals': {
      const { moves, edge } = petalMoves(cube);
      return { stage, case: 'petal', moves, parts: [{ at: 0, kind: 'set' }], view: null, focus: [edge], done: [...CENTRES, ...W_EDGES.filter((c) => ok(cube, c) || petal(cube, c))] };
    }
    case 'cross': {
      // the petal whose side colour is closest to its own middle, then half a turn of that side
      let best: { c: number; q: number; side: number } | null = null;
      for (const c of W_EDGES) {
        if (ok(cube, c)) continue;
        const side = faces(c).find((f) => f !== W)!;
        for (const q of [0, 1, 3, 2]) { const t = applied(cube, yTurn(q)); if (at(t, c, side) === side) { const cost = q === 0 ? 0 : q === 2 ? 2 : 1; if (!best || cost < (best.q === 0 ? 0 : best.q === 2 ? 2 : 1)) best = { c, q, side }; } }
      }
      const moves = [...yTurn(best!.q), mv(best!.side, 2)];
      return { stage, case: 'drop', moves, parts: [{ at: 0, kind: 'set' }], view: null, focus: [best!.c], done: whiteDone };
    }
    case 'corners': {
      let best: Step | null = null;
      for (const c of W_CORNERS) {
        if (ok(cube, c) || !inFace(cube, c, Y)) continue;
        const [a, b] = faces(c).filter((f) => f !== W);
        for (const [front, other] of [[a, b], [b, a]]) {
          const v = yellowUp(front), right = viewOfFace(v, other) === 1;
          for (let q = 0; q < 4; q++) {
            const t = applied(cube, yTurn(q));
            // above its own slot?
            if (!(IN_LAYER[front][slotOf(t, c)] && IN_LAYER[other][slotOf(t, c)])) continue;
            const w = viewOfFace(v, at(t, c, W));
            // white to the side: one go; white on top: three. White to the front is the mirror hand's one-go case.
            const times = w === (right ? 1 : 4) ? 1 : w === 0 ? 3 : 0;
            if (!times || (times === 3 && !right)) continue;
            const f = formula(right ? 'cornerRight' : 'cornerLeft', times, yTurn(q), v);
            if (!best || f.moves.length < best.moves.length) best = { stage, case: times === 3 ? 'corner.top' : right ? 'corner.right' : 'corner.left', ...f, focus: [c], done: [...whiteDone, ...W_CORNERS.filter((x) => ok(cube, x))] };
          }
        }
      }
      if (best) return best;
      // every white corner left is stuck in the bottom layer: lift one out
      const slot = W_CORNERS.find((s) => !ok(cube, s))!; // this slot holds a wrong (or twisted) corner
      const c = W_CORNERS.find((x) => slotOf(cube, x) === slot) ?? Y_CORNERS.find((x) => slotOf(cube, x) === slot)!;
      const [a, b] = faces(slot).filter((f) => f !== W);
      const front = viewOfFace(yellowUp(a), b) === 1 ? a : b;
      return { stage, case: 'corner.stuck', ...formula('cornerRight', 1, [], yellowUp(front)), focus: [c], done: [...whiteDone, ...W_CORNERS.filter((x) => ok(cube, x))] };
    }
    case 'middle': {
      const done = [...whiteDone, ...W_CORNERS, ...M_EDGES.filter((c) => ok(cube, c))];
      let best: Step | null = null;
      for (const c of M_EDGES) {
        if (!inFace(cube, c, Y)) continue;
        const [a, b] = faces(c), up = at(cube, c, a) === Y ? a : b, side = up === a ? b : a;
        const v = yellowUp(side), right = viewOfFace(v, up) === 1;
        for (let q = 0; q < 4; q++) {
          if (at(applied(cube, yTurn(q)), c, side) !== side) continue;
          const f = formula(right ? 'middleRight' : 'middleLeft', 1, yTurn(q), v);
          if (!best || f.moves.length < best.moves.length) best = { stage, case: right ? 'middle.right' : 'middle.left', ...f, focus: [c], done };
        }
      }
      if (best) return best;
      const slot = M_EDGES.find((s) => !ok(cube, s))!, c = M_EDGES.find((x) => slotOf(cube, x) === slot)!, [a, b] = faces(slot);
      const front = viewOfFace(yellowUp(a), b) === 1 ? a : b;
      return { stage, case: 'middle.stuck', ...formula('middleRight', 1, [], yellowUp(front)), focus: [c], done };
    }
    case 'ycross': {
      const done = [...CENTRES, ...W_EDGES, ...W_CORNERS, ...M_EDGES];
      const up = SIDES.map((s) => Y_EDGES.some((c) => at(cube, c, Y) === Y && IN_LAYER[s][slotOf(cube, c)]));
      const n = up.filter(Boolean).length;
      const holds = (v: View, dirs: number[]) => dirs.every((d) => up[SIDES.indexOf(faceInView(v, d))]);
      const views = SIDES.map(yellowUp);
      if (n === 0) return { stage, case: 'ycross.dot', ...formula('yellowCross', 1, [], views[0]), focus: Y_EDGES, done };
      const line = views.find((v) => holds(v, [1, 4]));
      if (line !== undefined) return { stage, case: 'ycross.line', ...formula('yellowCross', 1, [], line), focus: Y_EDGES, done };
      return { stage, case: 'ycross.angle', ...formula('yellowCross', 1, [], views.find((v) => holds(v, [5, 4]))!), focus: Y_EDGES, done };
    }
    case 'yedges': {
      const done = [...CENTRES, ...W_EDGES, ...W_CORNERS, ...M_EDGES];
      const all = (c: Cube) => Y_EDGES.every((e) => ok(c, e));
      for (const q of [0, 1, 3, 2]) if (all(applied(cube, yTurn(q)))) return { stage, case: 'yedges.side', moves: yTurn(q), parts: [{ at: 0, kind: 'set' }], view: null, focus: Y_EDGES, done };
      let best: Step | null = null;
      for (const front of SIDES) for (let q = 0; q < 4; q++) {
        const f = formula('yellowEdges', 1, yTurn(q), yellowUp(front)), t = applied(cube, f.moves);
        for (let r = 0; r < 4; r++) if (all(applied(t, yTurn(r)))) {
          const moves = [...f.moves, ...yTurn(r)];
          if (!best || moves.length < best.moves.length) best = { stage, case: 'yedges.side', ...f, moves, parts: r ? [...f.parts, { at: f.moves.length, kind: 'set' }] : f.parts, focus: Y_EDGES, done };
        }
      }
      if (best) return best;
      return { stage, case: 'yedges.across', ...formula('yellowEdges', 1, [], yellowUp(2)), focus: Y_EDGES, done };
    }
    case 'yplaces': {
      const done = [...CENTRES, ...W_EDGES, ...W_CORNERS, ...M_EDGES, ...Y_EDGES];
      const all = (c: Cube) => Y_CORNERS.every((e) => inPlace(c, e));
      for (const times of [1, 2]) for (const front of SIDES) {
        const f = formula('yellowPlaces', times, [], yellowUp(front));
        if (all(applied(cube, f.moves))) return { stage, case: 'yplaces.one', ...f, focus: Y_CORNERS, done };
      }
      return { stage, case: 'yplaces.none', ...formula('yellowPlaces', 1, [], yellowUp(2)), focus: Y_CORNERS, done };
    }
    default: {
      // hold one way throughout: finish the corner at the front right, turn the top to bring the next one there
      const done = [...CENTRES, ...W_EDGES, ...W_CORNERS, ...M_EDGES, ...Y_EDGES];
      let best: Step | null = null;
      for (const front of SIDES) {
        const v = yellowUp(front), alg = inView(v, ALG.yellowFaces), moves: Move[] = [], parts: Step['parts'] = [];
        const t = cube.slice();
        const corner = () => Y_CORNERS.concat(W_CORNERS).find((c) => IN_LAYER[Y][slotOf(t, c)] && IN_LAYER[front][slotOf(t, c)] && IN_LAYER[faceInView(v, 1)][slotOf(t, c)])!;
        let turned = 0;
        for (let k = 0; k < 4; k++) {
          let times = 0;
          while (at(t, corner(), Y) !== Y && times < 6) { for (const m of alg) turn(t, m); times++; }
          if (times) { parts.push({ at: moves.length, kind: 'formula', name: 'yellowFaces', times }); moves.push(...repeat(alg, times)); }
          // how far to the next corner that still needs it
          let q = 0; const u = t.slice();
          for (let i = 1; i <= 3 - k; i++) { turn(u, mv(Y, 1)); const c = Y_CORNERS.find((x) => IN_LAYER[Y][slotOf(u, x)] && IN_LAYER[front][slotOf(u, x)] && IN_LAYER[faceInView(v, 1)][slotOf(u, x)]); if (c === undefined || at(u, c, Y) !== Y) { q = i; break; } }
          if (!q) break;
          parts.push({ at: moves.length, kind: 'set' }); moves.push(...yTurn(q)); for (let i = 0; i < q; i++) turn(t, mv(Y, 1)); turned += q; k += q - 1;
        }
        const back = (4 - (turned % 4)) % 4;
        if (back) { parts.push({ at: moves.length, kind: 'set' }); moves.push(...yTurn(back)); }
        if (isSolved(applied(cube, moves)) && (!best || moves.length < best.moves.length)) best = { stage, case: 'yfaces', moves, parts, view: v, focus: Y_CORNERS, done };
      }
      if (!best) throw new Error('yfaces');
      return best;
    }
  }
}
/** Solves a cube with the guide's turns only. */
export function guideSolve(cube: Cube): { steps: Step[]; moves: Move[] } {
  const c = cube.slice(), steps: Step[] = [], moves: Move[] = [];
  for (let i = 0; i < 80; i++) { const s = nextStep(c); if (!s) return { steps, moves }; steps.push(s); for (const m of s.moves) { turn(c, m); moves.push(m); } }
  throw new Error('the guide does not end');
}

// ── following a player through a step ──
export type Reaction = 'next' | 'partly' | 'stray' | 'replan' | 'done' | 'solved';
export class GuideRun {
  cube: Cube;
  step: Step | null = null;
  /** turns still to make: first the ones that put a stray turn right, then the rest of the step */
  todo: Move[] = [];
  /** how many of the step's own turns are made */
  pos = 0;
  /** stray turns waiting to be undone (they lead `todo`) */
  strays = 0;
  /** the cube has been held the way this step's formula wants it (after that it may be turned to reach the front) */
  gripped = false;
  constructor(cube: Cube) { this.cube = cube.slice(); this.replan(); }
  /** The turns left, as the player makes them from the way they hold the cube now. */
  acts(view: View, reachAll: boolean): Act[] {
    if (!this.step) return [];
    if (this.step.view === null || view === this.step.view) this.gripped = true;
    return onScreen(this.todo, view, reachAll, this.gripped ? null : this.step.view);
  }
  private replan() { this.gripped = false; this.step = nextStep(this.cube); this.todo = this.step ? [...this.step.moves] : []; this.pos = 0; this.strays = 0; }

  /** The player turned something. */
  play(m: Move): Reaction {
    turn(this.cube, m);
    if (isSolved(this.cube)) { this.replan(); return 'solved'; }
    if (!this.step) { this.replan(); return 'replan'; }
    const want = this.todo[0];
    if (m === want) {
      this.todo.shift();
      if (this.strays) this.strays--; else this.pos++;
      if (!this.todo.length) { this.replan(); return 'done'; }
      return 'next';
    }
    // they finished the step (or more) their own way?
    if (this.reached()) { this.replan(); return 'done'; }
    if (moveFace(m) === moveFace(want)) { // right layer, not yet as far as it should go
      this.todo[0] = mv(moveFace(want), moveQ(want) - moveQ(m));
      return 'partly';
    }
    this.todo.unshift(invMove(m)); this.strays++;
    if (this.strays > 3) { this.replan(); return 'replan'; }
    return 'stray';
  }
  /** Is what this step is for already done, without breaking what was done before? */
  private reached(): boolean {
    const s = this.step!;
    const now = stageOf(this.cube);
    if (now === null) return true;
    const a = STAGES.indexOf(now), b = STAGES.indexOf(s.stage);
    if (a > b) return true;
    if (a < b) return false;
    const kept = (c: number) => ok(this.cube, c) || (s.stage === 'petals' && petal(this.cube, c));
    return (s.stage === 'petals' || s.stage === 'cross' || s.stage === 'corners' || s.stage === 'middle')
      && !s.case.endsWith('stuck') && s.done.every(kept) && s.focus.every(kept);
  }
}

// ── what to do with a finger ──
export type Act = { kind: 'turn'; move: Move } | { kind: 'view'; face: 0 | 1; q: 1 | -1 };
const FLICKS = [[0, 1], [0, -1], [1, 1], [1, -1]] as const;
/**
 * The turns as the player makes them, holding the cube as they do now: screen turns, with turns of the whole cube put in
 * where a face is out of reach (front and back for a finger; nothing for a keyboard). `grip` = take this hold first.
 */
export function onScreen(moves: readonly Move[], view: View, reachAll: boolean, grip: View | null = null): Act[] {
  type Node = { cost: number; prev: number; act: Act | null };
  const n = moves.length, best = new Map<number, Node>(), id = (i: number, v: View, gripped: boolean) => (i * 24 + v) * 2 + (gripped ? 1 : 0);
  const start = id(0, view, grip === null || view === grip);
  best.set(start, { cost: 0, prev: -1, act: null });
  const open: [number, number][] = [[0, start]]; // [cost, node]
  while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [cost, node] = open.splice(k, 1)[0];
    if (cost > best.get(node)!.cost) continue;
    const g = node % 2 === 1, v = (node >> 1) % 24, i = (node >> 1) / 24 | 0;
    if (i === n && g) { const out: Act[] = []; for (let x = node; best.get(x)!.act; x = best.get(x)!.prev) out.push(best.get(x)!.act!); return out.reverse(); }
    const go = (to: number, c: number, act: Act) => { const b = best.get(to); if (!b || c < b.cost - 1e-9) { best.set(to, { cost: c, prev: node, act }); open.push([c, to]); } };
    const tilted = faceInView(v, 0) === Y ? 0 : 0.3;
    if (g && i < n) {
      const s = viewOfFace(v, moveFace(moves[i]));
      if (reachAll || (s !== 2 && s !== 5)) go(id(i + 1, v, true), cost + tilted + (s === 5 ? 0.2 : 0), { kind: 'turn', move: mv(s, moveQ(moves[i])) });
    }
    for (const [face, q] of FLICKS) { const w = turnView(v, face, q); go(id(i, w, g || w === grip), cost + 1, { kind: 'view', face, q }); }
  }
  return [];
}
