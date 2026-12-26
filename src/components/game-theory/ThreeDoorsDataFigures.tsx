// Figures of the 3개의 문 data column (three-doors-real-runs): stat tiles, the first place's sixteen runs, runs against
// best record, the three-door habits. Server components, plain SVG/HTML in the style of GTCharts.tsx; every number comes from
// src/content/game-theory/data/three-doors-runs.ts.
import { Crown } from 'lucide-react';
import {
  BESTS, DAYS, DOORS, FIRST_PLACE, GUESTS, MEMBERS, PASS_RATE, PASSED, PICKS, PLAYERS, STARTED, endedAt, expectedAt, expectedReach, reached, typicalBest,
} from '@/content/game-theory/data/three-doors-runs';
import { GTBarChart, GT_SERIES } from './GTCharts';
import { Titled } from './GTSolvedCharts';
import { TdPodiumName } from './TdCheers';

const [ACTUAL, THEORY] = GT_SERIES;
const n = (v: number) => v.toLocaleString('en-US');

/** The totals. */
export function TdDataTiles({ en }: { en: boolean }) {
  const tiles: [string, string, string][] = en
    ? [['Runs', n(STARTED), 'in nine days'], ['Players', n(MEMBERS), `members, plus ${GUESTS} guest browsers`], ['Doors opened', n(PICKS), 'one pick each'], ['Passed', `${PASS_RATE.toFixed(2)}%`, `${n(PASSED)} doors (theory 66.67%)`]]
    : [['시작한 판', `${n(STARTED)}판`, '9일 동안'], ['도전한 사람', `${n(MEMBERS)}명`, `회원 기준, 비회원 브라우저 ${GUESTS}개 별도`], ['고른 문', `${n(PICKS)}번`, '한 방에 한 번씩'], ['통과한 비율', `${PASS_RATE.toFixed(2)}%`, `${n(PASSED)}번 통과 (이론 66.67%)`]];
  return (
    <dl className="grid grid-cols-2 gap-2.5">
      {tiles.map(([label, value, sub]) => (
        <div key={label} className="flex flex-col rounded-xl bg-white/[0.045] px-3.5 py-3">
          <dt className="text-[11.5px] font-bold text-white/55">{label}</dt>
          <dd className="mt-0.5 text-[22px] font-black leading-tight tracking-[-0.03em] text-white/95 sm:text-[26px]">{value}</dd>
          <dd className="mt-1 break-keep text-[11.5px] leading-4 text-white/45">{sub}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TdDaysChart({ en }: { en: boolean }) {
  return (
    <Titled title={en ? 'Runs started per day' : '하루에 시작한 판 수'}>
      <GTBarChart categories={DAYS.map(([d]) => d)} series={[{ name: en ? 'runs' : '판', values: DAYS.map(([, v]) => v) }]} unit="" decimals={0} label={en ? 'Runs started per day, 18 to 26 December' : '12월 18일부터 26일까지 하루에 시작한 판 수'} />
    </Titled>
  );
}

/** The first place's sixteen runs, in order: fifteen ordinary ones, then 26. */
export function TdFirstPlaceRuns({ en }: { en: boolean }) {
  const W = 360, H = 206, L = 26, R = 8, T = 22, B = 34, top = 28;
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const step = (W - L - R) / FIRST_PLACE.length, bw = 13;
  return (
    <Titled title={en ? 'First place: rooms passed in each run' : '1등의 판별 기록 (통과한 방 수)'}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={en ? `Rooms passed in runs 1 to 16: ${FIRST_PLACE.join(', ')}` : `1판부터 16판까지 통과한 방 수: ${FIRST_PLACE.join(', ')}`}>
        {[0, 10, 20].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.35 : 0.08} />
            <text x={L - 5} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.45}>{t}</text>
          </g>
        ))}
        {FIRST_PLACE.map((v, i) => {
          const x = L + i * step + (step - bw) / 2, last = i === FIRST_PLACE.length - 1, h = y(0) - y(v), r = Math.min(4, h / 2);
          return (
            <g key={i}>
              <title>{en ? `Run ${i + 1}: ${v}` : `${i + 1}번째 판: ${v}개`}</title>
              {v > 0 && <path d={`M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + bw - r} Q${x + bw},${y(v)} ${x + bw},${y(v) + r} V${y(0)} Z`} fill={ACTUAL} fillOpacity={last ? 1 : 0.5} />}
              <text x={x + bw / 2} y={y(v) - 5} textAnchor="middle" fontSize={last ? 14 : 10.5} fontWeight={last ? 900 : 700} fill="currentColor" fillOpacity={last ? 0.95 : 0.6}>{v}</text>
              {(i === 0 || i === 4 || i === 9 || last) && <text x={x + bw / 2} y={y(0) + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.6}>{i + 1}</text>}
            </g>
          );
        })}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize={10.5} fill="currentColor" fillOpacity={0.45}>{en ? 'run' : '몇 번째 판'}</text>
      </svg>
    </Titled>
  );
}

const LAST = 12; // rooms 0–11 one by one, then 12 or more
/** How many runs ended at each room, next to 13,756 × (1/3)(2/3)^k. */
export function TdEndedChart({ en }: { en: boolean }) {
  const ks = Array.from({ length: LAST + 1 }, (_, k) => k);
  return (
    <Titled title={en ? 'Where the runs ended: real and expected' : '몇 개를 통과하고 끝났을까: 실제와 이론'}>
      <GTBarChart categories={ks.map((k) => (k === LAST ? `${LAST}+` : String(k)))} unit="" decimals={0} max={5000}
        series={[
          { name: en ? 'Real runs' : '실제 판 수', values: ks.map((k) => (k === LAST ? reached(LAST) : endedAt(k))) },
          { name: en ? 'Expected from probability' : '확률로 계산한 판 수', values: ks.map((k) => (k === LAST ? expectedReach(LAST) : expectedAt(k))) },
        ]}
        xLabel={en ? 'rooms passed' : '통과한 방 수'} label={en ? 'Runs by rooms passed, real and expected' : '통과한 방 수별 판 수, 실제와 이론'} />
    </Titled>
  );
}

/** Members by best run. */
export function TdBestsChart({ en }: { en: boolean }) {
  const ks = Array.from({ length: 19 }, (_, k) => k);
  const deep = Object.entries(BESTS).filter(([k]) => Number(k) >= 18).reduce((a, [, v]) => a + v, 0);
  return (
    <Titled title={en ? 'Members by their best run' : '회원들의 최고 기록'}>
      <GTBarChart categories={ks.map((k) => (k === 18 ? '18+' : String(k)))} unit="" decimals={0} series={[{ name: en ? 'members' : '회원 수', values: ks.map((k) => (k === 18 ? deep : BESTS[k] ?? 0)) }]}
        xLabel={en ? 'best run (rooms passed)' : '최고 기록 (통과한 방 수)'} label={en ? 'Members by best run' : '최고 기록별 회원 수'} />
    </Titled>
  );
}

/** Runs played (log scale) against best run, with the best you would expect from that many runs. */
export function TdRunsVsBest({ en }: { en: boolean }) {
  const W = 360, H = 262, L = 28, R = 12, T = 40, B = 36, top = 30;
  const maxLg = Math.log10(4000);
  const x = (runs: number) => L + (Math.log10(runs) / maxLg) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  // The median best changes one room at a time; the line is drawn through the runs where it steps.
  const curve = Array.from({ length: 73 }, (_, i) => 10 ** ((i / 72) * maxLg)).map((m) => {
    // median of the continuous version: (1 − (2/3)^k)^m = 1/2
    const k = Math.max(0, Math.log(1 - 0.5 ** (1 / m)) / Math.log(2 / 3));
    return `${x(m).toFixed(1)},${y(k).toFixed(1)}`;
  });
  const LABEL: Record<string, { t: [string, string]; dx: number; dy: number; a: 'start' | 'end' | 'middle' }> = {
    first: { t: ['1등 · 17판', '1st · 17 runs'], dx: 9, dy: 4, a: 'start' },
    second: { t: ['2등 · 89판', '2nd · 89 runs'], dx: 9, dy: 1, a: 'start' },
    third: { t: ['3등 · 88판', '3rd · 88 runs'], dx: 9, dy: 9, a: 'start' },
    most: { t: ['최다 · 2,020판', 'most · 2,020'], dx: 28, dy: 20, a: 'end' },
  };
  return (
    <Titled title={en ? 'Runs played and best run' : '판 수와 최고 기록'}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={en ? 'Runs played on a log scale against the best run, with the expected best' : '판 수(로그 눈금)와 최고 기록, 그리고 그 판 수에서 기대되는 최고 기록'}>
        <circle cx={L + 6} cy={9} r={4.5} fill={ACTUAL} /><text x={L + 17} y={13} fontSize={11.5} fill="currentColor" fillOpacity={0.75}>{en ? 'a real player' : '실제 플레이어'}</text>
        <line x1={L} x2={L + 12} y1={26} y2={26} stroke={THEORY} strokeWidth={2} /><text x={L + 17} y={30} fontSize={11.5} fill="currentColor" fillOpacity={0.75}>{en ? 'the best you would expect from that many runs' : '그만큼 하면 보통 나오는 최고 기록 (이론)'}</text>
        {[0, 10, 20, 30].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.35 : 0.08} />
            <text x={L - 5} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.45}>{t}</text>
          </g>
        ))}
        {[1, 10, 100, 1000].map((m) => <text key={m} x={x(m)} y={y(0) + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.6}>{n(m)}</text>)}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize={10.5} fill="currentColor" fillOpacity={0.45}>{en ? 'runs played (each step is ten times more)' : '지금까지 한 판 수 (한 칸마다 10배)'}</text>
        <polyline points={curve.join(' ')} fill="none" stroke={THEORY} strokeWidth={2} strokeLinejoin="round" />
        {PLAYERS.map((p) => {
          const l = LABEL[p.id], typical = typicalBest(p.runs);
          return (
            <g key={p.id}>
              <circle cx={x(p.runs)} cy={y(p.best)} r={5} fill={ACTUAL} stroke="#121319" strokeWidth={2}><title>{en ? `${n(p.runs)} runs, best ${p.best} (expected about ${typical})` : `${n(p.runs)}판, 최고 ${p.best}개 (보통 ${typical}개)`}</title></circle>
              {l && <text x={x(p.runs) + l.dx} y={y(p.best) + l.dy} textAnchor={l.a} fontSize={11} fontWeight={800} fill="currentColor" fillOpacity={0.9}>{l.t[en ? 1 : 0]}</text>}
            </g>
          );
        })}
      </svg>
    </Titled>
  );
}

/** First pick of a run by door, next to where the 헬 door really was. */
export function TdDoorHabits({ en }: { en: boolean }) {
  return (
    <Titled title={en ? 'What people pick first, and where the hell door was' : '사람이 처음 고르는 문, 헬 바둑알이 있던 문'}>
      <GTBarChart categories={en ? ['Left', 'Middle', 'Right'] : ['왼쪽', '가운데', '오른쪽']} max={50}
        series={[
          { name: en ? 'Picked first in a run (%)' : '첫 방에서 고른 비율 (%)', values: DOORS.map((d) => d.first) },
          { name: en ? 'The hell door was here (%)' : '헬 바둑알이 있던 비율 (%)', values: DOORS.map((d) => d.hell) },
        ]}
        label={en ? 'Share of first picks and of hell doors by position' : '문 위치별 첫 선택 비율과 헬 문 비율'} />
    </Titled>
  );
}

/** The three places: rooms, the run it came on, runs in all. */
export function TdPodium({ en }: { en: boolean }) {
  const rows = [{ rank: 1, rooms: 26, at: 16, all: 17 }, { rank: 2, rooms: 22, at: 49, all: 89 }, { rank: 3, rooms: 20, at: 24, all: 88 }];
  return (
    <ol className="space-y-2">
      {rows.map((r) => (
        <li key={r.rank} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 ${r.rank === 1 ? 'bg-(--accent)/[0.1] ring-1 ring-(--accent)/40' : 'bg-white/[0.045]'}`}>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[15px] font-black ${r.rank === 1 ? 'bg-(--accent) text-black/85' : 'bg-white/10 text-white/85'}`}>{r.rank === 1 ? <Crown size={17} aria-label="1" /> : r.rank}</span>
          <span className="min-w-0 flex-1">
            <TdPodiumName rank={r.rank as 1 | 2 | 3} />
            <span className="block text-[17px] font-black tracking-[-0.02em] text-white/95">{en ? `${r.rooms} rooms` : `방 ${r.rooms}개`}</span>
            <span className="block text-[12px] text-white/50">{en ? `${r.all} runs in all` : `지금까지 모두 ${r.all}판`}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className="block text-[11px] font-bold text-white/50">{en ? 'came on run' : '기록이 나온 판'}</span>
            <span className="block text-[19px] font-black leading-tight text-white/95">{en ? r.at : `${r.at}번째`}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
