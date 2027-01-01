// Paint it: the whole look in one place — colour sets, the board's materials and the painter (a go stone in a space
// helmet with a brush for a topknot). The rules, the stage's motion and the server know nothing of it, so another theme
// swaps this file (and picture.ts) and keeps the rest.
//
// Three kinds of ground must read at a glance in every colour set (scripts/paint-it/contrast.test.ts checks the numbers):
// a bare cell is almost black, a wall is a mid-tone slab standing above it, paint is bright. 은하 boards use one warm and one
// cool paint, each with its own sign (circle / diamond) and grain, so the colours are never the only clue.

export type Look = 'one' | 'galaxy';
export type Palette = {
  id: string;
  /** the one-colour paint: three bright stops of a nebula */
  paint: [string, string, string];
  /** the finished galaxy: its dark, and the glow of its arms and core */
  deep: string; core: string;
  /** the walls: top, edge light, side */
  wall: [string, string, string];
};

export const PALETTES: Palette[] = [
  { id: 'rose', paint: ['#ff9ed2', '#ffb7a0', '#d3b0ff'], deep: '#170a33', core: '#fff0d6', wall: ['#5d6190', '#8c92c8', '#2b2d52'] },
  { id: 'aqua', paint: ['#79ecff', '#8ff5cf', '#a9c8ff'], deep: '#04182f', core: '#f2fff4', wall: ['#5f6391', '#9096ca', '#2b2e54'] },
  { id: 'gold', paint: ['#ffd76e', '#ffb58c', '#ff9fb8'], deep: '#240c26', core: '#fff8dc', wall: ['#5a6492', '#8a97cb', '#282f54'] },
  { id: 'violet', paint: ['#cbaaff', '#ff9fe4', '#9cc4ff'], deep: '#10093a', core: '#fdeaff', wall: ['#566690', '#8799c9', '#263052'] },
  { id: 'mint', paint: ['#8cf2bd', '#d9f58e', '#7fe6e6'], deep: '#04202a', core: '#fbffe2', wall: ['#62618f', '#9492c8', '#2e2c53'] },
  { id: 'coral', paint: ['#ffa98f', '#ff9fc8', '#ffd28a'], deep: '#260a1e', core: '#fff2de', wall: ['#586392', '#8895ca', '#272e54'] },
  { id: 'ice', paint: ['#a5dcff', '#c9c4ff', '#8ff0ea'], deep: '#07123a', core: '#f3fbff', wall: ['#63618e', '#9593c6', '#2f2c52'] },
  { id: 'peach', paint: ['#ffc59a', '#ffe08a', '#ffa9b6'], deep: '#1f0d2e', core: '#fffbe8', wall: ['#576592', '#8698cb', '#262f54'] },
];

/** 은하 boards: the warm paint (a, circle) and the cool one (b, diamond). */
export const DUOS: { id: string; a: [string, string, string]; b: [string, string, string]; deep: string; core: string; wall: [string, string, string] }[] = [
  { id: 'sun-sea', a: ['#ffb37c', '#ffd27a', '#ff9f9a'], b: ['#6fdcff', '#8ce6ff', '#8fc6ff'], deep: '#0d0b33', core: '#fff3dc', wall: ['#62618d', '#9391c4', '#2e2c51'] },
  { id: 'rose-ice', a: ['#ff9fc4', '#ffb2a4', '#ffa6e0'], b: ['#7fe9f0', '#8ff3d8', '#8fdcff'], deep: '#170a35', core: '#fff0f4', wall: ['#5f628f', '#9094c7', '#2c2d52'] },
  { id: 'gold-sky', a: ['#ffd75e', '#ffe58c', '#ffbf6a'], b: ['#8fb8ff', '#a8c0ff', '#86d2ff'], deep: '#0a1038', core: '#fffbe0', wall: ['#63608c', '#9590c2', '#2f2b50'] },
];

export const SPACE = {
  page: '#05071a', panel: '#0d1233', bare: '#070a1f', bareEdge: '#11163a', star: '#cfd8ff',
  accent: '#a78bff', accent2: '#ff8fd0', gold: '#ffd76a', ink: '#151033',
  body: ['#ffffff', '#e9edff', '#aeb7e8'] as const, visor: ['#232a63', '#090c26'] as const, eye: '#a8fbff',
};

export const pick = <X,>(list: readonly X[], seed: number): X => list[((seed % list.length) + list.length) % list.length];
/** A steady number from a board, so the same board always wears the same colours. */
export function seedOf(cells: string, start: number) { let h = 2166136261 ^ start; for (let i = 0; i < cells.length; i++) h = Math.imul(h ^ cells.charCodeAt(i), 16777619); return h >>> 0; }

// ── the painter ──
export type Face = 'front' | 'side' | 'back';
export type Eyes = 'open' | 'closed' | 'squeeze' | 'happy' | 'focus' | 'worry';
export const FACES: Face[] = ['front', 'side', 'back'];
export const EYES: Eyes[] = ['open', 'closed', 'squeeze', 'happy', 'focus', 'worry'];

/** The body on a 100×100 field, feet at y = 92; the brush tuft stands on (50, 17) and is drawn apart (it bends). */
function bodyParts(face: Face, eyes: Eyes, p: string): string {
  const B = SPACE.body, V = SPACE.visor;
  const dx = face === 'side' ? 9 : 0;
  const L = 39 + dx, R = 61 + dx, Y = 55;
  const stroke = (d: string) => `<path d="${d}" fill="none" stroke="${SPACE.eye}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye: Record<Eyes, string> = {
    open: [L, R].map((x) => `<ellipse cx="${x}" cy="${Y}" rx="5.4" ry="8.6" fill="${SPACE.eye}"/><circle cx="${x + 1.6}" cy="${Y - 3.4}" r="1.9" fill="#fff"/>`).join(''),
    focus: [L, R].map((x) => `<ellipse cx="${x}" cy="${Y + 1}" rx="5.6" ry="6" fill="${SPACE.eye}"/>`).join('') + `<path d="M${L - 8} ${Y - 9} L${L + 7} ${Y - 5} M${R + 8} ${Y - 9} L${R - 7} ${Y - 5}" stroke="${V[1]}" stroke-width="6"/>`,
    closed: stroke(`M${L - 6} ${Y} h12 M${R - 6} ${Y} h12`),
    squeeze: stroke(`M${L - 5} ${Y - 6} l10 6 l-10 6 M${R + 5} ${Y - 6} l-10 6 l10 6`),
    happy: stroke(`M${L - 7} ${Y + 4} q7 -12 14 0 M${R - 7} ${Y + 4} q7 -12 14 0`),
    worry: [L, R].map((x) => `<ellipse cx="${x}" cy="${Y + 2}" rx="4.4" ry="6" fill="${SPACE.eye}"/>`).join('') + stroke(`M${L - 7} ${Y - 7} l9 -4 M${R + 7} ${Y - 7} l-9 -4`).replace('stroke-width="5"', 'stroke-width="3"'),
  };
  const visor = `<rect x="${21 + dx}" y="38" width="${58 - (face === 'side' ? 6 : 0)}" height="34" rx="16" fill="url(#${p}v)" stroke="#fff" stroke-width="3"/><path d="M${29 + dx} 46 q6 -5 15 -5" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const pods = face === 'back' ? '' : face === 'side' ? `<rect x="15" y="46" width="11" height="20" rx="5" fill="${SPACE.accent}" stroke="${SPACE.ink}" stroke-width="2.5"/>`
    : `<rect x="7" y="46" width="10" height="20" rx="5" fill="${SPACE.accent}" stroke="${SPACE.ink}" stroke-width="2.5"/><rect x="83" y="46" width="10" height="20" rx="5" fill="${SPACE.accent}" stroke="${SPACE.ink}" stroke-width="2.5"/>`;
  const pack = face !== 'back' ? '' : `<rect x="31" y="38" width="38" height="36" rx="11" fill="#c3caf3" stroke="${SPACE.ink}" stroke-width="3"/><path d="M50 45 l3.2 7 7.4 .9 -5.4 5.2 1.4 7.4 -6.6 -3.7 -6.6 3.7 1.4 -7.4 -5.4 -5.2 7.4 -.9z" fill="${SPACE.gold}"/>`;
  return `<defs><radialGradient id="${p}b" cx="36%" cy="28%" r="78%"><stop offset="0%" stop-color="${B[0]}"/><stop offset="58%" stop-color="${B[1]}"/><stop offset="100%" stop-color="${B[2]}"/></radialGradient>`
    + `<linearGradient id="${p}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${V[0]}"/><stop offset="100%" stop-color="${V[1]}"/></linearGradient></defs>`
    + `<circle cx="50" cy="55" r="38.5" fill="${SPACE.ink}"/><circle cx="50" cy="55" r="35" fill="url(#${p}b)"/>`
    + `<path d="M24 74 a35 35 0 0 0 52 0 a40 40 0 0 1 -52 0z" fill="#8e98d6" opacity=".55"/>`
    + pods + pack + (face === 'back' ? '' : visor + eye[eyes])
    + `<ellipse cx="36" cy="30" rx="10" ry="5" fill="#fff" opacity=".9" transform="rotate(-28 36 30)"/>`
    + `<rect x="40" y="13.5" width="20" height="9" rx="4" fill="${SPACE.gold}" stroke="${SPACE.ink}" stroke-width="2.5"/>`;
}
export const bodySvg = (face: Face, eyes: Eyes, p: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bodyParts(face, eyes, p)}</svg>`;

/** The whole painter as a still picture (title, route, result), the tuft leaning by `lean` (−1 … 1). 100×128. */
export function painterSvg(o: { face?: Face; eyes?: Eyes; color?: string; lean?: number; p: string }) {
  const c = o.color ?? '#ff9ed2', k = (o.lean ?? 0) * 26;
  const tuft = `<path d="M41 42 C36 28 ${46 + k * 0.5} 20 ${50 + k} 3 C${56 + k * 0.6} 18 ${65 + k * 0.1} 28 59 42 Z" fill="${c}" stroke="${SPACE.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M47 38 C45 29 ${49 + k * 0.45} 24 ${50 + k * 0.8} 13" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128">${tuft}<g transform="translate(0 26)">${bodyParts(o.face ?? 'front', o.eyes ?? 'open', o.p)}</g></svg>`;
}
export const toDataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
