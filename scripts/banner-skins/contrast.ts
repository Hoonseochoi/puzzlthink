// WCAG contrast check for every banner skin: node scripts/banner-skins/contrast.ts (exits 1 on a failure).
// Worst case per palette, as BannerSkin paints it: a glow reaching the text at ≤ 20% accent (the bottom-left glow; the
// others sit behind the art on the right), the pattern faded to ≤ 6% white over the text side, sub text at white/75.
import { HERO_PALETTES, PALETTES } from '../../src/lib/bannerSkins.ts';

type RGB = [number, number, number];
const hex = (h: string): RGB => { const s = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB; };
const rgba = (c: string): [RGB, number] => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return [hex(c), 1]; const p = m[1].split(',').map(Number); return [[p[0], p[1], p[2]], p[3] ?? 1]; };
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v * (1 - t) + b[i] * t) as RGB;
const lum = (c: RGB) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = c.map(f); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: RGB, b: RGB) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const WHITE: RGB = [255, 255, 255];
let bad = 0;
const check = (label: string, r: number, min = 4.5) => { if (r < min) { bad++; console.log(`FAIL ${label}: ${r.toFixed(2)} < ${min}`); } return r; };

for (const [kind, list] of Object.entries(PALETTES)) {
  list.forEach(([from, to, accent, ink = '#17201e'], i) => {
    const A = hex(accent);
    const worst = mix(mix(hex(from), A, 0.2), WHITE, 0.06); // the lightest spot behind text
    const rows = [
      check(`${kind}[${i}] accent on bg`, Math.min(ratio(A, hex(from)), ratio(A, hex(to)))),
      check(`${kind}[${i}] ink on accent`, ratio(hex(ink), A)),
      check(`${kind}[${i}] white on worst`, ratio(WHITE, worst)),
      check(`${kind}[${i}] white/75 on worst`, ratio(mix(worst, WHITE, 0.75), worst)),
    ];
    console.log(`${kind}[${i}] ${rows.map((r) => r.toFixed(1)).join(' / ')}`);
  });
}
for (const [kind, list] of Object.entries(HERO_PALETTES)) {
  list.forEach(([from, , a], i) => {
    const [g, alpha] = rgba(a);
    const worst = mix(mix(hex(from), g, alpha), WHITE, 0.06);
    const r = check(`${kind}[${i}] white/85 on worst`, ratio(mix(worst, WHITE, 0.85), worst));
    console.log(`${kind}[${i}] ${r.toFixed(1)}`);
  });
}
console.log(bad ? `${bad} failing` : 'all AA');
process.exit(bad ? 1 : 0);
