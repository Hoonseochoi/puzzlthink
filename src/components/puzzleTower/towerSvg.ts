// 퍼즐의 탑's picture, as one SVG string: the page's key art (TowerArt, animated) and the link preview (opengraph-image,
// still) draw the same tower. A round stone tower people climb into, under a galaxy night: storeys of arched windows lit
// warm from inside, ledges with gold trim between them, a doorway at the foot, a narrower belfry, a small dome with a gold
// spire and the summit star, on a round plinth over a sea of cloud. Moonlight from the upper right shades the cylinder,
// and the arches narrow and drop as they turn round the curve. Our own drawing (no real building).
//
// Animated (still = false): windows light up storey by storey, a stone climbs past the centre windows, two stones walk to
// the door, stars twinkle, a shooting star crosses now and then. The one-shot parts use the .ka-* classes (globals.css)
// restarted by KeyArtStage; the loops are in the SVG's own <style>, off under reduced motion.

const CX = 150;
const K = 0.2; // ellipse squash: how far above the tower we look from
const R = 50; // the tower's radius
const RO = 54; // a ledge's radius
const BR = 34; // the belfry's radius
const BRO = 38;
const PLINTH = { y: 266, rx: 100, h: 9 };
/** Storeys bottom → top as [bottom, top] y. The first is the ground storey with the door. */
const STOREYS: [number, number][] = [[266, 230], [230, 206], [206, 182], [182, 158], [158, 134], [134, 110]];
const ROOF = 110;
const BELFRY: [number, number] = [110, 84];
const DOME = { y: 84, rx: 28, h: 25 };
const STAR = { x: CX, y: 33 };
const MOON = { x: 238, y: 58, r: 19 };

const n2 = (v: number) => Math.round(v * 100) / 100;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Arc points round a ring: the angles in front of the viewer (cos > 0.12), as x offset and depth. */
function ring(count: number, shift = 0) {
  return range(count).map((k) => (k * 2 * Math.PI) / count + shift)
    .map((a) => ({ s: Math.sin(a), c: Math.cos(a) }))
    .filter((p) => p.c > 0.12)
    .sort((p, q) => p.c - q.c); // far ones first
}

/** An arch opening at depth p on a ring of radius r, between y bottom and top (before the curve's drop). */
function arch(p: { s: number; c: number }, r: number, w0: number, bottom: number, top: number) {
  const x = CX + r * p.s, w = w0 * p.c, drop = r * K * p.c, a = w0 * 0.46;
  const b = bottom + drop, t = top + drop + a;
  return `M${n2(x - w / 2)} ${n2(b)}V${n2(t)}A${n2(w / 2)} ${n2(a)} 0 0 1 ${n2(x + w / 2)} ${n2(t)}V${n2(b)}Z`;
}

/** The front of a ledge at y: its face (h tall) and its top ring between radius r (wall) and ro (lip). */
function ledge(y: number, r: number, ro: number, h: number, g: (n: string) => string, full: boolean) {
  const ry = r * K, ryo = ro * K;
  const face = `M${CX - ro} ${y}A${ro} ${n2(ryo)} 0 0 0 ${CX + ro} ${y}V${y + h}A${ro} ${n2(ryo)} 0 0 1 ${CX - ro} ${y + h}Z`;
  const top = full
    ? `<ellipse cx="${CX}" cy="${y}" rx="${ro}" ry="${n2(ryo)}" fill="url(#${g('ltop')})"/>`
    : `<path d="M${CX - ro} ${y}A${ro} ${n2(ryo)} 0 0 0 ${CX + ro} ${y}L${CX + r} ${y}A${r} ${n2(ry)} 0 0 1 ${CX - r} ${y}Z" fill="url(#${g('ltop')})"/>`;
  const shade = `M${CX - r} ${y + h}A${r} ${n2(ry)} 0 0 0 ${CX + r} ${y + h}V${y + h + 3}A${r} ${n2(ry)} 0 0 1 ${CX - r} ${y + h + 3}Z`;
  return `<path d="${shade}" fill="#14123a" opacity=".22"/><path d="${face}" fill="url(#${g('lface')})"/>`
    + `<path d="M${CX - ro} ${y + h}A${ro} ${n2(ryo)} 0 0 0 ${CX + ro} ${y + h}" fill="none" stroke="#e9c46a" stroke-width=".9" stroke-opacity=".85"/>`
    + top;
}

/** A cylinder wall from top to bottom (its foot curves with the ellipse). */
const wall = (r: number, top: number, bottom: number, fill: string) =>
  `<path d="M${CX - r} ${top}V${bottom}A${r} ${n2(r * K)} 0 0 0 ${CX + r} ${bottom}V${top}Z" fill="${fill}"/>`;

/** A four-point sparkle. */
const sparkle = (x: number, y: number, s: number) => {
  const k = n2(s * 0.22);
  return `M${x} ${n2(y - s)}L${n2(x + k)} ${n2(y - k)}L${n2(x + s)} ${y}L${n2(x + k)} ${n2(y + k)}L${x} ${n2(y + s)}L${n2(x - k)} ${n2(y + k)}L${n2(x - s)} ${y}L${n2(x - k)} ${n2(y - k)}Z`;
};

const DUST = range(46).map((i) => ({ x: 8 + ((i * 97) % 284), y: 8 + ((i * 53 + (i % 7) * 11) % 190), r: [0.6, 0.9, 0.7, 1.2, 0.8][i % 5], o: n2(0.3 + ((i * 7) % 6) * 0.1) }))
  .filter((d) => Math.abs(d.x - CX) > R + 8 || d.y < 26); // none on the tower
const GLINTS: [number, number, number, string, number][] = [
  [42, 40, 5, '#ffe9a8', 0], [92, 22, 3.6, '#dfe8ff', 1.1], [196, 26, 3.2, '#dfe8ff', 2.3], [272, 122, 4.4, '#ffe9a8', 0.6],
  [28, 136, 3.4, '#dfe8ff', 1.8], [268, 186, 3, '#dfe8ff', 2.9], [64, 92, 2.6, '#ffe9a8', 3.4], [232, 104, 2.8, '#dfe8ff', 0.3],
];

/** Who sits in a window: [storey index (1–5, 6 = belfry), angle index in that ring]. */
const SITTERS: [number, number][] = [[1, 5], [2, 1], [3, 6], [4, 2], [6, 1]];

export function towerSvg({ id = 'tw', still = false }: { id?: string; still?: boolean } = {}): string {
  const g = (n: string) => `${id}-${n}`;
  const anim = (c: string, delay: number) => (still ? '' : ` class="${c}" style="animation-delay:${delay.toFixed(2)}s"`);
  const o: string[] = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%" style="overflow:visible" aria-hidden="true"><defs>`);
  o.push(`<linearGradient id="${g('sky')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04061a"/><stop offset=".45" stop-color="#0e1546"/><stop offset=".8" stop-color="#25175a"/><stop offset="1" stop-color="#120c2e"/></linearGradient>`);
  o.push(`<radialGradient id="${g('neb1')}"><stop offset="0" stop-color="#8a5cff" stop-opacity=".55"/><stop offset=".5" stop-color="#5b3bd6" stop-opacity=".22"/><stop offset="1" stop-color="#5b3bd6" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('neb2')}"><stop offset="0" stop-color="#3f8cff" stop-opacity=".4"/><stop offset="1" stop-color="#3f8cff" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('neb3')}"><stop offset="0" stop-color="#ff6fc2" stop-opacity=".26"/><stop offset="1" stop-color="#ff6fc2" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('milky')}"><stop offset="0" stop-color="#dfe4ff" stop-opacity=".24"/><stop offset=".55" stop-color="#a99cff" stop-opacity=".09"/><stop offset="1" stop-color="#a99cff" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('mglow')}"><stop offset="0" stop-color="#fff6d8" stop-opacity=".5"/><stop offset=".45" stop-color="#ffe9a8" stop-opacity=".14"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('moon')}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fffdf2"/><stop offset=".6" stop-color="#ffeeb8"/><stop offset="1" stop-color="#d9b66a"/></radialGradient>`);
  o.push(`<mask id="${g('cres')}"><rect width="300" height="300" fill="#fff"/><circle cx="${MOON.x - 9}" cy="${MOON.y - 6}" r="${MOON.r - 1}" fill="#000"/></mask>`);
  o.push(`<radialGradient id="${g('glow')}"><stop offset="0" stop-color="#fff8dc" stop-opacity=".95"/><stop offset=".35" stop-color="#f5c451" stop-opacity=".42"/><stop offset="1" stop-color="#f5c451" stop-opacity="0"/></radialGradient>`);
  o.push(`<radialGradient id="${g('aura')}" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#8f7cff" stop-opacity=".34"/><stop offset="1" stop-color="#8f7cff" stop-opacity="0"/></radialGradient>`);
  o.push(`<linearGradient id="${g('beam')}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0"/><stop offset=".6" stop-color="#ffe9a8" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient>`);
  o.push(`<linearGradient id="${g('shoot')}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>`);
  o.push(`<radialGradient id="${g('gold')}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffd35a"/><stop offset="1" stop-color="#a8670c"/></radialGradient>`);
  // moonlit stone: shadow on the left, light on the right, a cool rim at the far right edge
  const stone = (n: string, dark: string, mid: string, light: string) =>
    `<linearGradient id="${g(n)}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dark}"/><stop offset=".3" stop-color="${mid}"/><stop offset=".66" stop-color="${light}"/><stop offset=".86" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>`;
  o.push(stone('wall', '#4d4f80', '#a9abcd', '#efeadc'));
  o.push(stone('lface', '#5a5b8c', '#b9b9d6', '#fbf6e8'));
  o.push(stone('plinth', '#3b3d6c', '#8f90b8', '#d9d4c6'));
  o.push(`<linearGradient id="${g('ltop')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c8db6"/><stop offset=".6" stop-color="#fffaf0"/><stop offset="1" stop-color="#c9c7de"/></linearGradient>`);
  o.push(`<linearGradient id="${g('win')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2f1e"/><stop offset=".5" stop-color="#d98a36"/><stop offset="1" stop-color="#ffdc8e"/></linearGradient>`);
  o.push(`<linearGradient id="${g('win2')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a22"/><stop offset=".45" stop-color="#ffd36a"/><stop offset="1" stop-color="#fff6d2"/></linearGradient>`);
  o.push(`<linearGradient id="${g('blind')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a55" stop-opacity=".5"/><stop offset="1" stop-color="#2a2a55" stop-opacity=".18"/></linearGradient>`);
  o.push(`<radialGradient id="${g('dome')}" cx="66%" cy="30%" r="80%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#c3c2dc"/><stop offset="1" stop-color="#4d4f80"/></radialGradient>`);
  o.push(`<linearGradient id="${g('cloud')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c2ff" stop-opacity=".3"/><stop offset="1" stop-color="#6d5fc9" stop-opacity=".08"/></linearGradient>`);
  o.push(`<clipPath id="${g('frame')}"><rect width="300" height="300" rx="28"/></clipPath>`);
  // the centre windows, for the stone climbing inside
  const centre = STOREYS.slice(1).map(([b, t]) => arch({ s: 0, c: 1 }, R, 13.4, b - 2, t + 6));
  o.push(`<clipPath id="${g('cw')}"><path d="${centre.join('')}${arch({ s: 0, c: 1 }, BR, 12.6, BELFRY[0] - 2, BELFRY[1] + 6)}${arch({ s: 0, c: 1 }, R, 21, STOREYS[0][0] - 1, STOREYS[0][1] + 8)}"/></clipPath>`);
  o.push('</defs>');

  if (!still) {
    o.push(`<style>.${g('tw')}{transform-box:fill-box;transform-origin:center;animation:${g('tw')} 3.6s ease-in-out infinite}@keyframes ${g('tw')}{0%,100%{opacity:.35;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}`
      + `.${g('sh')}{animation:${g('sh')} 7s ease-in 2.6s infinite;opacity:0}@keyframes ${g('sh')}{0%{opacity:0;transform:translate(0,0)}3%{opacity:1}14%{opacity:0;transform:translate(-120px,62px)}100%{opacity:0;transform:translate(-120px,62px)}}`
      + `@media (prefers-reduced-motion: reduce){.${g('tw')},.${g('sh')}{animation:none}.${g('sh')}{opacity:0}}</style>`);
  }

  // the night sky
  o.push(`<rect width="300" height="300" rx="28" fill="url(#${g('sky')})"/>`);
  o.push(`<g clip-path="url(#${g('frame')})"><ellipse cx="70" cy="96" rx="120" ry="92" fill="url(#${g('neb1')})"/><ellipse cx="250" cy="170" rx="96" ry="80" fill="url(#${g('neb2')})"/><ellipse cx="200" cy="50" rx="80" ry="54" fill="url(#${g('neb3')})"/><ellipse cx="150" cy="104" rx="210" ry="30" transform="rotate(-24 150 104)" fill="url(#${g('milky')})"/></g>`);
  DUST.forEach((s, i) => o.push(`<circle${anim('ka-fade', 0.05 + (i % 6) * 0.08)} cx="${s.x}" cy="${s.y}" r="${s.r}" fill="#fff" opacity="${s.o}"/>`));
  GLINTS.forEach(([x, y, s, c, d]) => o.push(`<path${still ? '' : ` class="${g('tw')}" style="animation-delay:${d}s"`} d="${sparkle(x, y, s)}" fill="${c}"/>`));
  // the moon
  o.push(`<circle cx="${MOON.x}" cy="${MOON.y}" r="${MOON.r * 2.4}" fill="url(#${g('mglow')})"/>`);
  o.push(`<g${anim('ka-fade', 0.3)} mask="url(#${g('cres')})"><circle cx="${MOON.x}" cy="${MOON.y}" r="${MOON.r}" fill="url(#${g('moon')})"/><circle cx="${MOON.x + 8}" cy="${MOON.y + 6}" r="2.6" fill="#d9b66a" opacity=".35"/><circle cx="${MOON.x + 12}" cy="${MOON.y - 4}" r="1.6" fill="#d9b66a" opacity=".3"/></g>`);
  if (!still) o.push(`<g class="${g('sh')}"><line x1="252" y1="18" x2="294" y2="-4" stroke="url(#${g('shoot')})" stroke-width="1.8" stroke-linecap="round"/><circle cx="252" cy="18" r="1.8" fill="#fff"/></g>`);
  // a beam from the star and a violet aura round the tower
  o.push(`<path${anim('ka-fade', 2.4)} d="M${STAR.x - 18} 0L${STAR.x + 18} 0L${STAR.x + 6} ${STAR.y}L${STAR.x - 6} ${STAR.y}Z" fill="url(#${g('beam')})"/>`);
  o.push(`<ellipse cx="150" cy="176" rx="118" ry="128" fill="url(#${g('aura')})" clip-path="url(#${g('frame')})"/>`);

  // the plinth (its face, then its top with a gold rim) and the cloud sea under it
  const P = PLINTH, pry = n2(P.rx * K);
  o.push(`<g clip-path="url(#${g('frame')})"><ellipse cx="52" cy="290" rx="90" ry="22" fill="url(#${g('cloud')})"/><ellipse cx="252" cy="292" rx="94" ry="22" fill="url(#${g('cloud')})"/></g>`);
  o.push(`<path d="M${CX - P.rx} ${P.y}A${P.rx} ${pry} 0 0 0 ${CX + P.rx} ${P.y}V${P.y + P.h}A${P.rx} ${pry} 0 0 1 ${CX - P.rx} ${P.y + P.h}Z" fill="url(#${g('plinth')})"/>`);
  o.push(`<ellipse cx="${CX}" cy="${P.y}" rx="${P.rx}" ry="${pry}" fill="url(#${g('ltop')})" opacity=".92"/>`);
  o.push(`<ellipse cx="${CX}" cy="${P.y}" rx="${P.rx - 1}" ry="${n2(pry - 0.2)}" fill="none" stroke="#e9c46a" stroke-width="1" stroke-opacity=".7"/>`);
  o.push(`<ellipse cx="${CX - 14}" cy="${P.y + 2}" rx="${R + 16}" ry="${n2((R + 16) * K)}" fill="#1b1a44" opacity=".28"/>`); // the tower's shadow
  o.push(`<g clip-path="url(#${g('frame')})"><ellipse cx="150" cy="298" rx="150" ry="16" fill="url(#${g('cloud')})"/></g>`);

  // the tower: wall, then each storey's windows and the ledge above it
  o.push(wall(R, ROOF, STOREYS[0][0], `url(#${g('wall')})`));
  // ground storey: blind arches round it and the lit doorway at the front
  for (const p of ring(10, Math.PI / 10)) o.push(`<path d="${arch(p, R, 17, STOREYS[0][0] - 3, STOREYS[0][1] + 7)}" fill="url(#${g('blind')})"/>`);
  o.push(`<path${anim('ka-fade', 0.5)} d="${arch({ s: 0, c: 1 }, R, 21, STOREYS[0][0] - 1, STOREYS[0][1] + 8)}" fill="url(#${g('win2')})"/>`);
  o.push(`<path d="${arch({ s: 0, c: 1 }, R, 21, STOREYS[0][0] - 1, STOREYS[0][1] + 8)}" fill="none" stroke="#e9c46a" stroke-width="1.2"/>`);
  const ARCHES = 14;
  STOREYS.slice(1).forEach(([b, t], i) => {
    const pts = ring(ARCHES);
    pts.forEach((p) => {
      const d = arch(p, R, 13.4, b - 2, t + 6);
      o.push(`<path${anim('ka-fade', 0.7 + i * 0.22 + (1 - p.c) * 0.12)} d="${d}" fill="url(#${g('win')})" opacity="${n2(0.42 + 0.58 * p.c)}"/>`);
      o.push(`<path d="${d}" fill="none" stroke="#3d3a6c" stroke-width=".6" stroke-opacity="${n2(0.25 + 0.35 * p.c)}"/>`);
    });
    SITTERS.filter(([s]) => s === i + 1).forEach(([, k]) => {
      const p = pts[k]; if (!p) return;
      const x = n2(CX + R * p.s), y = n2(b - 2 + R * K * p.c - 3.4);
      o.push(`<g${anim('ka-fade', 1.2 + i * 0.22)}><circle cx="${x}" cy="${y}" r="${n2(3.2 * (0.6 + 0.4 * p.c))}" fill="#191433"/><circle cx="${n2(x - 0.9)}" cy="${n2(y - 0.4)}" r=".55" fill="#fff"/><circle cx="${n2(x + 0.9)}" cy="${n2(y - 0.4)}" r=".55" fill="#fff"/></g>`);
    });
  });
  // the stone climbing inside, seen through the centre windows
  if (!still) {
    o.push(`<g clip-path="url(#${g('cw')})"><g class="ka-move" style="--dx:0px;--dy:-178px;--dur:3.4s;animation-delay:1.1s"><circle cx="${CX}" cy="${STOREYS[0][0] - 6}" r="4.2" fill="#141633" stroke="#fff" stroke-width="1.2"/><circle cx="${CX - 1.4}" cy="${STOREYS[0][0] - 6.6}" r=".8" fill="#fff"/><circle cx="${CX + 1.4}" cy="${STOREYS[0][0] - 6.6}" r=".8" fill="#fff"/></g></g>`);
  }
  // ledges, top down so each lip sits over the storey below (the top one is the roof, seen whole)
  STOREYS.slice(0, -1).forEach(([, t]) => o.push(ledge(t, R, RO, 4, g, false)));
  o.push(ledge(ROOF, R, RO, 4, g, true));
  // the moonlit rim on the right edge
  o.push(`<path d="M${CX + R - 1.2} ${ROOF + 8}V${STOREYS[0][0] - 2}" stroke="#fffaf0" stroke-opacity=".35" stroke-width="1.4"/>`);

  // the belfry
  o.push(wall(BR, BELFRY[1], BELFRY[0], `url(#${g('wall')})`));
  const bpts = ring(10);
  bpts.forEach((p) => {
    const d = arch(p, BR, 12.6, BELFRY[0] - 2, BELFRY[1] + 6);
    o.push(`<path${anim('ka-fade', 2 + (1 - p.c) * 0.12)} d="${d}" fill="url(#${g('win2')})" opacity="${n2(0.45 + 0.55 * p.c)}"/>`);
  });
  SITTERS.filter(([s]) => s === 6).forEach(([, k]) => {
    const p = bpts[k]; if (!p) return;
    const x = n2(CX + BR * p.s), y = n2(BELFRY[0] - 2 + BR * K * p.c - 3.4);
    o.push(`<g${anim('ka-fade', 2.3)}><circle cx="${x}" cy="${y}" r="3" fill="#191433"/><circle cx="${n2(x - 0.9)}" cy="${n2(y - 0.4)}" r=".55" fill="#fff"/><circle cx="${n2(x + 0.9)}" cy="${n2(y - 0.4)}" r=".55" fill="#fff"/></g>`);
  });
  o.push(ledge(BELFRY[1], BR, BRO, 3.5, g, true));

  // the dome, its gold ribs, the lantern and spire
  const D = DOME;
  o.push(`<path d="M${CX - D.rx} ${D.y}A${D.rx} ${D.h} 0 0 1 ${CX + D.rx} ${D.y}A${D.rx} ${n2(D.rx * K)} 0 0 1 ${CX - D.rx} ${D.y}Z" fill="url(#${g('dome')})"/>`);
  [-0.62, -0.22, 0.22, 0.62].forEach((s) => {
    const xb = n2(CX + D.rx * s), xm = n2(CX + D.rx * s * 0.62), yb = n2(D.y + D.rx * K * Math.sqrt(1 - s * s));
    o.push(`<path d="M${CX} ${D.y - D.h + 1}Q${xm} ${D.y - D.h * 0.62} ${xb} ${yb}" fill="none" stroke="#e9c46a" stroke-width="1" stroke-opacity=".8"/>`);
  });
  const LT = D.y - D.h; // lantern foot
  o.push(`<rect x="${CX - 5}" y="${LT - 9}" width="10" height="10" rx="1.5" fill="url(#${g('gold')})"/><rect x="${CX - 2}" y="${LT - 7}" width="4" height="5" rx="2" fill="#fff6d2"/>`);
  o.push(`<path d="M${CX - 4} ${LT - 9}L${CX} ${STAR.y + 8}L${CX + 4} ${LT - 9}Z" fill="url(#${g('gold')})"/>`);

  // the summit star
  o.push(`<circle${anim('ka-fade', 2.2)} cx="${STAR.x}" cy="${STAR.y}" r="36" fill="url(#${g('glow')})"/>`);
  o.push(`<g${anim('ka-pop', 2.1)}>`);
  range(12).forEach((i) => {
    const a = (i * Math.PI) / 6, r1 = 13, r2 = i % 2 ? 22 : 30;
    o.push(`<line x1="${n2(STAR.x + Math.cos(a) * r1)}" y1="${n2(STAR.y + Math.sin(a) * r1)}" x2="${n2(STAR.x + Math.cos(a) * r2)}" y2="${n2(STAR.y + Math.sin(a) * r2)}" stroke="#ffe9a8" stroke-width="${i % 2 ? 1.1 : 1.7}" stroke-linecap="round" opacity=".8"/>`);
  });
  o.push(`<path d="${sparkle(STAR.x, STAR.y, 13)}" fill="url(#${g('gold')})" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><circle cx="${STAR.x}" cy="${STAR.y}" r="2.8" fill="#fff"/></g>`);

  // two stones walking up to the door
  const DY = P.y + 4;
  const walker = (x: number, delay: number, dx: number) => still
    ? `<g transform="translate(${dx} 0)">${stoneAt(x, DY)}</g>`
    : `<g class="ka-move" style="--dx:${dx}px;--dy:-2px;--dur:2.2s;animation-delay:${delay}s">${stoneAt(x, DY)}</g>`;
  o.push(walker(CX - 44, 0.4, 26), walker(CX + 46, 0.8, -26));
  o.push('</svg>');
  return o.join('');
}

const stoneAt = (x: number, y: number) =>
  `<ellipse cx="${x}" cy="${y + 4.6}" rx="5" ry="1.4" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="5" fill="#141633" stroke="#fff" stroke-width="1.3"/><circle cx="${x - 1.7}" cy="${y - 0.8}" r="1" fill="#fff"/><circle cx="${x + 1.7}" cy="${y - 0.8}" r="1" fill="#fff"/>`;

/** The still picture as a data URI (link previews). */
export const towerSvgUri = (id = 'og') => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(towerSvg({ id, still: true }))}`;
