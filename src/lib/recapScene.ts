// The picture behind 나의 퍼즐 결산: the first sunrise of the new year, with a go stone for the sun, coming up over a go
// board while the small stones watch. One plain SVG string, so the browser can paint it on the card's canvas
// (src/components/yearRecap/drawCard.ts) and the server can put the same scene in the link preview (src/lib/thumbs.tsx).
// Which stone rises, and the colour of the sky, follow the genre of the game played most.
import type { Genre } from './gameGenre';

export type RecapLook = Exclude<Genre, 'rhythm'> | 'guest';

type Tone = { sky: [string, string, string, string]; stone: [string, string, string]; pop: [string, string, string]; ribbon: string };

export const RECAP_TONE: Record<RecapLook, Tone> = {
  // violet night, a gold sun
  logic: { sky: ['#0c0730', '#35169a', '#9a45e8', '#ffb27a'], stone: ['#fff6c2', '#ffc53a', '#ef7d16'], pop: ['#ffd84d', '#ff86c8', '#8cf0ff'], ribbon: '#7a2ff2' },
  // indigo night, a mint sun. No red sun, red sky or red dot here: with the rays behind it that reads as the Rising Sun flag.
  board: { sky: ['#0a0a33', '#2a2a9c', '#5b6cf5', '#b8f0e0'], stone: ['#e6fff4', '#3fd9a4', '#0b8f78'], pop: ['#ffd84d', '#8cf0ff', '#ffffff'], ribbon: '#2f3fd0' },
  // sapphire night, a ruby sun
  mind: { sky: ['#04122e', '#0d3f9e', '#2f8df0', '#ffc9a0'], stone: ['#ffd3e0', '#ff4f86', '#b30f52'], pop: ['#ffd84d', '#7cf3ff', '#ff9ad5'], ribbon: '#c01460' },
  // emerald night, an amber sun
  word: { sky: ['#03201d', '#066152', '#16b98a', '#ffe49a'], stone: ['#fff3bf', '#ffb02e', '#d9640f'], pop: ['#ffe36b', '#a6ffb0', '#ffffff'], ribbon: '#0b7f63' },
  // teal night, a bright yellow sun
  brain: { sky: ['#031c33', '#075a86', '#12b0cc', '#fff0a6'], stone: ['#fffbd0', '#ffdc2e', '#f08c00'], pop: ['#ffef6b', '#8cf0ff', '#ff9ad5'], ribbon: '#0a6f9e' },
  guest: { sky: ['#0c0730', '#35169a', '#9a45e8', '#ffb27a'], stone: ['#fff6c2', '#ffc53a', '#ef7d16'], pop: ['#ffd84d', '#ff86c8', '#8cf0ff'], ribbon: '#7a2ff2' },
};

export const RECAP_INK = '#1c0d2b';

const f = (v: number) => Math.round(v * 10) / 10;
const pt = (x: number, y: number, r: number, a: number) => `${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`;

/** What the rising stone wears, in a box where the stone is a circle of radius 100 around 0,0. */
const WEAR: Record<RecapLook, string> = {
  guest: '',
  // round glasses
  logic: `<g fill="#ffffff" fill-opacity=".34" stroke="${RECAP_INK}" stroke-width="9"><circle cx="-37" cy="-4" r="29"/><circle cx="37" cy="-4" r="29"/></g><path d="M-9 -8 Q0 -15 9 -8 M-66 -10 L-94 -20 M66 -10 L94 -20" fill="none" stroke="${RECAP_INK}" stroke-width="9" stroke-linecap="round"/>`,
  // a headband, knotted at the side
  board: `<g stroke="${RECAP_INK}" stroke-width="7" stroke-linejoin="round"><path d="M88 -46 L136 -74 L128 -40 Z M88 -40 L140 -18 L112 0 Z" fill="#ffd84d"/><path d="M-90 -44 Q0 -78 90 -44 L95 -20 Q0 -54 -95 -20 Z" fill="#ffd84d"/></g>`,
  // dark glasses
  mind: `<path d="M-72 -28 H72 L68 -4 Q60 22 36 20 Q12 18 6 -8 H-6 Q-12 18 -36 20 Q-60 22 -68 -4 Z" fill="${RECAP_INK}" stroke="${RECAP_INK}" stroke-width="7" stroke-linejoin="round"/><path d="M-72 -24 L-96 -30 M72 -24 L96 -30" stroke="${RECAP_INK}" stroke-width="9" stroke-linecap="round"/><path d="M-56 -16 L-40 8 M-44 -18 L-32 0 M22 -16 L38 8 M34 -18 L46 0" stroke="#ffffff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"/>`,
  // a beret
  word: `<g transform="translate(0 24)"><g stroke="${RECAP_INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M8 -128 Q4 -142 14 -150" fill="none" stroke-width="10"/><path d="M-84 -70 Q-112 -104 -52 -122 Q20 -146 84 -108 Q122 -82 80 -62 Q0 -96 -84 -70 Z" fill="#e3364a"/><path d="M-84 -70 Q0 -98 80 -62 L74 -46 Q0 -80 -78 -54 Z" fill="#a81730"/></g><path d="M-62 -104 Q-30 -122 6 -122" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/></g>`,
  // a magnifying glass over one eye
  brain: `<path d="M62 24 L98 62" stroke="${RECAP_INK}" stroke-width="25" stroke-linecap="round"/><path d="M64 26 L97 61" stroke="#e3364a" stroke-width="12" stroke-linecap="round"/><circle cx="36" cy="-6" r="37" fill="#ffffff" fill-opacity=".55" stroke="${RECAP_INK}" stroke-width="10"/><ellipse cx="36" cy="-4" rx="14" ry="22" fill="${RECAP_INK}"/><circle cx="41" cy="-13" r="6.5" fill="#ffffff"/><path d="M14 -24 Q22 -36 36 -36" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>`,
};

/** A small go stone with eyes looking up at the sun. */
function onlooker(x: number, y: number, r: number, white: boolean, look: number, key: string) {
  const eye = white ? RECAP_INK : '#ffffff';
  const ex = r * (0.2 * look);
  return `<ellipse cx="${f(x)}" cy="${f(y + r * 0.92)}" rx="${f(r * 1.02)}" ry="${f(r * 0.26)}" fill="#3a1606" fill-opacity=".42"/>`
    + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${key}${white ? 'w' : 'b'})" stroke="${RECAP_INK}" stroke-width="${f(r * 0.13)}"/>`
    + `<ellipse cx="${f(x - r * 0.4)}" cy="${f(y - r * 0.52)}" rx="${f(r * 0.24)}" ry="${f(r * 0.11)}" fill="#ffffff" fill-opacity="${white ? 1 : 0.6}" transform="rotate(-32 ${f(x - r * 0.4)} ${f(y - r * 0.52)})"/>`
    + `<ellipse cx="${f(x - r * 0.25 + ex)}" cy="${f(y - r * 0.18)}" rx="${f(r * 0.1)}" ry="${f(r * 0.2)}" fill="${eye}"/><ellipse cx="${f(x + r * 0.25 + ex)}" cy="${f(y - r * 0.18)}" rx="${f(r * 0.1)}" ry="${f(r * 0.2)}" fill="${eye}"/>`;
}

/** A firework made of little stones. */
function burst(x: number, y: number, r: number, colors: string[], turn = 0) {
  let s = '';
  for (let ring = 0; ring < 3; ring++) {
    const n = [8, 12, 16][ring], rr = r * [0.36, 0.68, 1][ring], dot = r * [0.055, 0.062, 0.05][ring], c = colors[ring % colors.length];
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + ring * 0.2;
      s += `<path d="M${pt(x, y, rr * 0.8, a)} L${pt(x, y, rr * 0.93, a)}" stroke="${c}" stroke-opacity=".55" stroke-width="${f(dot * 0.7)}" stroke-linecap="round"/><circle cx="${f(x + rr * Math.cos(a))}" cy="${f(y + rr * Math.sin(a))}" r="${f(dot)}" fill="${c}"/>`;
    }
  }
  return `${s}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.08)}" fill="#ffffff"/>`;
}

export type SceneBox = {
  w: number; h: number; look: RecapLook;
  /** The rising stone, and where the board's far edge cuts it. */
  sun: { x: number; y: number; r: number }; horizon: number;
  bursts?: [x: number, y: number, r: number][];
  /** Small stones on the board. */
  crowd?: [x: number, y: number, r: number, white: 0 | 1][];
};

/** The scene as a complete <svg> document. */
export function recapScene({ w, h, look, sun, horizon, bursts = [], crowd = [] }: SceneBox): string {
  const t = RECAP_TONE[look], k = 'rc';
  const far = Math.hypot(w, h);
  let rays = '';
  for (let i = 0; i < 28; i += 2) {
    const a = (i / 28) * Math.PI * 2 + 0.06, b = ((i + 1) / 28) * Math.PI * 2 + 0.06;
    rays += `M${f(sun.x)} ${f(sun.y)} L${pt(sun.x, sun.y, far, a)} L${pt(sun.x, sun.y, far, b)} Z `;
  }
  let stars = '';
  for (let i = 0; i < 46; i++) { // the same sky every time
    const x = ((i * 197.3) % 997) / 997 * w, y = ((i * 331.7) % 991) / 991 * horizon * 0.72, r = 1.4 + (i % 4) * 0.8;
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * w / 1080)}" fill="#ffffff" fill-opacity="${(0.35 + (i % 5) * 0.12).toFixed(2)}"/>`;
  }
  // The board: lines meeting far above the horizon, rows closer together the farther they are.
  const depth = h - horizon, vx = sun.x, vy = horizon - depth * 0.55;
  let grid = '';
  for (let i = -14; i <= 14; i++) {
    const x0 = vx + i * w * 0.075, x1 = vx + (x0 - vx) * ((h - vy) / (horizon - vy));
    grid += `M${f(x0)} ${f(horizon)} L${f(x1)} ${h} `;
  }
  for (let j = 1; j < 9; j++) { const y = horizon + depth * (j / 9) ** 1.7; grid += `M0 ${f(y)} H${w} `; }
  const s = sun.r / 100;
  const eyes = look === 'mind' ? '' : look === 'logic'
    ? `<ellipse cx="-34" cy="-6" rx="9.5" ry="15" fill="${RECAP_INK}"/><ellipse cx="34" cy="-6" rx="9.5" ry="15" fill="${RECAP_INK}"/><circle cx="-31" cy="-12" r="4" fill="#fff"/><circle cx="37" cy="-12" r="4" fill="#fff"/>`
    : look === 'brain' ? `<path d="M-50 2 Q-34 -22 -18 2" fill="none" stroke="${RECAP_INK}" stroke-width="12" stroke-linecap="round"/>`
    : `<path d="M-50 2 Q-34 -22 -18 2 M18 2 Q34 -22 50 2" fill="none" stroke="${RECAP_INK}" stroke-width="12" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + '<defs>'
    + `<linearGradient id="${k}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset=".45" stop-color="${t.sky[1]}"/><stop offset=".8" stop-color="${t.sky[2]}"/><stop offset="1" stop-color="${t.sky[3]}"/></linearGradient>`
    + `<radialGradient id="${k}glow"><stop offset="0" stop-color="${t.sky[3]}" stop-opacity=".95"/><stop offset=".45" stop-color="${t.sky[3]}" stop-opacity=".42"/><stop offset="1" stop-color="${t.sky[3]}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${k}sun" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${t.stone[0]}"/><stop offset=".45" stop-color="${t.stone[1]}"/><stop offset="1" stop-color="${t.stone[2]}"/></radialGradient>`
    + `<linearGradient id="${k}wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98f"/><stop offset=".35" stop-color="#e9a64a"/><stop offset="1" stop-color="#a65a1b"/></linearGradient>`
    + `<radialGradient id="${k}w" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#efe9dd"/><stop offset="1" stop-color="#b9ad98"/></radialGradient>`
    + `<radialGradient id="${k}b" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#7a7f90"/><stop offset=".5" stop-color="#262833"/><stop offset="1" stop-color="#08080c"/></radialGradient>`
    + `<clipPath id="${k}up"><rect x="0" y="0" width="${w}" height="${f(horizon)}"/></clipPath>`
    + '</defs>'
    + `<rect width="${w}" height="${f(horizon)}" fill="url(#${k}sky)"/>`
    + `<g clip-path="url(#${k}up)">${stars}<path d="${rays}" fill="${t.sky[3]}" fill-opacity=".13"/>${bursts.map(([x, y, r], i) => burst(x, y, r, i % 2 ? [t.pop[1], t.pop[2], t.pop[0]] : [t.pop[0], '#ffffff', t.pop[1]], i * 0.3)).join('')}`
    + `<circle cx="${f(sun.x)}" cy="${f(sun.y)}" r="${f(sun.r * 2.3)}" fill="url(#${k}glow)"/>`
    + `<g transform="translate(${f(sun.x)} ${f(sun.y)}) scale(${s.toFixed(3)})"><circle r="108" fill="#fffbe6"/><circle r="100" fill="url(#${k}sun)" stroke="${RECAP_INK}" stroke-width="8"/>`
    + '<path d="M-74 -34 Q-58 -72 -20 -82" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="13" stroke-linecap="round"/><circle cx="2" cy="-84" r="6" fill="#ffffff" fill-opacity=".85"/>'
    + `<ellipse cx="-60" cy="24" rx="13" ry="7.5" fill="#ff5a4d" fill-opacity=".5"/><ellipse cx="60" cy="24" rx="13" ry="7.5" fill="#ff5a4d" fill-opacity=".5"/>${eyes}${WEAR[look]}</g></g>`
    + `<rect y="${f(horizon)}" width="${w}" height="${f(depth)}" fill="url(#${k}wood)"/><path d="${grid}" fill="none" stroke="#5a2a0c" stroke-opacity=".5" stroke-width="${f(w / 360)}"/>`
    + `<rect y="${f(horizon - w / 270)}" width="${w}" height="${f(w / 135)}" fill="${RECAP_INK}"/>`
    + crowd.map(([x, y, r, white]) => onlooker(x, y, r, !!white, Math.sign(sun.x - x) || 0.01, k)).join('')
    + '</svg>';
}
