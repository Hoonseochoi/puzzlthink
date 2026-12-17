// Weekly banner skins for the home's banners (owner 12/16: "회차별 배너 디자인이 달라지도록 … 썸네일 바꾸듯이").
//
// Every banner picks a LOOK (gradient angle, background pattern, glow layout, a small decorative motif) and a PALETTE
// (its own colours) from a week number, cycling: the 피스 경쟁전 banner by its piece week, the 헬모드 banner by its
// 블랙피스 week, every other banner by the site week (Wednesday 00:00 KST, the same count as the piece week).
// Each banner starts at a different look, so no two banners share a pattern in the same week.
//
// CSS only (gradients and tiny inline SVG patterns, nothing drawn per request), and nothing here changes a size:
// the skin is painted behind the text. Colours are checked for WCAG AA (node scripts/banner-skins/contrast.ts): the
// accent is small text on the background (≥ 4.5), `ink` is the text on accent buttons (≥ 4.5), and the white/75 sub
// text keeps ≥ 4.5 where a glow (≤ 20% under text) and the faded pattern sit under it.
//
// To add a week: append a LOOK and one palette per kind (keep the lists the same length), then run the contrast check.

export type Pattern = 'dots' | 'grid' | 'diagonal' | 'rings' | 'waves' | 'zigzag' | 'stars' | 'checker';
export type GlowLayout = 'tr' | 'bl' | 'center' | 'split';
export type Motif = 'none' | 'frame' | 'stripeTop' | 'stripeLeft' | 'corner';
export type Look = { name: string; angle: number; pattern: Pattern; glow: GlowLayout; motif: Motif; sweep: boolean };

export const LOOKS: Look[] = [
  { name: 'classic', angle: 135, pattern: 'dots', glow: 'tr', motif: 'none', sweep: false },
  { name: 'blueprint', angle: 160, pattern: 'grid', glow: 'bl', motif: 'frame', sweep: false },
  { name: 'rays', angle: 120, pattern: 'diagonal', glow: 'split', motif: 'stripeTop', sweep: false },
  { name: 'orbit', angle: 145, pattern: 'rings', glow: 'tr', motif: 'corner', sweep: false },
  { name: 'tide', angle: 115, pattern: 'waves', glow: 'center', motif: 'none', sweep: true },
  { name: 'zigzag', angle: 150, pattern: 'zigzag', glow: 'bl', motif: 'stripeLeft', sweep: false },
  { name: 'night', angle: 135, pattern: 'stars', glow: 'split', motif: 'frame', sweep: false },
  { name: 'tiles', angle: 125, pattern: 'checker', glow: 'center', motif: 'corner', sweep: true },
];

/** [from, to, accent, ink?]: the background runs from → to; accent = eyebrow, chips, buttons; ink = text on accent. */
export type Palette = readonly [from: string, to: string, accent: string, ink?: string];
/** Heroes: [from, to, glowA (top left), glowB (bottom right)]; their text stays white. */
export type HeroPalette = readonly [from: string, to: string, glowA: string, glowB: string];

export type BannerKind = 'crime' | 'crime1' | 'prop' | 'hell' | 'piece' | 'open' | 'liar' | 'fresh';
export type HeroKind = 'region' | 'liarHero';

const DARK_INK = '#17201e';

/** Index 0 of each list is the banner's original colours. */
export const PALETTES: Record<'crime' | 'prop' | 'hell' | 'piece' | 'open' | 'liar' | 'fresh', readonly Palette[]> = {
  crime: [
    ['#3a1410', '#0b0a0e', '#ffb547'], // original: noir and amber
    ['#2b1a08', '#0a0907', '#ffd36e'], // gold noir
    ['#3b0d1c', '#0c0609', '#ff9db0'], // wine and rose
    ['#0f2a2e', '#060b0e', '#7fe3d4'], // teal noir
    ['#1d1838', '#08070f', '#c9b6ff'], // violet noir
    ['#33240f', '#0d0a06', '#f2c48d'], // sepia
    ['#0e1b33', '#05080f', '#9cc8ff'], // midnight
    ['#2a2a2a', '#0a0a0a', '#f5f0e1'], // black and ivory
  ],
  prop: [
    ['#2a1670', '#0d0a1c', '#c9b6ff'],
    ['#0f2f5c', '#070d1c', '#8fd0ff'],
    ['#0d3026', '#06110d', '#8ff0c4'],
    ['#4a1350', '#12061a', '#ffaef0'],
    ['#1c2a6e', '#0a0d22', '#b8c4ff'],
    ['#3d2a08', '#120c04', '#ffd98a'],
    ['#0a2f38', '#041318', '#86ecff'],
    ['#3a1030', '#110612', '#ffb1c8'],
  ],
  hell: [
    ['#2a0812', '#07060a', '#ff3355', '#0b0507'], // original: blood red
    ['#2e0a26', '#08050a', '#ff4fd8', '#0b0507'], // magenta
    ['#2e1006', '#0a0605', '#ff7a3d', '#0b0507'], // ember
    ['#1f0a33', '#07050c', '#c77dff', '#0b0507'], // violet
    ['#2b0a0a', '#050303', '#ff6464', '#0b0507'], // deep red
    ['#0d2214', '#040806', '#7dff8a', '#0b0507'], // toxic
    ['#0c1630', '#04060c', '#7fb2ff', '#0b0507'], // frozen hell
    ['#2a1f05', '#080603', '#ffcc33', '#0b0507'], // black gold
  ],
  piece: [
    ['#2c2a14', '#17201e', '#ffd36e'], // original: brass
    ['#14302a', '#0a1714', '#ffe08a'], // emerald gold
    ['#2e1a10', '#120b07', '#ffc27a'], // bronze
    ['#13213a', '#080d18', '#ffd36e'], // navy gold
    ['#2c1426', '#100710', '#ffcf8f'], // wine gold
    ['#1c2b14', '#0b1208', '#d8f27a'], // forest lime
    ['#262626', '#0e0e0e', '#ffe7a3'], // graphite
    ['#0f2c33', '#061316', '#ffd36e'], // teal gold
  ],
  open: [
    ['#1b1f4a', '#0e1020', '#8f9bff', '#0e1020'], // original: indigo
    ['#0f3340', '#081418', '#7fe0f0'],
    ['#3a1530', '#140812', '#ff9fd0'],
    ['#123824', '#08140d', '#8fe8a8'],
    ['#3a2a10', '#140e06', '#ffcf7a'],
    ['#26164a', '#0e0920', '#c3a6ff'],
    ['#3a1414', '#140707', '#ff9f8f'],
    ['#162a4a', '#080f1c', '#9fc4ff'],
  ],
  liar: [
    ['#2c1f5c', '#120e22', '#a98bff', '#1a1030'], // original: violet
    ['#1f2f5c', '#0c1022', '#8fb4ff'],
    ['#4a1f4a', '#160a16', '#ff9fe8'],
    ['#0f3030', '#071414', '#7fe8dc'],
    ['#3d1f14', '#140a06', '#ffb08a'],
    ['#2a2a5c', '#0e0e22', '#b8b8ff'],
    ['#3a1030', '#12060f', '#ff8fb8'],
    ['#1a301a', '#0a140a', '#a8f08f'],
  ],
  // 「✨ 새로 나온 게임」 under today's pick (owner 12/17). Shown the same week as region[i + 2] (the hero right above it),
  // so each entry is picked to stand apart from that one: teal under wine, plum under navy, navy under gold …
  fresh: [
    ['#0c3030', '#061414', '#7ff0d0'], // teal
    ['#3a1a4a', '#120a1a', '#ffb86b'], // plum and apricot
    ['#1a2a5a', '#0a0e22', '#9fd0ff'], // navy
    ['#4a1530', '#14060e', '#ff9fc8'], // rose
    ['#1a3012', '#0a1406', '#c8f07a'], // forest lime
    ['#2a1a5a', '#0e0a22', '#d0b8ff'], // violet
    ['#3a1f0f', '#120a05', '#ffc27a'], // bronze
    ['#332a10', '#121006', '#ffe08a'], // gold
  ],
};

export const HERO_PALETTES: Record<HeroKind, readonly HeroPalette[]> = {
  region: [
    ['#2c1a6b', '#0c0a22', 'rgba(255,31,107,.35)', 'rgba(0,205,253,.28)'], // original
    ['#0f3a4a', '#06121a', 'rgba(0,229,160,.24)', 'rgba(255,170,40,.25)'],
    ['#4a1238', '#14060f', 'rgba(255,120,60,.32)', 'rgba(150,110,255,.28)'],
    ['#12305e', '#070d20', 'rgba(120,200,255,.32)', 'rgba(255,60,140,.25)'],
    ['#3a2a0a', '#120c04', 'rgba(255,200,60,.30)', 'rgba(60,220,200,.25)'],
    ['#1a3a1f', '#08140a', 'rgba(160,255,80,.20)', 'rgba(255,80,160,.25)'],
    ['#38124a', '#0f0614', 'rgba(255,80,220,.32)', 'rgba(80,200,255,.26)'],
    ['#2a2a3a', '#0a0a12', 'rgba(255,255,255,.16)', 'rgba(255,31,107,.30)'],
  ],
  liarHero: [
    ['#3f2a92', '#21144d', 'rgba(217,200,255,.16)', 'rgba(36,20,87,.9)'], // the original lavender, deeper for AA under white text
    ['#283690', '#10164a', 'rgba(190,215,255,.16)', 'rgba(14,20,70,.9)'],
    ['#6a265e', '#2c0b29', 'rgba(255,200,240,.16)', 'rgba(50,10,45,.9)'],
    ['#124a46', '#092321', 'rgba(190,255,245,.14)', 'rgba(8,36,34,.9)'],
    ['#743524', '#30140c', 'rgba(255,215,190,.14)', 'rgba(50,20,10,.9)'],
    ['#32367e', '#14163c', 'rgba(215,215,255,.16)', 'rgba(20,20,60,.9)'],
    ['#72233f', '#2c0b1a', 'rgba(255,200,215,.16)', 'rgba(52,12,28,.9)'],
    ['#264a20', '#0f230c', 'rgba(220,255,200,.14)', 'rgba(16,40,12,.9)'],
  ],
};

/** Which palette list a banner uses and where in the cycle it starts. */
const KIND: Record<BannerKind, { palettes: keyof typeof PALETTES; offset: number }> = {
  crime: { palettes: 'crime', offset: 0 },
  crime1: { palettes: 'crime', offset: 4 },
  prop: { palettes: 'prop', offset: 2 },
  hell: { palettes: 'hell', offset: 6 }, // its week runs one behind the site week, so this lands on the free look
  piece: { palettes: 'piece', offset: 3 },
  open: { palettes: 'open', offset: 6 },
  liar: { palettes: 'liar', offset: 1 },
  // Every look is taken; this shares 헬모드's (which runs a week behind, see above), whose blood-red race card sits
  // away from it, and stays off the region hero's look right above it.
  fresh: { palettes: 'fresh', offset: 5 },
};
const HERO_OFFSET: Record<HeroKind, number> = { region: 7, liarHero: 7 };

const mod = (n: number, m: number) => ((n % m) + m) % m;

export type Skin = { week: number; look: Look; from: string; to: string; accent: string; ink: string; bg: string };
export type HeroSkin = { week: number; look: Look; bg: string };

/** A banner's skin for a week (1W, 2W …). Week w and w + 8 look the same. */
export function bannerSkin(kind: BannerKind, week: number): Skin {
  const k = KIND[kind];
  const list = PALETTES[k.palettes];
  const look = LOOKS[mod(week + k.offset, LOOKS.length)];
  const [from, to, accent, ink = DARK_INK] = list[mod(week + k.offset, list.length)];
  return { week, look, from, to, accent, ink, bg: `linear-gradient(${look.angle}deg, ${from} 0%, ${to} 70%)` };
}

/** A today's-pick hero's skin for a week. */
export function heroSkin(kind: HeroKind, week: number): HeroSkin {
  const list = HERO_PALETTES[kind];
  const i = mod(week + HERO_OFFSET[kind], list.length);
  const [from, to, a, b] = list[i];
  const look = LOOKS[mod(week + HERO_OFFSET[kind], LOOKS.length)];
  return { week, look, bg: `radial-gradient(110% 90% at 0% 0%, ${a} 0%, transparent 55%), radial-gradient(90% 80% at 100% 100%, ${b} 0%, transparent 60%), linear-gradient(${look.angle}deg, ${from} 0%, ${to} 100%)` };
}

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;

/** The pattern layer of a look: background-image and size, white at low opacity. */
export const PATTERN_CSS: Record<Pattern, { backgroundImage: string; backgroundSize?: string }> = {
  dots: { backgroundImage: 'radial-gradient(rgba(255,255,255,.55) 1px, transparent 1.4px)', backgroundSize: '14px 14px' },
  grid: { backgroundImage: 'linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)', backgroundSize: '18px 18px' },
  diagonal: { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.11) 0 2px, transparent 2px 12px)' },
  rings: { backgroundImage: 'repeating-radial-gradient(circle at 100% 0%, rgba(255,255,255,.13) 0 1.5px, transparent 1.5px 15px)' },
  waves: { backgroundImage: svg("<path d='M0 8 Q10 0 20 8 T40 8' fill='none' stroke='#fff' stroke-opacity='.22' stroke-width='1.5'/>", 40, 16), backgroundSize: '40px 16px' },
  zigzag: { backgroundImage: svg("<path d='M0 10 L10 3 L20 10' fill='none' stroke='#fff' stroke-opacity='.2' stroke-width='1.5'/>", 20, 13), backgroundSize: '20px 13px' },
  stars: { backgroundImage: svg("<circle cx='8' cy='10' r='1' fill='#fff' fill-opacity='.6'/><circle cx='40' cy='22' r='.8' fill='#fff' fill-opacity='.45'/><circle cx='24' cy='46' r='1.2' fill='#fff' fill-opacity='.55'/><circle cx='52' cy='52' r='.7' fill='#fff' fill-opacity='.4'/><path d='M46 6 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z' fill='#fff' fill-opacity='.55'/>", 60, 60), backgroundSize: '60px 60px' },
  checker: { backgroundImage: 'conic-gradient(rgba(255,255,255,.08) 25%, transparent 0 50%, rgba(255,255,255,.08) 0 75%, transparent 0)', backgroundSize: '22px 22px' },
};
