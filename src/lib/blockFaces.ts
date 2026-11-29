// 블록쌓기 block characters: every colour is a little cube with its own face. One spec, drawn two ways: SVG
// (BlockFace.tsx: grid, views, icons, pictures) and canvas (paintFace: the live 3D preview).
// Faces are laid out in a unit square (x right, y down) so they fit any cube side.

export type FaceMood = 'idle' | 'blink' | 'happy' | 'cheer';
type Eyes = 'round' | 'happy' | 'sparkle' | 'sleepy' | 'wide' | 'cool';
type Mouth = 'open' | 'smile' | 'tiny' | 'o' | 'smirk';
export type FaceSpec = { name: { ko: string; en: string }; eyes: Eyes; mouth: Mouth; blush: boolean };

/** Colours 1…8 (same order as VS_COLORS): name and default expression. */
export const FACE_SPECS: FaceSpec[] = [
  { name: { ko: '뿅뿅', en: 'Pop' }, eyes: 'round', mouth: 'open', blush: false }, // red: always excited
  { name: { ko: '말랑', en: 'Squish' }, eyes: 'happy', mouth: 'smile', blush: true }, // orange: sunny
  { name: { ko: '반짝', en: 'Twinkle' }, eyes: 'sparkle', mouth: 'smile', blush: false }, // yellow: starry-eyed
  { name: { ko: '느긋', en: 'Chill' }, eyes: 'sleepy', mouth: 'tiny', blush: false }, // green: half asleep
  { name: { ko: '호기심', en: 'Curio' }, eyes: 'wide', mouth: 'o', blush: false }, // sky: wondering
  { name: { ko: '시크', en: 'Cool' }, eyes: 'cool', mouth: 'smirk', blush: false }, // indigo: unbothered
  { name: { ko: '몽글', en: 'Puff' }, eyes: 'round', mouth: 'tiny', blush: true }, // purple
  { name: { ko: '방글', en: 'Beam' }, eyes: 'happy', mouth: 'open', blush: true }, // pink
];
export const faceSpec = (v: number) => FACE_SPECS[(v - 1) % FACE_SPECS.length];

/** Ink for eyes and mouths, and the blush. */
export const FACE_INK = '#24152e';
export const FACE_BLUSH = '#ff7d9c';

/** The parts of a face as simple shapes in the unit square, for whichever renderer. */
export type FacePart =
  | { k: 'dot'; x: number; y: number; r: number; fill: string }
  | { k: 'line'; pts: [number, number][]; w: number }
  | { k: 'fill'; pts: [number, number][]; fill: string };

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 6): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

/** What to draw for colour `v` in `mood`. `detail` false keeps only the eyes (tiny cells). */
export function faceParts(v: number, mood: FaceMood, detail = true): FacePart[] {
  const s = faceSpec(v);
  const out: FacePart[] = [];
  const ex = [0.32, 0.68], ey = 0.47;
  const eyes: Eyes = mood === 'happy' || mood === 'cheer' ? 'happy' : mood === 'blink' ? 'sleepy' : s.eyes;
  for (const x of ex) {
    if (eyes === 'happy') out.push({ k: 'line', pts: arc(x, ey + 0.03, 0.075, 0.07, Math.PI, 2 * Math.PI), w: 0.06 });
    else if (eyes === 'sleepy') out.push({ k: 'line', pts: [[x - 0.07, ey + 0.01], [x + 0.07, ey + 0.01]], w: 0.055 });
    else if (eyes === 'cool') out.push({ k: 'fill', pts: [[x - 0.09, ey - 0.03], [x + 0.09, ey - 0.03], [x + 0.07, ey + 0.04], [x - 0.07, ey + 0.04]], fill: FACE_INK });
    else {
      const r = eyes === 'wide' ? 0.085 : 0.07;
      out.push({ k: 'dot', x, y: ey, r, fill: FACE_INK });
      if (detail) out.push({ k: 'dot', x: x - r * 0.35, y: ey - r * 0.4, r: r * (eyes === 'sparkle' ? 0.55 : 0.38), fill: '#ffffff' });
    }
  }
  if (!detail) return out;
  if (s.blush || mood === 'cheer') for (const x of [0.2, 0.8]) out.push({ k: 'dot', x, y: 0.62, r: 0.06, fill: FACE_BLUSH });
  const mouth: Mouth = mood === 'cheer' ? 'open' : mood === 'happy' ? 'smile' : s.mouth;
  if (mouth === 'open') out.push({ k: 'fill', pts: [[0.4, 0.62], [0.6, 0.62], ...arc(0.5, 0.62, 0.1, 0.1, 0, Math.PI)], fill: FACE_INK });
  else if (mouth === 'smile') out.push({ k: 'line', pts: arc(0.5, 0.6, 0.09, 0.07, 0, Math.PI), w: 0.05 });
  else if (mouth === 'tiny') out.push({ k: 'line', pts: arc(0.5, 0.63, 0.04, 0.03, 0, Math.PI, 4), w: 0.045 });
  else if (mouth === 'o') out.push({ k: 'dot', x: 0.5, y: 0.65, r: 0.045, fill: FACE_INK });
  else out.push({ k: 'line', pts: [[0.42, 0.66], [0.52, 0.65], [0.6, 0.6]], w: 0.05 });
  return out;
}

/**
 * Paints a face on a canvas whose transform already maps the unit square onto a cube side (origin top-left,
 * x along the side, y down it).
 */
export function paintFace(ctx: CanvasRenderingContext2D, v: number, mood: FaceMood, detail = true) {
  for (const p of faceParts(v, mood, detail)) {
    ctx.beginPath();
    if (p.k === 'dot') { ctx.ellipse(p.x, p.y, p.r, p.r, 0, 0, Math.PI * 2); ctx.fillStyle = p.fill; ctx.fill(); continue; }
    p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (p.k === 'fill') { ctx.closePath(); ctx.fillStyle = p.fill; ctx.fill(); continue; }
    ctx.strokeStyle = FACE_INK; ctx.lineWidth = p.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
}
