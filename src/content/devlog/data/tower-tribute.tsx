// Shared parts of the floor-100 tribute columns from the third climber on (s0-0n-, daramjwi17-, hkr-clone-, candinable- and caramel-tower-100): the
// record cards, the day / wall / last-floors tables and the comparison of everyone who has cleared floor 100.
// Numbers are the players' own tower attempts; the first two climbers' are those published in their columns.
import { Fragment } from 'react';
import type { GuideBlock } from '@/content/guides/types';
import type { Loc } from '../masters-kit';

export type Day = [date: string, attempts: number, floors: [number, number] | null];
export type Wall = [floor: number, ko: string, en: string, attempts: number, whenKo: string, whenEn: string];
export type Final = [floor: number, attempts: number, ko: string, en: string];

/** Floors 88–100 as they are played now (src/lib/puzzleTower/floors.ts). */
const LAST_FLOORS: Record<number, [string, string]> = {
  88: ['3개의 문 · 10번째 방까지', 'Three Doors · reach room 10'],
  89: ['스타배틀 10×10 · 실수 없이', 'Star Battle 10×10 · no mistakes'],
  90: ['안개 슬리더 11×11', 'Fog Slither 11×11'],
  91: ['벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI'],
  92: ['켄켄 9×9', 'KenKen 9×9'],
  93: ['슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes'],
  94: ['3층 오목 · 어려움 AI, 4분 30초 안에', 'Three-Story Omok · hard AI, within 4:30'],
  95: ['컬러 잇기 7×7 · 3분 안에', 'Color Link 7×7 · within 3 min'],
  96: ['벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first'],
  97: ['노노그램 15×15 · 10분 30초 안에', 'Nonogram 15×15 · within 10:30'],
  98: ['컬러 링크 · 매우 어려움 AI, 15분 안에', 'Color Link Duel · hardest AI, within 15 min'],
  99: ['안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes'],
  100: ['슬리더링크 15×15 · 27분 안에', 'Slitherlink 15×15 · within 27 min'],
};

export function TowerBadges({ items }: { items: [string, string][] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3">
          <p className="break-keep text-[12px] font-bold text-white/50">{label}</p>
          <p className="mt-1 break-keep text-xl font-black text-(--accent)">{value}</p>
        </div>
      ))}
    </div>
  );
}

export const daysTable = (loc: Loc, days: Day[]): GuideBlock => {
  const ko = loc === 'ko';
  return {
    type: 'table', fit: true, head: ko ? ['날짜', '도전', '그날 넘은 층', '층 수'] : ['Day', 'Attempts', 'Floors cleared', 'Floors'],
    rows: days.map(([d, n, f]) => [d, ko ? `${n}번` : `${n}`, !f ? '—' : f[0] === f[1] ? (ko ? `${f[0]}층` : `${f[0]}`) : ko ? `${f[0]}층 → ${f[1]}층` : `${f[0]} → ${f[1]}`, f ? `${f[1] - f[0] + 1}` : '0']),
    caption: ko ? '도전은 시작한 날짜로 셌어요(한국 시간).' : 'Attempts are counted by the day they started (Korean time).',
  };
};

export const wallsTable = (loc: Loc, walls: Wall[]): GuideBlock => {
  const ko = loc === 'ko';
  return { type: 'table', fit: true, head: ko ? ['층', '게임', '도전', '처음 → 넘은 때'] : ['Floor', 'Game', 'Attempts', 'First try → cleared'], rows: walls.map(([f, k, e, n, tk, te]) => [ko ? `${f}층` : `${f}`, ko ? k : e, `${n}`, ko ? tk : te]) };
};

export const finalTable = (loc: Loc, rows: Final[]): GuideBlock => {
  const ko = loc === 'ko';
  return { type: 'table', fit: true, head: ko ? ['층', '게임', '도전 · 넘은 판'] : ['Floor', 'Game', 'Tries · the clear'], rows: rows.map(([f, n, tk, te]) => [ko ? `${f}층` : `${f}`, LAST_FLOORS[f][ko ? 0 : 1], ko ? `${n}번 · ${tk}` : `${n} · ${te}`]) };
};

/** The first `count` climbers of floor 100, in the order they got there. All side by side on a phone too. */
function Climbers({ loc, me, count }: { loc: Loc; me: number; count: number }) {
  const ko = loc === 'ko';
  const n = (x: number) => (ko ? `${x}번` : `${x}`);
  const names = ['킬러', '무나', 's0_0n', '다람쥐|17', '현경렬|클론', '캔디|너블', '카라멜'].slice(0, count); // |: where a name may break on a phone (six columns)
  const all: [string, string[]][] = [
    [ko ? '전체 도전' : 'All attempts', [n(454), n(613), n(450), n(700), n(535), n(417), n(590)]],
    [ko ? '1층에서 100층까지' : 'Floor 1 to 100', ko ? ['3일 8시간', '7일 18시간', '9일 5시간', '10일 21시간', '12일 4시간', '8일 17시간', '8일 15시간'] : ['3 d 8 h', '7 d 18 h', '9 d 5 h', '10 d 21 h', '12 d 4 h', '8 d 17 h', '8 d 15 h']],
    [ko ? '한 번에 넘은 층' : 'First-try floors', ko ? ['54개', '40개', '34개', '37개', '34개', '50개', '30개'] : ['54', '40', '34', '37', '34', '50', '30']],
    [ko ? '논리 퍼즐 47개 층' : 'Logic puzzles, 47 floors', [n(56), n(275), n(138), n(158), n(236), n(76), n(156)]],
    [ko ? '안개 슬리더 7개 층' : 'Fog Slither, 7 floors', [n(25), n(116), n(23), n(98), n(73), n(15), n(100)]],
    [ko ? 'AI 대전·점수 40개 층' : 'AI matches and scores, 40 floors', [n(180), n(213), n(270), n(398), n(204), n(301), n(297)]],
    [ko ? '히든 워드 6개 층' : 'Hidden Word, 6 floors', [n(193), n(9), n(19), n(46), n(22), n(25), n(37)]],
    [ko ? '100층을 푼 시간' : 'Floor 100 solved in', ko ? ['14분 23초', '18분 52초', '24분 16초', '14분 10초', '14분 34초', '11분 58초', '10분 5초'] : ['14:23', '18:52', '24:16', '14:10', '14:34', '11:58', '10:05']],
  ];
  const rows = all.map(([label, cells]) => [label, cells.slice(0, count)] as const);
  if (count > 6) return <ClimbersByRow loc={loc} me={me} names={names.map((name) => name.replace('|', ''))} rows={rows} />;
  const many = count > 4, six = count > 5;
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
      <table className="w-full table-fixed border-collapse text-center text-[12px] tabular-nums sm:text-sm">
        <thead>
          <tr className="border-b border-white/10 align-bottom text-(--accent)">
            <th className={many ? 'w-[23%] sm:w-[27%]' : 'w-[27%]'} />
            {names.map((name, i) => <th key={name} scope="col" className={`break-keep px-0.5 py-3 font-black ${many ? 'text-[10.5px] tracking-[-0.06em] sm:text-sm sm:tracking-normal' : ''} ${i === me ? 'bg-white/[0.07]' : ''}`}><span className="block text-[10.5px] font-bold text-white/45">{ko ? `${i + 1}번째` : `#${i + 1}`}</span>{six ? name.split('|').map((part, k) => <Fragment key={part}>{k > 0 && <wbr />}{part}</Fragment>) : name.replace('|', '')}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cells]) => (
            <tr key={label} className="border-b border-white/5 last:border-0">
              <th scope="row" className="break-keep py-2.5 pl-3 pr-1 text-left text-[11.5px] font-bold leading-snug text-white/60 sm:text-[13px]">{label}</th>
              {cells.map((v, i) => <td key={names[i]} className={`break-keep px-0.5 py-2.5 leading-snug ${six ? 'text-[11px] tracking-[-0.05em] sm:text-sm sm:tracking-normal' : ''} ${i === me ? 'bg-white/[0.07] font-black text-white' : 'text-white/75'}`}>{six ? v.replace(/(\d) ([dh])/g, '$1\u00a0$2') : v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Seven climbers and more: one row each, in two tables of four numbers (side by side on a wide screen), so nothing is squeezed on a phone. */
function ClimbersByRow({ loc, me, names, rows }: { loc: Loc; me: number; names: string[]; rows: (readonly [string, string[]])[] }) {
  const ko = loc === 'ko';
  // columns by their place in `rows`, with short heads; the floor counts are in the caption
  const tables: [row: number, head: string][][] = ko
    ? [[[0, '전체 도전'], [1, '걸린 시간'], [2, '한 번에'], [7, '100층']], [[3, '논리 퍼즐'], [4, '안개 슬리더'], [5, 'AI·점수'], [6, '히든 워드']]]
    : [[[0, 'Tries'], [1, 'Climb'], [2, 'First try'], [7, 'Floor 100']], [[3, 'Logic'], [4, 'Fog Slither'], [5, 'AI, scores'], [6, 'Hidden Word']]];
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {tables.map((cols) => (
        <div key={cols[0][0]} className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
          <table className="h-full w-full table-fixed border-collapse text-center text-[12px] tabular-nums sm:text-[13px]">
            <thead>
              <tr className="border-b border-white/10 align-bottom text-(--accent)">
                <th className="w-[27%]" />
                {cols.map(([r, head]) => <th key={r} scope="col" className="break-keep px-0.5 py-2.5 font-black leading-snug">{head}</th>)}
              </tr>
            </thead>
            <tbody>
              {names.map((name, i) => (
                <tr key={name} className={`border-b border-white/5 last:border-0 ${i === me ? 'bg-white/[0.07] font-black text-white' : 'text-white/75'}`}>
                  <th scope="row" className={`break-keep py-2 pl-3 pr-1 text-left leading-snug ${i === me ? 'font-black text-white' : 'font-bold text-white/80'}`}><span className="block text-[10.5px] font-bold text-white/45">{ko ? `${i + 1}번째` : `#${i + 1}`}</span>{name}</th>
                  {cols.map(([r]) => <td key={r} className="break-keep px-0.5 py-2 leading-snug">{rows[r][1][i].replace(/(\d) ([dh])/g, '$1\u00a0$2')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

/** `me`: the column's own climber, counted from 0. `count`: how many had cleared floor 100 when the column was written. */
export const climbersTable = (loc: Loc, me: number, count = 4): GuideBlock => ({
  type: 'figure', wide: true, node: <Climbers loc={loc} me={me} count={count} />,
  caption: loc === 'ko'
    ? `${count > 6 ? '2027년 1월 2일' : `2026년 12월 ${count > 4 ? 31 : 29}일`} 기준이에요. ${count > 6 ? '논리 퍼즐은 47개 층, 안개 슬리더는 7개 층, AI 대전·점수 게임은 40개 층, 히든 워드는 6개 층의 도전을 더했어요. ' : ''}94층은 12월 25일에 조건이 바뀌어서, 킬러님은 바뀌기 전의 층을 넘었어요.`
    : `As of ${count > 6 ? '2 January 2027' : `${count > 4 ? 31 : 29} December 2026`}. ${count > 6 ? 'Tries are added up over 47 logic floors, 7 Fog Slither floors, 40 floors of AI matches and score games, and 6 Hidden Word floors. ' : ''}Floor 94 changed on 25 December; 킬러 cleared it as it was before.`,
});
