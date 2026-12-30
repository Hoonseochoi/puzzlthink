import { flames } from './HellIcons';

const HUES = ['#ffcf4d', '#ff7a2e', '#ff3b52', '#ff2f92', '#b05bff', '#5a7bff'];

/** The hell emblem as one svg picture for drawn images (certificate, link preview). `flame`: a game's own colour under the crown of fire. `night`: with a wide night sky round it (the emblem is the middle 4/9). */
export function eclipseSrc(flame = '#ff7a3a', night = false) {
  const out = flames(200, 200, 96, 18, [86, 48, 68, 40], 0.2, 0.62), core = flames(200, 200, 96, 22, [40, 24, 32], -0.16, 0.6).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${night ? '-250 -250 900 900' : '0 0 400 400'}" width="${night ? 1400 : 800}" height="${night ? 1400 : 800}"><defs>
<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="200" cy="200" r="200"><stop offset=".46" stop-color="${flame}" stop-opacity=".85"/><stop offset=".7" stop-color="${flame}" stop-opacity=".25"/><stop offset="1" stop-color="${flame}" stop-opacity="0"/></radialGradient>
<radialGradient id="s" gradientUnits="userSpaceOnUse" cx="34" cy="26" r="86"><stop offset="0" stop-color="#7c7096"/><stop offset=".3" stop-color="#2a2040"/><stop offset=".72" stop-color="#0b0714"/><stop offset="1" stop-color="#020104"/></radialGradient>
<linearGradient id="r" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffb52e"/><stop offset=".8" stop-color="#ff3f7a"/><stop offset="1" stop-color="#a05bff"/></linearGradient>
<linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#ffdb6b"/><stop offset="1" stop-color="#ff4a2e"/></linearGradient></defs>
${night ? '<radialGradient id="n" gradientUnits="userSpaceOnUse" cx="200" cy="200" r="430"><stop offset="0" stop-color="#7a2a90"/><stop offset=".45" stop-color="#3a1458"/><stop offset=".75" stop-color="#170b2c"/><stop offset="1" stop-color="#0b0716"/></radialGradient><rect x="-250" y="-250" width="900" height="900" fill="url(#n)"/>' : ''}<circle cx="200" cy="200" r="200" fill="url(#g)"/>${out.map((d, i) => `<path d="${d}" fill="${HUES[Math.floor(i / 3)]}"/>`).join('')}<path d="${core}" fill="#fff0bd"/>
<g transform="translate(100 100) scale(2)"><circle cx="50" cy="50" r="49" fill="url(#s)"/><circle cx="50" cy="50" r="48" fill="none" stroke="url(#r)" stroke-width="2.2"/><ellipse cx="32" cy="20" rx="14" ry="5.4" fill="#fff" opacity=".6" transform="rotate(-32 32 20)"/><path d="M22 41Q37 41 47 54.5Q36.5 63 26.5 58Q20.5 53 22 41ZM78 41Q63 41 53 54.5Q63.5 63 73.5 58Q79.5 53 78 41Z" fill="url(#e)"/><path d="M25.6 44.6Q34 45.6 39.6 51M74.4 44.6Q66 45.6 60.4 51" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></g></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg.replace(/\n/g, ''))}`;
}
