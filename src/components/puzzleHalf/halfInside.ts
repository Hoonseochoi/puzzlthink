// 퍼즐하프: what a piece is filled with. Seen along the fresh edge of a cut (melon flesh and pips, cake and cream, crystals in a
// stone, wadding, wires …), and what flies out and how it sounds. Looks only: the areas never change.
import type { Pt } from '@/lib/half/geometry';
import type { Stuff } from './shapeArt';

/** What flies from the cut, and the sound of the knife going through. */
export type Spray = 'chip' | 'drop' | 'shard' | 'spark' | 'fluff' | 'seed' | 'leaf' | 'star' | 'coin' | 'bubble';
export type Crack = 'snap' | 'juicy' | 'crunch' | 'chop' | 'clang' | 'glass' | 'squish' | 'rip' | 'stone' | 'magic';
type Pattern = 'plain' | 'pips' | 'cells' | 'layers' | 'holes' | 'crystals' | 'grain' | 'hatch' | 'bubbles' | 'wool' | 'wires' | 'nuts' | 'stars' | 'specks' | 'swirl' | 'comb' | 'fibre' | 'roll';
/** skin of the cut, the band under it, the filling (one colour or layers), the colour of the marks. */
type Look = { rind: string; pith: string; flesh: readonly string[]; mark: string; pattern: Pattern; spray: Spray; crack: Crack; /** pulls threads when the halves part */ sticky?: boolean };
const F = (rind: string, pith: string, flesh: string | readonly string[], mark: string, pattern: Pattern, spray: Spray, crack: Crack, sticky = false): Look => ({ rind, pith, flesh: typeof flesh === 'string' ? [flesh] : flesh, mark, pattern, spray, crack, sticky });
export const FILLS = {
  melon: F('#2f8f3c', '#e6ffc4', '#ff4a5e', '#2a0d10', 'pips', 'drop', 'juicy'), citrus: F('#ff9a1f', '#fff6de', '#ffb02e', '#fff1c0', 'cells', 'drop', 'juicy'), kiwi: F('#8a6a35', '#c9ea6a', '#8fd640', '#1c2408', 'pips', 'drop', 'juicy'),
  berry: F('#d6284a', '#ff8aa0', '#ffd8dc', '#ff5a78', 'fibre', 'drop', 'juicy'), apple: F('#e23a3a', '#fffbe0', '#fff3c4', '#5a2d1a', 'pips', 'drop', 'crunch'), fig: F('#5a2a78', '#f8e4ea', '#e0486a', '#ffe28a', 'specks', 'seed', 'juicy'), dragon: F('#ff3f8f', '#ffd8ec', '#ffffff', '#1d1620', 'specks', 'seed', 'juicy'),
  leaf: F('#2f8a3c', '#a8e86a', '#dcf7a8', '#7cc24a', 'fibre', 'leaf', 'crunch'), root: F('#e06a1c', '#ffc07a', '#ff9a3c', '#ffd8a0', 'grain', 'chip', 'crunch'), pumpkin: F('#e8741a', '#ffce7a', '#ffae3c', '#fff6dc', 'pips', 'seed', 'chop'),
  cake: F('#ff9fc4', '#fff6ee', ['#ffd98a', '#fffaf0', '#ff5a7a', '#ffd98a'], '#e0a84a', 'layers', 'chip', 'squish'), velvet: F('#fff4ee', '#ffffff', ['#c4283c', '#fffaf2', '#c4283c', '#fffaf2'], '#8a1424', 'layers', 'chip', 'squish'), rainbow: F('#ffffff', '#fff6ee', ['#ff5a6a', '#ffa03f', '#ffe04a', '#5fe08a', '#4fb4ff', '#a05aff'], '#ffffff', 'layers', 'star', 'magic'),
  bread: F('#b9702c', '#f0c98a', '#fff0cf', '#e2b878', 'holes', 'chip', 'crunch'), cookie: F('#a8682f', '#dda766', '#efc48a', '#4a2414', 'nuts', 'chip', 'crunch'), choco: F('#4a2416', '#7a4328', ['#d89a4e', '#8a4f2e'], '#ffe6b8', 'nuts', 'chip', 'snap'), bean: F('#f7dcc0', '#ffffff', '#8a2f3c', '#5a1622', 'specks', 'chip', 'squish'), roll: F('#6b3a20', '#e8b878', '#fff3dc', '#a05a2c', 'swirl', 'chip', 'squish'),
  sushi: F('#1f3b30', '#ffffff', ['#fdfdf6', '#ff8a5c', '#8fd640', '#fdfdf6'], '#d8dccc', 'layers', 'chip', 'squish'), meat: F('#b0402f', '#ff9a86', '#ffb6a4', '#fff0e6', 'specks', 'drop', 'chop'), egg: F('#fffdf3', '#ffffff', ['#ffffff', '#ffb52e', '#ffffff'], '#ffd87a', 'plain', 'drop', 'squish'), cheese: F('#f0a81c', '#ffe27a', '#ffd84a', '#f0b52e', 'holes', 'drop', 'squish', true),
  jelly: F('#ffffff', '#ffffff', '#ffffff', '#ffffff', 'bubbles', 'bubble', 'squish'), slime: F('#4fbf3c', '#c8ff9a', '#8af06a', '#e8ffd0', 'bubbles', 'drop', 'squish', true), honey: F('#c4780c', '#ffe08a', '#ffb52e', '#fff0b0', 'comb', 'drop', 'squish', true), gum: F('#e0528f', '#ffd0e6', '#ff94c2', '#ffe3f0', 'bubbles', 'bubble', 'squish', true), cream: F('#f0c98a', '#fff6e0', '#fffdf6', '#ffe8c0', 'swirl', 'drop', 'squish'),
  candy: F('#e63a54', '#ffffff', ['#ff5a78', '#ffffff', '#ff5a78', '#ffffff', '#ff5a78'], '#ffffff', 'layers', 'shard', 'glass'), ice: F('#8fd4f5', '#ffffff', '#d8f4ff', '#ffffff', 'crystals', 'shard', 'glass'),
  geode: F('#6b6474', '#e8e4f0', '#b06cf2', '#f0dcff', 'crystals', 'shard', 'stone'), ruby: F('#5b5160', '#ffd8dc', '#ff4a6a', '#ffd0d8', 'crystals', 'shard', 'stone'), aqua: F('#4a5a6a', '#dcfff8', '#3fd0d8', '#e0ffff', 'crystals', 'shard', 'stone'), opal: F('#cfc4e8', '#ffffff', ['#ffd8ec', '#d0f4ff', '#fff3c0', '#d8dcff'], '#ffffff', 'crystals', 'shard', 'glass'),
  stone: F('#6a6f80', '#c8ccd8', '#a9aebd', '#e8eaf2', 'specks', 'chip', 'stone'), lava: F('#38141a', '#ff5a1f', ['#ff8a1f', '#ffd84a', '#ff8a1f'], '#fff3b0', 'plain', 'spark', 'stone'), clay: F('#a84f2c', '#f0a878', '#e08a58', '#ffd8b8', 'specks', 'chip', 'stone'), bone: F('#cfc0a0', '#fffdf3', '#ffe6d0', '#e0a890', 'holes', 'chip', 'snap'),
  wood: F('#6b3f1c', '#d89a55', '#f0c48a', '#b9763a', 'grain', 'chip', 'chop'), steel: F('#4a5a72', '#dfe8f4', '#a9b8cc', '#ffffff', 'hatch', 'spark', 'clang'), gold: F('#a8700c', '#fff3b8', '#ffd24a', '#fff8d8', 'hatch', 'coin', 'clang'), wires: F('#2f3a4e', '#8ea0bc', '#1f6b4a', '#ffd84a', 'wires', 'spark', 'clang'), clock: F('#a8700c', '#ffe9a0', '#5b4a78', '#ffd24a', 'wires', 'coin', 'clang'),
  wool: F('#d8b8c8', '#ffffff', '#fff8fa', '#ffd8e6', 'wool', 'fluff', 'rip'), cloth: F('#7a5a9a', '#f0e0ff', '#d8b8f0', '#ffffff', 'hatch', 'fluff', 'rip'), paper: F('#c8a878', '#fff6e0', ['#f7e6c4', '#e0c08a', '#f7e6c4', '#e0c08a', '#f7e6c4'], '#b98a4a', 'layers', 'leaf', 'rip'), feather: F('#c87a9a', '#fff0f6', '#ffe0ec', '#ffffff', 'wool', 'fluff', 'rip'),
  wax: F('#d8c8a0', '#fffdf0', '#fff3d0', '#ffd87a', 'swirl', 'chip', 'snap'), space: F('#6c5cf0', '#c8b8ff', '#3b2a8a', '#ffffff', 'stars', 'star', 'magic'), light: F('#ffb01f', '#fffbe0', '#fff0a0', '#ffffff', 'stars', 'star', 'magic'), ink: F('#3d4690', '#a8b4f5', '#5a66c8', '#d8e0ff', 'bubbles', 'drop', 'juicy'), pearl: F('#c8b8d8', '#ffffff', ['#fff0f6', '#e8f4ff', '#fffbe8'], '#ffffff', 'roll', 'shard', 'snap'),
} as const satisfies Record<string, Look>;
export type FillName = keyof typeof FILLS;
export type Fill = FillName;
/** A shape that names no filling is filled like what it is made of. */
const BY_STUFF: Record<Stuff, FillName> = {
  stone: 'stone', cookie: 'cookie', cheese: 'cheese', jelly: 'jelly', wood: 'wood', marble: 'stone', steel: 'steel', candy: 'candy', ice: 'ice', space: 'space', map: 'clay', fur: 'wool', scale: 'meat', leaf: 'leaf', cloth: 'cloth', dots: 'cake', bake: 'bread', melon: 'melon', neon: 'light',
  crystal: 'opal', holo: 'rainbow', lava: 'lava', slime: 'slime', plush: 'wool', knit: 'wool', feather: 'feather', tile: 'clay', cream: 'cream', comb: 'honey', circuit: 'wires', gloss: 'jelly', sugar: 'cake', brick: 'clay', shell: 'pearl', puff: 'wool', glitter: 'light', petal: 'leaf',
};
export const fillOf = (name: string | undefined, stuff: Stuff): Fill => (name && name in FILLS ? (name as FillName) : BY_STUFF[stuff]);

/** What flies out of a cut: its form, the colours of the filling, the sound. */
export const lookOf = (name: Fill): Look => FILLS[name];
export const crackOf = (name: Fill): Crack => FILLS[name].crack;

const BAND = 720;
const roll = (seed: number) => { let a = (Math.floor(seed) * 2654435761) >>> 0; return () => { a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((a ^ (a >>> 13)) >>> 0) / 4294967296; }; };
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** Paints the open side along the cut. The context is already clipped to this half of the piece. `edge` = where the line ran inside it. */
export function paintInside(c: CanvasRenderingContext2D, outline: Path2D, edge: readonly [Pt, Pt][], left: boolean, name: Fill, tone: { hi: string; mid: string; lo: string; rim: string }) {
  const f: Look = FILLS[name], own = name === 'jelly', rind = own ? tone.lo : f.rind, pith = own ? tone.hi : f.pith, flesh = own ? [tone.mid] : f.flesh;
  for (const [[x1, y1], [x2, y2]] of edge) {
    const l = Math.hypot(x2 - x1, y2 - y1); if (l < 30) continue;
    const a = Math.atan2(y2 - y1, x2 - x1), B = Math.min(BAND, 200 + l * 0.32), rnd = roll(x1 * 3 + y1 * 7 + (left ? 1 : 2));
    // x runs along the cut, y goes into this half
    const turn = () => { c.translate(x1, y1); c.rotate(a); if (!left) c.scale(1, -1); };
    c.save(); turn(); c.beginPath(); c.rect(-60, 0, l + 120, B); c.clip();
    c.fillStyle = pith; c.fillRect(-60, 0, l + 120, B);
    const top = 74, inner = B - top - 120, n = flesh.length;
    flesh.forEach((q, i) => { c.fillStyle = q; c.fillRect(-60, top + (inner * i) / n, l + 120, inner / n + 2); });
    c.save(); c.beginPath(); c.rect(-60, top, l + 120, inner); c.clip(); marks(c, f.pattern, own ? '#ffffff' : f.mark, l, top, inner, rnd, n); c.restore();
    // light falls in from the cut
    const g = c.createLinearGradient(0, 0, 0, B); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(30,6,30,.3)'); c.fillStyle = g; c.fillRect(-60, 0, l + 120, B);
    // the skin: along the inner edge, and round the ends where the outline runs
    c.fillStyle = rind; c.fillRect(-60, B - 80, l + 120, 80);
    c.restore();
    c.save(); { const p = new Path2D(), dx = Math.cos(a), dy = Math.sin(a), s = left ? 1 : -1; p.moveTo(x1 - dx * 60, y1 - dy * 60); p.lineTo(x2 + dx * 60, y2 + dy * 60); p.lineTo(x2 + dx * 60 - dy * B * s, y2 + dy * 60 + dx * B * s); p.lineTo(x1 - dx * 60 - dy * B * s, y1 - dy * 60 + dx * B * s); p.closePath(); c.clip(p); }
    c.lineJoin = 'round'; c.strokeStyle = pith; c.lineWidth = 260; c.stroke(outline); c.strokeStyle = rind; c.lineWidth = 170; c.stroke(outline); c.restore();
    c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 60; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
  }
}
function marks(c: CanvasRenderingContext2D, pattern: Pattern, mark: string, l: number, y0: number, h: number, rnd: () => number, layers: number) {
  const dot = (x: number, y: number, rx: number, ry: number, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); }, along = (step: number, f: (x: number, y: number) => void) => { for (let x = step * rnd(); x < l; x += step * (0.75 + rnd() * 0.5)) f(x, y0 + h * (0.18 + rnd() * 0.64)); };
  c.fillStyle = mark; c.strokeStyle = mark; c.lineCap = 'round';
  switch (pattern) {
    case 'pips': along(430, (x, y) => { c.fillStyle = mark; dot(x, y, 46, 78, 0.5 * (rnd() - 0.5)); c.fillStyle = 'rgba(255,255,255,.6)'; dot(x - 14, y - 26, 12, 20); }); break;
    case 'cells': c.lineWidth = 46; for (let x = 0; x < l + 300; x += 560) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x + 180, y0 + h); c.stroke(); c.globalAlpha = 0.5; for (let i = 0; i < 5; i++) dot(x + 170 + rnd() * 330, y0 + h * rnd(), 30, 74, 0.3); c.globalAlpha = 1; } break;
    case 'layers': along(170, (x, y) => { c.globalAlpha = 0.5; dot(x, y, 18 + rnd() * 20, 14 + rnd() * 12); c.globalAlpha = 1; }); c.fillStyle = 'rgba(60,10,30,.16)'; for (let i = 1; i < layers; i++) c.fillRect(-60, y0 + (h * i) / layers - 12, l + 120, 24); break;
    case 'holes': along(210, (x, y) => { const r = 30 + rnd() * 62; c.fillStyle = mark; dot(x, y, r * 1.2, r); c.fillStyle = 'rgba(90,40,0,.28)'; dot(x, y - r * 0.2, r, r * 0.7); }); break;
    case 'crystals': for (let x = -100; x < l + 200; x += 120 + rnd() * 110) { const w = 90 + rnd() * 100, q = h * (0.5 + rnd() * 0.5), d = (rnd() - 0.5) * 160; c.fillStyle = rgba(mark, 0.5 + rnd() * 0.5); c.beginPath(); c.moveTo(x - w, y0 + h); c.lineTo(x + d, y0 + h - q); c.lineTo(x + w * 0.2, y0 + h); c.fill(); c.fillStyle = 'rgba(40,0,70,.26)'; c.beginPath(); c.moveTo(x + w * 0.2, y0 + h); c.lineTo(x + d, y0 + h - q); c.lineTo(x + w, y0 + h); c.fill(); } break;
    case 'grain': c.lineWidth = 30; for (let i = 0; i < 6; i++) { const y = y0 + (h * (i + 0.5)) / 6; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(0, y); for (let x = 0; x < l + 200; x += 260) c.quadraticCurveTo(x + 130, y + (rnd() - 0.5) * 80, x + 260, y); c.stroke(); } c.globalAlpha = 1; break;
    case 'hatch': c.lineWidth = 34; c.globalAlpha = 0.8; for (let x = -h; x < l + h; x += 150) { c.beginPath(); c.moveTo(x, y0 + h); c.lineTo(x + h, y0); c.stroke(); } c.globalAlpha = 1; break;
    case 'bubbles': along(230, (x, y) => { const r = 28 + rnd() * 56; c.globalAlpha = 0.6; c.lineWidth = 18; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 0.95; dot(x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.28); c.globalAlpha = 1; }); break;
    case 'wool': c.lineWidth = 34; along(130, (x, y) => { c.strokeStyle = rnd() < 0.5 ? mark : '#ffffff'; c.beginPath(); c.arc(x, y, 60 + rnd() * 60, rnd() * 6, rnd() * 6 + 3); c.stroke(); }); break;
    case 'wires': { const W = ['#ff5a6a', '#ffd84a', '#4fb4ff', '#8af06a', '#ff9a3c']; c.lineWidth = 56; W.forEach((q, i) => { const y = y0 + (h * (i + 0.7)) / 5.4; c.strokeStyle = q; c.beginPath(); c.moveTo(-50, y); for (let x = -50; x < l + 200; x += 420) c.bezierCurveTo(x + 140, y + (rnd() - 0.5) * 200, x + 280, y + (rnd() - 0.5) * 200, x + 420, y); c.stroke(); }); c.fillStyle = mark; along(620, (x, y) => { dot(x, y, 78, 78); c.fillStyle = 'rgba(60,30,0,.7)'; dot(x, y, 30, 30); c.fillStyle = mark; }); break; }
    case 'nuts': along(360, (x, y) => { c.fillStyle = mark; dot(x, y, 96, 72, rnd() * 3); c.fillStyle = 'rgba(255,255,255,.35)'; dot(x - 24, y - 26, 30, 16); }); break;
    case 'stars': along(170, (x, y) => { const r = 20 + rnd() * 70; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.3 : r, k = (i * Math.PI) / 4; c.lineTo(x + Math.cos(k) * q, y + Math.sin(k) * q); } c.fill(); }); break;
    case 'specks': along(62, (x, y) => dot(x, y, 14 + rnd() * 20, 14 + rnd() * 20)); along(90, (x, y) => dot(x, y, 12 + rnd() * 16, 12 + rnd() * 16)); break;
    case 'swirl': c.lineWidth = 58; for (let x = h * 0.4; x < l + h; x += h * 1.02) { c.beginPath(); for (let k = 0; k < 26; k++) { const q = k * 0.42, r = (h * 0.5 * k) / 26; c.lineTo(x + Math.cos(q) * r, y0 + h / 2 + Math.sin(q) * r); } c.stroke(); } break;
    case 'comb': c.lineWidth = 40; for (let j = 0; j < 3; j++) for (let x = (j % 2) * 105; x < l + 200; x += 210) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos((i + 0.5) * 1.0472) * 112, y0 + 70 + j * 180 + Math.sin((i + 0.5) * 1.0472) * 112); c.closePath(); c.stroke(); } break;
    case 'fibre': c.lineWidth = 26; for (let x = -40; x < l + 60; x += 70 + rnd() * 60) { c.globalAlpha = 0.45 + rnd() * 0.5; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + (rnd() - 0.5) * 120, y0 + h / 2, x + (rnd() - 0.5) * 60, y0 + h); c.stroke(); } c.globalAlpha = 1; break;
    case 'roll': c.lineWidth = 22; for (let i = 1; i < 6; i++) { c.globalAlpha = 0.9; c.beginPath(); c.moveTo(-50, y0 + (h * i) / 6); c.lineTo(l + 50, y0 + (h * i) / 6); c.stroke(); } c.globalAlpha = 1; break;
    default: break;
  }
}
