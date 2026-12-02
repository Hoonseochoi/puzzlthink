"use client";

// Two small calculators for the hell-AI dev note: how big a game tree is (minimax vs alpha-beta, and how deep a time
// budget reaches), and what a win rate means as an Elo gap, with how sure a number of games can make you.
import { useState } from 'react';

const fmt = (x: number, locale: 'ko' | 'en') => {
  if (!Number.isFinite(x)) return '∞';
  if (x >= 1e15) return x.toExponential(1).replace('e+', ' × 10^');
  return Math.round(x).toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR');
};
const secs = (s: number, locale: 'ko' | 'en') => {
  const ko = locale === 'ko';
  if (s < 1) return `${(s * 1000).toFixed(s < 0.01 ? 2 : 0)}${ko ? 'ms' : ' ms'}`;
  if (s < 120) return `${s.toFixed(1)}${ko ? '초' : ' s'}`;
  if (s < 7200) return `${(s / 60).toFixed(0)}${ko ? '분' : ' min'}`;
  if (s < 86400 * 2) return `${(s / 3600).toFixed(0)}${ko ? '시간' : ' h'}`;
  if (s < 86400 * 365 * 2) return `${(s / 86400).toFixed(0)}${ko ? '일' : ' days'}`;
  const y = s / (86400 * 365);
  return y > 1e6 ? `${y.toExponential(1).replace('e+', ' × 10^')}${ko ? '년' : ' years'}` : `${fmt(y, locale)}${ko ? '년' : ' years'}`;
};

const PRESETS = [
  { ko: '십이장기', en: '12 Janggi', b: 8 },
  { ko: '러시아장기', en: 'Russian Janggi', b: 25 },
  { ko: '체스', en: 'Chess', b: 35 },
  { ko: '블라인드 오목(15×15)', en: 'Blind Gomoku (15×15)', b: 200 },
  { ko: '바둑(19×19)', en: 'Go (19×19)', b: 250 },
];

const T = {
  ko: {
    treeTitle: '게임 나무 계산기', b: '한 수에 둘 수 있는 수 (b)', d: '내다보는 깊이 (d, 반수)', speed: '1초에 보는 국면', mm: '모든 수를 다 보면 (minimax)', ab: '알파베타가 가장 잘 될 때', time: '걸리는 시간',
    reach: (t: string) => `${t} 깊이`, budget: '생각 시간', nodes: '국면 수',
    eloTitle: '승률 → Elo 계산기', p: 'A가 B를 이기는 비율', gap: 'Elo 차이', n: '판 수', ci: '95% 신뢰구간', need: (n: number) => `이 승률이 50%와 다르다고 95%로 말하려면 대략 ${n}판이 필요해요.`,
    eloNote: 'Elo 차이 400점은 이길 확률 약 91%, 200점은 76%, 100점은 64%예요.',
  },
  en: {
    treeTitle: 'Game-tree calculator', b: 'Moves available per turn (b)', d: 'Look-ahead depth (d, plies)', speed: 'Positions per second', mm: 'Looking at every move (minimax)', ab: 'Alpha-beta at its best', time: 'Time',
    reach: (t: string) => `Depth in ${t}`, budget: 'Thinking time', nodes: 'positions',
    eloTitle: 'Win rate → Elo calculator', p: 'Share of games A wins against B', gap: 'Elo gap', n: 'Games played', ci: '95% confidence interval', need: (n: number) => `To say this win rate differs from 50% with 95% confidence you need about ${n} games.`,
    eloNote: 'An Elo gap of 400 is about a 91% win chance, 200 is 76%, 100 is 64%.',
  },
} as const;

const wilson = (p: number, n: number, z = 1.96) => {
  const d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
};
const elo = (p: number) => 400 * Math.log10(Math.min(0.999, Math.max(0.001, p)) / (1 - Math.min(0.999, Math.max(0.001, p))));

const box = 'rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5';
const label = 'flex items-center justify-between text-[12px] font-bold text-white/60';
const out = 'font-mono text-[13px] tabular-nums text-white/85';

export function TreeCalculator({ locale = 'ko' }: { locale?: 'ko' | 'en' }) {
  const t = T[locale];
  const [b, setB] = useState(8);
  const [d, setD] = useState(10);
  const [speed, setSpeed] = useState(2_500_000);
  const [budget, setBudget] = useState(1.5);
  const mm = Math.pow(b, d), ab = Math.pow(b, Math.ceil(d / 2)) + Math.pow(b, Math.floor(d / 2)) - 1;
  const n = speed * budget;
  const reachMm = Math.floor(Math.log(n) / Math.log(b)), reachAb = Math.floor((2 * Math.log(n)) / Math.log(b));
  return (
    <div className={`${box} not-prose`}>
      <p className="text-[14px] font-black text-white/90">{t.treeTitle}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button key={p.b} type="button" onClick={() => setB(p.b)} aria-pressed={b === p.b}
            className={`rounded-full border px-3 py-1 text-[11.5px] font-black ${b === p.b ? 'border-white/60 bg-white/15 text-white' : 'border-white/15 text-white/55 hover:text-white'}`}>{p[locale]} · {p.b}</button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>{t.b}<b className={out}>{b}</b></span>
          <input type="range" min={2} max={300} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full accent-[#ffcc4d]" /></label>
        <label className="block"><span className={label}>{t.d}<b className={out}>{d}</b></span>
          <input type="range" min={1} max={24} value={d} onChange={(e) => setD(Number(e.target.value))} className="mt-1 w-full accent-[#ffcc4d]" /></label>
        <label className="block"><span className={label}>{t.speed}<b className={out}>{fmt(speed, locale)}</b></span>
          <input type="range" min={5} max={8} step={0.1} value={Math.log10(speed)} onChange={(e) => setSpeed(Math.round(Math.pow(10, Number(e.target.value))))} className="mt-1 w-full accent-[#ffcc4d]" /></label>
        <label className="block"><span className={label}>{t.budget}<b className={out}>{budget.toFixed(1)}{locale === 'ko' ? '초' : ' s'}</b></span>
          <input type="range" min={0.5} max={10} step={0.5} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-1 w-full accent-[#ffcc4d]" /></label>
      </div>
      <table className="mt-4 w-full table-fixed text-[12px] sm:text-[12.5px]">
        <thead><tr className="text-left text-[10.5px] font-black tracking-wide text-white/35"><th className="w-[38%] py-1" /><th className="text-right">{t.nodes}</th><th className="text-right">{t.time}</th><th className="text-right">{t.reach(budget.toFixed(1) + (locale === 'ko' ? '초' : ' s'))}</th></tr></thead>
        <tbody className="tabular-nums">
          <tr className="border-t border-white/10"><td className="py-1.5 pr-2 font-bold text-white/70">{t.mm}<br /><span className="font-mono text-[11px] text-white/40">b^d</span></td><td className="break-all text-right font-mono text-white/80">{fmt(mm, locale)}</td><td className="text-right font-mono text-white/80">{secs(mm / speed, locale)}</td><td className="text-right font-mono text-white/80">{reachMm}</td></tr>
          <tr className="border-t border-white/10"><td className="py-1.5 pr-2 font-bold text-[#ffcc4d]">{t.ab}<br /><span className="font-mono text-[11px] text-white/40">≈ b^(d/2)</span></td><td className="break-all text-right font-mono text-white/80">{fmt(ab, locale)}</td><td className="text-right font-mono text-white/80">{secs(ab / speed, locale)}</td><td className="text-right font-mono font-black text-[#ffcc4d]">{reachAb}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function EloCalculator({ locale = 'ko' }: { locale?: 'ko' | 'en' }) {
  const t = T[locale];
  const [p, setP] = useState(63);
  const [n, setN] = useState(60);
  const [lo, hi] = wilson(p / 100, n);
  const need = p === 50 ? Infinity : Math.ceil((1.96 * 1.96 * (p / 100) * (1 - p / 100)) / Math.pow(p / 100 - 0.5, 2));
  const gap = elo(p / 100);
  return (
    <div className={`${box} not-prose`}>
      <p className="text-[14px] font-black text-white/90">{t.eloTitle}</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>{t.p}<b className={out}>{p}%</b></span>
          <input type="range" min={1} max={99} value={p} onChange={(e) => setP(Number(e.target.value))} className="mt-1 w-full accent-[#5aa9ff]" /></label>
        <label className="block"><span className={label}>{t.n}<b className={out}>{n}</b></span>
          <input type="range" min={10} max={3000} step={10} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-1 w-full accent-[#5aa9ff]" /></label>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-black/25 px-3 py-2.5"><p className="text-[11px] font-bold text-white/45">{t.gap}</p><p className="font-mono text-[20px] font-black tabular-nums text-[#5aa9ff]">{gap >= 0 ? '+' : ''}{Math.round(gap)}</p></div>
        <div className="rounded-xl bg-black/25 px-3 py-2.5"><p className="text-[11px] font-bold text-white/45">{t.ci}</p><p className="font-mono text-[14px] font-black tabular-nums text-white/85">{(lo * 100).toFixed(1)}–{(hi * 100).toFixed(1)}%<br /><span className="text-[11.5px] text-white/45">Elo {Math.round(elo(lo))} ~ {Math.round(elo(hi))}</span></p></div>
      </div>
      <div className="relative mt-4 h-3 rounded-full bg-white/10" aria-hidden>
        <span className="absolute inset-y-0 rounded-full bg-[#5aa9ff]/40" style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />
        <span className="absolute inset-y-[-3px] w-[3px] rounded bg-[#5aa9ff]" style={{ left: `calc(${p}% - 1px)` }} />
        <span className="absolute inset-y-[-5px] w-px bg-white/50" style={{ left: '50%' }} />
      </div>
      <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/55">{Number.isFinite(need) ? t.need(need) : ''} {t.eloNote}</p>
    </div>
  );
}
