// 산타의 빙판 배달: the characters and the things on the ice, drawn as SVG (one style: round shapes, soft gradients, a
// light from the top left, a warm rim, a dark navy outline at low opacity). The board draws them as bitmaps
// (IceStage), the lobby, tutorial and title draw the same strings inline. All of it is the Christmas look; a later
// theme can swap this file without touching the engine or the stage.
//
// Every sprite is drawn in a 100×100 box. Characters stand with their feet near y = 92 and their middle at x = 50.

export type Face = 'front' | 'back' | 'side';
export type Arms = 'down' | 'out' | 'up' | 'push';
export type Eyes = 'open' | 'closed' | 'squeeze' | 'happy' | 'wide';
export type SantaPose = { face: Face; arms: Arms; eyes: Eyes; suit?: boolean };

const INK = '#1b2440';
const svg = (body: string, defs = '', vb = '0 0 100 100') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`;

// ── shared gradients (ids carry a prefix so several sprites can sit in one page) ──
const grads = (p: string) => `
<radialGradient id="${p}coat" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#ff6a5a"/><stop offset=".55" stop-color="#e0303a"/><stop offset="1" stop-color="#a3182a"/></radialGradient>
<radialGradient id="${p}suit" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6ecf7"/><stop offset="1" stop-color="#b5c1d8"/></radialGradient>
<radialGradient id="${p}skin" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffe6d6"/><stop offset=".7" stop-color="#ffc9ad"/><stop offset="1" stop-color="#f0a98d"/></radialGradient>
<radialGradient id="${p}fur" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f5fb"/><stop offset="1" stop-color="#c9d5e8"/></radialGradient>
<radialGradient id="${p}beard" cx="45%" cy="25%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#eef3fa"/><stop offset="1" stop-color="#bccbe1"/></radialGradient>
<linearGradient id="${p}hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5d52"/><stop offset="1" stop-color="#b5192b"/></linearGradient>
<radialGradient id="${p}mitt" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#4fbf86"/><stop offset="1" stop-color="#1f7a51"/></radialGradient>
<radialGradient id="${p}boot" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#5a4a52"/><stop offset="1" stop-color="#231a22"/></radialGradient>
<radialGradient id="${p}glass" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".45" stop-color="#bfe6ff" stop-opacity=".16"/><stop offset="1" stop-color="#7fb8ff" stop-opacity=".34"/></radialGradient>
<linearGradient id="${p}gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a6"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#c98413"/></linearGradient>`;

const OUT = `stroke="${INK}" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const OUT_T = `stroke="${INK}" stroke-opacity=".45" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;

function eyesFront(e: Eyes, cx1: number, cx2: number, y: number) {
  const eye = (cx: number) => {
    switch (e) {
      case 'closed': return `<path d="M${cx - 3.4} ${y + .4} q3.4 2.6 6.8 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>`;
      case 'happy': return `<path d="M${cx - 3.6} ${y + 1.4} q3.6 -4.4 7.2 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
      case 'squeeze': return `<path d="M${cx - 3.4} ${y - 2.2} l5.6 2.2 l-5.6 2.2" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="${cx > 50 ? `translate(${2 * cx} 0) scale(-1 1)` : ''}"/>`;
      case 'wide': return `<ellipse cx="${cx}" cy="${y}" rx="3.3" ry="4" fill="${INK}"/><circle cx="${cx + 1.2}" cy="${y - 1.5}" r="1.4" fill="#fff"/><circle cx="${cx - 1}" cy="${y + 1.3}" r=".6" fill="#fff"/>`;
      default: return `<ellipse cx="${cx}" cy="${y}" rx="2.7" ry="3.4" fill="${INK}"/><circle cx="${cx + 1}" cy="${y - 1.3}" r="1.15" fill="#fff"/><circle cx="${cx - .9}" cy="${y + 1.1}" r=".5" fill="#fff"/>`;
    }
  };
  return eye(cx1) + eye(cx2);
}

/** Santa (or 우주산타 in his suit), facing the viewer, away, or to the right (the stage mirrors him for left). */
export function santaSvg(pose: SantaPose, p = 's'): string {
  const { face, arms, eyes, suit } = pose;
  const coat = suit ? `url(#${p}suit)` : `url(#${p}coat)`;
  const trim = suit ? '#e23a43' : `url(#${p}fur)`;
  let body = '';
  // ground contact shade under the boots (soft, inside the sprite so it moves with squash)
  if (face === 'side') {
    const armF = arms === 'up' ? `<path d="M56 56 q8 -10 6 -22" ${OUT} stroke-width="9" stroke="${INK}" stroke-opacity=".5" fill="none"/><path d="M56 56 q8 -10 6 -22" stroke="${suit ? '#dfe6f2' : '#d42f38'}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="62" cy="32" r="5" fill="url(#${p}mitt)" ${OUT_T}/>`
      : arms === 'push' || arms === 'out' ? `<path d="M54 58 q10 0 18 -5" stroke="${INK}" stroke-opacity=".5" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M54 58 q10 0 18 -5" stroke="${suit ? '#dfe6f2' : '#d42f38'}" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="68" y="49.5" width="7" height="3.4" rx="1.6" fill="${suit ? '#e23a43' : '#fff'}"/><circle cx="76" cy="52" r="4.8" fill="url(#${p}mitt)" ${OUT_T}/>`
      : `<path d="M52 58 q4 10 2 16" stroke="${INK}" stroke-opacity=".5" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M52 58 q4 10 2 16" stroke="${suit ? '#dfe6f2' : '#d42f38'}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="54" cy="76" r="4.6" fill="url(#${p}mitt)" ${OUT_T}/>`;
    body = `
<path d="M38 88 q-1 5 5 5 h6 q3 0 2 -5z" fill="url(#${p}boot)" ${OUT_T}/><path d="M50 88 q-1 5 6 5 h7 q3 0 1 -5z" fill="url(#${p}boot)" ${OUT_T}/>
${suit ? `<rect x="26" y="52" width="12" height="24" rx="5" fill="#c7d0e0" ${OUT_T}/><rect x="28" y="56" width="8" height="4" rx="2" fill="#ffd34d"/>` : `<path d="M30 54 q-10 6 -8 20 q4 8 12 4 q2 -14 -4 -24z" fill="#a8763f" ${OUT_T}/><path d="M24 60 q4 -2 7 1" stroke="#7a5228" stroke-width="1.4" fill="none"/>`}
<path d="M33 86 q-4 -20 4 -32 q8 -9 18 -6 q12 4 12 20 q0 12 -4 18 z" fill="${coat}" ${OUT}/>
<path d="M32 84 q16 7 34 0 q2 5 -2 7 q-15 5 -30 0 q-4 -2 -2 -7z" fill="${trim}" ${OUT_T}/>
<path d="M35 70 q14 4 31 -1 l.4 5 q-16 5 -31.6 1z" fill="#2b2330"/><rect x="53" y="69" width="6" height="6" rx="1.2" fill="none" stroke="url(#${p}gold)" stroke-width="1.8"/>
${armF}
<circle cx="52" cy="36" r="17" fill="url(#${p}skin)" ${OUT}/>
<path d="M50 38 q-2 14 8 20 q10 4 15 -4 q4 -8 0 -16 q-10 4 -23 0z" fill="url(#${p}beard)" ${OUT_T}/>
<path d="M58 41 q5 -3 10 0 q-2 4 -6 3 q-3 2 -4 -3z" fill="#fff" ${OUT_T}/>
<ellipse cx="68" cy="38" rx="3.6" ry="3.2" fill="#f49a86" ${OUT_T}/>
<circle cx="56" cy="40" r="3" fill="#ff8f8f" opacity=".45"/>
${eyes === 'closed' || eyes === 'happy' ? `<path d="M59 31 q2.6 ${eyes === 'happy' ? -3 : 2} 5.2 0" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>` : eyes === 'squeeze' ? `<path d="M59 29 l4.5 2 l-4.5 2" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` : `<ellipse cx="62" cy="31.5" rx="2.4" ry="3.1" fill="${INK}"/><circle cx="63" cy="30.3" r="1" fill="#fff"/>`}
${suit ? '' : `<path d="M36 28 q2 -16 18 -16 q12 0 16 10 q-12 -2 -20 4 q-6 6 -14 2z" fill="url(#${p}hat)" ${OUT}/><path d="M38 26 q-14 -2 -18 10" stroke="#c22232" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="19" cy="38" r="5.2" fill="url(#${p}fur)" ${OUT_T}/><path d="M35 30 q16 -8 36 -5 q2 4 -1 6 q-17 -2 -34 5 q-3 -2 -1 -6z" fill="url(#${p}fur)" ${OUT_T}/>`}
${suit ? `<circle cx="52" cy="35" r="23" fill="url(#${p}glass)" stroke="#dff4ff" stroke-width="1.6"/><path d="M38 24 q6 -8 16 -9" stroke="#fff" stroke-opacity=".85" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M32 52 q20 10 40 0" stroke="#c7d0e0" stroke-width="5" fill="none" stroke-linecap="round"/>` : ''}`;
    return svg(body, grads(p));
  }
  if (face === 'back') {
    const armL = arms === 'up' ? 'M33 58 q-9 -10 -8 -24' : arms === 'out' || arms === 'push' ? 'M33 60 q-12 -2 -18 -8' : 'M33 60 q-6 8 -6 15';
    const armR = arms === 'up' ? 'M67 58 q9 -10 8 -24' : arms === 'out' || arms === 'push' ? 'M67 60 q12 -2 18 -8' : 'M67 60 q6 8 6 15';
    const endL = arms === 'up' ? [25, 33] : arms === 'out' || arms === 'push' ? [15, 52] : [27, 76];
    const endR = arms === 'up' ? [75, 33] : arms === 'out' || arms === 'push' ? [85, 52] : [73, 76];
    const sleeve = suit ? '#dfe6f2' : '#d42f38';
    body = `
<ellipse cx="42" cy="91" rx="7" ry="4" fill="url(#${p}boot)" ${OUT_T}/><ellipse cx="58" cy="91" rx="7" ry="4" fill="url(#${p}boot)" ${OUT_T}/>
<path d="${armL}" stroke="${INK}" stroke-opacity=".5" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${armL}" stroke="${sleeve}" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="${armR}" stroke="${INK}" stroke-opacity=".5" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${armR}" stroke="${sleeve}" stroke-width="8" fill="none" stroke-linecap="round"/>
<circle cx="${endL[0]}" cy="${endL[1]}" r="5.2" fill="url(#${p}mitt)" ${OUT_T}/><circle cx="${endR[0]}" cy="${endR[1]}" r="5.2" fill="url(#${p}mitt)" ${OUT_T}/>
<path d="M24 86 q-2 -24 10 -34 q16 -10 32 0 q12 10 10 34 q-26 9 -52 0z" fill="${coat}" ${OUT}/>
<path d="M23 84 q27 9 54 0 q2 5 -2 8 q-25 7 -50 0 q-4 -3 -2 -8z" fill="${trim}" ${OUT_T}/>
${suit ? `<rect x="35" y="50" width="30" height="28" rx="8" fill="#c7d0e0" ${OUT_T}/><rect x="40" y="55" width="20" height="5" rx="2.5" fill="#7fd8ff"/><circle cx="44" cy="70" r="3" fill="#ffd34d"/><circle cx="56" cy="70" r="3" fill="#ff6a6a"/>`
      : `<path d="M44 52 q-2 -8 6 -10 q8 -2 12 4 q10 12 6 24 q-4 8 -14 7 q-10 -1 -12 -10 q-1 -8 2 -15z" fill="#b07b42" ${OUT}/><path d="M47 46 q6 -4 12 0" stroke="#7a5228" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M52 58 q3 8 8 10" stroke="#d9a46a" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/><path d="M36 56 q8 -6 12 -10" stroke="#7a5228" stroke-width="2.6" fill="none" stroke-linecap="round"/>`}
<path d="M33 44 q-4 8 2 12 M67 44 q4 8 -2 12" stroke="#eef3fa" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="50" cy="32" r="18" fill="url(#${p}beard)" ${OUT}/>
<path d="M36 40 q4 6 6 2 q3 6 8 2 q5 4 8 -2 q2 4 6 -2" stroke="#c9d5e8" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<ellipse cx="31.5" cy="34" rx="3" ry="4" fill="url(#${p}skin)" ${OUT_T}/><ellipse cx="68.5" cy="34" rx="3" ry="4" fill="url(#${p}skin)" ${OUT_T}/>
${suit ? `<circle cx="50" cy="32" r="23" fill="url(#${p}glass)" stroke="#dff4ff" stroke-width="1.6"/><path d="M60 15 q8 4 10 12" stroke="#fff" stroke-opacity=".8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<path d="M31 28 q2 -20 20 -20 q16 2 18 18 q-18 -6 -38 2z" fill="url(#${p}hat)" ${OUT}/><path d="M60 10 q14 -6 20 6" stroke="#c22232" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="81" cy="18" r="5.4" fill="url(#${p}fur)" ${OUT_T}/><path d="M30 27 q20 -7 40 0 q2 5 -1 7 q-19 -6 -38 0 q-3 -2 -1 -7z" fill="url(#${p}fur)" ${OUT_T}/>`}`;
    return svg(body, grads(p));
  }
  // front
  const sleeve = suit ? '#dfe6f2' : '#d42f38';
  const armL = arms === 'up' ? 'M32 58 q-10 -10 -10 -26' : arms === 'out' ? 'M32 60 q-12 -2 -19 -9' : arms === 'push' ? 'M32 60 q-6 -2 -10 -8' : 'M32 60 q-6 8 -5 16';
  const armR = arms === 'up' ? 'M68 58 q10 -10 10 -26' : arms === 'out' ? 'M68 60 q12 -2 19 -9' : arms === 'push' ? 'M68 60 q6 -2 10 -8' : 'M68 60 q6 8 5 16';
  const endL = arms === 'up' ? [22, 31] : arms === 'out' ? [13, 51] : arms === 'push' ? [22, 52] : [27, 77];
  const endR = arms === 'up' ? [78, 31] : arms === 'out' ? [87, 51] : arms === 'push' ? [78, 52] : [73, 77];
  body = `
<ellipse cx="41" cy="91" rx="7.4" ry="4.4" fill="url(#${p}boot)" ${OUT_T}/><ellipse cx="59" cy="91" rx="7.4" ry="4.4" fill="url(#${p}boot)" ${OUT_T}/>
<path d="${armL}" stroke="${INK}" stroke-opacity=".5" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${armL}" stroke="${sleeve}" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="${armR}" stroke="${INK}" stroke-opacity=".5" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${armR}" stroke="${sleeve}" stroke-width="8" fill="none" stroke-linecap="round"/>
<circle cx="${endL[0]}" cy="${endL[1]}" r="5.4" fill="url(#${p}mitt)" ${OUT_T}/><circle cx="${endR[0]}" cy="${endR[1]}" r="5.4" fill="url(#${p}mitt)" ${OUT_T}/>
<path d="M24 86 q-2 -24 10 -34 q16 -10 32 0 q12 10 10 34 q-26 9 -52 0z" fill="${coat}" ${OUT}/>
<path d="M47 52 h6 v32 h-6z" fill="${trim}" opacity="${suit ? .9 : 1}"/>
<path d="M23 84 q27 9 54 0 q2 5 -2 8 q-25 7 -50 0 q-4 -3 -2 -8z" fill="${trim}" ${OUT_T}/>
<path d="M27 70 q23 6 46 0 l.6 6 q-23.6 6 -47.2 0z" fill="#2b2330"/><rect x="45" y="69" width="10" height="8.6" rx="1.8" fill="none" stroke="url(#${p}gold)" stroke-width="2.2"/>
${suit ? `<circle cx="42" cy="62" r="2.6" fill="#7fd8ff"/><circle cx="58" cy="62" r="2.6" fill="#ffd34d"/>` : ''}
<circle cx="50" cy="33" r="18.5" fill="url(#${p}skin)" ${OUT}/>
<ellipse cx="39.5" cy="38.5" rx="4" ry="2.8" fill="#ff8a8a" opacity=".45"/><ellipse cx="60.5" cy="38.5" rx="4" ry="2.8" fill="#ff8a8a" opacity=".45"/>
${eyesFront(eyes, 43.5, 56.5, 32)}
<path d="M33 38 q-2 16 8 22 q9 6 18 0 q10 -6 8 -22 q-4 6 -17 6 q-13 0 -17 -6z" fill="url(#${p}beard)" ${OUT_T}/>
<path d="M50 41 q-4 -4 -10 -2 q-3 4 2 6 q5 1 8 -2 q3 3 8 2 q5 -2 2 -6 q-6 -2 -10 2z" fill="#fff" ${OUT_T}/>
<ellipse cx="50" cy="38.6" rx="3.6" ry="3.2" fill="#f49a86" ${OUT_T}/><circle cx="49" cy="37.6" r="1" fill="#fff" opacity=".8"/>
${eyes === 'happy' || eyes === 'wide' ? `<path d="M46 48 q4 4 8 0" fill="#7a2a33" ${OUT_T}/>` : ''}
${suit ? `<path d="M33 26 q2 -16 17 -16 q15 0 17 16 q-17 -5 -34 0z" fill="url(#${p}hat)" ${OUT_T}/><path d="M32 26 q18 -6 36 0 q1 4 -1 5 q-17 -5 -34 0 q-2 -1 -1 -5z" fill="url(#${p}fur)" ${OUT_T}/><circle cx="50" cy="9.5" r="3.6" fill="url(#${p}fur)" ${OUT_T}/><circle cx="50" cy="33" r="24" fill="url(#${p}glass)" stroke="#dff4ff" stroke-width="1.6"/><path d="M35 22 q6 -9 17 -10" stroke="#fff" stroke-opacity=".9" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="66" cy="44" r="1.6" fill="#fff" opacity=".7"/><path d="M28 52 q22 10 44 0" stroke="#c7d0e0" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<path d="M31 27 q2 -21 20 -21 q16 1 19 17 q-19 -7 -39 4z" fill="url(#${p}hat)" ${OUT}/><path d="M62 9 q15 -5 20 9" stroke="#c22232" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M64 9 q10 -3 14 4" stroke="#ff7b70" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="83" cy="20" r="5.6" fill="url(#${p}fur)" ${OUT_T}/><path d="M29 26 q21 -8 42 0 q2 5 -1 8 q-20 -7 -40 0 q-3 -3 -1 -8z" fill="url(#${p}fur)" ${OUT_T}/>`}`;
  return svg(body, grads(p));
}

// ── 루돌프 ──
export type RudolphPose = 'idle' | 'blink' | 'hop' | 'cheer' | 'look';
const rgrads = (p: string) => `
<radialGradient id="${p}rb" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#c98a55"/><stop offset=".6" stop-color="#9a5f34"/><stop offset="1" stop-color="#6a3c1f"/></radialGradient>
<radialGradient id="${p}rbelly" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#fff3df"/><stop offset="1" stop-color="#e8c79e"/></radialGradient>
<radialGradient id="${p}ant" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#f3dcb5"/><stop offset="1" stop-color="#b98f5a"/></radialGradient>
<radialGradient id="${p}nose" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffb3a8"/><stop offset=".35" stop-color="#ff3b3b"/><stop offset="1" stop-color="#b3001b"/></radialGradient>
<radialGradient id="${p}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff4d4d" stop-opacity=".75"/><stop offset=".5" stop-color="#ff4d4d" stop-opacity=".22"/><stop offset="1" stop-color="#ff4d4d" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}scarf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2fae74"/><stop offset="1" stop-color="#17744a"/></linearGradient>
<linearGradient id="${p}bell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a6"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#c98413"/></linearGradient>`;

const antlers = (p: string) => `
<path d="M38 22 q-6 -10 -2 -18 M37 14 q-7 -2 -10 -8 M37 18 q-8 2 -13 -2" stroke="${INK}" stroke-opacity=".5" stroke-width="5.4" fill="none" stroke-linecap="round"/>
<path d="M38 22 q-6 -10 -2 -18 M37 14 q-7 -2 -10 -8 M37 18 q-8 2 -13 -2" stroke="url(#${p}ant)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
<path d="M62 22 q6 -10 2 -18 M63 14 q7 -2 10 -8 M63 18 q8 2 13 -2" stroke="${INK}" stroke-opacity=".5" stroke-width="5.4" fill="none" stroke-linecap="round"/>
<path d="M62 22 q6 -10 2 -18 M63 14 q7 -2 10 -8 M63 18 q8 2 13 -2" stroke="url(#${p}ant)" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;

/** 루돌프, sitting and facing the viewer (the board's side and the lobby). */
export function rudolphSvg(pose: RudolphPose, p = 'r'): string {
  const lift = pose === 'hop' ? -6 : 0;
  const eyes = pose === 'blink' ? 'closed' : pose === 'cheer' ? 'happy' : 'open';
  const legs = pose === 'hop'
    ? `<path d="M38 86 q-2 6 4 6 M62 86 q2 6 -4 6" stroke="#6a3c1f" stroke-width="6" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="38" cy="91" rx="6.5" ry="4" fill="#4b2a16" ${OUT_T}/><ellipse cx="62" cy="91" rx="6.5" ry="4" fill="#4b2a16" ${OUT_T}/>`;
  const front = pose === 'cheer'
    ? `<path d="M34 66 q-8 -8 -8 -18" stroke="#6a3c1f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M66 66 q8 -8 8 -18" stroke="#6a3c1f" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="26" cy="46" rx="4" ry="3.2" fill="#3a2010"/><ellipse cx="74" cy="46" rx="4" ry="3.2" fill="#3a2010"/>`
    : `<path d="M40 72 v14 M60 72 v14" stroke="#7a4524" stroke-width="7" stroke-linecap="round"/><ellipse cx="40" cy="87" rx="4.4" ry="3" fill="#3a2010"/><ellipse cx="60" cy="87" rx="4.4" ry="3" fill="#3a2010"/>`;
  const look = pose === 'look' ? 2.2 : 0;
  const body = `<g transform="translate(0 ${lift})">
${legs}
<ellipse cx="50" cy="72" rx="20" ry="18" fill="url(#${p}rb)" ${OUT}/>
<ellipse cx="50" cy="75" rx="11" ry="12" fill="url(#${p}rbelly)"/>
${front}
${antlers(p)}
<path d="M27 30 q-12 -4 -14 4 q6 6 16 2z" fill="url(#${p}rb)" ${OUT_T}/><path d="M73 30 q12 -4 14 4 q-6 6 -16 2z" fill="url(#${p}rb)" ${OUT_T}/>
<path d="M23 32 q-5 0 -7 2.4 q5 2.4 9 .6z" fill="#f3b9a0"/><path d="M77 32 q5 0 7 2.4 q-5 2.4 -9 .6z" fill="#f3b9a0"/>
<ellipse cx="50" cy="38" rx="20" ry="18.5" fill="url(#${p}rb)" ${OUT}/>
<ellipse cx="50" cy="47" rx="13" ry="9.5" fill="url(#${p}rbelly)"/>
<path d="M32 56 q18 8 36 0 q2 5 -2 7 q-16 6 -32 0 q-4 -2 -2 -7z" fill="url(#${p}scarf)" ${OUT_T}/>
<path d="M60 60 q4 8 0 14 l6 -1 q2 -7 -2 -13z" fill="#17744a" ${OUT_T}/>
<circle cx="50" cy="64" r="3.6" fill="url(#${p}bell)" ${OUT_T}/><path d="M48.6 65.5 h2.8" stroke="${INK}" stroke-width=".9" stroke-opacity=".6"/>
${eyesFront(eyes as Eyes, 42.5 + look, 57.5 + look, 35)}
<ellipse cx="40" cy="42" rx="3.4" ry="2.2" fill="#ff8a8a" opacity=".4"/><ellipse cx="60" cy="42" rx="3.4" ry="2.2" fill="#ff8a8a" opacity=".4"/>
<circle cx="50" cy="45" r="13" fill="url(#${p}glow)"/>
<circle cx="50" cy="44.5" r="5.6" fill="url(#${p}nose)" ${OUT_T}/><circle cx="48.2" cy="42.6" r="1.7" fill="#fff" opacity=".85"/>
${pose === 'cheer' ? `<path d="M45 51 q5 5 10 0" fill="#7a2a33" ${OUT_T}/>` : `<path d="M46.5 51.5 q3.5 2.4 7 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`}
</g>`;
  return svg(body, rgrads(p));
}

/** 루돌프 flying to the right, pulling (우주산타). Box 0 0 120 100. */
export function rudolphFlySvg(p = 'rf', frame = 0): string {
  const kick = frame % 2 ? 6 : 0;
  const body = `
<path d="M26 58 q-8 ${4 + kick} -16 ${2 + kick} M32 62 q-6 ${8 - kick} -14 ${10 - kick}" stroke="#6a3c1f" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M70 62 q6 ${6 + kick} 14 ${4 + kick} M64 64 q4 ${8 - kick} 12 ${10 - kick}" stroke="#7a4524" stroke-width="6" fill="none" stroke-linecap="round"/>
<ellipse cx="48" cy="56" rx="27" ry="14" fill="url(#${p}rb)" ${OUT}/>
<ellipse cx="50" cy="62" rx="16" ry="6" fill="url(#${p}rbelly)"/>
<path d="M20 50 q-8 -6 -6 -12 q6 4 10 6z" fill="#fff3df" ${OUT_T}/>
<path d="M66 50 q14 -8 22 -16" stroke="url(#${p}rb)" stroke-width="12" stroke-linecap="round"/>
<path d="M70 42 q10 -8 14 -4" stroke="url(#${p}scarf)" stroke-width="6" stroke-linecap="round"/>
<path d="M66 44 q-14 2 -24 10" stroke="url(#${p}scarf)" stroke-width="4.5" stroke-linecap="round" fill="none"/>
<path d="M86 18 q-4 -10 0 -16 M86 12 q-7 -2 -9 -8 M95 20 q4 -9 12 -10 M101 15 q2 -6 8 -6" stroke="${INK}" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M86 18 q-4 -10 0 -16 M86 12 q-7 -2 -9 -8 M95 20 q4 -9 12 -10 M101 15 q2 -6 8 -6" stroke="url(#${p}ant)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<path d="M80 26 q-10 -6 -12 2 q6 4 12 2z" fill="url(#${p}rb)" ${OUT_T}/>
<ellipse cx="92" cy="30" rx="13" ry="11.5" fill="url(#${p}rb)" ${OUT}/>
<ellipse cx="101" cy="35" rx="8.5" ry="6.4" fill="url(#${p}rbelly)"/>
<ellipse cx="94" cy="26" rx="2.3" ry="2.9" fill="${INK}"/><circle cx="95" cy="25" r=".95" fill="#fff"/>
<circle cx="108" cy="33" r="12" fill="url(#${p}glow)"/>
<circle cx="108" cy="33" r="5" fill="url(#${p}nose)" ${OUT_T}/><circle cx="106.6" cy="31.5" r="1.5" fill="#fff" opacity=".85"/>
<circle cx="58" cy="47" r="3" fill="url(#${p}bell)" ${OUT_T}/>`;
  return svg(body, rgrads(p), '0 0 120 100');
}

/** The sleigh with 우주산타 in it, seen from the side, going right. Box 0 0 120 100. */
export function sleighSvg(p = 'sl', eyes: Eyes = 'open'): string {
  const g = grads(p);
  const body = `
<path d="M14 82 q-6 0 -6 -6 M14 82 h80 q14 0 18 -12" stroke="url(#${p}gold)" stroke-width="4.4" fill="none" stroke-linecap="round"/>
<path d="M30 82 v-8 M78 82 v-8" stroke="url(#${p}gold)" stroke-width="3.4" stroke-linecap="round"/>
<path d="M18 74 q-6 -24 8 -32 h12 q4 14 16 14 h28 q14 0 20 -12 q8 6 4 18 q-4 12 -20 12 z" fill="#d42f38" ${OUT}/>
<path d="M22 70 q38 6 80 -4" stroke="url(#${p}gold)" stroke-width="2.4" fill="none"/>
<path d="M26 46 q4 10 12 12" stroke="#ff8b7f" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M70 52 q0 -12 10 -14 q10 0 10 12z" fill="#9a6a3a" ${OUT_T}/><rect x="72" y="44" width="10" height="9" rx="1.6" fill="#2fae74" ${OUT_T}/><path d="M77 44 v9" stroke="#ffd34d" stroke-width="2"/>
<g transform="translate(24 2) scale(.62)">${santaInner('side', 'push', eyes, true, p)}</g>`;
  return svg(body, g, '0 0 120 100');
}
function santaInner(face: Face, arms: Arms, eyes: Eyes, suit: boolean, p: string) {
  const s = santaSvg({ face, arms, eyes, suit }, p);
  return s.replace(/^<svg[^>]*><defs>[\s\S]*?<\/defs>/, '').replace(/<\/svg>$/, '');
}

// ── things on the ice ──
const tgrads = (p: string) => `
<linearGradient id="${p}tr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fae6f"/><stop offset=".6" stop-color="#1f7a4c"/><stop offset="1" stop-color="#145a3a"/></linearGradient>
<linearGradient id="${p}trd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f9460"/><stop offset="1" stop-color="#0f4a30"/></linearGradient>
<linearGradient id="${p}sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d4e3f5"/></linearGradient>
<linearGradient id="${p}trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6a42"/><stop offset="1" stop-color="#5f3c22"/></linearGradient>`;

/** A snowy fir. `n` picks a small variation (baubles, lean). */
export function treeSvg(n = 0, p = 't'): string {
  const b = [['#ff4d5a', '#ffd34d'], ['#ffd34d', '#7fd8ff'], ['#ff4d5a', '#7fd8ff']][n % 3];
  const body = `
<rect x="45" y="78" width="10" height="13" rx="2.5" fill="url(#${p}trunk)" ${OUT_T}/>
<path d="M50 40 L80 80 q-30 8 -60 0z" fill="url(#${p}trd)" ${OUT}/>
<path d="M20 80 q30 8 60 0 q-4 -6 -10 -4 q-6 -6 -12 -1 q-8 -5 -14 0 q-6 -5 -12 1 q-7 -2 -12 4z" fill="url(#${p}sn)" ${OUT_T}/>
<path d="M50 24 L74 60 q-24 7 -48 0z" fill="url(#${p}tr)" ${OUT}/>
<path d="M26 60 q24 7 48 0 q-3 -5 -9 -3 q-5 -5 -10 -1 q-5 -4 -10 0 q-5 -4 -10 1 q-6 -2 -9 3z" fill="url(#${p}sn)" ${OUT_T}/>
<path d="M50 8 L68 40 q-18 6 -36 0z" fill="url(#${p}tr)" ${OUT}/>
<path d="M50 8 L58 22 q-8 4 -16 0z" fill="url(#${p}sn)"/>
<path d="M32 40 q18 6 36 0 q-3 -4 -8 -2 q-4 -4 -9 -1 q-5 -3 -10 1 q-5 -2 -9 2z" fill="url(#${p}sn)" ${OUT_T}/>
<circle cx="40" cy="70" r="3" fill="${b[0]}" ${OUT_T}/><circle cx="60" cy="52" r="2.6" fill="${b[1]}" ${OUT_T}/><circle cx="${n % 2 ? 44 : 57}" cy="${n % 2 ? 33 : 72}" r="2.4" fill="${b[n % 2]}" ${OUT_T}/>
<path d="M38 34 l6 -6" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`;
  return svg(body, tgrads(p));
}

/** A cottage waiting for its present (dark) or delivered (lit). */
export function houseSvg(lit: boolean, n = 0, p = 'h'): string {
  const wall = lit ? ['#ff8a5c', '#d24f37'] : ['#8b7d93', '#5c5068'];
  const roofHue = ['#7a3b2e', '#46506e', '#5a3f6b'][n % 3];
  const win = lit ? '#ffe27a' : '#2b3150';
  const winEdge = lit ? '#fff5c4' : '#3e4668';
  const body = `
<defs><linearGradient id="${p}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${wall[0]}"/><stop offset="1" stop-color="${wall[1]}"/></linearGradient>
<radialGradient id="${p}wg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb43d" stop-opacity="0"/></radialGradient></defs>
${lit ? `<ellipse cx="50" cy="70" rx="46" ry="30" fill="url(#${p}wg)" opacity=".55"/>` : ''}
<rect x="63" y="14" width="11" height="24" rx="1.6" fill="${lit ? '#b0503c' : '#5d5467'}" ${OUT_T}/>
<rect x="61" y="11" width="15" height="6" rx="2" fill="url(#${p}sn)" ${OUT_T}/>
<path d="M18 50 h64 v34 q0 6 -6 6 h-52 q-6 0 -6 -6z" fill="url(#${p}w)" ${OUT}/>
<path d="M18 62 h64 M18 74 h64" stroke="#000" stroke-opacity=".08" stroke-width="1.4"/>
<path d="M10 54 L50 22 L90 54 q-2 5 -7 3 L50 32 L17 57 q-5 2 -7 -3z" fill="${roofHue}" ${OUT}/>
<path d="M8 52 L50 18 L92 52 q-1 6 -6 4 q-4 6 -10 1 q-6 4 -11 -1 q-6 4 -11 0 q-6 4 -11 0 q-6 4 -11 0 q-6 4 -11 1 q-6 3 -9 -5z" fill="url(#${p}sn)" ${OUT_T}/>
<rect x="25" y="60" width="17" height="14" rx="2.4" fill="${win}" stroke="${winEdge}" stroke-width="2"/>
<path d="M33.5 60 v14 M25 67 h17" stroke="${lit ? '#c98a2a' : '#1c2138'}" stroke-width="1.6"/>
<path d="M55 90 v-20 q0 -6 7 -6 q7 0 7 6 v20z" fill="${lit ? '#7a3524' : '#3a3346'}" ${OUT_T}/>
<circle cx="66" cy="78" r="1.2" fill="#ffd34d"/>
${lit ? `<circle cx="62" cy="58" r="5" fill="none" stroke="#2fae74" stroke-width="3"/><circle cx="62" cy="54" r="1.4" fill="#ff4d5a"/><rect x="25" y="60" width="17" height="14" rx="2.4" fill="#fff6c8" opacity=".35"/>` : ''}
<path d="M20 90 h60" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
  return svg(body, tgrads(p));
}

/** A present (hops down the chimney). */
export function presentSvg(n = 0, p = 'pr'): string {
  const box = [['#ff5d6a', '#c11f35'], ['#4fc3f7', '#1976d2'], ['#66d19e', '#1f8a55']][n % 3];
  const body = `
<defs><linearGradient id="${p}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${box[0]}"/><stop offset="1" stop-color="${box[1]}"/></linearGradient></defs>
<rect x="20" y="40" width="60" height="50" rx="6" fill="url(#${p}b)" ${OUT}/>
<rect x="15" y="30" width="70" height="16" rx="5" fill="url(#${p}b)" ${OUT}/>
<rect x="45" y="30" width="10" height="60" fill="url(#${p}gold)"/>
<path d="M50 30 q-18 -22 -26 -10 q2 10 26 10 q24 0 26 -10 q-8 -12 -26 10z" fill="url(#${p}gold)" ${OUT_T}/>
<path d="M24 46 h52" stroke="#000" stroke-opacity=".15" stroke-width="2"/>`;
  return svg(body, grads(p));
}

// ── 우주산타: asteroid, small planet (house), star bridge (thin ice) are drawn on the canvas; the planet house here ──
export function planetSvg(lit: boolean, n = 0, p = 'pl'): string {
  const hue = [['#7fd8ff', '#3a6bd6', '#1b2a6b'], ['#ffb27a', '#d6623a', '#5c1f2b'], ['#b89bff', '#6a4fd6', '#2a1b6b']][n % 3];
  const dim = lit ? 1 : 0.55;
  const body = `
<defs>
<radialGradient id="${p}g" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${hue[0]}"/><stop offset=".55" stop-color="${hue[1]}"/><stop offset="1" stop-color="${hue[2]}"/></radialGradient>
<radialGradient id="${p}h" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="${hue[0]}" stop-opacity=".0"/><stop offset=".8" stop-color="${hue[0]}" stop-opacity="${lit ? .55 : .15}"/><stop offset="1" stop-color="${hue[0]}" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset="1" stop-color="#bfe6ff" stop-opacity=".15"/></linearGradient>
</defs>
<circle cx="50" cy="54" r="46" fill="url(#${p}h)"/>
<path d="M8 62 q42 -22 84 -4" stroke="${hue[0]}" stroke-opacity="${.35 * dim + .1}" stroke-width="5" fill="none" stroke-linecap="round"/>
<g opacity="${dim}">
<circle cx="50" cy="56" r="28" fill="url(#${p}g)" ${OUT}/>
<path d="M28 50 q10 -6 22 -2 q8 3 18 -1 M30 64 q12 6 26 2 q8 -2 12 2" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="40" cy="46" r="4" fill="#000" opacity=".12"/><circle cx="60" cy="68" r="3" fill="#000" opacity=".12"/>
</g>
<path d="M38 34 q12 -14 24 0z" fill="url(#${p}d)" stroke="#dff4ff" stroke-width="1.4"/>
<rect x="44" y="28" width="12" height="7" rx="2" fill="${lit ? '#ff8a5c' : '#5c5068'}" ${OUT_T}/>
<rect x="48" y="30" width="4" height="4" rx="1" fill="${lit ? '#ffe27a' : '#2b3150'}"/>
<path d="M8 62 q42 -22 84 -4" stroke="${hue[0]}" stroke-opacity="${.6 * dim + .2}" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="0 0 52 200"/>
${lit ? `<circle cx="38" cy="58" r="1.6" fill="#ffe27a"/><circle cx="56" cy="66" r="1.4" fill="#ffe27a"/><circle cx="62" cy="52" r="1.2" fill="#ffe27a"/><circle cx="46" cy="70" r="1.1" fill="#ffe27a"/>` : ''}`;
  return svg(body, '');
}

export function asteroidSvg(n = 0, p = 'as'): string {
  const shapes = [
    'M20 50 q-2 -20 18 -28 q18 -8 32 4 q14 10 10 28 q-2 18 -20 24 q-20 6 -32 -6 q-10 -10 -8 -22z',
    'M22 44 q4 -18 24 -22 q22 -2 30 14 q8 16 -2 32 q-10 14 -28 12 q-20 -2 -24 -18 q-3 -10 0 -18z',
    'M18 54 q0 -22 20 -30 q16 -6 30 2 q16 10 14 30 q-2 16 -18 22 q-18 8 -32 -4 q-14 -8 -14 -20z',
  ];
  const body = `
<defs><radialGradient id="${p}a" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#b9a7a0"/><stop offset=".55" stop-color="#7d6c6a"/><stop offset="1" stop-color="#3a3040"/></radialGradient>
<radialGradient id="${p}c" cx="60%" cy="65%" r="60%"><stop offset="0" stop-color="#4a3d47"/><stop offset="1" stop-color="#8a7a76"/></radialGradient></defs>
<path d="${shapes[n % 3]}" fill="url(#${p}a)" ${OUT}/>
<ellipse cx="40" cy="44" rx="8" ry="6" fill="url(#${p}c)"/><ellipse cx="62" cy="62" rx="6" ry="4.5" fill="url(#${p}c)"/><ellipse cx="${n % 2 ? 58 : 36}" cy="${n % 2 ? 36 : 66}" rx="4" ry="3" fill="url(#${p}c)"/>
<path d="M30 34 q6 -6 14 -6" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M62 30 q10 4 14 14" stroke="#ffb27a" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return svg(body, '');
}

/** A small Santa hat that sits on a round profile icon (lobby route). Box 0 0 100 100; the icon's top is y ≈ 62. */
export function hatSvg(p = 'hat'): string {
  const body = `
<path d="M20 66 q4 -40 34 -46 q22 -4 30 14 q-14 -4 -22 4 q-10 10 -12 28z" fill="url(#${p}hat)" ${OUT}/>
<path d="M68 28 q14 -2 18 12" stroke="#c22232" stroke-width="9" fill="none" stroke-linecap="round"/>
<circle cx="86" cy="44" r="8" fill="url(#${p}fur)" ${OUT_T}/>
<path d="M12 64 q38 -14 72 2 q3 7 -2 11 q-34 -14 -68 0 q-5 -5 -2 -13z" fill="url(#${p}fur)" ${OUT_T}/>`;
  return svg(body, grads(p));
}

export const toDataUrl = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
