// Paint it: the small pictures of the star road, as SVG strings (server-safe: the page, the title screen and the link
// preview all use them). A map nobody has finished is a dark, unpainted planet; once somebody owns it, it is painted. 은하 maps
// are little spiral galaxies.
import { PALETTES, SPACE, toDataUrl } from './look';

const f = (n: number) => n.toFixed(1);
const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`;
const spark = (x: number, y: number, r: number, c: string, o = 1) => `<path d="M${x} ${f(y - r)}Q${x} ${y} ${f(x + r)} ${y}Q${x} ${y} ${x} ${f(y + r)}Q${x} ${y} ${f(x - r)} ${y}Q${x} ${y} ${x} ${f(y - r)}z" fill="${c}" opacity="${o}"/>`;

/** A planet: `lit` = painted in broad wet strokes, else bare and waiting. `n` picks its colours and its ring. */
export function planetSvg(n: number, lit: boolean, p: string) {
  const [a, b, c] = PALETTES[n % PALETTES.length].paint, ring = n % 3 === 1, tilt = [-16, 12, -8, 20][n % 4];
  const R = ring ? 29 : 34;
  const half = (front: boolean) => !ring ? '' : `<path d="M8 50 A42 13 0 0 ${front ? 0 : 1} 92 50" fill="none" stroke="${SPACE.ink}" stroke-width="10" stroke-linecap="round"/><path d="M8 50 A42 13 0 0 ${front ? 0 : 1} 92 50" fill="none" stroke="${lit ? c : '#5d67a6'}" stroke-width="${lit ? 5.5 : 3}" ${lit ? '' : 'stroke-dasharray="5 5"'} stroke-linecap="round"/>`;
  const body = lit
    ? `<circle cx="50" cy="50" r="${R + 3.5}" fill="${SPACE.ink}"/><g clip-path="url(#${p}c)"><rect x="10" y="10" width="80" height="80" fill="${a}"/>`
      + `<path d="M8 ${40 + (n % 3) * 4} C28 28 44 52 62 40 S88 34 96 40 V58 C82 52 74 64 56 58 S26 52 8 62z" fill="${b}"/><path d="M6 72 C26 60 46 78 64 68 S88 66 96 70 V100 H6z" fill="${c}"/>`
      + `<path d="M20 34 C32 26 42 34 52 30 M56 49 C66 44 72 50 80 46 M26 72 C36 66 44 72 52 70" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>`
      + `<circle cx="50" cy="50" r="${R}" fill="url(#${p}s)"/></g><ellipse cx="${f(50 - R * 0.4)}" cy="${f(50 - R * 0.52)}" rx="8" ry="4.4" fill="#fff" opacity=".9" transform="rotate(-32 ${f(50 - R * 0.4)} ${f(50 - R * 0.52)})"/>`
    : `<circle cx="50" cy="50" r="${R}" fill="#0e1338"/><circle cx="50" cy="50" r="${R}" fill="none" stroke="#6a75b8" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>${spark(50, 50, 9, SPACE.star, 0.7)}`;
  return `${open}<defs><clipPath id="${p}c"><circle cx="50" cy="50" r="${R}"/></clipPath><radialGradient id="${p}s" cx="34%" cy="28%" r="80%"><stop offset="45%" stop-color="#1a1046" stop-opacity="0"/><stop offset="100%" stop-color="#1a1046" stop-opacity=".62"/></radialGradient></defs>`
    + `<g transform="rotate(${tilt} 50 50)">${half(false)}${body}${half(true)}</g></svg>`;
}

/** A spiral galaxy for the 은하 maps, on its own round patch of night (`disc` = false: without it, to lie on a dark ground). */
export function galaxySvg(n: number, lit: boolean, p: string, disc = true) {
  const [a, b] = [['#ffb37c', '#6fdcff'], ['#ff9fc4', '#7fe9f0'], ['#ffd75e', '#8fb8ff']][n % 3];
  let dots = '';
  for (let arm = 0; arm < 2; arm++) for (let i = 0, k = lit ? 64 : 26; i < k; i++) {
    const t = i / (k - 1), an = arm * Math.PI + n + Math.sqrt(t) * 4.6, d = 7 + t * 36;
    dots += `<circle cx="${f(50 + Math.cos(an) * d)}" cy="${f(50 + Math.sin(an) * d)}" r="${f(lit ? 7.6 - t * 4.6 : 1.9 - t * 0.7)}" fill="${lit ? (arm ? b : a) : '#8a95d6'}" opacity="${lit ? 1 : '.8'}"/>`;
  }
  // a few loose stars off the arms
  if (lit) for (let i = 0; i < 14; i++) { const an = i * 2.4 + n, d = 18 + (i * 13) % 27; dots += `<circle cx="${f(50 + Math.cos(an) * d)}" cy="${f(50 + Math.sin(an) * d)}" r="${i % 3 ? 0.9 : 1.5}" fill="#fff" opacity=".8"/>`; }
  return `${open}<defs><radialGradient id="${p}g"><stop offset="0%" stop-color="#fff"/><stop offset="40%" stop-color="#fff6dc"/><stop offset="100%" stop-color="${a}" stop-opacity="0"/></radialGradient></defs>`
    + `<circle cx="50" cy="50" r="${disc ? 47 : 0}" fill="${SPACE.ink}" opacity="${lit ? 0.7 : 0.85}"/><g transform="rotate(-20 50 50) translate(0 11) scale(1 .78)">${dots}<circle cx="50" cy="50" r="${lit ? 21 : 7}" fill="${lit ? `url(#${p}g)` : '#8a95d6'}"/></g>`
    + `${lit ? spark(78, 24, 9, '#fff') + spark(24, 76, 6, '#fff', 0.9) : spark(50, 50, 10, SPACE.star, 0.9)}</svg>`;
}

const made = new Map<string, string>();
/** The same pictures as data URLs, made once. */
export function stopPicture(kind: 'planet' | 'galaxy', n: number, lit: boolean) {
  const k = `${kind}${kind === 'planet' ? n % 24 : n % 3}${lit ? 1 : 0}`;
  let u = made.get(k);
  if (!u) made.set(k, u = toDataUrl((kind === 'planet' ? planetSvg : galaxySvg)(n, lit, `s${k}`)));
  return u;
}
