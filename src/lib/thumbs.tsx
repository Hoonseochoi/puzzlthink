// Draws the preview picture of any page key (src/lib/thumbKeys.ts) at any size: game pages use their own card
// (the `render` their opengraph-image.tsx exports); guides, articles and show pages put their own words on the card
// of the game they are about; pages with no game get a topic drawing. Server only: /api/thumb uses it.
import { DevilEmblem, GeniusEmblem, SocietyEmblem } from '@/components/showHub/Emblems';
import { ImageResponse } from 'next/og';
import { GAMES, type GameId } from './gameCatalog';
import { JanggiTile, SlitherBoardArt, SlitherSeasonArt, SudokuMini, THUMB_SIZE, ThumbCard, WallGoBoardArt, fontsFor, loadFont, ogText, type CardOver, type ThumbRatio } from './og';
import { RECAP_INK, recapScene } from './recapScene';
import { GAME_THUMBS, HUB_THUMBS } from './thumbKeys';
import { cubeArticle } from '@/content/cube';
import { guideByGame } from '@/content/guides';
import { articleBySlug as gtBySlug } from '@/content/game-theory';
import { devlogBySlug } from '@/content/devlog';
import { articleBySlug as wikiBySlug } from '@/content/encyclopedia';
import { gameBySlugs, showBySlug, upcomingBySlug } from '@/content/shows';
import { variantBySlug } from '@/content/sudoku-lab';
import { articleBySlug as jobArticle } from '@/content/job/articles';
import { examById as jobExam } from '@/content/job/exams';
import { typeInfo as jobType } from '@/content/job/info';
import { mockById as jobMock } from '@/content/job/mocks';

type Params = { params: Promise<{ locale: string }> };
type Render = (props: Params, ratio?: ThumbRatio, over?: CardOver) => Promise<Response>;

const GAME_RENDERS: Record<(typeof GAME_THUMBS)[number], () => Promise<Render>> = {
  '2048': () => import('@/app/[locale]/2048/opengraph-image').then((m) => m.render),
  binairo: () => import('@/app/[locale]/binairo/opengraph-image').then((m) => m.render),
  'black-white-2': () => import('@/app/[locale]/black-white-2/opengraph-image').then((m) => m.render),
  'black-white': () => import('@/app/[locale]/black-white/opengraph-image').then((m) => m.render),
  'blind-gomoku': () => import('@/app/[locale]/blind-gomoku/opengraph-image').then((m) => m.render),
  'block-stack': () => import('@/app/[locale]/block-stack/opengraph-image').then((m) => m.render),
  'card-janggi': () => import('@/app/[locale]/card-janggi/opengraph-image').then((m) => m.render),
  'choice-holdem': () => import('@/app/[locale]/choice-holdem/opengraph-image').then((m) => m.render),
  'color-link-duel': () => import('@/app/[locale]/color-link-duel/opengraph-image').then((m) => m.render),
  'color-link': () => import('@/app/[locale]/color-link/opengraph-image').then((m) => m.render),
  'equation-signal': () => import('@/app/[locale]/equation-signal/opengraph-image').then((m) => m.render),
  'equation-tower': () => import('@/app/[locale]/equation-tower/opengraph-image').then((m) => m.render),
  'flip-omok': () => import('@/app/[locale]/flip-omok/opengraph-image').then((m) => m.render),
  'fog-slither': () => import('@/app/[locale]/fog-slither/opengraph-image').then((m) => m.render),
  'four-three': () => import('@/app/[locale]/four-three/opengraph-image').then((m) => m.render),
  'gold-silver-bronze': () => import('@/app/[locale]/gold-silver-bronze/opengraph-image').then((m) => m.render),
  gradation: () => import('@/app/[locale]/gradation/opengraph-image').then((m) => m.render),
  gyulhap: () => import('@/app/[locale]/gyulhap/opengraph-image').then((m) => m.render),
  heavy13: () => import('@/app/[locale]/heavy13/opengraph-image').then((m) => m.render),
  hell: () => import('@/app/[locale]/hell/opengraph-image').then((m) => m.render),
  'hex-slitherlink': () => import('@/app/[locale]/hex-slitherlink/opengraph-image').then((m) => m.render),
  hexagon: () => import('@/app/[locale]/hexagon/opengraph-image').then((m) => m.render),
  'hidden-word-liar': () => import('@/app/[locale]/hidden-word-liar/opengraph-image').then((m) => m.render),
  'hidden-word-plus': () => import('@/app/[locale]/hidden-word-plus/opengraph-image').then((m) => m.render),
  'hidden-word': () => import('@/app/[locale]/hidden-word/opengraph-image').then((m) => m.render),
  'hit-stay': () => import('@/app/[locale]/hit-stay/opengraph-image').then((m) => m.render),
  hitori: () => import('@/app/[locale]/hitori/opengraph-image').then((m) => m.render),
  'indian-poker': () => import('@/app/[locale]/indian-poker/opengraph-image').then((m) => m.render),
  janggi: () => import('@/app/[locale]/janggi/opengraph-image').then((m) => m.render),
  kakuro: () => import('@/app/[locale]/kakuro/opengraph-image').then((m) => m.render),
  parking: () => import('@/app/[locale]/parking/opengraph-image').then((m) => m.render),
  'ox-quiz': () => import('@/app/[locale]/ox-quiz/opengraph-image').then((m) => m.render),
  'puzzle-half': () => import('@/app/[locale]/puzzle-half/opengraph-image').then((m) => m.render),
  'puzzle-cube': () => import('@/app/[locale]/puzzle-cube/opengraph-image').then((m) => m.render),
  'ice-delivery': () => import('@/app/[locale]/ice-delivery/opengraph-image').then((m) => m.render),
  'puzzle-snug': () => import('@/app/[locale]/puzzle-snug/opengraph-image').then((m) => m.render),
  kenken: () => import('@/app/[locale]/kenken/opengraph-image').then((m) => m.render),
  'light-up': () => import('@/app/[locale]/light-up/opengraph-image').then((m) => m.render),
  'laser-janggi': () => import('@/app/[locale]/laser-janggi/opengraph-image').then((m) => m.render),
  'magic-square': () => import('@/app/[locale]/magic-square/opengraph-image').then((m) => m.render),
  masyu: () => import('@/app/[locale]/masyu/opengraph-image').then((m) => m.render),
  'mine-of-oblivion': () => import('@/app/[locale]/mine-of-oblivion/opengraph-image').then((m) => m.render),
  monorail: () => import('@/app/[locale]/monorail/opengraph-image').then((m) => m.render),
  'mystery-sign': () => import('@/app/[locale]/mystery-sign/opengraph-image').then((m) => m.render),
  'nemo-count': () => import('@/app/[locale]/nemo-count/opengraph-image').then((m) => m.render),
  'nine-mens-morris': () => import('@/app/[locale]/nine-mens-morris/opengraph-image').then((m) => m.render),
  nonogram: () => import('@/app/[locale]/nonogram/opengraph-image').then((m) => m.render),
  nurikabe: () => import('@/app/[locale]/nurikabe/opengraph-image').then((m) => m.render),
  'one-stroke': () => import('@/app/[locale]/one-stroke/opengraph-image').then((m) => m.render),
  'piggy-bank': () => import('@/app/[locale]/piggy-bank/opengraph-image').then((m) => m.render),
  play: () => import('@/app/[locale]/play/opengraph-image').then((m) => m.render),
  'point-omok': () => import('@/app/[locale]/point-omok/opengraph-image').then((m) => m.render),
  'proposition-go': () => import('@/app/[locale]/proposition-go/opengraph-image').then((m) => m.render),
  'russian-janggi': () => import('@/app/[locale]/russian-janggi/opengraph-image').then((m) => m.render),
  'russian-roulette': () => import('@/app/[locale]/russian-roulette/opengraph-image').then((m) => m.render),
  slitherlink: () => import('@/app/[locale]/slitherlink/opengraph-image').then((m) => m.render),
  'sniper-holdem': () => import('@/app/[locale]/sniper-holdem/opengraph-image').then((m) => m.render),
  'star-battle': () => import('@/app/[locale]/star-battle/opengraph-image').then((m) => m.render),
  'three-doors': () => import('@/app/[locale]/three-doors/opengraph-image').then((m) => m.render),
  'three-story-omok': () => import('@/app/[locale]/three-story-omok/opengraph-image').then((m) => m.render),
  'time-auction': () => import('@/app/[locale]/time-auction/opengraph-image').then((m) => m.render),
  'two-sided-poker': () => import('@/app/[locale]/two-sided-poker/opengraph-image').then((m) => m.render),
  'wallgo-2': () => import('@/app/[locale]/wallgo-2/opengraph-image').then((m) => m.render),
  wallgo: () => import('@/app/[locale]/wallgo/opengraph-image').then((m) => m.render),
};
const hasCard = (slug: string): slug is keyof typeof GAME_RENDERS => Object.prototype.hasOwnProperty.call(GAME_RENDERS, slug);

/** The card slug of a catalog game ('/wallgo' → 'wallgo'), when it has a card. */
const slugOf = (id: GameId | undefined) => {
  const slug = GAMES.find((g) => g.id === id)?.href.slice(1);
  return slug && hasCard(slug) ? slug : null;
};

// ---------- topic drawings (pages with no game of their own) ----------

/** A glossy stone with eyes, the site's character (black, white or a colour). */
function Stone({ size, tone }: { size: number; tone: 'black' | 'white' | string }) {
  const bg = tone === 'black' ? 'radial-gradient(circle at 34% 28%, #6a6d77, #22242b 52%, #050507)' : tone === 'white' ? 'radial-gradient(circle at 34% 28%, #ffffff, #eeebe4 55%, #b9b4a9)' : `radial-gradient(circle at 34% 28%, #ffffff, ${tone} 40%, ${tone} 70%, #20131a 140%)`;
  const eye = tone === 'white' ? '#17201e' : '#ffffff';
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, borderRadius: 999, background: bg, boxShadow: '0 8px 16px rgba(0,0,0,0.35)' }}>
      <div style={{ position: 'absolute', left: size * 0.3, top: size * 0.3, width: size * 0.13, height: size * 0.24, borderRadius: 99, background: eye }} />
      <div style={{ position: 'absolute', left: size * 0.57, top: size * 0.3, width: size * 0.13, height: size * 0.24, borderRadius: 99, background: eye }} />
    </div>
  );
}

/** 게임 이론: the prisoner's dilemma as a 2×2 payoff table, black stone against white, the equilibrium cell lit. */
function MatrixArt({ en }: { en: boolean }) {
  const cells = [['3, 3', '0, 5'], ['5, 0', '1, 1']];
  const head = en ? ['Trust', 'Betray'] : ['협력', '배신'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: 22, borderRadius: 26, background: '#f7f2e8', border: '4px solid #17201e', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', width: 110, height: 96, alignItems: 'center', justifyContent: 'center' }}><Stone size={64} tone="black" /></div>
        {head.map((h) => <div key={h} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 130, gap: 6 }}><Stone size={44} tone="white" /><div style={{ display: 'flex', fontSize: 24, fontWeight: 900, color: '#17201e' }}>{h}</div></div>)}
      </div>
      {cells.map((row, r) => (
        <div key={r} style={{ display: 'flex', marginTop: 10 }}>
          <div style={{ display: 'flex', width: 110, alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: '#17201e' }}>{head[r]}</div>
          {row.map((v, c) => {
            const eq = r === 1 && c === 1;
            return <div key={c} style={{ display: 'flex', width: 120, height: 104, margin: '0 5px', borderRadius: 18, alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 900, background: eq ? '#ff4d5e' : '#ffffff', color: eq ? '#ffffff' : '#17201e', border: eq ? '4px solid #17201e' : '3px solid #d9cdb8' }}>{v}</div>;
          })}
        </div>
      ))}
    </div>
  );
}

/** 개발 blog: an editor window with coloured code lines and our red stone peeking over it. */
function DevArt() {
  const lines: [number, string][] = [[0, '#ff7b72'], [1, '#79c0ff'], [2, '#a5d6ff'], [1, '#d2a8ff'], [2, '#7ee787'], [2, '#ffa657'], [1, '#79c0ff'], [0, '#ff7b72']];
  const widths = [180, 240, 150, 210, 260, 130, 200, 90];
  return (
    <div style={{ display: 'flex', position: 'relative', width: 400, height: 360, paddingTop: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 400, height: 320, borderRadius: 24, background: '#0d1117', border: '4px solid #30363d', boxShadow: '0 20px 40px rgba(0,0,0,0.45)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, padding: '14px 18px', background: '#161b22' }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ display: 'flex', width: 16, height: 16, borderRadius: 99, background: c }} />)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '20px 24px' }}>
          {lines.map(([indent, color], i) => <div key={i} style={{ display: 'flex', marginLeft: indent * 30, width: widths[i], height: 14, borderRadius: 7, background: color, opacity: 0.9 }} />)}
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', right: 22, top: 0 }}><Stone size={96} tone="#e0283a" /></div>
    </div>
  );
}

/** 보드게임 백과: a corner of a 바둑 board with stones, two 장기 pieces and a die leaning on it. */
function ShelfArt() {
  const n = 6, cell = 56, stones: [number, number, 'black' | 'white'][] = [[1, 1, 'black'], [1, 2, 'white'], [2, 2, 'black'], [2, 3, 'white'], [3, 1, 'white'], [3, 3, 'black'], [2, 1, 'black']];
  return (
    <div style={{ display: 'flex', position: 'relative', width: 410, height: 410 }}>
      <div style={{ display: 'flex', position: 'relative', width: 360, height: 360, borderRadius: 18, background: 'linear-gradient(135deg, #e7c27a, #c99a4a)', border: '4px solid #6b4a1e', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
        {Array.from({ length: n }, (_, i) => <div key={`v${i}`} style={{ position: 'absolute', left: 30 + i * cell, top: 30, width: 2, height: cell * (n - 1), background: '#5a3d14' }} />)}
        {Array.from({ length: n }, (_, i) => <div key={`h${i}`} style={{ position: 'absolute', top: 30 + i * cell, left: 30, height: 2, width: cell * (n - 1), background: '#5a3d14' }} />)}
        {stones.map(([r, c, t]) => <div key={`${r}${c}`} style={{ display: 'flex', position: 'absolute', left: 30 + c * cell - 24, top: 30 + r * cell - 24 }}><Stone size={48} tone={t} /></div>)}
      </div>
      <div style={{ display: 'flex', position: 'absolute', right: 0, bottom: 34, transform: 'rotate(8deg)' }}><JanggiTile glyph="將" color="#e0283a" size={104} /></div>
      <div style={{ display: 'flex', position: 'absolute', right: 96, bottom: 0, transform: 'rotate(-10deg)' }}><JanggiTile glyph="卒" color="#1f7a5a" size={84} /></div>
    </div>
  );
}

/** 취업띵크: an OMR answer card with one bubble taken by our black stone. */
function JobArt() {
  return (
    <div style={{ display: 'flex', position: 'relative', width: 400, height: 420, paddingLeft: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 320, height: 420, borderRadius: 26, background: '#fffdf6', border: '5px solid #14203a', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', height: 62, background: '#2f5bd3' }} />
        {[0, 1, 2, 3].map((r) => (
          <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 20, height: 84, paddingRight: 20 }}>
            <div style={{ display: 'flex', width: 26, height: 12, background: '#14203a' }} />
            {[0, 1, 2, 3, 4].map((c) => <div key={c} style={{ display: 'flex', width: 30, height: 52, borderRadius: 20, border: '4px solid #2f5bd3', background: (r === 0 && c === 1) || (r === 3 && c === 2) ? '#14203a' : '#fffdf6' }} />)}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', position: 'absolute', right: 6, top: 150 }}><Stone size={150} tone="black" /></div>
    </div>
  );
}
const JOB_LOOK = { accent: '#8fb2ff', glow: 'rgba(47,91,211,0.34)' };

/** 서바이벌 게임: three stones under a spotlight on a stage, the show or game name on the floor. */
function StageArt({ name, color }: { name?: string; color: string }) {
  const size = name ? Math.max(40, Math.min(76, Math.floor(380 / Math.max(3, [...name].length * 0.92)))) : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', position: 'relative', width: 420, height: 420, borderRadius: 30, background: '#0c0a12', border: `4px solid ${color}`, overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 60, top: -40, width: 300, height: 420, backgroundImage: `radial-gradient(ellipse 50% 100% at 50% 0%, rgba(255,255,255,0.32), rgba(255,255,255,0) 75%)` }} />
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, marginBottom: name ? 26 : 70 }}>
        <Stone size={92} tone="black" /><Stone size={120} tone={color} /><Stone size={92} tone="white" />
      </div>
      {name ? <div style={{ display: 'flex', justifyContent: 'center', width: '100%', padding: '18px 20px 26px', background: color, color: '#ffffff', fontSize: size, fontWeight: 900, letterSpacing: -1.5, textAlign: 'center', wordBreak: 'keep-all', lineHeight: 1.1 }}>{name}</div> : null}
    </div>
  );
}

/** What each card size scales a drawing to (CardArt in src/lib/og.tsx). */
const DOORS_BOX: Record<ThumbRatio, number> = { tile: 420, og: 470.4, '16x9': 504, '1x1': 760, '4x3': 580 };
/**
 * /shows: its three doors, each in its show's colours, with the show's own stone (src/components/showHub/Emblems.tsx).
 * Drawn at the card's final size: an SVG inside a scaled box is cut to its unscaled place by the image library.
 */
function DoorsArt({ box }: { box: number }) {
  const k = box / 440, px = (n: number) => Math.round(n * k);
  const door = (bg: string, edge: string, top: number, r: number, h: number, emblem: React.ReactNode) => (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: px(138), height: px(h), paddingBottom: px(14), borderRadius: `${px(top)}px ${px(top)}px ${px(r)}px ${px(r)}px`, border: `${px(5)}px solid ${edge}`, backgroundImage: bg }}>{emblem}</div>
  );
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: px(10) }}>
      {door('linear-gradient(180deg, #1d0509 0%, #8c1022 60%, #ff6a3a 100%)', '#ff4a38', 69, 10, 330, DevilEmblem({ uid: 'og-d', size: px(122) }))}
      {door('linear-gradient(180deg, #0a2a1e 0%, #2a7d5b 100%)', '#e6bd66', 10, 10, 384, GeniusEmblem({ uid: 'og-g', size: px(122) }))}
      {door('linear-gradient(180deg, #ffc22e 0%, #f6e7c4 100%)', '#16130f', 4, 4, 330, SocietyEmblem({ uid: 'og-s', size: px(116) }))}
    </div>
  );
}

/** The home picture: four boards from the most played games in a 2×2. */
function HomeArt() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', width: 430, gap: 20 }}>
      <div style={{ display: 'flex', width: 205, height: 205, alignItems: 'center', justifyContent: 'center' }}><SlitherSeasonArt size={176} /></div>
      <div style={{ display: 'flex', width: 205, height: 205, alignItems: 'center', justifyContent: 'center' }}><WallGoBoardArt size={176} /></div>
      <div style={{ display: 'flex', width: 205, height: 205, alignItems: 'center', justifyContent: 'center' }}><SudokuMini size={184} /></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', width: 205, height: 205, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 14, borderRadius: 18, background: '#0f1116', border: '3px solid rgba(232,193,112,0.6)' }}>
        <JanggiTile glyph="王" color="#17c39a" size={76} /><JanggiTile glyph="將" color="#17c39a" size={76} /><JanggiTile glyph="子" color="#ff5b3a" size={76} /><JanggiTile glyph="王" color="#ff5b3a" size={76} />
      </div>
    </div>
  );
}

/** A card with a topic drawing instead of a game's. */
async function topicCard(ratio: ThumbRatio, c: { kicker: string; title: string; sub: string; modes: string[]; badge?: string }, look: { accent: string; glow: string; art: React.ReactNode; hanja?: string; extra?: string; artBox?: number }) {
  const fonts = await fontsFor(ogText(c, `${c.badge ?? ''}${look.extra ?? ''}0123456789,`), look.hanja ?? '');
  return new ImageResponse(<ThumbCard ratio={ratio} {...c} accent={look.accent} glow={look.glow} art={look.art} artBox={look.artBox} />, { ...THUMB_SIZE[ratio], fonts });
}

/** 나의 퍼즐 결산: one picture for everybody (the numbers of a member are only ever drawn in their own browser). */
async function recapCard(ratio: ThumbRatio, en: boolean) {
  const { width: w, height: h } = THUMB_SIZE[ratio], u = Math.min(w / 1200, h / 630);
  const title = en ? 'My Puzzle Year' : '나의 퍼즐 결산', sub = en ? 'How many games did you play this year?' : '올해 몇 판이나 했을까요?';
  const horizon = h * 0.8, side = w * 0.5;
  const scene = recapScene({
    w, h, look: 'guest', horizon, sun: { x: side, y: horizon - 52 * u, r: 124 * u },
    bursts: [[w * 0.1, h * 0.26, 104 * u], [w * 0.9, h * 0.24, 112 * u], [w * 0.2, h * 0.62, 62 * u], [w * 0.81, h * 0.6, 70 * u]],
    crowd: [[side - 330 * u, horizon + 52 * u, 46 * u, 0], [side - 224 * u, horizon + 66 * u, 36 * u, 1], [side + 330 * u, horizon + 52 * u, 46 * u, 1], [side + 224 * u, horizon + 66 * u, 36 * u, 0]],
  });
  const text = `2026 ${title}${sub}PUZZLTHINK`;
  const [face, fonts] = await Promise.all([loadFont('Black Han Sans', 400, text), fontsFor(text)]);
  const all = face ? [...fonts, { name: 'Black Han Sans', data: face, weight: 400 as const, style: 'normal' as const }] : fonts;
  const size = Math.min((en ? 124 : 142) * u, w * 0.11);
  const edge = (px: number) => [[-px, 0], [px, 0], [0, -px], [0, px], [-px * 0.7, -px * 0.7], [px * 0.7, -px * 0.7], [-px * 0.7, px * 0.7], [px * 0.7, px * 0.7], [0, px * 1.7]].map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px 0 ${RECAP_INK}`).join(', ');
  return new ImageResponse(
    <div style={{ display: 'flex', position: 'relative', width: w, height: h, fontFamily: face ? 'Black Han Sans' : 'Noto Sans KR', color: '#ffffff' }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn by ImageResponse, not a page */}
      <img src={`data:image/svg+xml;base64,${btoa(scene)}`} width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: h * 0.055, width: w }}>
        <div style={{ display: 'flex', fontSize: size * 0.42, lineHeight: 1.1, color: '#ffd84d', textShadow: edge(4 * u) }}>2026</div>
        <div style={{ display: 'flex', fontSize: size, lineHeight: 1.14, textShadow: edge(7 * u) }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 46 * u, lineHeight: 1.3, color: '#fff2b8', textShadow: edge(4 * u) }}>{sub}</div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 26 * u, width: w, justifyContent: 'center', fontSize: 34 * u, textShadow: edge(3.5 * u) }}>PUZZLTHINK</div>
    </div>,
    { width: w, height: h, fonts: all },
  );
}

const HOME_COPY = {
  ko: { kicker: `방송 속 두뇌 게임 ${GAMES.length}종`, title: '데블스플랜 게임, 지금 한판', sub: '벽바둑 · 슬리더링크 · 히든 워드부터 로직 퍼즐까지', modes: ['무료 · 가입 없이', 'AI 대전', '친구와 링크 하나로'] },
  en: { kicker: `${GAMES.length} brain games from the shows`, title: 'Play the show games now', sub: 'Wall Go, Slitherlink, Hidden Word and logic puzzles', modes: ['Free, no sign-up', 'vs AI', 'Friends by link'] },
};

const homeCard = (ratio: ThumbRatio, en: boolean, over?: Partial<typeof HOME_COPY.ko> & { badge?: string }) =>
  topicCard(ratio, { ...HOME_COPY[en ? 'en' : 'ko'], ...over }, { accent: '#ff4b55', glow: 'rgba(224,40,58,0.28)', art: <HomeArt />, hanja: '王將子' });

/** A long article title cut to its head ('경매 이론: 승자의 저주…' → '경매 이론'), so it stays big on the card. */
const head = (t: string) => (t.length > 16 ? t.split(/: | — | - /)[0] : t);

/** Draws the picture of `key` at `ratio`; null when the key names nothing on the site. */
export async function drawThumb(key: string, locale: string, ratio: ThumbRatio): Promise<Response | null> {
  const [kind, slug = ''] = key.split('~');
  const en = locale === 'en', l = en ? 'en' : 'ko';
  const props: Params = { params: Promise.resolve({ locale: l }) };
  const game = async (s: string | null, over?: CardOver) => (s && hasCard(s) ? (await GAME_RENDERS[s]())(props, ratio, over) : null);

  // A tile is a game's drawing alone; 슬리더링크 wears its everyday board there, not the season's one of its card.
  if (ratio === 'tile') return kind === 'game' ? game(slug, slug === 'slitherlink' ? { art: <SlitherBoardArt size={430} />, accent: '#8f7cff' } : undefined) : null;

  switch (kind) {
    case 'site': return slug === 'home' ? homeCard(ratio, en) : null;
    case 'game': return game(slug);
    case 'guide': return game(slug, { kicker: en ? 'Strategy guide' : '완전 공략', badge: en ? 'GUIDE' : '공략', sub: en ? 'Rules, openings and winning plans in one page' : '규칙부터 첫 수, 이기는 법까지 한 페이지에', modes: [] });
    case 'cube': { // 큐브 맞추는 법 (the guide), 큐브 공식, 큐브 종류
      const a = slug === 'guide' ? guideByGame('puzzleCube') : cubeArticle(slug);
      return a && game('puzzle-cube', { kicker: en ? 'Cube articles' : '큐브 칼럼', title: a[l].title.split(':')[0], sub: a[l].lead, modes: [], badge: slug === 'guide' ? (en ? 'GUIDE' : '공략') : en ? 'ARTICLE' : '칼럼', hot: null });
    }
    case 'gt': {
      const a = gtBySlug(slug);
      if (!a) return null;
      const c = a[l], badge = en ? 'Game theory' : '게임 이론';
      const over = { kicker: 'PUZZLTHINK GAME THEORY', title: head(c.title), sub: c.lead, modes: [], badge, hot: null };
      return (await game(slugOf(a.games[0]), over)) ?? topicCard(ratio, { ...over, modes: [] }, { accent: '#ff4d5e', glow: 'rgba(255,77,94,0.26)', art: <MatrixArt en={en} />, extra: en ? 'TrustBetray' : '협력배신' });
    }
    case 'devlog': {
      const a = devlogBySlug(slug);
      if (!a) return null;
      const c = a[l], over = { kicker: en ? 'PUZZLTHINK dev blog' : 'PUZZLTHINK 개발 blog', title: head(c.title), sub: c.lead, modes: [], badge: a.category === 'players' ? (en ? 'Ranker analysis' : '랭커 분석') : a.category === 'losing' ? (en ? 'Why we lose' : '왜 질까') : en ? 'Dev notes' : '개발기', hot: null };
      return (await game(slugOf(a.games[0]), over)) ?? topicCard(ratio, over, { accent: '#79c0ff', glow: 'rgba(121,192,255,0.26)', art: <DevArt /> });
    }
    case 'wiki': {
      const a = wikiBySlug(slug);
      if (!a) return null;
      const c = a[l], over = { kicker: en ? 'Board game encyclopedia' : '보드게임 백과', title: head(c.title), sub: c.lead, modes: [], badge: en ? 'Encyclopedia' : '백과', hot: null };
      return (await game(slugOf(a.games[0]?.game), over)) ?? topicCard(ratio, over, { accent: '#e7c27a', glow: 'rgba(231,194,122,0.26)', art: <ShelfArt />, hanja: '將卒' });
    }
    case 'show': {
      const s = showBySlug(slug), u = s ? null : upcomingBySlug(slug);
      const show = s ?? u;
      if (!show) return null;
      const c = show[l], name = show.short[l];
      const over = { kicker: en ? 'Survival show games' : '서바이벌 예능 게임 총정리', title: name, sub: c.lead, modes: [], badge: en ? 'All games' : '게임 총정리', hot: null };
      const site = s ? s.games.find((g) => g.site)?.site : u?.pickGroups.flatMap((p) => p.picks).find((p) => p.site)?.site;
      return (await game(slugOf(site), over)) ?? topicCard(ratio, over, { accent: show.color, glow: 'rgba(255,255,255,0.14)', art: <StageArt name={name} color={show.color} /> });
    }
    case 'showgame': {
      const [showSlug, gameSlug] = slug.split('.');
      const found = gameBySlugs(showSlug, gameSlug ?? '');
      if (!found) return null;
      const { show, game: g } = found, c = g[l];
      const over = { kicker: show.short[l], title: c.name, sub: c.lead, modes: [], badge: en ? 'Rules' : '룰 정리', hot: null };
      return (await game(slugOf(g.site), over)) ?? topicCard(ratio, over, { accent: show.color, glow: 'rgba(255,255,255,0.14)', art: <StageArt name={c.name} color={show.color} /> });
    }
    case 'sudoku': {
      const v = variantBySlug(slug);
      if (!v) return null;
      const c = v[l];
      return game('play', { kicker: en ? 'PUZZLTHINK Sudoku Lab' : 'PUZZLTHINK 스도쿠 연구소', title: c.title, sub: c.lead, modes: [], badge: en ? 'Variant' : '변형 스도쿠' });
    }
    case 'job': {
      const [part, id = ''] = slug.split('.');
      const exam = jobExam(part), type = exam && jobType(`${part}/${id}`), read = part === 'read' ? jobArticle(id) : undefined;
      const c = type ? { title: `${exam!.name} ${type.name}`, sub: type.short, badge: '연습문제' }
        : exam && !id ? { title: `${exam.name} 유형별 연습`, sub: exam.areas.map((a) => a.name).join(' · '), badge: '무료 모의고사' }
        : read ? { title: read.title, sub: read.lead, badge: '수험 글' }
          : part === 'info' ? { title: '시험정보', sub: 'GSAT · NCS 구성, 공부법, 채용 일정', badge: '정보' }
          : part === 'schedule' ? { title: '2027년 채용 일정', sub: '발표된 날짜만, 출처와 함께', badge: '일정' }
            : part === 'mock' && jobMock(id) ? { title: jobMock(id)!.title, sub: id.startsWith('gsat') ? '수리 20 · 추리 30, 60분' : '30문항 30분', badge: `${jobMock(id)!.round}회` }
              : part === 'mock' && !id ? { title: '인적성 무료 모의고사 모음', sub: 'GSAT · NCS, 온라인 풀이와 PDF', badge: '모의고사' } : null;
      return c && topicCard(ratio, { kicker: '취업띵크', modes: [], ...c }, { ...JOB_LOOK, art: <JobArt /> });
    }
    case 'hub': {
      if (!(HUB_THUMBS as readonly string[]).includes(slug)) return null;
      const H: Record<string, () => Promise<Response | null>> = {
        recap: () => recapCard(ratio, en),
        guides: () => game('wallgo', { kicker: 'PUZZLTHINK GUIDES', title: en ? 'Game guides' : '게임 공략', sub: en ? 'A long guide for every game: rules, openings, endgames' : '게임마다 따로 쓴 긴 공략. 규칙부터 첫 수, 끝내기까지', modes: [], badge: en ? 'GUIDE' : '공략', hot: null }),
        'logic-puzzles': () => game('hex-slitherlink', { kicker: 'LOGIC PUZZLES', title: en ? 'Logic puzzles' : '로직 퍼즐', sub: en ? 'One-answer puzzles, steal-a-map rankings and friend duels' : '정답이 하나뿐인 무작위 퍼즐, 맵 뺏기 랭킹과 친구 대결', modes: en ? ['Free', 'No sign-up'] : ['무료', '가입 없이'], hot: null }),
        shows: () => topicCard(ratio, { kicker: en ? 'Games by TV show' : '방송별 게임', title: en ? 'Play the games you watched' : '방송에서 본 그 게임', sub: en ? 'The Devil’s Plan, The Genius, The Society Game' : '데블스 플랜, 더 지니어스, 소사이어티 게임', modes: [] }, { accent: '#c9b6ff', glow: 'rgba(155,123,255,0.22)', art: <DoorsArt box={DOORS_BOX[ratio]} />, artBox: DOORS_BOX[ratio] }),
        originals: () => game('proposition-go', { kicker: 'PUZZLTHINK ORIGINAL', title: 'ORIGINAL', sub: en ? 'Puzzle Crime and the games PUZZLTHINK made itself' : '퍼즐 크라임과 PUZZLTHINK가 직접 만든 게임', modes: [], hot: null }),
        'game-list': () => homeCard(ratio, en, { kicker: en ? `All ${GAMES.length} games` : `전체 게임 ${GAMES.length}종`, title: en ? 'Every game, one list' : '모든 게임 한눈에' }),
        games: () => homeCard(ratio, en, { kicker: en ? 'Rules at a glance' : '게임 룰 한눈에', title: en ? 'Every game explained' : '모든 게임 룰 정리', modes: [] }),
        records: () => homeCard(ratio, en, { kicker: en ? 'My records' : '내 기록', title: en ? 'Records and rankings' : '기록과 랭킹', modes: [] }),
        'game-theory': () => topicCard(ratio, { kicker: 'PUZZLTHINK GAME THEORY', title: en ? 'Game theory' : '게임 이론', sub: en ? 'The prisoner’s dilemma to auctions, read through survival games' : '죄수의 딜레마부터 경매까지, 서바이벌 게임으로 읽기', modes: [] }, { accent: '#ff4d5e', glow: 'rgba(255,77,94,0.26)', art: <MatrixArt en={en} />, extra: en ? 'TrustBetray' : '협력배신' }),
        devlog: () => topicCard(ratio, { kicker: 'PUZZLTHINK', title: en ? 'Dev blog' : '개발 blog', sub: en ? 'How the games and their AIs were built, from the code and the data' : '게임 AI와 사이트를 만든 기록, 코드와 데이터로', modes: [] }, { accent: '#79c0ff', glow: 'rgba(121,192,255,0.26)', art: <DevArt /> }),
        'board-games': () => topicCard(ratio, { kicker: 'PUZZLTHINK ENCYCLOPEDIA', title: en ? 'Board game encyclopedia' : '보드게임 백과', sub: en ? 'Genres, history and the ideas behind board games' : '장르, 역사, 개념으로 보는 보드게임의 세계', modes: [] }, { accent: '#e7c27a', glow: 'rgba(231,194,122,0.26)', art: <ShelfArt />, hanja: '將卒' }),
        'survival-games': () => topicCard(ratio, { kicker: en ? 'Survival show games' : '서바이벌 예능 게임', title: en ? 'Every show game' : '방송 속 게임 총정리', sub: en ? 'Rules, strategy and the games you can play here' : '규칙과 전략, 여기서 직접 해볼 수 있는 게임까지', modes: [] }, { accent: '#ff4d5e', glow: 'rgba(255,77,94,0.24)', art: <StageArt color="#e0283a" /> }),
        lab: () => game('play', { kicker: 'PUZZLTHINK GAME LAB', title: en ? 'Game Lab' : '게임 연구소', sub: en ? 'Guides, sudoku variants, game theory and dev notes' : '공략, 스도쿠 변형, 게임 이론과 개발 이야기', modes: [], badge: 'LAB', hot: null }),
        job: () => topicCard(ratio, { kicker: 'PUZZLTHINK', title: '취업띵크', sub: 'GSAT · NCS 연습문제와 무료 모의고사', modes: ['무료', '가입 없이'] }, { ...JOB_LOOK, art: <JobArt /> }),
        'sudoku-lab': () => game('play', { kicker: 'PUZZLTHINK SUDOKU LAB', title: en ? 'Sudoku Lab' : '스도쿠 연구소', sub: en ? 'Killer, jigsaw, sandwich, thermo and more, compared' : '킬러·직소·샌드위치·서모까지 변형 스도쿠 총정리', modes: [], badge: 'LAB', hot: null }),
      };
      return H[slug]();
    }
    default: return null;
  }
}
