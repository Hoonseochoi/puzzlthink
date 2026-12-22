// Every formula the columns teach, in one table. The columns print them from here and draw their pictures by running
// them, and scripts/puzzle-cube/formulas.test.ts checks that each one does what its column says. Written as held:
// yellow on top, unless a formula is a pattern.
import { applied, invMoves, moveInView, parseMoves, solvedCube, viewWith, type Cube, type View } from './engine';
import { FORMULAS } from './guide';

export const YELLOW_UP: View = viewWith(3, 2); // yellow on top, green in front
export const ALGS = {
  // the first two layers (the game's own guide)
  cornerRight: FORMULAS.cornerRight, cornerLeft: FORMULAS.cornerLeft, middleRight: FORMULAS.middleRight, middleLeft: FORMULAS.middleLeft,
  // the last layer, the short set
  yellowCross: FORMULAS.yellowCross, yellowEdges: FORMULAS.yellowEdges, yellowPlaces: FORMULAS.yellowPlaces, yellowFaces: FORMULAS.yellowFaces,
  // yellow face in two looks: the cross, then the corners
  crossLine: "F (R U R' U') F'", crossAngle: "F (U R U' R') F'", crossDot: "F (R U R' U') F' U2 F (U R U' R') F'",
  sune: "R U R' U R U2 R'", antisune: "R U2 R' U' R U' R'", ocH: "F (R U R' U') (R U R' U') (R U R' U') F'", ocPi: "R U2 R2 U' R2 U' R2 U2 R",
  ocLights: "R2 D R' U2 R D' R' U2 R'", ocT: "L F R' F' L' F R F'", ocBow: "F' L F R' F' L' F R",
  // places in two looks: the corners, then the edges
  permT: "(R U R' U') R' F R2 U' R' U' R U R' F'", permY: "F R U' R' U' R U R' F' (R U R' U') R' F R F'",
  permUa: "R U' R U R U R U' R' U' R2", permUb: "R2 U R U R' U' R' U' R' U R'", permH: "R2 L2 D R2 L2 U2 R2 L2 D R2 L2", permZ: "R' U' R U' R U R U' R' U R U R2 U' R'",
  // patterns, from a solved cube
  checker: 'U2 D2 F2 B2 L2 R2', dots: "U D' R L' F B' U D'", cubeInCube: "F L F U' R U F2 L2 U' L' B D' B' L2 U", superflip: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
} as const;
export type AlgId = keyof typeof ALGS;
export const algMoves = (id: AlgId, view: View = YELLOW_UP) => parseMoves(ALGS[id]).map((m) => moveInView(view, m));
/** The cube on which the formula ends solved: what a player sees when it is time to use it. */
export const beforeAlg = (id: AlgId): Cube => applied(solvedCube(), invMoves(algMoves(id)));
export const patternOf = (id: AlgId): Cube => applied(solvedCube(), parseMoves(ALGS[id]));
