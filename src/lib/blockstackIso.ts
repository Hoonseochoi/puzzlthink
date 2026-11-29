// 블록쌓기: an orthographic picture of a build from any angle, as flat polygons drawn back to front.
// The same polygons feed the live canvas preview and the static SVG pictures (home tile, guide).
import { GLASS } from './blockstack';

/** Cube colours 1…8 and glass (9). Chosen to stay apart on a dark board. */
export const VS_COLORS = ['#ff5d73', '#ffa23a', '#ffd84d', '#3fd47e', '#36c5f0', '#6c7bff', '#c56cff', '#ff7ac8'];
export const VS_GLASS = '#cdefff';
export const cubeColor = (v: number) => (v === GLASS ? VS_GLASS : VS_COLORS[(v - 1) % VS_COLORS.length]);

const hex = (c: string) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
/** Mix a colour toward white (amt > 0) or black (amt < 0). */
export function shade(c: string, amt: number) {
  const [r, g, b] = hex(c);
  const t = amt > 0 ? 255 : 0, a = Math.abs(amt);
  const f = (x: number) => Math.round(x + (t - x) * a).toString(16).padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}

/** `face`: this side carries the cube's character face (its colour); the unit square maps to corners 3 → 2 (x) and 3 → 0 (y). */
export type IsoPoly = { pts: number[]; fill: string; stroke: string; opacity: number; glass: boolean; cell: number; face?: number; z?: number };
export type IsoScene = {
  polys: IsoPoly[];
  /** Box the picture fits in (scale-free units); the same for every turn (theta), so turning never zooms. */
  width: number; height: number;
  /** Where to write the side names: the middle of each base edge, a little outside. */
  labels: { face: 'front' | 'right' | 'back' | 'left'; x: number; y: number; facing: number }[];
};

/**
 * `theta`: turn around the vertical axis in degrees (0 = looking at the front, 90 = from the right).
 * `phi`: height of the eye in degrees (0 = level, 90 = straight down).
 * World: X = column c, Y = n-1-r (the front row has Y 0…1), Z = height.
 */
export function isoScene(n: number, H: number, build: ArrayLike<number>, theta: number, phi: number, opts: { highlight?: number | null } = {}): IsoScene {
  const nn = n * n;
  const th = (theta * Math.PI) / 180, ph = (phi * Math.PI) / 180;
  const u = [Math.cos(th), Math.sin(th), 0];
  const v = [-Math.sin(th) * Math.sin(ph), Math.cos(th) * Math.sin(ph), Math.cos(ph)];
  const d = [Math.sin(th) * Math.cos(ph), -Math.cos(th) * Math.cos(ph), Math.sin(ph)];
  const R = (n * Math.SQRT2) / 2 + 0.55; // half the base diagonal, plus room for the labels
  const width = 2 * R;
  const height = 2 * R * Math.sin(ph) + H * Math.cos(ph) + 0.2; // as tall as the box looks from this eye height
  const yTop = R * Math.sin(ph) + H * Math.cos(ph) + 0.1;
  const P = (X: number, Y: number, Z: number): [number, number] => {
    const x = X - n / 2, y = Y - n / 2;
    return [x * u[0] + y * u[1] + R, yTop - (x * v[0] + y * v[1] + Z * v[2])];
  };
  const depth = (X: number, Y: number, Z: number) => (X - n / 2) * d[0] + (Y - n / 2) * d[1] + Z * d[2];
  const solidAt = (c: number, r: number, z: number) => {
    if (c < 0 || c >= n || r < 0 || r >= n || z < 0 || z >= H) return false;
    const val = build[z * nn + r * n + c];
    return val !== 0 && val !== GLASS;
  };

  const polys: IsoPoly[] = [];
  // The base plate and its grid.
  const base = [P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0)].flat();
  polys.push({ pts: base, fill: '#1b1b26', stroke: '#3a3a4d', opacity: 1, glass: false, cell: -1 });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const X = c, Y = n - 1 - r, i = r * n + c;
    const lit = opts.highlight === i;
    polys.push({ pts: [P(X + 0.06, Y + 0.06, 0), P(X + 0.94, Y + 0.06, 0), P(X + 0.94, Y + 0.94, 0), P(X + 0.06, Y + 0.94, 0)].flat(), fill: lit ? '#4b4470' : (r + c) % 2 ? '#232331' : '#272738', stroke: 'none', opacity: 1, glass: false, cell: i });
  }

  type Cube = { c: number; r: number; z: number; val: number; dep: number };
  const cubes: Cube[] = [];
  for (let z = 0; z < H; z++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const val = build[z * nn + r * n + c];
    if (val) cubes.push({ c, r, z, val, dep: depth(c + 0.5, n - 1 - r + 0.5, z + 0.5) });
  }
  cubes.sort((a, b) => a.dep - b.dep);
  const faces: { n: [number, number, number]; nb: [number, number, number]; corners: (X: number, Y: number, Z: number) => [number, number, number][] }[] = [
    { n: [0, 0, 1], nb: [0, 0, 1], corners: (X, Y, Z) => [[X, Y, Z + 1], [X + 1, Y, Z + 1], [X + 1, Y + 1, Z + 1], [X, Y + 1, Z + 1]] },
    { n: [0, -1, 0], nb: [0, 1, 0], corners: (X, Y, Z) => [[X, Y, Z], [X + 1, Y, Z], [X + 1, Y, Z + 1], [X, Y, Z + 1]] },
    { n: [0, 1, 0], nb: [0, -1, 0], corners: (X, Y, Z) => [[X, Y + 1, Z], [X + 1, Y + 1, Z], [X + 1, Y + 1, Z + 1], [X, Y + 1, Z + 1]] },
    { n: [-1, 0, 0], nb: [-1, 0, 0], corners: (X, Y, Z) => [[X, Y, Z], [X, Y + 1, Z], [X, Y + 1, Z + 1], [X, Y, Z + 1]] },
    { n: [1, 0, 0], nb: [1, 0, 0], corners: (X, Y, Z) => [[X + 1, Y, Z], [X + 1, Y + 1, Z], [X + 1, Y + 1, Z + 1], [X + 1, Y, Z + 1]] },
  ];
  for (const cube of cubes) {
    const X = cube.c, Y = n - 1 - cube.r, Z = cube.z;
    const glass = cube.val === GLASS;
    const base = cubeColor(cube.val);
    const mine: { poly: IsoPoly; facing: number; top: boolean }[] = [];
    for (const f of faces) {
      const facing = f.n[0] * d[0] + f.n[1] * d[1] + f.n[2] * d[2];
      if (facing <= 1e-6) continue;
      // nb: the neighbour in grid terms (dc, dr, dz); r runs the other way from Y.
      if (solidAt(cube.c + f.nb[0], cube.r + f.nb[1], cube.z + f.nb[2])) continue;
      const side = f.n[0] * u[0] + f.n[1] * u[1]; // -1 faces the screen's left, +1 its right
      const fill = glass ? VS_GLASS : f.n[2] ? shade(base, 0.16) : side < 0 ? shade(base, -0.04 + side * 0.06) : shade(base, -0.12 - side * 0.14);
      const poly: IsoPoly = {
        pts: f.corners(X, Y, Z).map(([a, b, c]) => P(a, b, c)).flat(),
        fill, stroke: glass ? 'rgba(235,250,255,0.9)' : 'rgba(10,10,20,0.35)', opacity: glass ? 0.2 : 1, glass, cell: cube.r * n + cube.c, z: cube.z,
      };
      polys.push(poly);
      mine.push({ poly, facing, top: !!f.n[2] });
    }
    // The face goes on the side that looks at you most (the top when looking down from high up).
    if (!glass) {
      const sides = mine.filter((m) => !m.top).sort((a, b) => b.facing - a.facing);
      const pick = sides[0] && sides[0].facing > 0.3 ? sides[0] : mine.find((m) => m.top) ?? sides[0];
      if (pick) pick.poly.face = cube.val;
    }
  }
  const lab = (face: 'front' | 'right' | 'back' | 'left', X: number, Y: number, nx: number, ny: number) => {
    const [x, y] = P(X, Y, 0);
    return { face, x, y, facing: nx * d[0] + ny * d[1] };
  };
  const o = 0.42;
  const labels = [lab('front', n / 2, -o, 0, -1), lab('back', n / 2, n + o, 0, 1), lab('left', -o, n / 2, -1, 0), lab('right', n + o, n / 2, 1, 0)];
  return { polys, width, height, labels };
}

/** The camera turn that looks straight at a side (front 0°, right 90°, back 180°, left 270°). */
export const FACE_THETA = { front: 0, right: 90, back: 180, left: 270 } as const;

/**
 * The same picture as a standalone SVG string (for OG images, where React SVG is not available): cubes, floor and the
 * block characters' faces, in a box of `px` pixels wide.
 */
export function isoSvgString(n: number, H: number, build: ArrayLike<number>, theta: number, phi: number, px: number, faceParts?: (v: number) => { k: string; x?: number; y?: number; r?: number; fill?: string; pts?: [number, number][]; w?: number }[]): string {
  const sc = isoScene(n, H, build, theta, phi);
  const s = px / sc.width, f = (v: number) => (v * s).toFixed(1);
  const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${Math.round(sc.height * s)}" viewBox="0 0 ${px} ${Math.round(sc.height * s)}">`];
  for (const p of sc.polys) {
    const pts = [0, 2, 4, 6].map((k) => `${f(p.pts[k])},${f(p.pts[k + 1])}`).join(' ');
    out.push(`<polygon points="${pts}" fill="${p.fill}" fill-opacity="${p.opacity}"${p.stroke === 'none' ? '' : ` stroke="${p.stroke}" stroke-width="${p.glass ? 1.6 : 1.1}" stroke-linejoin="round"`}/>`);
    if (p.face && faceParts) {
      const [x0, y0, , , x2, y2, x3, y3] = p.pts;
      const map = (u: number, v: number) => [x3 + (x2 - x3) * u + (x0 - x3) * v, y3 + (y2 - y3) * u + (y0 - y3) * v];
      const side = Math.hypot(x2 - x3, y2 - y3) * s;
      for (const part of faceParts(p.face)) {
        if (part.k === 'dot') { const [x, y] = map(part.x!, part.y!); out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${(part.r! * side).toFixed(1)}" fill="${part.fill}"/>`); continue; }
        const d = part.pts!.map(([u, v], i) => { const [x, y] = map(u, v); return `${i ? 'L' : 'M'}${f(x)} ${f(y)}`; }).join('');
        out.push(part.k === 'fill' ? `<path d="${d}Z" fill="${part.fill}"/>` : `<path d="${d}" fill="none" stroke="#24152e" stroke-width="${(part.w! * side).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
  }
  out.push('</svg>');
  return out.join('');
}
