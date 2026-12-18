"use client";

// The 운과 확률 articles' hands-on parts (src/content/game-theory/articles/three-doors-*.tsx, monty-hall-problem.tsx):
// an odds calculator for any room count, a Monty Hall simulator with three host rules, and an auto-player that runs
// 3개의 문 a hundred times at a go. Dice are thrown only in click handlers (Math.random), so the server HTML and the
// first client render match. Odds math comes from src/lib/threeDoorsOdds.ts, the same functions the game's result
// screen uses, so the numbers always agree with the game.
import { useState } from 'react';
import { beaten, coinStreak, fmtOneIn, fmtPercent, nextGoal, oneIn, topPercent } from '@/lib/threeDoorsOdds';

const ACC = '#ffcc4d';
const BLUE = '#5aa9ff';
const RED = '#ff5d6c';
const btn = 'rounded-full border px-3 py-1.5 text-[12px] font-black transition active:scale-[.97]';
const btnOn = 'border-[#ffcc4d] bg-[#ffcc4d] text-black/85';
const btnOff = 'border-white/15 text-white/65 hover:border-white/40 hover:text-white';
const big = 'rounded-xl bg-[#ffcc4d] px-4 py-2.5 text-[13px] font-black text-black/85 transition hover:brightness-110 active:scale-[.98] disabled:opacity-40';
const ghost = 'rounded-xl border border-white/15 px-4 py-2.5 text-[13px] font-black text-white/70 transition hover:text-white active:scale-[.98]';
const num = (x: number, en: boolean, d = 0) => x.toLocaleString(en ? 'en-US' : 'ko-KR', { maximumFractionDigits: d, minimumFractionDigits: d });

// ─── odds calculator ──────────────────────────────────────────────────────────────────────────────────────────────

/** Rooms passed → odds, share of players, coins, the rarest everyday event beaten, and what it takes on average. */
export function TdOddsCalc({ en }: { en: boolean }) {
  const [n, setN] = useState(12);
  const set = (v: number) => setN(Math.max(0, Math.min(60, Math.round(v))));
  const x = oneIn(n), p = 1 / x;
  const beat = beaten(n), goal = nextGoal(n), coins = coinStreak(n);
  const day = 1 - Math.pow(1 - p, 1000);
  const picks = 3 * (x - 1);
  const rows: [string, string][] = en ? [
    ['Players who get this far', `${fmtPercent(topPercent(n))}%`],
    ['Out of 10,000 starters', n <= 22 ? `about ${num(10000 * p, true, 10000 * p < 10 ? 1 : 0)}` : 'fewer than 1'],
    ['As rare as heads in a row', coins ? `${coins} times` : 'not even once'],
    ['Rarer than', beat ? `${beat.en} (1 in ${fmtOneIn(beat.x, true)})` : '—'],
    ['Next to beat', goal ? `${goal.m.en}: get through ${goal.rooms} rooms` : '—'],
    ['Runs needed, on average', `${fmtOneIn(x, true)} runs`],
    ['Doors opened, on average', n === 0 ? '0' : `${fmtOneIn(Math.max(picks, 1), true)} doors`],
    ['Chance within 1,000 runs', `${fmtPercent(100 * day)}%`],
  ] : [
    ['이만큼 간 사람', `상위 ${fmtPercent(topPercent(n))}%`],
    ['1만 명이 시작하면', n <= 22 ? `약 ${num(10000 * p, false, 10000 * p < 10 ? 1 : 0)}명` : '1명도 안 돼요'],
    ['동전 앞면 연속으로 치면', coins ? `${coins}번 연속` : '1번도 안 돼요'],
    ['이것보다 희귀해요', beat ? `${beat.ko} (1/${fmtOneIn(beat.x, false)})` : '—'],
    ['다음 목표', goal ? `${goal.m.ko}: ${goal.rooms}번째 방 통과` : '—'],
    ['평균 몇 판에 한 번', `${fmtOneIn(x, false)}판에 한 번`],
    ['그때까지 여는 문 (평균)', n === 0 ? '0개' : `${fmtOneIn(Math.max(picks, 1), false)}개`],
    ['1,000판 안에 한 번이라도', `${fmtPercent(100 * day)}%`],
  ];
  return (
    <div className="text-left">
      <p className="text-[14px] font-black text-white/90">{en ? 'Odds calculator: type in your record' : '내 기록 넣어 보기: 확률 계산기'}</p>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => set(n - 1)} className={`${ghost} !px-3 !py-2`} aria-label={en ? 'One room fewer' : '방 하나 빼기'}>−</button>
        <label className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 py-2">
          <input type="number" inputMode="numeric" min={0} max={60} value={n} onChange={(e) => set(Number(e.target.value) || 0)}
            className="w-16 bg-transparent text-center font-mono text-2xl font-black text-white outline-none" aria-label={en ? 'Rooms passed' : '통과한 방 수'} />
          <span className="text-[13px] font-bold text-white/55">{en ? (n === 1 ? 'room passed' : 'rooms passed') : '개 방 통과'}</span>
        </label>
        <button type="button" onClick={() => set(n + 1)} className={`${ghost} !px-3 !py-2`} aria-label={en ? 'One room more' : '방 하나 더하기'}>+</button>
      </div>
      <input type="range" min={0} max={60} value={n} onChange={(e) => set(Number(e.target.value))} className="mt-3 w-full accent-[#ffcc4d]" aria-label={en ? 'Rooms passed' : '통과한 방 수'} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[1, 5, 10, 15, 20, 26, 34, 40].map((v) => (
          <button key={v} type="button" onClick={() => set(v)} aria-pressed={n === v} className={`${btn} ${n === v ? btnOn : btnOff}`}>{v}</button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-[#ffcc4d]/30 bg-black/35 p-4 text-center">
        <p className="text-[11px] font-bold text-white/45">{en ? `Odds of getting through ${n} ${n === 1 ? 'room' : 'rooms'}` : `${n}개의 방을 연속으로 통과할 확률`}</p>
        <p className="mt-1 font-mono text-[34px] font-black leading-none tracking-[-0.03em] text-[#ffe27a]">{en ? `1 in ${fmtOneIn(x, true)}` : `1/${fmtOneIn(x, false)}`}</p>
        <p className="mt-1.5 font-mono text-[11.5px] text-white/40">(2/3)<sup>{n}</sup> = 1 ÷ 1.5<sup>{n}</sup></p>
      </div>
      <dl className="mt-3 divide-y divide-white/[0.07] text-[12.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="shrink-0 font-bold text-white/50">{k}</dt>
            <dd className="break-keep text-right font-bold text-white/85">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// ─── Monty Hall simulator ─────────────────────────────────────────────────────────────────────────────────────────

type Rule = 'classic' | 'blind' | 'inverse';
const RULES: Record<Rule, { ko: [string, string]; en: [string, string]; stay: number; swap: number }> = {
  classic: { ko: ['원래 몬티홀', '사회자는 자동차 위치를 알고, 언제나 염소 문 하나를 열어요.'], en: ['Classic Monty Hall', 'The host knows where the car is and always opens a goat door.'], stay: 1 / 3, swap: 2 / 3 },
  blind: { ko: ['모르는 사회자', '사회자도 몰라요. 남은 두 문 중 아무거나 열고, 자동차가 나오면 그 판은 무효예요.'], en: ['Host who does not know', 'The host picks one of the other doors at random; a game where he reveals the car is void.'], stay: 1 / 2, swap: 1 / 2 },
  inverse: { ko: ['3개의 문 + 사회자', '퍼띵 바둑알 2개, 헬 바둑알 1개. 사회자가 남은 문 중 퍼띵 문 하나를 열어 보여 줘요.'], en: ['Three Doors + a host', 'Two lucky stones, one hell stone. The host opens one of the other doors that hides a lucky stone.'], stay: 2 / 3, swap: 1 / 3 },
};
type Tally = { games: number; stay: number; swap: number; void: number };
const ZERO: Tally = { games: 0, stay: 0, swap: 0, void: 0 };
const rnd = (k: number) => Math.floor(Math.random() * k);

/** One game under `rule`: the prize door(s), the pick, the opened door; null when the blind host showed the car. */
function deal(rule: Rule, pick = rnd(3)) {
  if (rule === 'inverse') {
    const hell = rnd(3);
    const others = [0, 1, 2].filter((d) => d !== pick && d !== hell);
    const open = others[rnd(others.length)];
    const swapTo = [0, 1, 2].find((d) => d !== pick && d !== open)!;
    return { pick, open, swapTo, stayWins: pick !== hell, swapWins: swapTo !== hell, prize: [0, 1, 2].filter((d) => d !== hell), hell };
  }
  const car = rnd(3);
  const others = [0, 1, 2].filter((d) => d !== pick);
  const open = rule === 'classic' ? (() => { const goats = others.filter((d) => d !== car); return goats[rnd(goats.length)]; })() : others[rnd(2)];
  if (open === car) return null;
  const swapTo = others.find((d) => d !== open)!;
  return { pick, open, swapTo, stayWins: pick === car, swapWins: swapTo === car, prize: [car], hell: -1 };
}

function Bar({ label, wins, games, color, theory }: { label: string; wins: number; games: number; color: string; theory: number }) {
  const r = games ? wins / games : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[12px] font-bold">
        <span className="text-white/70">{label}</span>
        <span className="font-mono tabular-nums" style={{ color }}>{games ? `${(100 * r).toFixed(1)}%` : '—'}<span className="ml-1.5 text-white/35">{wins.toLocaleString('en-US')}/{games.toLocaleString('en-US')}</span></span>
      </div>
      <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-white/[0.07]">
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${100 * r}%`, background: color }} />
        <div className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${100 * theory}%` }} title={`${(100 * theory).toFixed(1)}%`} />
      </div>
    </div>
  );
}

export function MontyHallSim({ en }: { en: boolean }) {
  const [rule, setRule] = useState<Rule>('classic');
  const [tally, setTally] = useState<Record<Rule, Tally>>({ classic: ZERO, blind: ZERO, inverse: ZERO });
  // Manual play: pick → the host opens → stay or switch → reveal.
  const [game, setGame] = useState<ReturnType<typeof deal> | 'void' | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  const [mine, setMine] = useState({ stay: [0, 0], swap: [0, 0] });
  const R = RULES[rule];
  const t = tally[rule];
  const prizeWord = rule === 'inverse' ? (en ? 'lucky stone' : '퍼띵 바둑알') : (en ? 'car' : '자동차');

  const run = (k: number) => {
    let { games, stay, swap, void: v } = tally[rule];
    for (let i = 0; i < k; i++) {
      const g = deal(rule);
      if (!g) { v++; continue; }
      games++; if (g.stayWins) stay++; if (g.swapWins) swap++;
    }
    setTally({ ...tally, [rule]: { games, stay, swap, void: v } });
  };
  const choose = (r: Rule) => { setRule(r); setGame(null); setFinal(null); };
  const pickDoor = (d: number) => { if (game && game !== 'void' && final === null) return; setFinal(null); setGame(deal(rule, d) ?? 'void'); };
  const decide = (swap: boolean) => {
    if (!game || game === 'void' || final !== null) return;
    const to = swap ? game.swapTo : game.pick;
    setFinal(to);
    const won = swap ? game.swapWins : game.stayWins;
    setMine((m) => { const k = swap ? 'swap' : 'stay'; const [w, n] = m[k]; return { ...m, [k]: [w + (won ? 1 : 0), n + 1] }; });
  };
  const doorFace = (d: number) => {
    if (!game || game === 'void') return null;
    const shown = d === game.open || final !== null;
    if (!shown) return null;
    const good = game.prize.includes(d);
    if (rule === 'inverse') return good ? '⚪' : '😈';
    return good ? '🚗' : '🐐';
  };
  const won = game && game !== 'void' && final !== null ? game.prize.includes(final) : null;

  return (
    <div className="text-left">
      <p className="text-[14px] font-black text-white/90">{en ? 'Monty Hall simulator' : '몬티홀 시뮬레이터'}</p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist">
        {(Object.keys(RULES) as Rule[]).map((r) => (
          <button key={r} type="button" role="tab" aria-selected={rule === r} onClick={() => choose(r)} className={`${btn} ${rule === r ? btnOn : btnOff}`}>{RULES[r][en ? 'en' : 'ko'][0]}</button>
        ))}
      </div>
      <p className="mt-2 break-keep text-[12.5px] leading-6 text-white/55">{R[en ? 'en' : 'ko'][1]}</p>

      {/* manual play */}
      <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-3.5">
        <p className="text-[12px] font-black text-white/60">{en ? 'Play it yourself' : '직접 해 보기'}</p>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((d) => {
            const face = doorFace(d);
            const isPick = game && game !== 'void' && game.pick === d;
            const isFinal = final === d;
            return (
              <button key={d} type="button" onClick={() => pickDoor(d)} disabled={!!game && game !== 'void' && final === null}
                className={`relative flex h-24 flex-col items-center justify-center rounded-t-[28px] rounded-b-md border-2 text-[28px] transition ${face ? 'bg-white/[0.06]' : 'bg-gradient-to-b from-[#7a4a22] to-[#4a2a12]'} ${isFinal ? 'border-[#ffcc4d]' : isPick ? 'border-[#5aa9ff]' : 'border-white/15'}`}
                aria-label={en ? `Door ${d + 1}` : `${d + 1}번 문`}>
                {face ?? <span className="text-[15px] font-black text-[#ffe2b0]">{d + 1}</span>}
                {isPick && <span className="absolute -bottom-2 rounded-full bg-[#5aa9ff] px-1.5 text-[9.5px] font-black text-black">{en ? 'pick' : '내 선택'}</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-4 min-h-[44px] text-center text-[12.5px] font-bold leading-6 text-white/70">
          {!game && <p>{en ? 'Pick a door.' : '문을 하나 골라요.'}</p>}
          {game === 'void' && <p className="text-[#ff9aa4]">{en ? 'The host opened the car door by accident: void game. Pick again.' : '사회자가 하필 자동차 문을 열었어요. 무효 판이에요. 다시 골라요.'}</p>}
          {game && game !== 'void' && final === null && (
            <div>
              <p>{en ? `The host opened door ${game.open + 1}. Switch to door ${game.swapTo + 1}?` : `사회자가 ${game.open + 1}번 문을 열었어요. ${game.swapTo + 1}번 문으로 바꿀까요?`}</p>
              <div className="mt-2 flex justify-center gap-2">
                <button type="button" onClick={() => decide(false)} className={ghost}>{en ? 'Stay' : '그대로'}</button>
                <button type="button" onClick={() => decide(true)} className={big}>{en ? 'Switch' : '바꾸기'}</button>
              </div>
            </div>
          )}
          {won !== null && <p style={{ color: won ? ACC : RED }}>{won ? (en ? `A ${prizeWord}! Pick a door for the next game.` : `${prizeWord}! 다음 판은 문을 다시 골라요.`) : (en ? 'Not this time. Pick a door for the next game.' : '꽝이에요. 다음 판은 문을 다시 골라요.')}</p>}
        </div>
        <p className="mt-1 text-center font-mono text-[11px] text-white/40">
          {en ? 'You' : '내 기록'} · {en ? 'stay' : '그대로'} {mine.stay[0]}/{mine.stay[1]} · {en ? 'switch' : '바꾸기'} {mine.swap[0]}/{mine.swap[1]}
        </p>
      </div>

      {/* auto */}
      <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] font-black text-white/60">{en ? 'Run it many times' : '여러 판 한꺼번에'}</p>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => run(1000)} className={big}>{en ? '+1,000 games' : '1,000판 돌리기'}</button>
            <button type="button" onClick={() => setTally({ ...tally, [rule]: ZERO })} className={`${ghost} !px-3`}>{en ? 'Reset' : '초기화'}</button>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          <Bar label={en ? `Stay: wins the ${prizeWord}` : `그대로: ${prizeWord}`} wins={t.stay} games={t.games} color={BLUE} theory={R.stay} />
          <Bar label={en ? `Switch: wins the ${prizeWord}` : `바꾸기: ${prizeWord}`} wins={t.swap} games={t.games} color={ACC} theory={R.swap} />
        </div>
        <p className="mt-2.5 break-keep text-[11.5px] leading-5 text-white/40">
          {en
            ? `Every game is played both ways on the same doors. White ticks: the exact answer (stay ${(100 * R.stay).toFixed(1)}%, switch ${(100 * R.swap).toFixed(1)}%).${t.void ? ` Void games: ${t.void.toLocaleString('en-US')}.` : ''}`
            : `같은 판을 두 가지로 모두 해 본 결과예요. 흰 눈금은 정확한 답(그대로 ${(100 * R.stay).toFixed(1)}%, 바꾸기 ${(100 * R.swap).toFixed(1)}%)이에요.${t.void ? ` 무효 판: ${t.void.toLocaleString('ko-KR')}판.` : ''}`}
        </p>
      </div>
    </div>
  );
}

// ─── 3개의 문 auto-player ─────────────────────────────────────────────────────────────────────────────────────────

/** Rooms passed in one run: pass each room with probability 2/3. */
const oneRun = () => { let k = 0; while (Math.random() < 2 / 3) k++; return k; };

/** Plays 100 runs at a press: histogram against the exact odds, the average, the best, and what follows a long run. */
export function TdRunSim({ en }: { en: boolean }) {
  const [runs, setRuns] = useState<number[]>([]);
  const play = (k: number) => setRuns((r) => [...r, ...Array.from({ length: k }, oneRun)].slice(-100_000));
  const n = runs.length;
  const avg = n ? runs.reduce((a, b) => a + b, 0) / n : 0;
  const best = runs.reduce((a, b) => (b > a ? b : a), 0);
  const after = runs.slice(1).filter((_, i) => runs[i] >= 5);
  const afterAvg = after.length ? after.reduce((a, b) => a + b, 0) / after.length : null;
  const zeroRun = runs.reduce((acc, r) => { const cur = r === 0 ? acc.cur + 1 : 0; return { cur, max: Math.max(acc.max, cur) }; }, { cur: 0, max: 0 }).max;
  const BINS = 11; // 0 … 9, 10+
  const counts = Array.from({ length: BINS }, (_, b) => runs.filter((r) => (b === BINS - 1 ? r >= b : r === b)).length);
  const theory = Array.from({ length: BINS }, (_, b) => (b === BINS - 1 ? Math.pow(2 / 3, b) : Math.pow(2 / 3, b) / 3));
  const top = Math.max(theory[0], ...counts.map((c) => (n ? c / n : 0)));
  const W = 330, H = 140, L = 4, bw = (W - L) / BINS;
  return (
    <div className="text-left">
      <p className="text-[14px] font-black text-white/90">{en ? 'Auto-play Three Doors' : '3개의 문 자동으로 100판'}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => play(100)} className={big}>{en ? '+100 runs' : '100판 더'}</button>
        <button type="button" onClick={() => play(1000)} className={ghost}>{en ? '+1,000' : '1,000판 더'}</button>
        <button type="button" onClick={() => setRuns([])} className={`${ghost} !px-3`}>{en ? 'Reset' : '초기화'}</button>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 30}`} className="mt-4 block h-auto w-full" role="img" aria-label={en ? 'Rooms passed per run: simulated against exact' : '판마다 통과한 방 수: 실험과 정확한 확률'}>
        <line x1={L} x2={W} y1={H} y2={H} stroke="currentColor" strokeOpacity={0.3} />
        {counts.map((c, b) => {
          const share = n ? c / n : 0, h = (share / top) * (H - 14), th = (theory[b] / top) * (H - 14), x = L + b * bw;
          return (
            <g key={b}>
              <rect x={x + 3} y={H - h} width={bw - 6} height={h} rx={3} fill={ACC} fillOpacity={0.85}><title>{`${b === BINS - 1 ? '10+' : b}: ${(100 * share).toFixed(1)}% (${(100 * theory[b]).toFixed(1)}%)`}</title></rect>
              <line x1={x + 1} x2={x + bw - 1} y1={H - th} y2={H - th} stroke={BLUE} strokeWidth={2} />
              <text x={x + bw / 2} y={H + 13} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.55}>{b === BINS - 1 ? '10+' : b}</text>
            </g>
          );
        })}
        <text x={W / 2} y={H + 27} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.4}>{en ? 'rooms passed (yellow: your runs · blue: exact)' : '통과한 방 수 (노랑: 실험 · 파랑: 정확한 확률)'}</text>
      </svg>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
        {[
          [en ? 'Runs' : '판 수', num(n, en)],
          [en ? 'Average' : '평균 통과', n ? avg.toFixed(2) : '—'],
          [en ? 'Best' : '최고 기록', n ? `${best}` : '—'],
          [en ? 'Longest 0-streak' : '첫 방 탈락 연속', n ? `${zeroRun}` : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
            <dt className="text-[10.5px] font-bold text-white/45">{k}</dt>
            <dd className="mt-0.5 font-mono text-[16px] font-black text-white/90">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/60">
        {afterAvg === null
          ? (en ? 'Once a run gets through 5 rooms or more, this line shows how the very next run did on average.' : '5개 방 이상 간 판이 나오면, 그 바로 다음 판이 평균 몇 개 방을 갔는지 여기에 보여 줘요.')
          : (en
            ? `Right after a run of 5+ rooms (${after.length} times), the next run averaged ${afterAvg.toFixed(2)} rooms. Overall: ${avg.toFixed(2)}. The exact answer for both is 2.`
            : `5개 방 이상 간 판 바로 다음 판(${after.length}번)의 평균은 ${afterAvg.toFixed(2)}개, 전체 평균은 ${avg.toFixed(2)}개예요. 정확한 답은 둘 다 2개예요.`)}
      </p>
    </div>
  );
}
