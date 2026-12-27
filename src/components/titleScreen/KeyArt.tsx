import type { ReactNode } from 'react';
import type { GameId } from '@/lib/gameCatalog';
import { Keeper } from '@/components/fogSlither/FogParts';
import { TdKeyArt } from '@/components/threeDoors/TdParts';
import { KakuroKeyArt } from '@/components/kakuro/KakuroKeyArt';
import { ParkingKeyArt } from '@/components/parking/ParkingArt';
import { HalfKeyArt } from '@/components/puzzleHalf/HalfArt';
import { OxKeyArt } from '@/components/oxQuiz/OxShowcase';
import { CubeKeyArt } from '@/components/puzzleCube/CubeShowcase';
import { SnugKeyArt } from '@/components/puzzleSnug/SnugShowcase';
import { IceKeyArt } from '@/components/iceDelivery/IceShowcase';
import { BinairoArt, BlockStackArt, ColorLinkArt, EquationTowerArt, HexSlitherArt, HitoriArt, KenKenArt, LightUpArt, MagicSwapArt, MasyuArt, Merge2048Art, NonogramArt, NurikabeArt, OneStrokeArt, PropositionGoArt, StarBattleArt, SudokuArt } from './LogicScenes';
import SeasonHexArt from './SeasonHexArt';
import { BlindGomokuArt, CardJanggiArt, ColorLinkDuelArt, FlipOmokArt, FourThreeArt, JanggiArt, LaserJanggiArt, MineOblivionArt, MonorailArt, MorrisArt, PointOmokArt, RussianJanggiArt, ThreeStoryOmokArt, WallGoArt } from './BoardScenes';
import { EquationSignalArt, GyulhapArt, HexagonArt, HiddenWordPlusArt, MysterySignArt, NemoCountArt, PiggyBankKeyArt } from './BrainScenes';
import { BlackWhite2Art, BlackWhiteArt, ChoiceHoldemArt, GoldSilverBronzeArt, GradationArt, Heavy13KeyArt, HitStayArt, IndianPokerKeyArt, RussianRouletteArt, SniperHoldemKeyArt, TimeAuctionArt, TwoSidedPokerArt } from './MindScenes';

/**
 * Key art of a game's title screen: its real board, drawn in SVG, playing a short scene (the loop closing, the fog
 * lifting, a wall going up). Each picture brings its own <style> (only on its own page). Animations run once per loop
 * and end on the finished picture: KeyArtStage restarts them while the stage is on screen, and with reduced motion
 * they jump to that last frame. Coordinates are worked out once per server, not per request.
 */
/** Games whose key art below is animated (the others show their still art: StillArt.tsx). */
export const ANIMATED_ART: ReadonlySet<GameId> = new Set<GameId>([
  'slitherlink', 'fogSlither', 'wallgo2', 'hiddenWord', 'puzzleCube', 'puzzleSnug', 'parking', 'threeDoors', 'iceDelivery', 'puzzleHalf', 'oxQuiz',
  'nonogram', 'starbattle', 'binairo', 'colorlink', 'onestroke', 'masyu', 'sudoku', 'kenken', 'lightup', 'kakuro',
  'nurikabe', 'hitori', 'magicswap', 'merge2048', 'hexslither', 'blockstack', 'propositionGo', 'equationTower',
  'flipOmok', 'blindGomoku', 'pointOmok', 'nineMensMorris', 'laserJanggi', 'monorail', 'wallgo',
  'janggi', 'russianJanggi', 'cardJanggi', 'colorLinkDuel', 'threeStoryOmok', 'fourThree', 'mineOblivion',
  'equationSignal', 'mysterySign', 'gyulhap', 'nemoCount', 'hexagon', 'piggyBank', 'hiddenWordPlus',
  'indianPoker', 'twoSidedPoker', 'sniperHoldem', 'choiceHoldem', 'hitStay', 'heavy13', 'timeAuction', 'goldSilverBronze', 'russianRoulette', 'blackWhite', 'blackWhite2', 'gradation',
]);

export function KeyArt({ id }: { id: GameId }): ReactNode {
  switch (id) {
    case 'slitherlink': return <SlitherArt />;
    case 'fogSlither': return <FogArt />;
    case 'threeDoors': return <TdKeyArt />;
    case 'wallgo2': return <WallGo2Art />;
    case 'hiddenWord': return <HiddenWordArt />;
    case 'nonogram': return <NonogramArt />;
    case 'starbattle': return <StarBattleArt />;
    case 'binairo': return <BinairoArt />;
    case 'colorlink': return <ColorLinkArt />;
    case 'onestroke': return <OneStrokeArt />;
    case 'masyu': return <MasyuArt />;
    case 'sudoku': return <SudokuArt />;
    case 'kenken': return <KenKenArt />;
    case 'lightup': return <LightUpArt />;
    case 'kakuro': return <KakuroKeyArt />;
    case 'parking': return <ParkingKeyArt />;
    case 'oxQuiz': return <OxKeyArt />;
    case 'puzzleHalf': return <HalfKeyArt />;
    case 'puzzleCube': return <CubeKeyArt />;
    case 'puzzleSnug': return <SnugKeyArt />;
    case 'iceDelivery': return <IceKeyArt />;
    case 'nurikabe': return <NurikabeArt />;
    case 'hitori': return <HitoriArt />;
    case 'magicswap': return <MagicSwapArt />;
    case 'merge2048': return <Merge2048Art />;
    case 'hexslither': return <SeasonHexArt><HexSlitherArt /></SeasonHexArt>;
    case 'blockstack': return <BlockStackArt />;
    case 'propositionGo': return <PropositionGoArt />;
    case 'equationTower': return <EquationTowerArt />;
    case 'flipOmok': return <FlipOmokArt />;
    case 'blindGomoku': return <BlindGomokuArt />;
    case 'pointOmok': return <PointOmokArt />;
    case 'nineMensMorris': return <MorrisArt />;
    case 'laserJanggi': return <LaserJanggiArt />;
    case 'monorail': return <MonorailArt />;
    case 'wallgo': return <WallGoArt />;
    case 'janggi': return <JanggiArt />;
    case 'russianJanggi': return <RussianJanggiArt />;
    case 'cardJanggi': return <CardJanggiArt />;
    case 'colorLinkDuel': return <ColorLinkDuelArt />;
    case 'threeStoryOmok': return <ThreeStoryOmokArt />;
    case 'fourThree': return <FourThreeArt />;
    case 'mineOblivion': return <MineOblivionArt />;
    case 'equationSignal': return <EquationSignalArt />;
    case 'mysterySign': return <MysterySignArt />;
    case 'gyulhap': return <GyulhapArt />;
    case 'nemoCount': return <NemoCountArt />;
    case 'hexagon': return <HexagonArt />;
    case 'piggyBank': return <PiggyBankKeyArt />;
    case 'hiddenWordPlus': return <HiddenWordPlusArt />;
    case 'indianPoker': return <IndianPokerKeyArt />;
    case 'twoSidedPoker': return <TwoSidedPokerArt />;
    case 'sniperHoldem': return <SniperHoldemKeyArt />;
    case 'choiceHoldem': return <ChoiceHoldemArt />;
    case 'hitStay': return <HitStayArt />;
    case 'heavy13': return <Heavy13KeyArt />;
    case 'timeAuction': return <TimeAuctionArt />;
    case 'goldSilverBronze': return <GoldSilverBronzeArt />;
    case 'russianRoulette': return <RussianRouletteArt />;
    case 'blackWhite': return <BlackWhiteArt />;
    case 'blackWhite2': return <BlackWhite2Art />;
    case 'gradation': return <GradationArt />;
    default: return null;
  }
}

type Pt = [number, number];

/** Corner points of a loop → its unit edges and the point sequence along it. */
function walk(corners: Pt[]) {
  const seq: Pt[] = [corners[0]];
  const edges: string[] = [];
  for (let i = 1; i < corners.length; i++) {
    let [x, y] = corners[i - 1];
    const [tx, ty] = corners[i];
    while (x !== tx || y !== ty) {
      const nx = x + Math.sign(tx - x), ny = y + Math.sign(ty - y);
      edges.push(edgeKey([x, y], [nx, ny]));
      seq.push([nx, ny]);
      x = nx; y = ny;
    }
  }
  return { seq, edges: new Set(edges) };
}
const edgeKey = (a: Pt, b: Pt) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a}|${b}` : `${b}|${a}`);
const clue = (edges: Set<string>, x: number, y: number) =>
  [edgeKey([x, y], [x + 1, y]), edgeKey([x, y + 1], [x + 1, y + 1]), edgeKey([x, y], [x, y + 1]), edgeKey([x + 1, y], [x + 1, y + 1])].filter((e) => edges.has(e)).length;
function inside(seq: Pt[], cx: number, cy: number) {
  const px = cx + 0.5, py = cy + 0.5;
  let c = false;
  for (let i = 1; i < seq.length; i++) {
    const [x1, y1] = seq[i - 1], [x2, y2] = seq[i];
    if ((y1 > py) !== (y2 > py) && px < ((x2 - x1) * (py - y1)) / (y2 - y1) + x1) c = !c;
  }
  return c;
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// 슬리더링크 ---------------------------------------------------------------------------------------------------
const SL = (() => {
  const n = 5, pad = 22, step = (300 - 2 * pad) / n;
  const { seq, edges } = walk([[0, 0], [3, 0], [3, 1], [4, 1], [4, 0], [5, 0], [5, 3], [4, 3], [4, 4], [5, 4], [5, 5], [2, 5], [2, 4], [1, 4], [1, 5], [0, 5], [0, 2], [1, 2], [1, 1], [0, 1], [0, 0]]);
  const blank = new Set(['1,0', '3,1', '0,3', '2,2', '4,2', '1,3', '3,4', '0,4']);
  const P = (v: number) => pad + v * step;
  const cells = range(n * n).map((i) => ({ x: i % n, y: Math.floor(i / n) }));
  return {
    step, P, len: Math.round(edges.size * step),
    d: `M${seq.map(([x, y]) => `${P(x).toFixed(1)} ${P(y).toFixed(1)}`).join('L')}Z`,
    inside: cells.filter((c) => inside(seq, c.x, c.y)),
    clues: cells.filter((c) => !blank.has(`${c.x},${c.y}`)).map((c) => ({ ...c, v: clue(edges, c.x, c.y) })),
    dots: range((n + 1) * (n + 1)).map((i) => [i % (n + 1), Math.floor(i / (n + 1))] as Pt),
  };
})();

function SlitherArt() {
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <style>{`
        .ka-sl-in{fill:var(--accent);opacity:0;animation:kaSlIn 10s forwards}
        .ka-sl-line{fill:none;stroke:#cfc5ff;stroke-width:6;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:${SL.len};stroke-dashoffset:${SL.len};animation:kaSlDraw 10s forwards}
        .ka-sl-glow{fill:none;stroke:var(--accent);stroke-width:16;opacity:.35;filter:blur(6px);stroke-linejoin:round;stroke-dasharray:${SL.len};stroke-dashoffset:${SL.len};animation:kaSlDraw 10s forwards}
        @keyframes kaSlDraw{0%{stroke-dashoffset:${SL.len}}55%,100%{stroke-dashoffset:0}}
        @keyframes kaSlIn{0%,56%{opacity:0}64%,100%{opacity:.16}}
      `}</style>
      {SL.inside.map((c) => <rect key={`${c.x},${c.y}`} className="ka-sl-in" x={SL.P(c.x)} y={SL.P(c.y)} width={SL.step} height={SL.step} />)}
      {SL.clues.map((c) => <text key={`${c.x},${c.y}`} x={SL.P(c.x + 0.5)} y={SL.P(c.y + 0.5) + 9} textAnchor="middle" fontSize={27} fontWeight={800} fill="#ebe7ff">{c.v}</text>)}
      <path className="ka-sl-glow" d={SL.d} />
      <path className="ka-sl-line" d={SL.d} />
      {SL.dots.map(([x, y]) => <circle key={`${x},${y}`} cx={SL.P(x)} cy={SL.P(y)} r={3.6} fill="#d9d3ff" />)}
    </svg>
  );
}

// 안개 슬리더 ---------------------------------------------------------------------------------------------------
const FG = (() => {
  const n = 6, pad = 20, step = (300 - 2 * pad) / n;
  const { seq, edges } = walk([[0, 1], [2, 1], [2, 0], [5, 0], [5, 2], [6, 2], [6, 5], [4, 5], [4, 6], [1, 6], [1, 4], [0, 4], [0, 1]]);
  const P = (v: number) => pad + v * step;
  const t0 = 0.6, dt = 0.55;
  const lit = seq.slice(0, 12); // the lamp settles 11 edges one by one, each lifting the fog off the cells it touches
  const reveal = new Map<string, number>();
  lit.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = lit[i];
    const [ax, ay] = [Math.min(x1, x2), Math.min(y1, y2)];
    const cells: Pt[] = y1 === y2 ? [[ax, ay - 1], [ax, ay]] : [[ax - 1, ay], [ax, ay]];
    for (const [cx, cy] of cells) if (cx >= 0 && cy >= 0 && cx < n && cy < n && !reveal.has(`${cx},${cy}`)) reveal.set(`${cx},${cy}`, t0 + i * dt);
  });
  const early = new Set(['3,3', '4,3', '2,4']); // lifted by earlier moves
  const cells = range(n * n).map((i) => ({ x: i % n, y: Math.floor(i / n), k: `${i % n},${Math.floor(i / n)}` }));
  return {
    step, P, n,
    numbers: cells.filter((c) => (reveal.has(c.k) || early.has(c.k)) && (c.x + c.y) % 3 !== 1).map((c) => ({ ...c, v: clue(edges, c.x, c.y) })),
    fog: cells.filter((c) => !early.has(c.k)).map((c) => ({ ...c, at: reveal.get(c.k) })),
    lamps: lit.slice(1).map(([x2, y2], i) => ({ a: lit[i], b: [x2, y2] as Pt, at: t0 + i * dt })),
    dots: range((n + 1) * (n + 1)).map((i) => [i % (n + 1), Math.floor(i / (n + 1))] as Pt),
  };
})();

function FogArt() {
  const { P, step } = FG;
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
        <style>{`
          .ka-fg-tile{fill:#c9d6e6;opacity:.34}
          .ka-fg-lift{animation:kaFgLift .7s ease forwards}
          .ka-fg-lamp{stroke:#ffcf7a;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 5px #ffb547) drop-shadow(0 0 12px rgba(255,140,30,.7));stroke-dasharray:60;stroke-dashoffset:60;animation:kaDraw .45s ease forwards}
          .ka-fg-drift{fill:rgba(205,218,236,.13);animation:kaFgDrift 11s ease-in-out forwards}
          @keyframes kaFgLift{to{opacity:0;transform:translateY(-4px)}}
          @keyframes kaDraw{to{stroke-dashoffset:0}}
          @keyframes kaFgDrift{to{transform:translateX(40px)}}
        `}</style>
        <defs><filter id="ka-fg-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter></defs>
        <rect x={20} y={20} width={260} height={260} rx={6} fill="#1d2a3a" stroke="rgba(201,214,230,.18)" />
        {FG.numbers.map((c) => <text key={c.k} x={P(c.x + 0.5)} y={P(c.y + 0.5) + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#fff1c9">{c.v}</text>)}
        {FG.fog.map((c) => <rect key={c.k} className={c.at === undefined ? 'ka-fg-tile' : 'ka-fg-tile ka-fg-lift'} style={c.at === undefined ? undefined : { animationDelay: `${c.at.toFixed(2)}s` }}
          x={P(c.x) + 1.5} y={P(c.y) + 1.5} width={step - 3} height={step - 3} rx={6} />)}
        {FG.lamps.map(({ a, b, at }) => <line key={`${a}-${b}`} className="ka-fg-lamp" style={{ animationDelay: `${at.toFixed(2)}s` }} x1={P(a[0])} y1={P(a[1])} x2={P(b[0])} y2={P(b[1])} />)}
        {([[3, 1.5], [4.5, 3]] as Pt[]).map(([x, y]) => <text key={`${x},${y}`} x={P(x)} y={P(y) + 5} textAnchor="middle" fontSize={15} fontWeight={900} fill="#ef7a6a">×</text>)}
        {FG.dots.map(([x, y]) => <circle key={`${x},${y}`} cx={P(x)} cy={P(y)} r={2.6} fill="#7b8fae" />)}
        <g className="ka-fg-drift" filter="url(#ka-fg-blur)"><ellipse cx={70} cy={198} rx={140} ry={34} /><ellipse cx={270} cy={84} rx={120} ry={28} /></g>
      </svg>
      <Keeper size={78} className="absolute -bottom-5 -left-5" />
    </div>
  );
}

// 벽바둑 II ---------------------------------------------------------------------------------------------------
const WG = (() => {
  const n = 7, pad = 26, step = (300 - 2 * pad) / n;
  return { n, pad, step, P: (v: number) => pad + v * step };
})();
const RED = '#e2474f', BLUE = '#2b9fd8', GOLD = '#e0ab2c';
const WG_TERR: [string, Pt[], boolean][] = [
  [RED, [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], false],
  [BLUE, [[5, 4], [6, 4], [5, 5], [6, 5], [5, 6], [6, 6]], false],
  [GOLD, [[0, 5], [0, 6], [1, 6]], true],
];
// [x1, y1, x2, y2, colour, when it goes up: 0 = already there, 1 or 2 = after the gold square's move]
const WG_WALLS: [number, number, number, number, string, number][] = [
  [3, 0, 3, 2, RED, 0], [0, 2, 3, 2, RED, 0], [5, 4, 7, 4, BLUE, 0], [5, 4, 5, 7, BLUE, 0],
  [0, 5, 1, 5, GOLD, 1], [1, 5, 1, 6, GOLD, 1], [1, 6, 2, 6, GOLD, 2], [2, 6, 2, 7, GOLD, 2],
  [3, 3, 4, 3, RED, 0], [4, 3, 4, 4, BLUE, 0], [2, 4, 2, 5, GOLD, 0],
];

function WallGo2Art() {
  const { P, step, pad, n } = WG;
  const sq = (x: number, y: number, c: string) => { const s = step * 0.58; return <rect x={P(x + 0.5) - s / 2} y={P(y + 0.5) - s / 2} width={s} height={s} rx={4} fill={c} className="ka-wg-pc" />; };
  const rd = (x: number, y: number, c: string) => <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={step * 0.31} fill={c} className="ka-wg-pc" />;
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <style>{`
        .ka-wg-pc{stroke:rgba(0,0,0,.35);stroke-width:1.5;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}
        .ka-wg-late{opacity:0;animation:kaWgFade .6s 3.1s forwards}
        .ka-wg-pop{stroke-dasharray:40;stroke-dashoffset:40;animation:kaWgDraw .35s forwards}
        .ka-wg-move{animation:kaWgSlide 1s 1s cubic-bezier(.5,0,.2,1) both}
        @keyframes kaWgFade{to{opacity:.5}}
        @keyframes kaWgDraw{to{stroke-dashoffset:0}}
        @keyframes kaWgSlide{from{transform:translateX(${(3 * step).toFixed(1)}px)}to{transform:none}}
      `}</style>
      <rect x={pad - 13} y={pad - 13} width={300 - 2 * pad + 26} height={300 - 2 * pad + 26} rx={14} fill="#6d6763" stroke="#8d8580" strokeWidth={2} />
      <rect x={pad} y={pad} width={300 - 2 * pad} height={300 - 2 * pad} rx={3} fill="#f19a84" />
      {WG_TERR.map(([c, cells, late]) => cells.map(([x, y]) => <rect key={`${x},${y}`} x={P(x)} y={P(y)} width={step} height={step} fill={c} opacity={late ? undefined : 0.45} className={late ? 'ka-wg-late' : undefined} />))}
      {range(n - 1).map((i) => <g key={i} stroke="rgba(120,40,30,.28)" strokeWidth={1.2}>
        <line x1={P(i + 1)} y1={P(0)} x2={P(i + 1)} y2={P(n)} /><line x1={P(0)} y1={P(i + 1)} x2={P(n)} y2={P(i + 1)} />
      </g>)}
      {WG_WALLS.map(([x1, y1, x2, y2, c, when]) => <line key={`${x1},${y1},${x2},${y2}`} x1={P(x1)} y1={P(y1)} x2={P(x2)} y2={P(y2)} stroke={c} strokeWidth={6} strokeLinecap="round"
        className={when ? 'ka-wg-pop' : undefined} style={when ? { animationDelay: when === 1 ? '2.1s' : '2.5s' } : undefined} />)}
      {sq(1, 1, RED)}{rd(2, 3, RED)}{sq(5, 5, BLUE)}{rd(4, 5, BLUE)}{rd(3, 4, GOLD)}
      <g className="ka-wg-move">{sq(0, 6, GOLD)}</g>
    </svg>
  );
}

// 히든 워드 ---------------------------------------------------------------------------------------------------
// The sealed word over four guesses: letter chips (no words to translate), how close each came, the score.
const HW_ROWS: [number, number, string][] = [[2, 23, '#3fd0c9'], [3, 48, '#3fd0c9'], [2, 71, '#a8ef70'], [2, 95, '#ff5d73']];

function HiddenWordArt() {
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <style>{`
        .ka-hw-row{opacity:0;animation:kaHwIn .4s ease forwards}
        .ka-hw-bar{transform:scaleX(0);transform-box:fill-box;transform-origin:left;animation:kaHwBar .9s cubic-bezier(.2,.7,.2,1) forwards}
        .ka-hw-hot{opacity:0;animation:kaHwHot .6s ease forwards}
        @keyframes kaHwIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        @keyframes kaHwBar{to{transform:none}}
        @keyframes kaHwHot{to{opacity:1}}
      `}</style>
      <defs><linearGradient id="ka-hw-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a6" /><stop offset="1" stopColor="#e0a83a" /></linearGradient></defs>
      {/* the sealed word: a key and three hidden letters */}
      <rect x={58} y={22} width={184} height={58} rx={14} fill="#000" fillOpacity={0.35} stroke="#ffc857" strokeOpacity={0.65} strokeWidth={1.6} />
      <g fill="none" stroke="#ffc857" strokeWidth={3.4} strokeLinecap="round">
        <circle cx={88} cy={47} r={8} /><path d="M94 53L106 65M101 60L97 64M104 63L101 66" />
      </g>
      {range(3).map((k) => <g key={k}>
        <rect x={124 + k * 36} y={33} width={30} height={36} rx={7} fill="#ffc857" fillOpacity={0.14} stroke="#ffc857" strokeOpacity={0.5} strokeWidth={1.4} />
        <text x={139 + k * 36} y={60} textAnchor="middle" fontSize={24} fontWeight={900} fill="#ffc857">?</text>
      </g>)}
      {HW_ROWS.map(([letters, score, color], k) => {
        const y = 100 + k * 48, at = 0.5 + k * 1.3, hot = k === HW_ROWS.length - 1;
        return <g key={k} className="ka-hw-row" style={{ animationDelay: `${at}s` }}>
          {hot && <rect className="ka-hw-hot" style={{ animationDelay: `${at + 0.9}s` }} x={10} y={y - 4} width={280} height={46} rx={14} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={3} />}
          <rect x={14} y={y} width={272} height={38} rx={11} fill="#000" fillOpacity={0.36} stroke={hot ? color : '#fff'} strokeOpacity={hot ? 0.8 : 0.1} strokeWidth={hot ? 2 : 1.2} />
          {range(letters).map((j) => <rect key={j} x={28 + j * 20} y={y + 9} width={16} height={20} rx={4} fill="#eef4e6" opacity={0.9} />)}
          <rect x={100} y={y + 16} width={130} height={6} rx={3} fill="#fff" opacity={0.12} />
          <rect className="ka-hw-bar" style={{ animationDelay: `${at + 0.2}s` }} x={100} y={y + 16} width={(130 * score) / 100} height={6} rx={3} fill={color} />
          <text x={274} y={y + 26} textAnchor="end" fontSize={20} fontWeight={900} fill={color}>{score}</text>
        </g>;
      })}
    </svg>
  );
}
