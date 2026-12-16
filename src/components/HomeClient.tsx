"use client";

import { useEffect, useState } from 'react';
import HomeApp from './HomeApp';
import HomeWeb from './HomeWeb';
import { MorrisBoard } from './morris/MorrisParts';
import LaserPiece from './laserJanggi/LaserPiece';
import RJPiece, { CUP_RATIO } from './russianJanggi/RJPiece';
import OpenMatchCard from './OpenMatchCard';
import { Heavy13Art, IndianPokerArt, PiggyBankArt } from './GameArt';
import type { GameId } from '@/lib/gameCatalog';
import TwoSidedPokerPreview from './twoSidedPoker/TwoSidedPokerPreview';
import { BinairoPreview, ColorLinkPreview, MagicSwapPreview, MasyuPreview, NonogramPreview, OneStrokePreview, StarBattlePreview, BlockStackPreview, NurikabePreview, HitoriPreview, KenKenPreview, HexSlitherPreview } from './logic/LogicPreview';
import { CUTE_DIGITS, DIGIT_PEN, DIGIT_STRIPE, DIGIT_STRIPE_DASH, starPath } from '@/lib/slitherDigits';
import { MonorailBoard } from './monorail/MonorailParts';
import { FtBoard } from './fourThree/FourThreeParts';
import type { Board } from '@/lib/fourThree';
import { newMonorail } from '@/lib/monorail';
import { BlackWhite2Tile, JanggiTile, NemoCountTile, RouletteTile, SudokuTile, WallGo2Tile, WallGoTile } from './tiles/BoardTiles';
import Merge2048Preview from './merge2048/Merge2048Preview';
import { HitStayTile } from './hitStay/HitStayPreview';
import { SniperHoldemTile } from './sniperHoldem/SniperHoldemPreview';
import { HiddenWordTile } from './hiddenWord/HiddenWordPreview';
import { TimeAuctionTile } from './timeAuction/TimeAuctionPreview';
import { MineOblivionTile } from './mineOblivion/MineOblivionPreview';
import { GsbTile } from './goldSilverBronze/GsbPreview';
import { TsoTile } from './threeStoryOmok/TsoPreview';
import { ChoiceHoldemTile } from './choiceHoldem/ChoiceHoldemPreview';
import { MsnTile } from './mysterySign/MsnParts';
import { FogTile } from './fogSlither/FogParts';
import { HiddenWordPlusTile } from './hiddenWord/HiddenWordPlusArt';
import { LiarTile } from './hiddenWordLiar/LiarHero';
import { CjTile } from './cardJanggi/CjPreview';
import { GradationTile } from './gradation/GradationPreview';
import { SignalTile } from './equationSignal/SignalParts';
import { TowerTile } from './equationTower/TowerParts';
import { PropTile } from './propositionGo/PropParts';
import { MsTile } from './missingStudy/MsTile';
import { CldTile } from './colorLinkDuel/CldPreview';

function MiniFace({ color, shape = 'circle' }: { color: string; shape?: 'circle' | 'square' | 'hex' }) {
  const shapeClass = shape === 'circle' ? 'rounded-full' : shape === 'square' ? 'rounded-[35%]' : '[clip-path:polygon(25%_5%,75%_5%,100%_50%,75%_95%,25%_95%,0_50%)]';
  return <b className={`absolute inset-[16%] flex items-center justify-center gap-[14%] shadow-md ring-2 ring-white ${shapeClass}`} style={{ background: color }}><i className="h-[18%] w-[14%] rounded-full bg-white shadow-[inset_0_-2px_0_rgba(0,0,0,.18)]" /><i className="h-[18%] w-[14%] rounded-full bg-white shadow-[inset_0_-2px_0_rgba(0,0,0,.18)]" /></b>;
}


function MonorailPreview() {
  // A loop one tile away from closing: the last curve hovers in place, so the thumbnail shows the goal.
  const T = (r: number, c: number, shape: 'h' | 'v' | 'ne' | 'se' | 'sw' | 'nw', skin: number) => ({ r, c, shape, skin });
  const state = { ...newMonorail(), tiles: [
    T(7, 5, 'se', 1), T(8, 5, 'v', 2), T(9, 5, 'v', 4), T(10, 5, 'ne', 3), T(10, 6, 'h', 5),
    T(10, 7, 'h', 0), T(10, 8, 'nw', 2), T(9, 8, 'v', 1), T(8, 8, 'v', 3),
  ] };
  return <div className="w-full sm:w-[66%]"><MonorailBoard state={state} pending={[{ r: 7, c: 8, shape: 'sw', skin: 2 }]} pad={0} minView={4} className="!rounded-xl !border-[3px] !border-[#17201e] !p-[3%] sm:!rounded-2xl sm:!border-4" /></div>;
}


/** 나인 멘스 모리스: the teal broadcast board with a mill along the top. */
const MORRIS_SHOWCASE: (0 | 1 | null)[] = [0, 0, 0, 1, 1, null, null, 1, null, null, 0, null, null, 1, null, 0, null, null, null, null, 0, 1, null, null];
/** 4인 3목: the 4×4 board with stacked pieces and a red line from above. */
const FT_SHOWCASE: Board = [[0], [], [3], [2, 1], [1], [3, 0], [], [3], [], [2], [1, 0], [], [3], [], [2], [0, 1]];
function FourThreePreview() {
  return <div className="w-full sm:w-[58%]"><FtBoard board={FT_SHOWCASE} guest={3} lines={[[0, 5, 10]]} compact className="!max-w-none !border-[#17201e]" /></div>;
}

function MorrisPreview() {
  return <div className="w-full sm:w-[62%]"><MorrisBoard board={MORRIS_SHOWCASE} labels={false} className="!max-w-none !rounded-xl border-[3px] border-[#17201e] sm:!rounded-2xl sm:border-4" /></div>;
}

/** 뒤집기 오목: the neon board with red and blue characters, one of them flipping over. */
function FlipFace({ hex, back = false }: { hex: string; back?: boolean }) {
  return <i className={`absolute inset-0 rounded-full [backface-visibility:hidden] ${back ? '[transform:rotateY(180deg)]' : ''}`} style={{ background: `radial-gradient(circle at 34% 28%, color-mix(in srgb, ${hex} 55%, white), ${hex} 48%, color-mix(in srgb, ${hex} 60%, black))`, boxShadow: `0 0 8px ${hex}99` }}>
    <b className="absolute left-[29%] top-[33%] h-[17%] w-[12%] rounded-full bg-white" /><b className="absolute right-[29%] top-[33%] h-[17%] w-[12%] rounded-full bg-white" />
  </i>;
}
function FlipOmokPreview() {
  const R = '#ff4d6d', B = '#3fb8ff';
  const stones = new Map<number, string>([[6, R], [7, B], [12, R], [13, R], [16, B], [18, B], [11, B]]);
  return <div className="relative grid aspect-square w-full grid-cols-5 overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#080c12] p-2 shadow-xl ring-1 ring-[#67e8ff]/30 sm:w-[62%] sm:rounded-2xl sm:border-4 sm:p-3 sm:shadow-2xl">
    <div className="absolute inset-[12%]" style={{ backgroundImage: 'linear-gradient(to right, transparent 49%, rgba(103,232,255,.35) 49%, rgba(103,232,255,.35) 51%, transparent 51%), linear-gradient(to bottom, transparent 49%, rgba(103,232,255,.35) 49%, rgba(103,232,255,.35) 51%, transparent 51%)', backgroundSize: '25% 25%' }} />
    {Array.from({ length: 25 }, (_, index) => <span key={index} className="relative z-10 flex items-center justify-center [perspective:200px]">
      {index === 8 ? <span className="flip-omok-loop relative h-[80%] w-[80%] [transform-style:preserve-3d]"><FlipFace hex={B} /><FlipFace hex={R} back /></span>
        : stones.has(index) && <span className="relative h-[80%] w-[80%]"><FlipFace hex={stones.get(index)!} /></span>}
    </span>)}
    <span className="absolute right-2 top-2 z-20 rounded-full bg-[#17201e] px-2 py-1 text-[7px] font-black tracking-wider text-[#67e8ff] sm:right-3 sm:top-3 sm:text-[9px]">FLIP!</span>
  </div>;
}

function BlindGomokuPreview() {
  const stones = new Map<number, string>([[7, '#ef4957'], [8, '#ef4957'], [12, '#4e87ed'], [13, '#f4cf4b'], [17, '#4e87ed'], [18, '#f4cf4b'], [19, '#49bf83']]);
  return <div className="relative grid aspect-square w-full grid-cols-5 overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#080c12] p-2 shadow-xl ring-1 ring-[#67e8ff]/30 sm:w-[62%] sm:rounded-2xl sm:border-4 sm:p-3 sm:shadow-2xl">
    <div className="absolute inset-[12%]" style={{ backgroundImage: 'linear-gradient(to right, transparent 49%, rgba(103,232,255,.35) 49%, rgba(103,232,255,.35) 51%, transparent 51%), linear-gradient(to bottom, transparent 49%, rgba(103,232,255,.35) 49%, rgba(103,232,255,.35) 51%, transparent 51%)', backgroundSize: '25% 25%' }} />
    {Array.from({ length: 25 }, (_, index) => <span key={index} className="relative z-10 flex items-center justify-center">{stones.has(index) && <MiniFace color={stones.get(index)!} />}</span>)}
    <span className="absolute right-2 top-2 z-20 rounded-full bg-[#17201e] px-2 py-1 text-[7px] font-black tracking-wider text-[#ffd166] sm:right-3 sm:top-3 sm:text-[9px]">HIDDEN</span>
  </div>;
}

/** 포인트 오목: a board corner with black and white stones and three points put up for bidding. */
function PointOmokPreview() {
  const stones = new Map<number, 0 | 1>([[1, 0], [6, 1], [7, 0], [8, 1], [11, 0], [12, 0], [13, 1], [16, 1], [18, 0]]);
  const points = [21, 22, 23];
  return <div className="relative grid aspect-square w-full grid-cols-5 overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#12131a] p-2 shadow-xl ring-1 ring-[#ff5d8f]/30 sm:w-[62%] sm:rounded-2xl sm:border-4 sm:p-3 sm:shadow-2xl">
    <div className="absolute inset-[12%]" style={{ backgroundImage: 'linear-gradient(to right, transparent 49%, rgba(201,207,227,.3) 49%, rgba(201,207,227,.3) 51%, transparent 51%), linear-gradient(to bottom, transparent 49%, rgba(201,207,227,.3) 49%, rgba(201,207,227,.3) 51%, transparent 51%)', backgroundSize: '25% 25%' }} />
    {Array.from({ length: 25 }, (_, index) => <span key={index} className="relative z-10 flex items-center justify-center">
      {stones.has(index) && <b className={`absolute inset-[14%] rounded-full shadow-md ${stones.get(index) === 0 ? 'bg-[radial-gradient(circle_at_34%_30%,#5a5f6b,#15171c_45%,#050507)]' : 'bg-[radial-gradient(circle_at_34%_30%,#fff,#e9ecf2_45%,#aab1be)]'}`} />}
      {points.includes(index) && <b className="absolute inset-[16%] flex items-center justify-center rounded-full bg-[#ff5d8f]/30 font-mono text-xs font-black text-white ring-2 ring-[#ff5d8f]">{points.indexOf(index) + 1}</b>}
    </span>)}
    <span className="absolute right-2 top-2 z-20 rounded-full bg-[#17201e] px-2 py-1 text-[7px] font-black tracking-wider text-[#ff5d8f] sm:right-3 sm:top-3 sm:text-[9px]">10P</span>
  </div>;
}

/** The 돼지 저금통 table at 300×300: four stepped boxes with gold pigs around the clock. */
function HexagonPreview() {
  // The first broadcast board (rows 3-4-5-4-3) with the line Q-R-S (1+1+3 = target 5) picked out.
  const nums = [1, 6, 3, 2, 4, 5, 6, 2, 5, 2, 1, 3, 4, 5, 3, 5, 1, 1, 3];
  const s = 10, w = Math.sqrt(3) * s;
  const tiles: { x: number; y: number; v: number; on: boolean }[] = [];
  let i = 0;
  [3, 4, 5, 4, 3].forEach((len, row) => { for (let col = 0; col < len; col += 1) { tiles.push({ x: ((5 - len) * w) / 2 + col * w + w / 2, y: s + row * 1.5 * s, v: nums[i], on: i >= 16 }); i += 1; } });
  const hex = (x: number, y: number) => [0, 1, 2, 3, 4, 5].map((k) => { const a = (Math.PI / 180) * (60 * k - 90); return `${(x + (s - 0.6) * Math.cos(a)).toFixed(2)},${(y + (s - 0.6) * Math.sin(a)).toFixed(2)}`; }).join(' ');
  return <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#15182a] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl">
    <svg viewBox={`-2 -2 ${5 * w + 4} ${8 * s + 4}`} className="w-[86%]">
      {tiles.map((tile, k) => <g key={k}><polygon points={hex(tile.x, tile.y)} fill={tile.on ? '#ffcf3f' : '#efe8d6'} stroke="#e8b04a" strokeWidth={tile.on ? 1 : 0.4} /><text x={tile.x} y={tile.y + 3.4} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#17140d" fontFamily="Georgia, serif">{tile.v}</text></g>)}
    </svg>
    <span className="absolute right-[5%] top-[5%] rounded bg-[#2b2414] px-1 py-0.5 font-serif text-[8px] font-black text-[#f3e6c4] sm:px-2 sm:text-base">5</span>
  </div>;
}

// 슬리더링크's card for the Christmas season: the Christmas theme's board (cream paper in a pine frame, candy-cane
// numbers, a fairy-light loop with a star on top). The loop is a real one and the numbers are counted from it.
const XMAS_LOOP: [number, number][] = [[1, 0], [4, 0], [4, 1], [5, 1], [5, 4], [3, 4], [3, 5], [1, 5], [1, 3], [0, 3], [0, 1], [1, 1]];
const XMAS_SHOWN = new Set(['0,0', '2,0', '4,0', '1,1', '3,1', '0,2', '2,2', '4,2', '1,3', '3,3', '0,4', '2,4', '4,4']);
const XMAS_BULBS = ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'];
const XMAS_EDGES = XMAS_LOOP.flatMap(([x, y], i) => {
  const [nx, ny] = XMAS_LOOP[(i + 1) % XMAS_LOOP.length], steps = Math.abs(nx - x) + Math.abs(ny - y), dx = Math.sign(nx - x), dy = Math.sign(ny - y);
  return Array.from({ length: steps }, (_, k) => ({ x1: x + dx * k, y1: y + dy * k, x2: x + dx * (k + 1), y2: y + dy * (k + 1) }));
});
const xmasClue = (c: number, r: number) => XMAS_EDGES.filter((e) => (e.y1 === e.y2 ? (e.y1 === r || e.y1 === r + 1) && Math.min(e.x1, e.x2) === c : (e.x1 === c || e.x1 === c + 1) && Math.min(e.y1, e.y2) === r)).length;
const XMAS_SNOW = [[8, 10, 1.6], [26, 4, 1.1], [52, 9, 1.4], [78, 5, 1.2], [93, 14, 1.6], [4, 46, 1.2], [96, 52, 1.3], [7, 86, 1.5], [90, 90, 1.2], [60, 96, 1.1], [34, 93, 1.4]];

function SlitherPreview() {
  const n = 5, pad = 0.55, size = n + pad * 2;
  return <div className="relative w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#1f6b47] via-[#124a31] to-[#0c3524] p-1.5 shadow-xl ring-1 ring-[#ffd66b]/40 sm:w-[66%] sm:rounded-2xl sm:p-3 sm:shadow-2xl">
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">{XMAS_SNOW.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.75} />)}</svg>
    <svg viewBox={`${-pad} ${-pad} ${size} ${size}`} className="relative block w-full rounded-[4px] bg-gradient-to-b from-[#fffaf0] to-[#f3f7f2] shadow-[inset_0_0_10px_rgba(31,107,71,.22)]">
      <path d={`M${XMAS_LOOP.map(([x, y]) => `${x} ${y}`).join('L')}Z`} fill="none" stroke="#1f6b47" strokeWidth={0.13} strokeLinejoin="round" />
      {XMAS_EDGES.map((e, i) => <circle key={i} cx={(e.x1 + e.x2) / 2} cy={(e.y1 + e.y2) / 2} r={0.13} fill={XMAS_BULBS[i % XMAS_BULBS.length]} stroke="#fff" strokeWidth={0.03} />)}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, i) => <circle key={i} cx={i % (n + 1)} cy={Math.floor(i / (n + 1))} r={0.075} fill="#1f5b3f" />)}
      {Array.from({ length: n * n }, (_, i) => { const c = i % n, r = Math.floor(i / n); return XMAS_SHOWN.has(`${c},${r}`) ? (
        <g key={i} transform={`translate(${c + 0.5} ${r + 0.5}) scale(1.75)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={CUTE_DIGITS[xmasClue(c, r)]} stroke="#e23b4e" strokeWidth={DIGIT_PEN} />
          <path d={CUTE_DIGITS[xmasClue(c, r)]} stroke="#fff" strokeWidth={DIGIT_STRIPE} strokeDasharray={DIGIT_STRIPE_DASH} />
        </g>) : null; })}
      <path d={starPath(0.3)} transform="translate(2.5 0)" fill="#ffc23d" stroke="#fff" strokeWidth={0.04} strokeLinejoin="round" />
    </svg>
  </div>;
}


function LaserJanggiPreview() {
  const pieces = [
    { id:'hp-l',owner:0 as const,type:'laser' as const,row:0,col:0,direction:1 as const },
    { id:'hp-t',owner:0 as const,type:'triangle' as const,row:0,col:0,direction:1 as const },
    { id:'hp-s',owner:1 as const,type:'splitter' as const,row:0,col:0,direction:0 as const },
    { id:'hp-k',owner:1 as const,type:'king' as const,row:0,col:0,direction:0 as const },
  ];
  return <div className="relative grid aspect-square w-full grid-cols-4 grid-rows-4 overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#05080d] p-2 shadow-xl ring-1 ring-[#59e6ff]/30 sm:w-[62%] sm:rounded-2xl sm:border-4 sm:p-3 sm:shadow-2xl">{Array.from({length:16},(_,i)=><span key={i} className="border-b border-r border-[#59e6ff]/20" />)}<span className="absolute left-[9%] top-[58%] h-[22%] w-[22%]"><LaserPiece piece={pieces[0]} /></span><span className="absolute left-[38%] top-[58%] h-[22%] w-[22%]"><LaserPiece piece={pieces[1]} /></span><span className="absolute right-[10%] top-[12%] h-[22%] w-[22%]"><LaserPiece piece={pieces[3]} /></span><span className="absolute right-[38%] top-[34%] h-[22%] w-[22%]"><LaserPiece piece={pieces[2]} /></span><i className="absolute left-[27%] top-[68.5%] h-[2px] w-[20%] bg-[#59e6ff] shadow-[0_0_8px_#59e6ff]" /><i className="absolute left-[48%] top-[49%] h-[20%] w-[2px] bg-[#ff4d6d] shadow-[0_0_8px_#ff4d6d]" /></div>;
}

function BlackWhitePreview() {
  // My tile face up, the other side's tile face down: only its colour shows.
  const tile = (black: boolean, n: string, tilt: string) => <span className={`flex aspect-[5/7] w-[34%] items-center justify-center rounded-[10%] border-2 text-[22px] font-black shadow-xl sm:text-6xl ${tilt} ${black ? 'border-[#55555e] bg-gradient-to-b from-[#34343b] to-[#050506] text-[#f4efe4]' : 'border-white bg-gradient-to-b from-[#fffdf8] to-[#cfc8ba] text-[#0d0d10]'}`}>{n}</span>;
  return <div className="relative flex aspect-square w-full items-center justify-center gap-[6%] overflow-hidden rounded-xl border-[3px] border-[#17201e] bg-[#121217] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(233,196,106,.22),transparent_65%)]" />
    {tile(false, '7', '-rotate-6')}{tile(true, '?', 'rotate-6')}
    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#e9c46a] px-2 py-0.5 text-[7px] font-black tracking-wider text-[#17120a] sm:bottom-4 sm:text-[10px]">WIN?</span>
  </div>;
}




function RussianJanggiPreview() {
  // [owner, sizes bottom → top]: one cell shows a big cup that has swallowed a small one.
  const cells: ([0 | 1, (0 | 1 | 2)[]] | null)[] = [[1, [2]], null, [0, [0]], null, [0, [1, 2]], [1, [1]], [0, [1]], null, [1, [0]]];
  return <div className="grid aspect-square w-full grid-cols-3 gap-1 rounded-xl border-[3px] border-[#17201e] bg-[#2a1d14] p-1 shadow-xl sm:w-[58%] sm:gap-1.5 sm:rounded-2xl sm:border-4 sm:p-2 sm:shadow-2xl">
    {cells.map((cell, i) => <span key={i} className="relative rounded-md bg-[#6b4a2f] shadow-[inset_0_4px_10px_rgba(0,0,0,.5)] sm:rounded-lg">{cell && <RJPiece owner={cell[0]} size={cell[1][cell[1].length - 1]} className="absolute inset-x-0 bottom-[10%] mx-auto" style={{ width: `${[50, 70, 90][cell[1][cell[1].length - 1]]}%`, aspectRatio: `${CUP_RATIO}` }} />}</span>)}
  </div>;
}


function GyulhapPreview() {
  const cards = [
    ['#f4efe4', '#21a5ff', 'rounded-full'], ['#777b83', '#ff4d5e', '[clip-path:polygon(50%_0,100%_100%,0_100%)]'], ['#111318', '#ffd449', 'rounded-[8%]'],
    ['#777b83', '#ffd449', 'rounded-[8%]'], ['#111318', '#21a5ff', 'rounded-full'], ['#f4efe4', '#ff4d5e', '[clip-path:polygon(50%_0,100%_100%,0_100%)]'],
    ['#111318', '#ff4d5e', '[clip-path:polygon(50%_0,100%_100%,0_100%)]'], ['#f4efe4', '#ffd449', 'rounded-[8%]'], ['#777b83', '#21a5ff', 'rounded-full'],
  ];
  return <div className="grid aspect-square w-full grid-cols-3 gap-1 rounded-xl border-[3px] border-[#17201e] bg-[#15161b] p-1 shadow-xl sm:w-[62%] sm:gap-2 sm:border-4 sm:p-2">{cards.map(([bg, ink, shape], i) => <span key={i} className="relative flex items-center justify-center rounded-md" style={{ background: bg }}><i className={`h-[48%] w-[48%] ${shape}`} style={{ background: ink }} /></span>)}</div>;
}

// The SVG has no size of its own, so it needs a square frame (like the other tiles) or the card measures it as 0×0.
function FogPreview() {
  return <div className="relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#17201e] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl"><FogTile className="block h-full w-full" /></div>;
}

/** A game's home-card picture, by catalog id (also used by the game list page). */
export function GamePreview({ id }: { id: GameId }) {
  switch (id) {
    case 'missingStudy': return <MsTile />;
    case 'propositionGo': return <PropTile />;
    case 'equationSignal': return <SignalTile />;
    case 'equationTower': return <TowerTile />;
    case 'hiddenWord': return <HiddenWordTile />;
    case 'hiddenWordPlus': return <HiddenWordPlusTile />;
    case 'hiddenWordLiar': return <LiarTile />;
    case 'gradation': return <GradationTile />;
    case 'cardJanggi': return <CjTile />;
    case 'colorLinkDuel': return <CldTile />;
    case 'sniperHoldem': return <SniperHoldemTile />;
    case 'hitStay': return <HitStayTile />;
    case 'timeAuction': return <TimeAuctionTile />;
    case 'mineOblivion': return <MineOblivionTile />;
    case 'goldSilverBronze': return <GsbTile />;
    case 'threeStoryOmok': return <TsoTile />;
    case 'choiceHoldem': return <ChoiceHoldemTile />;
    case 'mysterySign': return <MsnTile />;
    case 'fogSlither': return <FogPreview />;
    case 'pointOmok': return <PointOmokPreview />;
    case 'magicswap': return <MagicSwapPreview />;
    case 'blockstack': return <BlockStackPreview />;
    case 'fourThree': return <FourThreePreview />;
    case 'binairo': return <BinairoPreview />;
    case 'onestroke': return <OneStrokePreview />;
    case 'colorlink': return <ColorLinkPreview />;
    case 'starbattle': return <StarBattlePreview />;
    case 'nurikabe': return <NurikabePreview />;
    case 'hitori': return <HitoriPreview />;
    case 'kenken': return <KenKenPreview />;
    case 'hexslither': return <HexSlitherPreview />;
    case 'masyu': return <MasyuPreview />;
    case 'nonogram': return <NonogramPreview />;
    case 'twoSidedPoker': return <TwoSidedPokerPreview />;
    case 'monorail': return <MonorailPreview />;
    case 'flipOmok': return <FlipOmokPreview />;
    case 'nineMensMorris': return <MorrisPreview />;
    case 'wallgo2': return <WallGo2Tile />;
    case 'slitherlink': return <SlitherPreview />;
    case 'gyulhap': return <GyulhapPreview />;
    case 'indianPoker': return <IndianPokerArt />;
    case 'hexagon': return <HexagonPreview />;
    case 'merge2048': return <Merge2048Preview />;
    case 'piggyBank': return <PiggyBankArt />;
    case 'nemoCount': return <NemoCountTile />;
    case 'blackWhite': return <BlackWhitePreview />;
    case 'blackWhite2': return <BlackWhite2Tile />;
    case 'laserJanggi': return <LaserJanggiPreview />;
    case 'blindGomoku': return <BlindGomokuPreview />;
    case 'wallgo': return <WallGoTile />;
    case 'russianRoulette': return <RouletteTile />;
    case 'heavy13': return <Heavy13Art />;
    case 'janggi': return <JanggiTile />;
    case 'russianJanggi': return <RussianJanggiPreview />;
    case 'sudoku': return <SudokuTile />;
  }
}

export default function HomeClient() {
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const openCard = <OpenMatchCard previews={{
      missingStudy: <MsTile />, propositionGo: <PropTile />, equationSignal: <SignalTile />, equationTower: <TowerTile />, gradation: <GradationTile />, cardJanggi: <CjTile />, colorLinkDuel: <CldTile />, hitStay: <HitStayTile />, sniperHoldem: <SniperHoldemTile />, pointOmok: <PointOmokPreview />, merge2048: <Merge2048Preview />, magicswap: <MagicSwapPreview />, blockstack: <BlockStackPreview />, fourThree: <FourThreePreview />, binairo: <BinairoPreview />, onestroke: <OneStrokePreview />, colorlink: <ColorLinkPreview />, starbattle: <StarBattlePreview />, masyu: <MasyuPreview />, nonogram: <NonogramPreview />, twoSidedPoker: <TwoSidedPokerPreview />, monorail: <MonorailPreview />, slitherlink: <SlitherPreview />, gyulhap: <GyulhapPreview />, indianPoker: <IndianPokerArt />, hexagon: <HexagonPreview />, piggyBank: <PiggyBankArt />, nemoCount: <NemoCountTile />, blackWhite: <BlackWhitePreview />, blackWhite2: <BlackWhite2Tile />, laserJanggi: <LaserJanggiPreview />,
      blindGomoku: <BlindGomokuPreview />, nineMensMorris: <MorrisPreview />, flipOmok: <FlipOmokPreview />, wallgo: <WallGoTile />, wallgo2: <WallGo2Tile />, russianRoulette: <RouletteTile />, heavy13: <Heavy13Art />,
      janggi: <JanggiTile />, russianJanggi: <RussianJanggiPreview />,
      timeAuction: <TimeAuctionTile />, mineOblivion: <MineOblivionTile />, goldSilverBronze: <GsbTile />, threeStoryOmok: <TsoTile />, choiceHoldem: <ChoiceHoldemTile />, mysterySign: <MsnTile />, fogSlither: <FogPreview />,
      hiddenWord: <HiddenWordTile />, hiddenWordPlus: <HiddenWordPlusTile />,
    }} />;
  // Phones get the app home, wider screens (foldables, tablets, desktop) the web home. Both are in the server HTML (CSS picks one);
  // once the browser knows its width the other is dropped.
  if (phone === true) return <HomeApp Preview={GamePreview} openMatch={openCard} />;
  return <>
    {phone === null && <div className="sm:hidden"><HomeApp Preview={GamePreview} openMatch={openCard} Heading="p" /></div>}
    <HomeWeb Preview={GamePreview} openMatch={openCard} className={phone === null ? 'hidden sm:block' : ''} />
  </>;
}
