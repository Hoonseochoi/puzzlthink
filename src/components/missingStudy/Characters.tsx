// The cast of 「사라진 퍼즐 작가의 서재」, drawn in code (SVG) in the style of Japanese mystery anime: adult
// proportions, narrow V jaws and pointed chins, heavy lash lines with tall glossy irises, thin angular brows, a
// minimal nose, hard two-tone cel shadows (the hair casts a shadow on the forehead), pointed locks of hair with a
// highlight band, and body language: each expression comes with its own pose (arms crossed, a hand at the chin, a
// hand behind the head, hands up, holding a phone / tablet / book). Original characters: only the conventions of
// the genre are borrowed, no character from any existing work.
//
// Everything is drawn in one 200 × 340 half-body space; <Portrait> crops the head and shoulders out of it.
import { Pic, portraitSrc, fullSrc, FULL_RATIO } from './Art';
import { useId } from 'react';
import type { Ep1CharId, Ep1Expr } from '@/lib/missingStudy/types';

export type Pose = 'down' | 'crossed' | 'chin' | 'raised' | 'nape' | 'hold';

type Pal = {
  skin: string; skinSh: string; skinHi: string; blush: string; lip: string;
  hair: string; hairSh: string; hairHi: string; brow: string; iris: string;
  cloth: string; clothSh: string; clothHi: string; sleeve: string; sleeveSh: string; ink: string;
};
type Face = {
  /** half widths: temple, cheekbone, jaw; chin half width and chin y; forehead top y. */
  tw: number; cw: number; jw: number; chw: number; chin: number; top: number;
  /** eyes: half width, height, outer-corner lift, lashes. */
  ew: number; eh: number; tilt: number; lash: boolean;
  brow: number; nose: 'straight' | 'round' | 'long' | 'broad'; mouthW: number;
  age: 0 | 1 | 2 | 3; male: boolean;
};
type Hold = 'phone' | 'tablet' | 'book' | 'notebook' | 'keys';
type Spec = { pal: Pal; face: Face; pose: Pose; hold?: Hold };

const C = 100; // head centre x

function spec(id: Ep1CharId, young?: boolean): Spec {
  switch (id) {
    case 'doha': return {
      pal: { skin: '#f3d2b6', skinSh: '#d9a587', skinHi: '#fff0e4', blush: '#ec8f7e', lip: '#b86a5c',
        hair: young ? '#3a2a22' : '#dfe3e8', hairSh: young ? '#1f1510' : '#a3abb8', hairHi: young ? '#7a5a46' : '#ffffff', brow: young ? '#2e2018' : '#c9ced6', iris: '#7a5232',
        cloth: '#c88d2c', clothSh: '#94661b', clothHi: '#e6b452', sleeve: '#c88d2c', sleeveSh: '#94661b', ink: '#3a2418' },
      face: { tw: 32, cw: 32, jw: 27, chw: 8, chin: 138, top: 50, ew: 10.5, eh: 6.8, tilt: -1, lash: false, brow: 2.2, nose: 'long', mouthW: 9, age: young ? 0 : 3, male: true },
      pose: 'hold', hold: 'book',
    };
    case 'yunhee': return {
      pal: { skin: '#f8dcc6', skinSh: '#e2ad94', skinHi: '#fff3ea', blush: '#f29a8c', lip: '#d0736a',
        hair: young ? '#4a2f22' : '#d4cfca', hairSh: young ? '#2a1912' : '#a39c96', hairHi: young ? '#8a6248' : '#f6f3ef', brow: young ? '#3b281d' : '#a29b95', iris: '#4b6f8f',
        cloth: '#f0e5d2', clothSh: '#cdbb9d', clothHi: '#fff8ec', sleeve: '#f0e5d2', sleeveSh: '#cdbb9d', ink: '#3a2418' },
      face: { tw: 30, cw: 30, jw: 24, chw: 5, chin: 134, top: 52, ew: 12, eh: 9.2, tilt: -0.5, lash: true, brow: 1.8, nose: 'round', mouthW: 8, age: young ? 0 : 2, male: false },
      pose: 'hold', hold: 'book',
    };
    case 'jaemin': return {
      pal: { skin: '#efc8a7', skinSh: '#cf9a78', skinHi: '#fde2cc', blush: '#e48d74', lip: '#a8604f',
        hair: '#7b6656', hairSh: '#3d2f26', hairHi: '#b8a08c', brow: '#3d2f26', iris: '#6b4a2e',
        cloth: '#6c7834', clothSh: '#4d5622', clothHi: '#8e9a4c', sleeve: '#6c7834', sleeveSh: '#4d5622', ink: '#2a1c14' },
      face: { tw: 32, cw: 32, jw: 27, chw: 7, chin: 138, top: 50, ew: 11.5, eh: 7.4, tilt: 0.5, lash: false, brow: 2.4, nose: 'straight', mouthW: 9, age: 1, male: true },
      pose: 'hold', hold: 'phone',
    };
    case 'mikyung': return {
      pal: { skin: '#f6d7c2', skinSh: '#dca38b', skinHi: '#fff0e6', blush: '#ea9282', lip: '#b52f35',
        hair: '#1b1a24', hairSh: '#08070c', hairHi: '#55536a', brow: '#1b1a24', iris: '#8a2d33',
        cloth: '#24242c', clothSh: '#121217', clothHi: '#3d3d4a', sleeve: '#24242c', sleeveSh: '#121217', ink: '#24161a' },
      face: { tw: 31, cw: 30, jw: 24, chw: 5, chin: 135, top: 50, ew: 12, eh: 7.6, tilt: 2.6, lash: true, brow: 1.8, nose: 'straight', mouthW: 8, age: 1, male: false },
      pose: 'crossed', hold: 'tablet',
    };
    case 'haneul': return {
      pal: { skin: '#fadfcb', skinSh: '#e4af96', skinHi: '#fff4ec', blush: '#f5998b', lip: '#d4706c',
        hair: '#5a3a28', hairSh: '#33200f', hairHi: '#a3775a', brow: '#4a3020', iris: '#3f7fc4',
        cloth: '#5a98ec', clothSh: '#3c74c6', clothHi: '#8dbaf5', sleeve: '#5a98ec', sleeveSh: '#3c74c6', ink: '#2c1d12' },
      face: { tw: 30, cw: 30, jw: 24, chw: 6, chin: 133, top: 52, ew: 12.5, eh: 9.8, tilt: 0, lash: true, brow: 1.8, nose: 'round', mouthW: 8, age: 0, male: false },
      pose: 'hold', hold: 'notebook',
    };
    case 'no': return {
      pal: { skin: '#e2b490', skinSh: '#bb8661', skinHi: '#f2cfb0', blush: '#cf8467', lip: '#985a48',
        hair: '#9a958d', hairSh: '#67625b', hairHi: '#c8c3bc', brow: '#77726a', iris: '#4a3626',
        cloth: '#7b7365', clothSh: '#5a5449', clothHi: '#978e7f', sleeve: '#e3d6bc', sleeveSh: '#c3b291', ink: '#2c2016' },
      face: { tw: 33, cw: 33, jw: 29, chw: 11, chin: 140, top: 52, ew: 9.5, eh: 5.2, tilt: -1.6, lash: false, brow: 2.4, nose: 'broad', mouthW: 10, age: 3, male: true },
      pose: 'down', hold: 'keys',
    };
  }
}

/** Expression → pose (the character's own resting pose otherwise). */
const POSE_OF: Partial<Record<Ep1Expr, Pose>> = { shock: 'raised', think: 'chin', nervous: 'nape', angry: 'crossed' };
const TILT: Record<Ep1Expr, number> = { neutral: 0, smile: -2, nervous: 3, shock: 0, sad: 5, angry: -1.5, think: -5 };

// ── face geometry (anime: narrow V jaw, pointed chin, hard cel shadows) ─────────────────────────────────────────

const f = (n: number) => Math.round(n * 10) / 10;
function facePath(F: Face) {
  const { tw, cw, jw, chw, chin, top } = F;
  return `M ${C} ${top} C ${f(C + tw * 0.62)} ${top} ${f(C + tw)} ${top + 8} ${f(C + tw)} 70 C ${f(C + tw + 0.5)} 80 ${f(C + cw)} 86 ${f(C + cw)} 94 C ${f(C + cw)} 104 ${f(C + jw + 1)} 112 ${f(C + jw)} 118 L ${f(C + chw)} ${chin - 2} Q ${C} ${chin + 1} ${f(C - chw)} ${chin - 2} L ${f(C - jw)} 118 C ${f(C - jw - 1)} 112 ${f(C - cw)} 104 ${f(C - cw)} 94 C ${f(C - cw)} 86 ${f(C - tw - 0.5)} 80 ${f(C - tw)} 70 C ${f(C - tw)} ${top + 8} ${f(C - tw * 0.62)} ${top} ${C} ${top} Z`;
}
/** Hard shadow down the right side of the face (light from the upper left). */
function faceShade(F: Face) {
  const { cw, jw, chw, chin } = F;
  return `M ${f(C + cw - 1)} 84 C ${f(C + cw)} 98 ${f(C + jw + 1)} 112 ${f(C + jw)} 118 L ${f(C + chw)} ${chin - 2} L ${f(C + chw - 3)} ${chin - 4} L ${f(C + jw - 5)} 118 C ${f(C + jw - 3)} 108 ${f(C + cw - 4)} 100 ${f(C + cw - 7)} 92 Z`;
}

const OPEN: Record<Ep1Expr, number> = { neutral: 1, smile: 0.5, nervous: 1, shock: 1.3, sad: 0.78, angry: 0.7, think: 0.85 };

/** Anime eye: heavy lash line with an outer flick, tall glossy iris, short lower lash line. */
function Eye({ F, P, e, cx, side, gaze }: { F: Face; P: Pal; e: Ep1Expr; cx: number; side: 1 | -1; gaze: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const o = OPEN[e];
  const y = 98, ew = F.ew, eh = F.eh;
  const ix = cx - side * ew, ox = cx + side * ew;
  const top = y - eh * o;
  const oy = y - eh * 0.35 - F.tilt;
  // upper lid: inner corner → peak at the outer third → outer corner
  const up = `M ${f(ix)} ${f(y - 1)} C ${f(cx - side * ew * 0.5)} ${f(top + 1)} ${f(cx + side * ew * 0.35)} ${f(top - 0.6)} ${f(ox)} ${f(oy)}`;
  const bottom = e === 'smile' ? y - eh * 0.1 : y + eh * 0.55;
  const shape = `${up} C ${f(cx + side * ew * 0.8)} ${f(bottom)} ${f(cx - side * ew * 0.4)} ${f(bottom + 1)} ${f(ix)} ${f(y - 1)} Z`;
  const rx = ew * (e === 'shock' ? 0.36 : 0.5), ry = eh * (e === 'shock' ? 0.62 : 0.95);
  const gx = cx + gaze * 3 * side * side, gy = top + ry * 0.92 + (e === 'think' ? -1.6 : 0);
  const gid = `g${id}`;
  return (
    <g>
      <defs>
        <clipPath id={`e${id}`}><path d={shape} /></clipPath>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120c0a" /><stop offset=".45" stopColor={P.iris} /><stop offset="1" stopColor={P.iris} stopOpacity=".55" /></linearGradient>
      </defs>
      <path d={shape} fill="#fffaf5" />
      <g clipPath={`url(#e${id})`}>
        <ellipse cx={gx} cy={gy} rx={rx} ry={ry} fill={`url(#${gid})`} stroke="#120c0a" strokeWidth=".9" />
        <ellipse cx={gx} cy={gy + ry * 0.15} rx={rx * 0.42} ry={ry * 0.5} fill="#0b0706" />
        <ellipse cx={gx} cy={gy + ry * 0.62} rx={rx * 0.7} ry={ry * 0.22} fill="#fff" opacity=".22" />
        <ellipse cx={gx - side * rx * 0.35} cy={gy - ry * 0.35} rx={rx * 0.34} ry={ry * 0.24} fill="#fff" />
        <circle cx={gx + side * rx * 0.45} cy={gy + ry * 0.38} r={rx * 0.14} fill="#fff" />
        <path d={`M ${f(ix - 2)} ${f(top - 4)} L ${f(ox + 2)} ${f(top - 4)} L ${f(ox + 2)} ${f(top + 2.6)} L ${f(ix - 2)} ${f(top + 2.6)} Z`} fill="#3a2a2a" opacity=".22" />
      </g>
      {/* lash line: thick, tapering, flicking out past the corner */}
      <path d={`${up} L ${f(ox + side * (F.lash ? 4 : 2.6))} ${f(oy + (F.lash ? 0.4 : 1.2))} L ${f(ox - side * 1)} ${f(oy + 1.6)} C ${f(cx + side * ew * 0.3)} ${f(top + 2.4)} ${f(cx - side * ew * 0.5)} ${f(top + 3)} ${f(ix + side * 1.2)} ${f(y - 0.2)} Z`} fill={P.ink} />
      {F.lash && <path d={`M ${f(ox - side * 1)} ${f(oy - 0.4)} l ${side * 3.4} -3 M ${f(ox - side * 4)} ${f(top + 1.6)} l ${side * 2.4} -3.2`} stroke={P.ink} strokeWidth="1.3" strokeLinecap="round" />}
      {e !== 'smile' && <path d={`M ${f(cx + side * ew * 0.05)} ${f(bottom + 0.6)} Q ${f(cx + side * ew * 0.6)} ${f(bottom + 0.4)} ${f(ox - side * 0.6)} ${f(oy + 2.4)}`} fill="none" stroke={P.ink} strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />}
      {e === 'smile' && <path d={`M ${f(ix + side * 1)} ${f(y + 1.6)} Q ${f(cx)} ${f(y - 1.6)} ${f(ox - side * 1)} ${f(y + 0.6)}`} fill="none" stroke={P.ink} strokeOpacity=".5" strokeWidth="1.1" />}
      {/* lid crease */}
      <path d={`M ${f(cx - side * ew * 0.35)} ${f(top - 3)} Q ${f(cx + side * ew * 0.3)} ${f(top - 4.6)} ${f(ox - side * 0.5)} ${f(oy - 3.6)}`} fill="none" stroke={P.ink} strokeOpacity=".35" strokeWidth=".9" strokeLinecap="round" />
      {F.age >= 2 && <path d={`M ${f(cx - side * ew * 0.4)} ${f(bottom + 4)} Q ${f(cx + side * 2)} ${f(bottom + 5.4)} ${f(ox - side * 1)} ${f(bottom + 2)} M ${f(ox + side * 3)} ${f(oy + 1)} l ${side * 4} -1 M ${f(ox + side * 3)} ${f(oy + 4)} l ${side * 4} 0.8`} fill="none" stroke={P.skinSh} strokeWidth=".9" strokeLinecap="round" />}
    </g>
  );
}

const BROW: Record<Ep1Expr, [number, number]> = {
  // [inner end dy, outer end dy] — anime brows are thin and angular
  neutral: [0, 0], smile: [-2, -1.5], nervous: [-5, 2], shock: [-8, -6], sad: [-6, 3], angry: [5, -3], think: [0, 0],
};
function Brow({ F, P, e, cx, side, raise }: { F: Face; P: Pal; e: Ep1Expr; cx: number; side: 1 | -1; raise: number }) {
  const [a0, c0] = BROW[e];
  const a = a0 + raise, c = c0 + raise;
  const y = 84, t = F.brow;
  const ix = cx - side * 9, ox = cx + side * 14, mx = cx + side * 3;
  return <path d={`M ${ix} ${y + a + t} L ${ix} ${y + a} Q ${mx} ${y + Math.min(a, c) - 2.6} ${ox} ${y + c + 1.6} Q ${mx} ${y + Math.min(a, c) + t - 1.4} ${ix} ${y + a + t} Z`} fill={P.brow} stroke={P.ink} strokeWidth=".5" strokeLinejoin="round" />;
}

function Nose({ F, P }: { F: Face; P: Pal }) {
  const tip = F.chin - (F.nose === 'long' ? 20 : F.nose === 'broad' ? 22 : 21);
  return <g>
    <path d={`M ${C + 3} ${tip - 11} L ${C + 4.6} ${tip - 1} L ${C + 1} ${tip + 0.6}`} fill={P.skinSh} opacity=".6" />
    <path d={`M ${C + 4.6} ${tip - 1} L ${C + 1.4} ${tip + 0.8}`} fill="none" stroke={P.ink} strokeOpacity=".75" strokeWidth="1.1" strokeLinecap="round" />
    {F.nose === 'broad' && <path d={`M ${C - 5} ${tip} q 1 1.6 3 1.2 M ${C + 6} ${tip - 0.4} q 0.4 1.6 -1.6 2`} fill="none" stroke={P.ink} strokeOpacity=".5" strokeWidth="1" />}
    {F.nose === 'long' && <path d={`M ${C - 4} ${tip + 0.6} q 1.4 1.4 3 0.8`} fill="none" stroke={P.ink} strokeOpacity=".45" strokeWidth="1" />}
  </g>;
}

function Mouth({ F, P, e }: { F: Face; P: Pal; e: Ep1Expr }) {
  const w = F.mouthW, y = F.chin - 10.5;
  const ink = P.ink;
  switch (e) {
    case 'smile': return <g>
      <path d={`M ${C - w - 1} ${y - 1} L ${C + w + 1} ${y - 1.6} Q ${C + 2} ${y + 9} ${C - w - 1} ${y - 1} Z`} fill="#7a2a26" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
      <path d={`M ${C - w} ${y - 0.8} L ${C + w} ${y - 1.4} L ${C + w - 2} ${y + 1.6} L ${C - w + 2} ${y + 1.8} Z`} fill="#fff" />
      <path d={`M ${C - 4} ${y + 5.4} Q ${C} ${y + 7} ${C + 4} ${y + 5.2}`} fill="none" stroke="#d06a64" strokeWidth="1.6" />
    </g>;
    case 'shock': return <g>
      <path d={`M ${C - w * 0.55} ${y - 1} L ${C + w * 0.55} ${y - 1} L ${C + w * 0.4} ${y + 9} L ${C - w * 0.4} ${y + 9} Z`} fill="#5c1f1a" stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M ${C - w * 0.36} ${y + 7.6} Q ${C} ${y + 4.6} ${C + w * 0.36} ${y + 7.6}`} fill="#d06a64" />
    </g>;
    case 'sad': return <path d={`M ${C - w} ${y + 2.4} Q ${C} ${y - 1.4} ${C + w} ${y + 2.4}`} fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />;
    case 'angry': return <g>
      <path d={`M ${C - w} ${y} L ${C + w} ${y - 1} L ${C + w - 1} ${y + 3.6} L ${C - w + 1} ${y + 4} Z`} fill="#fff" stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M ${C - w + 1} ${y + 1.8} L ${C + w - 1} ${y + 1.2}`} stroke={ink} strokeOpacity=".4" strokeWidth=".7" />
    </g>;
    case 'nervous': return <path d={`M ${C - w} ${y + 1.4} L ${C - w / 3} ${y - 0.6} L ${C + w / 3} ${y + 1.4} L ${C + w} ${y - 0.4}`} fill="none" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />;
    case 'think': return <path d={`M ${C - w + 3} ${y + 1} Q ${C + 2} ${y + 0.2} ${C + w} ${y - 1.8}`} fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />;
    default: return <g>
      <path d={`M ${C - w * 0.8} ${y} Q ${C} ${y + 1} ${C + w * 0.8} ${y - 0.4}`} fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
      <path d={`M ${C - 3} ${y + 4} L ${C + 3} ${y + 3.6}`} stroke={P.skinSh} strokeWidth="1.2" strokeLinecap="round" />
    </g>;
  }
}

// ── hair: pointed locks, a hard shadow mass and a highlight band ───────────────────────────────────────────────

type HairDef = { back?: string; front: string; shade?: string; hi?: string; locks?: string; cast: string; side?: string };
function hairDef(id: Ep1CharId, young?: boolean): HairDef {
  switch (id) {
    case 'doha': return young ? {
      back: 'M 66 98 C 58 70 66 40 100 34 C 136 40 144 70 134 98 Z',
      front: 'M 64 88 C 60 52 80 30 104 30 C 130 30 146 50 138 88 L 134 72 L 128 82 L 124 64 L 114 76 L 110 60 L 100 74 L 94 60 L 86 76 L 80 62 L 72 80 L 70 70 Z',
      shade: 'M 124 64 L 128 82 L 134 72 L 138 88 C 142 62 134 44 120 38 Z',
      hi: 'M 78 46 C 92 38 114 38 128 46 L 124 50 C 112 44 94 44 82 50 Z',
      cast: 'M 64 88 L 70 70 L 72 80 L 80 62 L 86 76 L 94 60 L 100 74 L 110 60 L 114 76 L 124 64 L 128 82 L 134 72 L 138 88 L 138 96 L 64 96 Z',
    } : {
      back: 'M 64 100 C 56 72 64 40 100 34 C 136 40 144 72 136 100 C 132 88 128 78 124 72 L 76 72 C 72 78 68 88 64 100 Z',
      front: 'M 65 84 C 60 54 80 34 104 34 C 128 34 144 52 137 84 L 132 70 C 126 60 116 56 106 56 L 114 70 L 102 60 L 96 70 L 92 58 C 82 60 72 68 65 84 Z',
      shade: 'M 106 56 C 116 56 126 60 132 70 L 137 84 C 140 62 132 46 120 40 Z',
      hi: 'M 76 50 C 90 40 116 40 130 50 L 126 53 C 114 46 92 46 80 54 Z',
      locks: 'M 106 56 L 114 70 L 102 60 L 96 70 L 92 58',
      cast: 'M 65 84 C 72 68 82 60 92 58 L 96 70 L 102 60 L 114 70 L 106 56 C 116 56 126 60 132 70 L 137 84 L 137 92 L 65 92 Z',
    };
    case 'yunhee': return {
      side: 'M 64 78 C 58 96 60 114 66 128 L 68 116 L 72 126 C 70 108 70 92 72 80 Z M 136 78 C 142 96 140 114 134 128 L 132 116 L 128 126 C 130 108 130 92 128 80 Z',
      back: 'M 60 88 C 52 50 76 30 100 30 C 126 30 150 50 142 90 C 148 116 150 136 140 146 L 132 140 L 128 148 L 122 134 L 78 134 L 72 148 L 68 140 L 60 146 C 50 136 52 116 60 88 Z',
      front: 'M 62 98 C 58 60 80 38 104 38 C 128 38 144 58 140 96 L 132 76 L 130 90 L 120 66 L 114 80 C 108 70 100 64 92 62 L 90 76 L 82 66 L 76 84 L 70 76 Z',
      shade: 'M 120 66 L 130 90 L 132 76 L 140 96 C 144 70 134 50 118 44 Z',
      hi: 'M 76 52 C 90 42 116 42 130 52 L 126 56 C 114 48 92 48 80 56 Z',
      cast: 'M 62 98 L 70 76 L 76 84 L 82 66 L 90 76 L 92 62 C 100 64 108 70 114 80 L 120 66 L 130 90 L 132 76 L 140 96 L 140 104 L 62 104 Z',
    };
    case 'jaemin': return {
      side: 'M 64 80 C 61 90 62 100 66 108 L 68 98 L 71 106 C 70 96 70 88 71 80 Z M 136 80 C 139 90 138 100 134 108 L 132 98 L 129 106 C 130 96 130 88 129 80 Z',
      back: 'M 62 96 C 54 58 74 32 102 30 C 130 30 148 56 138 96 Z',
      front: 'M 60 92 L 56 74 C 58 46 78 28 104 28 C 130 28 148 46 144 74 L 140 92 L 134 80 L 132 98 L 124 78 L 120 94 L 112 74 L 106 92 L 100 72 L 92 90 L 88 72 L 80 88 L 76 72 L 68 86 Z',
      shade: 'M 134 80 L 140 92 L 144 74 C 146 56 140 42 128 34 C 136 50 138 64 134 80 Z',
      hi: 'M 74 42 C 88 32 116 32 132 42 L 128 46 C 116 38 92 38 78 46 Z',
      cast: 'M 60 92 L 68 86 L 76 72 L 80 88 L 88 72 L 92 90 L 100 72 L 106 92 L 112 74 L 120 94 L 124 78 L 132 98 L 134 80 L 140 92 L 140 100 L 60 100 Z',
    };
    case 'mikyung': return {
      side: 'M 62 82 C 58 100 60 116 64 126 L 72 126 C 70 112 70 96 72 84 Z M 138 82 C 142 100 140 116 136 126 L 128 126 C 130 112 130 96 128 84 Z',
      back: 'M 58 92 C 50 50 76 30 102 30 C 128 30 152 50 144 94 C 148 116 148 132 144 140 L 126 140 L 124 110 L 76 110 L 74 140 L 56 140 C 52 132 52 116 58 92 Z',
      front: 'M 60 100 C 56 58 80 36 106 36 C 132 36 148 58 142 104 L 138 80 C 134 66 124 58 112 56 C 100 60 86 70 76 88 L 74 104 L 68 96 Z',
      shade: 'M 112 56 C 124 58 134 66 138 80 L 142 104 C 148 70 136 46 120 40 Z',
      hi: 'M 74 52 C 88 40 118 40 132 52 L 128 56 C 116 48 92 48 78 56 Z',
      locks: 'M 112 38 C 128 44 140 60 140 98',
      cast: 'M 60 100 L 68 96 L 74 104 L 76 88 C 86 70 100 60 112 56 C 124 58 134 66 138 80 L 142 104 L 142 110 L 60 110 Z',
    };
    case 'haneul': return {
      side: 'M 64 78 C 58 98 60 118 66 132 L 68 120 L 72 128 C 70 110 70 94 72 80 Z M 136 78 C 142 98 140 118 134 132 L 132 120 L 128 128 C 130 110 130 94 128 80 Z',
      back: 'M 62 92 C 56 52 76 32 102 32 C 128 32 146 52 138 92 Z M 126 44 C 152 38 170 56 168 88 C 166 116 158 140 146 156 L 148 138 L 140 148 L 144 120 L 136 128 C 146 104 144 80 132 62 Z',
      front: 'M 60 96 C 58 60 80 38 104 38 C 128 38 142 54 140 82 L 134 74 L 132 86 L 124 66 C 110 60 96 62 86 70 L 84 86 L 76 74 L 70 90 L 66 80 Z',
      shade: 'M 124 66 L 132 86 L 134 74 L 140 82 C 142 58 132 44 116 40 Z',
      hi: 'M 74 52 C 88 42 116 42 130 52 L 126 56 C 114 48 92 48 78 56 Z',
      cast: 'M 60 96 L 66 80 L 70 90 L 76 74 L 84 86 L 86 70 C 96 62 110 60 124 66 L 132 86 L 134 74 L 140 82 L 140 100 L 60 100 Z',
    };
    case 'no': return {
      back: 'M 64 98 C 62 82 64 74 70 70 L 130 70 C 136 74 138 82 136 98 Z',
      front: 'M 64 86 L 63 104 L 67 100 L 68 108 L 71 98 L 70 82 Z M 136 86 L 137 104 L 133 100 L 132 108 L 129 98 L 130 82 Z',
      cast: 'M 56 84 C 84 74 120 72 148 78 L 148 88 L 56 92 Z',
    };
  }
}

/** The anime "angel ring": a few broken highlight shards following the curve of the head. */
function Shards({ P, y }: { P: Pal; y: number }) {
  const at = [[76, 6], [92, 0], [110, 0], [124, 5]] as const;
  return <g fill={P.hairHi} opacity=".9">
    {at.map(([x, dy], i) => <path key={i} d={`M ${x} ${y + dy + 2} Q ${x + 6} ${y + dy - 2.6} ${x + 12} ${y + dy + (i < 2 ? -0.6 : 2)} L ${x + 10} ${y + dy + 3} Q ${x + 6} ${y + dy + 0.6} ${x + 2} ${y + dy + 4.4} Z`} />)}
  </g>;
}

function Hair({ id, P, layer, young }: { id: Ep1CharId; P: Pal; layer: 'back' | 'front'; young?: boolean }) {
  const H = hairDef(id, young);
  if (layer === 'back') return H.back ? <g>
    <path d={H.back} fill={P.hairSh} stroke={P.ink} strokeWidth="1.3" strokeLinejoin="round" />
    {id === 'haneul' && <path d="M 134 70 C 148 86 150 110 142 134" fill="none" stroke={P.hairHi} strokeOpacity=".6" strokeWidth="1.6" />}
    {id === 'haneul' && <rect x="123" y="38" width="10" height="8" rx="3" fill="#e04f6b" stroke={P.ink} strokeWidth="1" transform="rotate(25 128 42)" />}
  </g> : null;
  if (id === 'no') return <g>
    <path d={H.front} fill={P.hair} stroke={P.ink} strokeWidth=".9" strokeLinejoin="round" />
    {/* the flat cap */}
    <path d="M 58 78 C 54 46 80 28 106 28 C 136 28 152 44 148 74 C 130 68 90 68 58 78 Z" fill="#5d5548" stroke={P.ink} strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M 118 30 C 138 36 148 52 148 74 C 142 72 136 71 128 70 C 132 56 128 42 118 30 Z" fill="#433d33" />
    <path d="M 70 46 C 84 36 110 34 126 40" fill="none" stroke="#857a69" strokeWidth="2" strokeLinecap="round" opacity=".7" />
    {[46, 54, 62].map((y) => <path key={y} d={`M ${66 + (62 - y) * 0.3} ${y + 6} C 90 ${y - 2} 120 ${y - 2} ${142 - (62 - y) * 0.2} ${y + 4}`} fill="none" stroke="#7a705f" strokeOpacity=".7" strokeWidth=".8" strokeDasharray="2 1.6" />)}
    <path d="M 52 80 C 76 68 128 66 152 72 C 155 80 148 86 138 84 C 114 78 82 80 62 88 C 52 89 49 84 52 80 Z" fill="#4c453a" stroke={P.ink} strokeWidth="1.4" strokeLinejoin="round" />
    <circle cx="104" cy="30" r="2.6" fill="#433d33" stroke={P.ink} strokeWidth=".8" />
  </g>;
  return <g>
    <path d={H.front} fill={P.hair} stroke={P.ink} strokeWidth="1.3" strokeLinejoin="round" />
    {H.shade && <path d={H.shade} fill={P.hairSh} opacity=".9" />}
    {H.side && <path d={H.side} fill={P.hair} stroke={P.ink} strokeWidth="1.2" strokeLinejoin="round" />}
    {H.side && <path d={H.side} fill={P.hairSh} opacity=".55" transform="translate(1.6 0)" clipPath={undefined} />}
    {H.hi && <Shards P={P} y={id === 'jaemin' ? 42 : id === 'doha' ? 46 : 48} />}
    {H.locks && <path d={H.locks} fill="none" stroke={id === 'mikyung' ? '#c9ccd6' : P.ink} strokeWidth={id === 'mikyung' ? 3.4 : 1} strokeOpacity={id === 'mikyung' ? 1 : 0.6} strokeLinecap="round" strokeLinejoin="round" />}
    {id === 'haneul' && <path d="M 74 60 L 77 54 L 80 60 L 86 61 L 81 65 L 82 71 L 77 68 L 72 71 L 73 65 L 68 61 Z" fill="#ffd34d" stroke={P.ink} strokeWidth=".9" strokeLinejoin="round" />}
  </g>;
}

/** Glasses, moustache, stubble, earring, age lines… over the face. */
function FaceExtras({ id, F, P, young }: { id: Ep1CharId; F: Face; P: Pal; young?: boolean }) {
  const lines = F.age >= 2 ? <g fill="none" stroke={P.skinSh} strokeLinecap="round">
    <path d={`M ${C - 13} 114 C ${C - 15} 119 ${C - 14} 124 ${C - 12} 128 M ${C + 13} 114 C ${C + 15} 119 ${C + 14} 124 ${C + 12} 128`} strokeWidth="1.2" />
    {F.age >= 3 && <path d={`M ${C - 14} 66 Q ${C} 63 ${C + 14} 66`} strokeWidth=".9" strokeOpacity=".8" />}
  </g> : null;
  switch (id) {
    case 'doha': return <g>
      {lines}
      {!young && <path transform="translate(0 -3)" d={`M ${C - 12} 121 C ${C - 7} 116.5 ${C - 2} 117.5 ${C} 119.5 C ${C + 2} 117.5 ${C + 7} 116.5 ${C + 12} 121 C ${C + 7} 123.4 ${C + 3} 122.4 ${C} 121.6 C ${C - 3} 122.4 ${C - 7} 123.4 ${C - 12} 121 Z`} fill="#f2f4f6" stroke={P.ink} strokeWidth=".9" />}
      <g fill="#fff" fillOpacity=".1" stroke="#5c3418" strokeWidth="1.8">
        <circle cx={C - 17} cy="97" r="12" /><circle cx={C + 17} cy="97" r="12" />
      </g>
      <path d={`M ${C - 5} 95 Q ${C} 92.6 ${C + 5} 95 M ${C - 29} 94 L ${C - 32} 92 M ${C + 29} 94 L ${C + 32} 92`} fill="none" stroke="#5c3418" strokeWidth="1.8" />
      <path d={`M ${C - 25} 93 l 5 -5 M ${C + 9} 93 l 5 -5`} stroke="#fff" strokeOpacity=".75" strokeWidth="1.6" strokeLinecap="round" />
    </g>;
    case 'mikyung': return <g>
      <g fill="#fff" fillOpacity=".1" stroke="#c0322b" strokeWidth="2">
        <path d={`M ${C - 30} 90 L ${C - 6} 90 L ${C - 8} 104 L ${C - 28} 104 Z`} /><path d={`M ${C + 6} 90 L ${C + 30} 90 L ${C + 28} 104 L ${C + 8} 104 Z`} />
      </g>
      <path d={`M ${C - 6} 93 Q ${C} 91 ${C + 6} 93`} fill="none" stroke="#c0322b" strokeWidth="1.8" />
      <path d={`M ${C - 25} 92 l 6 -2 M ${C + 11} 92 l 6 -2`} stroke="#fff" strokeOpacity=".65" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx={C - 7} cy="129" r=".9" fill={P.ink} opacity=".6" />
    </g>;
    case 'jaemin': return <g>
      <path d={`M ${C - F.jw + 1} 114 L ${C - F.chw} ${F.chin - 3} Q ${C} ${F.chin} ${C + F.chw} ${F.chin - 3} L ${C + F.jw - 1} 114 L ${C + 10} 130 Q ${C} 133 ${C - 10} 130 Z`} fill="#4a3a30" opacity=".16" />
      <path d={`M ${C - 26} 104 Q ${C - 17} 107 ${C - 8} 104 M ${C + 8} 104 Q ${C + 17} 107 ${C + 26} 104`} fill="none" stroke="#9a6a58" strokeOpacity=".45" strokeWidth="1.4" />
      <circle cx={C - F.cw - 3} cy="112" r="1.6" fill="#d9dde3" stroke={P.ink} strokeWidth=".6" />
    </g>;
    case 'no': return <g>
      {lines}
      <path d={`M ${C - 24} 122 C ${C - 22} 132 ${C - 15} 138 ${C - 8} 140 M ${C + 24} 122 C ${C + 22} 132 ${C + 15} 138 ${C + 8} 140`} fill="none" stroke={P.skinSh} strokeWidth="1" strokeOpacity=".8" />
    </g>;
    default: return lines;
  }
}

function Head({ id, e, young }: { id: Ep1CharId; e: Ep1Expr; young?: boolean }) {
  const { pal: P, face: F } = spec(id, young);
  const fid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const H = hairDef(id, young);
  const gaze = e === 'think' ? 1 : e === 'nervous' ? -0.8 : 0;
  const blushLines = e === 'smile' || e === 'nervous' || e === 'shock';
  return (
    <g transform={`rotate(${TILT[e]} ${C} 150)`}>
      <defs><clipPath id={`f${fid}`}><path d={facePath(F)} /></clipPath></defs>
      {([1, -1] as const).map((side) => <g key={side}>
        <path d={`M ${C + side * (F.cw - 1.5)} 92 C ${C + side * (F.cw + 7)} 88 ${C + side * (F.cw + 8)} 106 ${C + side * (F.cw - 1)} 111 Z`} fill={side === 1 ? P.skinSh : P.skin} stroke={P.ink} strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${C + side * (F.cw + 1)} 95 C ${C + side * (F.cw + 4.5)} 95 ${C + side * (F.cw + 4.5)} 103 ${C + side * (F.cw + 1)} 106`} fill="none" stroke={P.ink} strokeOpacity=".4" strokeWidth=".9" />
      </g>)}
      <path d={facePath(F)} fill={P.skin} />
      <g clipPath={`url(#f${fid})`}>
        {/* hard cel shadows: the hair's cast shadow on the forehead, the shaded cheek, under the brows */}
        <path d={id === 'no' ? H.cast : H.front} fill={P.skinSh} transform="translate(2.5 5.5)" />
        {H.side && <path d={H.side} fill={P.skinSh} transform="translate(2 3)" />}
        <path d={faceShade(F)} fill={P.skinSh} opacity=".9" />
        <ellipse cx={C - 18} cy="110" rx="8" ry="3.4" fill={P.blush} opacity={F.male ? 0.18 : 0.35} />
        <ellipse cx={C + 18} cy="110" rx="8" ry="3.4" fill={P.blush} opacity={F.male ? 0.16 : 0.32} />
        {blushLines && [-1, 1].map((s) => <path key={s} d={`M ${C + s * 14} 112 l 2 -4 M ${C + s * 18} 112 l 2 -4 M ${C + s * 22} 112 l 2 -4`} stroke={P.blush} strokeWidth="1" strokeLinecap="round" opacity=".9" />)}
      </g>
      <path d={facePath(F)} fill="none" stroke={P.ink} strokeWidth="1.4" strokeLinejoin="round" />
      <Eye F={F} P={P} e={e} cx={C + 17} side={1} gaze={gaze} />
      <Eye F={F} P={P} e={e} cx={C - 17} side={-1} gaze={gaze} />
      <Brow F={F} P={P} e={e} cx={C + 17} side={1} raise={e === 'think' ? -5 : 0} />
      <Brow F={F} P={P} e={e} cx={C - 17} side={-1} raise={0} />
      <Nose F={F} P={P} />
      <Mouth F={F} P={P} e={e} />
      <FaceExtras id={id} F={F} P={P} young={young} />
      <Hair id={id} P={P} layer="front" young={young} />
      {e === 'nervous' && <path d={`M ${C + F.tw + 1} 74 C ${C + F.tw + 5} 82 ${C + F.tw + 5} 86 ${C + F.tw + 2} 88 C ${C + F.tw - 1} 89 ${C + F.tw - 2} 86 ${C + F.tw + 1} 74 Z`} fill="#d6eeff" stroke={P.ink} strokeOpacity=".6" strokeWidth=".8" />}
      {e === 'shock' && <path d={`M ${C - F.cw - 4} 70 l -6 -4 M ${C - F.cw - 6} 80 l -8 -1 M ${C + F.cw + 4} 70 l 6 -4 M ${C + F.cw + 6} 80 l 8 -1`} stroke={P.ink} strokeWidth="1.4" strokeLinecap="round" />}
    </g>
  );
}

// ── body, clothes, arms ─────────────────────────────────────────────────────────────────────────────────────────

function Hand({ x, y, r = 0, P, kind = 'fist', flip }: { x: number; y: number; r?: number; P: Pal; kind?: 'fist' | 'open'; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${flip ? -1 : 1} 1)`}>
      {kind === 'open' ? <>
        <path d="M -9 8 C -11 -2 -10 -10 -7 -16 C -6 -19 -3 -18 -3.4 -14 L -3 -6 L -2 -20 C -1.6 -23 1.6 -23 1.8 -20 L 2 -6 L 4.6 -18 C 5.4 -21 8.4 -20 8 -17 L 6.4 -5 L 9.6 -12 C 10.8 -14.6 13.4 -13.4 12.6 -10.6 L 9 4 C 8 10 2 13 -2 13 C -6 13 -8.6 11 -9 8 Z" fill={P.skin} stroke={P.ink} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M -9 4 C -12 0 -14 -4 -12 -7 C -10 -8 -8 -5 -7 -1" fill={P.skin} stroke={P.ink} strokeWidth="1.2" />
        <path d="M 2 4 C 5 6 7 4 8 1" fill="none" stroke={P.skinSh} strokeWidth="1.2" />
      </> : <>
        <path d="M -10 -4 C -10 -11 -4 -13 2 -12 C 8 -12 12 -8 11 -1 C 11 6 6 10 0 10 C -6 10 -10 5 -10 -4 Z" fill={P.skin} stroke={P.ink} strokeWidth="1.3" />
        <path d="M -6 -11 L -5 -3 M -1 -12 L -0.4 -3 M 4 -11.6 L 4.2 -3" stroke={P.ink} strokeOpacity=".45" strokeWidth="1" strokeLinecap="round" />
        <path d="M 3 6 C 6 6 9 3 10 0" fill="none" stroke={P.skinSh} strokeWidth="1.4" />
      </>}
    </g>
  );
}

/** A sleeve as a thick rounded band from (x1,y1) to (x2,y2), shaded on one side. */
function Sleeve({ x1, y1, x2, y2, w, fill, sh, ink }: { x1: number; y1: number; x2: number; y2: number; w: number; fill: string; sh: string; ink: string }) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = (-Math.sin(a) * w) / 2, ny = (Math.cos(a) * w) / 2;
  const d = `M ${f(x1 + nx)} ${f(y1 + ny)} L ${f(x2 + nx)} ${f(y2 + ny)} Q ${f(x2 + Math.cos(a) * w * 0.4)} ${f(y2 + Math.sin(a) * w * 0.4)} ${f(x2 - nx)} ${f(y2 - ny)} L ${f(x1 - nx)} ${f(y1 - ny)} Q ${f(x1 - Math.cos(a) * w * 0.55)} ${f(y1 - Math.sin(a) * w * 0.55)} ${f(x1 + nx)} ${f(y1 + ny)} Z`;
  return <g>
    <path d={d} fill={fill} stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
    <path d={`M ${f(x1 + nx * 0.55)} ${f(y1 + ny * 0.55)} L ${f(x2 + nx * 0.55)} ${f(y2 + ny * 0.55)}`} stroke={sh} strokeWidth={w * 0.32} strokeLinecap="round" opacity=".55" />
  </g>;
}

function Torso({ id, P, young }: { id: Ep1CharId; P: Pal; young?: boolean }) {
  const ink = P.ink;
  const body = 'M 20 340 L 24 222 C 26 192 50 176 80 168 L 120 168 C 150 176 174 192 176 222 L 180 340 Z';
  const shade = 'M 150 176 C 168 186 178 200 180 216 L 184 340 L 150 340 C 156 300 158 240 150 176 Z';
  const fold = (d: string) => <path d={d} fill="none" stroke={P.clothSh} strokeWidth="1.6" strokeLinecap="round" />;
  switch (id) {
    case 'doha': return <g>
      <path d={body} fill={P.cloth} stroke={ink} strokeWidth="1.6" />
      <path d={shade} fill={P.clothSh} opacity=".7" />
      <path d="M 82 166 L 100 214 L 118 166 Z" fill="#dfe8f3" stroke={ink} strokeWidth="1.3" />
      {[172, 180, 188, 196, 204].map((y) => <path key={y} d={`M ${86 + (y - 166) * 0.36} ${y} L ${114 - (y - 166) * 0.36} ${y}`} stroke="#93b2d8" strokeWidth="1.1" />)}
      {[90, 100, 110].map((x) => <path key={x} d={`M ${x} 168 L ${x + (100 - x) * 0.7} 206`} stroke="#93b2d8" strokeWidth="1" />)}
      <path d="M 74 168 C 80 196 92 222 100 250 C 108 222 120 196 126 168 L 118 166 C 114 196 106 216 100 232 C 94 216 86 196 82 166 Z" fill={P.clothHi} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M 100 250 L 100 340" stroke={ink} strokeWidth="1.3" />
      {[268, 292, 316].map((y) => <circle key={y} cx="104" cy={y} r="3" fill="#7a5418" stroke={ink} strokeWidth=".8" />)}
      {fold('M 40 260 C 50 280 52 300 50 330')}{fold('M 160 250 C 150 280 150 304 154 332')}
      <rect x="122" y="262" width="26" height="22" rx="3" fill={P.clothSh} stroke={ink} strokeWidth="1.1" />
      <path d="M 130 264 L 133 244" stroke="#f0b93b" strokeWidth="4" strokeLinecap="round" /><path d="M 133 244 L 134 240" stroke={ink} strokeWidth="2" strokeLinecap="round" />
      {!young && <path d="M 60 230 C 70 236 70 250 64 258" fill="none" stroke={P.clothSh} strokeWidth="1" strokeDasharray="2 2" />}
    </g>;
    case 'yunhee': return <g>
      <path d={body} fill={P.cloth} stroke={ink} strokeWidth="1.6" />
      <path d={shade} fill={P.clothSh} opacity=".7" />
      {[200, 230, 260, 290, 320].map((y) => <path key={y} d={`M 30 ${y} C 70 ${y + 4} 130 ${y + 4} 170 ${y}`} fill="none" stroke={P.clothSh} strokeOpacity=".5" strokeWidth="1" strokeDasharray="3 2.4" />)}
      <path d="M 70 166 C 82 186 118 186 130 166 C 136 176 130 192 118 196 L 122 250 L 104 250 L 102 198 C 86 196 66 186 70 166 Z" fill="#3e8fb8" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M 106 200 L 108 248 M 116 200 L 118 248" stroke="#2c6c8f" strokeWidth="1.2" />
      <path d="M 104 250 L 122 250 L 124 258 L 102 258 Z" fill="#2c6c8f" stroke={ink} strokeWidth="1" />
    </g>;
    case 'jaemin': return <g>
      <path d={body} fill={P.cloth} stroke={ink} strokeWidth="1.6" />
      <path d={shade} fill={P.clothSh} opacity=".75" />
      <path d="M 58 176 C 62 160 82 158 100 168 C 118 158 138 160 142 176 C 138 194 120 200 100 194 C 80 200 62 194 58 176 Z" fill={P.clothHi} stroke={ink} strokeWidth="1.4" />
      <path d="M 72 178 C 82 188 118 188 128 178" fill="none" stroke={P.clothSh} strokeWidth="2" />
      <path d="M 90 190 L 88 236 M 110 190 L 112 236" stroke="#e8e2cf" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="88" cy="238" r="2.4" fill="#e8e2cf" /><circle cx="112" cy="238" r="2.4" fill="#e8e2cf" />
      <path d="M 56 290 L 144 290 L 136 336 L 64 336 Z" fill={P.clothSh} opacity=".6" stroke={ink} strokeWidth="1.2" />
      {fold('M 44 244 C 54 262 56 286 52 314')}{fold('M 156 236 C 146 262 146 290 150 320')}
    </g>;
    case 'mikyung': return <g>
      <path d={body} fill={P.cloth} stroke={ink} strokeWidth="1.6" />
      <path d={shade} fill={P.clothSh} opacity=".8" />
      <path d="M 80 166 L 100 228 L 120 166 Z" fill="#f6f2ea" stroke={ink} strokeWidth="1.3" />
      <path d="M 92 178 Q 100 186 108 178" fill="none" stroke="#c9a24a" strokeWidth="1.2" /><circle cx="100" cy="186" r="2.6" fill="#e6c45a" stroke={ink} strokeWidth=".7" />
      <path d="M 76 168 L 100 240 L 88 214 L 70 196 L 82 186 Z" fill={P.clothHi} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M 124 168 L 100 240 L 112 214 L 130 196 L 118 186 Z" fill={P.clothHi} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M 100 240 L 100 340" stroke={ink} strokeWidth="1.2" />
      <circle cx="96" cy="272" r="3" fill="#0c0c10" stroke="#5a5a66" strokeWidth=".8" />
      <path d="M 128 232 L 152 228" stroke="#f6f2ea" strokeWidth="2.4" strokeLinecap="round" />
    </g>;
    case 'haneul': return <g>
      <path d={body} fill={P.cloth} stroke={ink} strokeWidth="1.6" />
      <path d={shade} fill={P.clothSh} opacity=".7" />
      {[40, 60, 80, 120, 140, 160].map((x) => <path key={x} d={`M ${x} 200 C ${x - 2} 250 ${x + 2} 300 ${x} 340`} fill="none" stroke={P.clothSh} strokeOpacity=".45" strokeWidth="1.2" />)}
      <path d="M 78 166 C 84 180 116 180 122 166" fill="none" stroke={P.clothSh} strokeWidth="5" />
      <path d="M 78 166 C 84 180 116 180 122 166" fill="none" stroke={ink} strokeWidth="1.2" />
    </g>;
    case 'no': return <g>
      <path d={body} fill={P.sleeve} stroke={ink} strokeWidth="1.6" />
      <path d="M 82 166 L 100 188 L 118 166 L 124 172 L 104 196 L 100 194 L 96 196 L 76 172 Z" fill="#efe4cc" stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M 18 340 L 22 214 C 24 190 40 176 62 170 C 74 200 86 240 92 340 Z" fill={P.cloth} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M 182 340 L 178 214 C 176 190 160 176 138 170 C 126 200 114 240 108 340 Z" fill={P.clothSh} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="34" y="262" width="34" height="22" rx="2" fill={P.clothSh} stroke={ink} strokeWidth="1.1" />
      <rect x="130" y="262" width="34" height="22" rx="2" fill="#4a453c" stroke={ink} strokeWidth="1.1" />
      <path d="M 140 262 L 142 248" stroke="#2e6ab0" strokeWidth="3" strokeLinecap="round" />
      {[222, 252, 282, 312].map((y) => <circle key={y} cx={86 + (y - 222) * 0.05} cy={y} r="2.6" fill="#4a453c" stroke={ink} strokeWidth=".7" />)}
      {fold('M 96 210 L 98 340')}
    </g>;
  }
}

function Held({ kind, P }: { kind: Hold; P: Pal }) {
  switch (kind) {
    case 'phone': return <g transform="rotate(-8 112 246)"><rect x="100" y="222" width="26" height="46" rx="5" fill="#16161c" stroke={P.ink} strokeWidth="1.3" /><rect x="103" y="226" width="20" height="38" rx="3" fill="#2f4a6e" /><path d="M 105 230 L 121 230" stroke="#9fc4ff" strokeOpacity=".5" strokeWidth="2" /></g>;
    case 'tablet': return <g transform="rotate(4 100 250)"><rect x="70" y="222" width="62" height="46" rx="5" fill="#2e2e38" stroke={P.ink} strokeWidth="1.3" /><rect x="74" y="226" width="54" height="38" rx="2" fill="#f6efe2" />{[234, 242, 250, 258].map((y) => <path key={y} d={`M 80 ${y} L ${118 - (y % 3) * 4} ${y}`} stroke="#b9ab92" strokeWidth="1.2" />)}<path d="M 84 246 L 108 246" stroke="#d0473f" strokeWidth="1.6" /></g>;
    case 'book': return <g transform="rotate(-6 100 250)"><rect x="72" y="222" width="56" height="50" rx="3" fill="#2f74b5" stroke={P.ink} strokeWidth="1.4" /><rect x="72" y="222" width="7" height="50" fill="#235b90" /><path d="M 88 248 C 92 238 112 236 118 244 C 121 241 125 239 128 238 C 128 243 126 246 124 248 C 126 250 128 253 128 258 C 125 256 121 254 118 252 C 112 260 92 258 88 248 Z" fill="#cfe8ff" opacity=".9" /></g>;
    case 'notebook': return <g transform="rotate(5 100 250)"><rect x="74" y="224" width="52" height="44" rx="3" fill="#fbf6ec" stroke={P.ink} strokeWidth="1.3" />{Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => <rect key={`${r}${c}`} x={80 + c * 8.6} y={230 + r * 8.6} width="8.6" height="8.6" fill={(r + c) % 4 === 0 ? '#2b2118' : 'none'} stroke="#b9a988" strokeWidth=".6" />))}<path d="M 120 220 L 132 256" stroke="#f0b93b" strokeWidth="3" strokeLinecap="round" /></g>;
    case 'keys': return <g><circle cx="58" cy="300" r="6" fill="none" stroke="#c8c2b6" strokeWidth="2" /><rect x="52" y="304" width="4" height="14" rx="1" fill="#c8c2b6" /><path d="M 62 306 C 56 312 59 320 68 319 C 76 319 80 314 79 310 C 76 311 74 311 71 309 C 68 311 65 310 62 306 Z" fill="#a8703f" stroke={P.ink} strokeWidth="1" /></g>;
  }
}

function Arms({ pose, P, S, layer }: { pose: Pose; P: Pal; S: Spec; layer: 'behind' | 'front' }) {
  const sl = { fill: P.sleeve, sh: P.sleeveSh, ink: P.ink };
  if (layer === 'behind') {
    if (pose !== 'nape') return null;
    return <g>
      <Sleeve x1={156} y1={190} x2={178} y2={118} w={30} {...sl} />
      <Sleeve x1={178} y1={118} x2={140} y2={70} w={26} {...sl} />
      <Hand x={136} y={66} r={-130} P={P} />
    </g>;
  }
  switch (pose) {
    case 'down': return <g>
      <Sleeve x1={42} y1={192} x2={30} y2={340} w={32} {...sl} />
      <Sleeve x1={158} y1={192} x2={170} y2={340} w={32} {...sl} />
      {S.hold === 'keys' && <Held kind="keys" P={P} />}
    </g>;
    case 'crossed': return <g>
      <Sleeve x1={42} y1={192} x2={30} y2={286} w={30} {...sl} />
      <Sleeve x1={158} y1={192} x2={170} y2={282} w={30} {...sl} />
      <Sleeve x1={30} y1={284} x2={146} y2={262} w={26} {...sl} />
      <Hand x={150} y={262} r={-80} P={P} />
      <Sleeve x1={170} y1={280} x2={56} y2={258} w={26} {...sl} />
      <Hand x={52} y={258} r={80} P={P} flip />
    </g>;
    case 'chin': return <g>
      <Sleeve x1={42} y1={192} x2={34} y2={290} w={30} {...sl} />
      <Sleeve x1={34} y1={290} x2={150} y2={296} w={26} {...sl} />
      <Sleeve x1={158} y1={192} x2={160} y2={300} w={30} {...sl} />
      <Sleeve x1={160} y1={300} x2={118} y2={158} w={24} {...sl} />
      <Hand x={112} y={146} r={-10} P={P} />
    </g>;
    case 'raised': return <g>
      <Sleeve x1={42} y1={192} x2={24} y2={290} w={30} {...sl} />
      <Sleeve x1={24} y1={290} x2={52} y2={170} w={24} {...sl} />
      <Hand x={54} y={152} r={-8} P={P} kind="open" flip />
      <Sleeve x1={158} y1={192} x2={176} y2={290} w={30} {...sl} />
      <Sleeve x1={176} y1={290} x2={148} y2={170} w={24} {...sl} />
      <Hand x={146} y={152} r={8} P={P} kind="open" />
    </g>;
    case 'nape': return <Sleeve x1={42} y1={192} x2={30} y2={340} w={32} {...sl} />;
    case 'hold': return <g>
      <Sleeve x1={42} y1={192} x2={30} y2={296} w={30} {...sl} />
      <Sleeve x1={158} y1={192} x2={170} y2={296} w={30} {...sl} />
      <Sleeve x1={30} y1={294} x2={78} y2={262} w={26} {...sl} />
      <Sleeve x1={170} y1={294} x2={124} y2={262} w={26} {...sl} />
      {S.hold && S.hold !== 'keys' && <Held kind={S.hold} P={P} />}
      <Hand x={76} y={256} r={70} P={P} flip />
      <Hand x={126} y={256} r={-70} P={P} />
    </g>;
  }
}

function Body({ id, expr, young, pose: forced }: { id: Ep1CharId; expr: Ep1Expr; young?: boolean; pose?: Pose }) {
  const S = spec(id, young);
  const P = S.pal;
  const pose = forced ?? POSE_OF[expr] ?? S.pose;
  return (
    <g>
      <Hair id={id} P={P} layer="back" young={young} />
      <Torso id={id} P={P} young={young} />
      <path d="M 89 124 L 88 168 Q 100 175 112 168 L 111 124 Z" fill={P.skin} stroke={P.ink} strokeWidth="1.3" />
      <path d="M 89 126 L 100 141 L 111 126 L 111 138 L 104 150 L 111 160 L 111.6 168 Q 106 171 102 171 L 104 150 L 89 136 Z" fill={P.skinSh} />
      {id === 'haneul' && <g>
        <path d="M 70 176 C 76 194 124 194 130 176" fill="none" stroke="#22252e" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="68" cy="176" rx="11" ry="8" fill="#22252e" transform="rotate(-20 68 176)" /><ellipse cx="132" cy="176" rx="11" ry="8" fill="#22252e" transform="rotate(20 132 176)" />
        <ellipse cx="68" cy="175" rx="6.5" ry="4.4" fill="#5a6378" transform="rotate(-20 68 175)" /><ellipse cx="132" cy="175" rx="6.5" ry="4.4" fill="#5a6378" transform="rotate(20 132 175)" />
      </g>}
      <Arms pose={pose} P={P} S={S} layer="behind" />
      <Head id={id} e={expr} young={young} />
      <Arms pose={pose} P={P} S={S} layer="front" />
    </g>
  );
}

/** A face portrait (head and shoulders, square). Hands show only when the expression needs them. */
export function Portrait({ id, expr = 'neutral', size = 64, young, className, title }: { id: Ep1CharId; expr?: Ep1Expr; size?: number; young?: boolean; className?: string; title?: string }) {
  const svg = <PortraitSvg id={id} expr={expr} size={size} young={young} className={className} title={title} />;
  if (young) return svg;
  return <Pic src={portraitSrc(id, expr)} fallback={svg} alt={title} className={`block shrink-0 ${className ?? ''}`} style={{ width: size, height: size }} eager={size >= 120} />;
}

/** The code-drawn portrait (the image's fallback, and the young faces in old photos). */
function PortraitSvg({ id, expr = 'neutral', size = 64, young, className, title }: { id: Ep1CharId; expr?: Ep1Expr; size?: number; young?: boolean; className?: string; title?: string }) {
  return (
    <svg viewBox="22 24 156 156" width={size} height={size} className={className} role="img" aria-label={title}>
      <Body id={id} expr={expr} young={young} pose={expr === 'shock' || expr === 'think' || expr === 'nervous' ? undefined : 'down'} />
    </svg>
  );
}

/** A half body for scenes. */
export function HalfBody({ id, expr = 'neutral', height = 220, young, className, pose }: { id: Ep1CharId; expr?: Ep1Expr; height?: number; young?: boolean; className?: string; pose?: Pose }) {
  const svg = (
    <svg viewBox="0 10 200 330" height={height} width={(height * 200) / 330} className={className} aria-hidden>
      <Body id={id} expr={expr} young={young} pose={pose} />
    </svg>
  );
  if (young) return svg;
  // the drawn figure is head to toe on a little floor patch: show it down to the shins, which also hides the patch
  const full = height / 0.86;
  return <span className={`block overflow-hidden ${className ?? ''}`} style={{ height, width: full * FULL_RATIO[id] }}><Pic src={fullSrc(id)} fallback={svg} className="block max-w-none" style={{ height: full, width: full * FULL_RATIO[id] }} /></span>;
}

/** A half body as an SVG group inside a bigger SVG: (x, y) = top-left, s = scale of a 100 × 170 box. */
export function Figure({ id, expr = 'neutral', x, y, s, young, flip, pose }: { id: Ep1CharId; expr?: Ep1Expr; x: number; y: number; s: number; young?: boolean; flip?: boolean; pose?: Pose }) {
  const k = s * 0.5;
  const t = flip ? `translate(${x + 100 * s} ${y}) scale(${-k} ${k})` : `translate(${x} ${y}) scale(${k})`;
  return <g transform={t}><Body id={id} expr={expr} young={young} pose={pose} /></g>;
}
