"use client";

// 「추리 랭킹 · TRUE END」 (20271216100000_missing_study_run_boards.sql): grade boards of TRUE END runs only, in two parts:
// 첫 플레이 (a member's 1st finished run) and 재도전 (their best TRUE END among later runs). Shown as a tab of the
// in-game ranking sheet and as a compact top-5 card on /puzzle-crime and the /missing-study intro, each with a
// [첫 플레이 | 재도전] switch. The server sends no user id and nothing about the case
// beyond the fact that the run reached the TRUE END.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Eye, Lightbulb, Search, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { type TrueBoard, type TrueRankRow, clock, msTrueRanking, nickIn } from '@/lib/missingStudy/client';
import { GradeSeal } from './Records';

const MEDAL = ['#f2c53d', '#c9d2dc', '#d39a62'];

/** A board's rows (null while loading); reloads when the board or the signed-in member changes, so "my row" follows. */
export function useTrueRanking(limit: number, board: TrueBoard) {
  const { user, ready } = useAuth();
  const [got, setGot] = useState<{ key: string; rows: TrueRankRow[] } | null>(null);
  const { id: episode } = useEpisode();
  const key = `${episode}:${board}:${limit}:${user?.id ?? ''}`;
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    msTrueRanking(episode, limit, board).then(({ data }) => { if (alive) setGot({ key, rows: data ?? [] }); });
    return () => { alive = false; };
  }, [ready, key, limit, board, episode]);
  return got?.key === key ? got.rows : null;
}

/** [첫 플레이 | 재도전] */
export function BoardSwitch({ board, onChange, small }: { board: TrueBoard; onChange: (b: TrueBoard) => void; small?: boolean }) {
  const t = useTranslations('PuzzleCrimeRanking');
  return (
    <div className={`inline-grid grid-cols-2 gap-0.5 rounded-full bg-black/35 p-0.5 ring-1 ring-[#e0a43a]/25 ${small ? '' : 'w-full'}`} role="tablist" aria-label={t('title')}>
      {(['first', 'second'] as const).map((b) => (
        <button key={b} type="button" role="tab" aria-selected={board === b} onClick={() => onChange(b)}
          className={`rounded-full font-black transition ${small ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-[12px]'} ${board === b ? 'bg-[#f3e7d0] text-[#2b2118]' : 'text-[#f3e7d0]/55'}`}>
          {b === 'first' ? t('boardFirst') : t('boardSecond')}
        </button>
      ))}
    </div>
  );
}

/** "11/29", in KST like the rest of the site. */
function day(ms: number) {
  const d = new Date(ms + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/** The rows. `compact`: one line each (the top-5 cards); otherwise the counts and the date sit under the name. */
export function TrueRankingList({ rows, compact, board = 'first' }: { rows: TrueRankRow[] | null; compact?: boolean; board?: TrueBoard }) {
  const t = useTranslations('PuzzleCrimeRanking');
  const locale = useLocale();
  if (!rows) return <p className="py-6 text-center text-[13px] text-[#f3e7d0]/60">{t('loading')}</p>;
  if (!rows.length) return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#e0a43a]/35 bg-black/20 px-4 py-6 text-center">
      <Search size={22} className="text-[#ffd98a]/70" />
      <p className="break-keep text-[13px] font-bold leading-relaxed text-[#f3e7d0]/75">{board === 'second' ? t('emptySecond') : t('empty')}</p>
    </div>
  );
  return <ol className="space-y-1.5">{rows.map((r, i) => {
    const gap = i > 0 && r.rank > rows[i - 1].rank + 1;
    return <li key={`${r.rank}-${r.nickname}`}>
      {gap && <p className="py-1 text-center text-[13px] font-black leading-none text-[#f3e7d0]/40" aria-hidden>⋮</p>}
      <div className={`flex items-center gap-2 rounded-2xl px-2.5 ${compact ? 'py-2' : 'py-2.5'} text-[#f3e7d0] ${r.is_me ? 'bg-[#e0a43a]/25 ring-2 ring-[#e0a43a]' : 'bg-white/5'}`}>
        <span className="flex w-7 shrink-0 justify-center font-mono text-[15px] font-black">
          {r.rank <= 3 ? <span className="flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-[#2b2118]" style={{ background: MEDAL[r.rank - 1] }}>{r.rank}</span> : r.rank}
        </span>
        <Stone name={r.nickname} size={compact ? 28 : 32} stone={r.stone} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[14px] font-black">{nickIn(r.nickname, locale)}</span>
            {r.is_me && <span className="shrink-0 rounded-full bg-[#e0a43a] px-1.5 py-px text-[9.5px] font-black text-[#2b2118]">{t('me')}</span>}
            {board === 'second' && r.run_no ? <span className="shrink-0 rounded-full bg-[#f3e7d0]/12 px-1.5 py-px text-[9.5px] font-black text-[#f3e7d0]/80 ring-1 ring-[#f3e7d0]/25">{t('runClear', { n: r.run_no })}</span> : null}
          </span>
          {!compact && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10.5px] font-bold text-[#f3e7d0]/55">
            <span className="inline-flex items-center gap-0.5" title={t('hints')}><Lightbulb size={10} />{r.hints}</span>
            <span className="inline-flex items-center gap-0.5" title={t('peeks')}><Eye size={10} />{r.peeks}</span>
            <span className="inline-flex items-center gap-0.5" title={t('wrongs')}><X size={10} />{r.wrongs}</span>
            <span>{day(r.finished_at)}</span>
          </span>}
        </span>
        <span className="flex shrink-0 flex-col items-end leading-tight">
          <span className="font-mono text-[13px] font-black">{clock(r.time_ms)}</span>
          {r.penalty_ms ? <span className="font-mono text-[10px] font-bold text-[#ff9a7a]">{t('penalty', { m: Math.round(r.penalty_ms / 60000) })}</span> : null}
          {compact && <span className="font-mono text-[10px] text-[#f3e7d0]/50">{t('helpShort', { n: r.hints + r.peeks })}</span>}
        </span>
        <GradeSeal grade={r.grade} size={compact ? 26 : 30} />
      </div>
    </li>;
  })}</ol>;
}

/** Which runs a board counts, and the order. */
export function TrueRankingRule({ board }: { board: TrueBoard }) {
  const t = useTranslations('PuzzleCrimeRanking');
  return <p className="break-keep text-[11.5px] font-bold text-[#f3e7d0]/50">{board === 'second' ? t('ruleSecond') : t('ruleFirst')} · {t('order')}</p>;
}

/** The in-game sheet's 추리 랭킹 tab: the switch, the board (top 50 and my place) and its rule. */
export function TrueRankingBoard() {
  const [board, setBoard] = useState<TrueBoard>('first');
  const rows = useTrueRanking(50, board);
  return <>
    <div className="mb-2.5"><BoardSwitch board={board} onChange={setBoard} /></div>
    <div className="mb-2.5"><TrueRankingRule board={board} /></div>
    <TrueRankingList rows={rows} board={board} />
  </>;
}

/** The compact top-5 card (and my place below it when I am further down), 첫 플레이 first. */
export function TrueRankingCard({ className = '', label }: { className?: string; /** e.g. 'EP.2', before TRUE END ONLY */ label?: string }) {
  const t = useTranslations('PuzzleCrimeRanking');
  const [board, setBoard] = useState<TrueBoard>('first');
  const rows = useTrueRanking(5, board);
  return (
    <section className={`rounded-2xl border border-[#e0a43a]/30 bg-[#140f0b]/85 p-4 sm:p-5 ${className}`} aria-label={t('title')}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-black tracking-[0.2em] text-[#e0a43a]">{label ? `${label} · ` : ''}TRUE END ONLY</p>
          <h3 className="mt-0.5 text-[15px] font-black text-white">{t('title')}</h3>
        </div>
        <span className="shrink-0 rotate-[6deg] rounded border-2 border-[#b8292c] px-1.5 font-mono text-[10px] font-black text-[#ff8a7a]">TOP 5</span>
      </div>
      <div className="mb-2.5"><BoardSwitch board={board} onChange={setBoard} small /></div>
      <TrueRankingList rows={rows} compact board={board} />
      <div className="mt-2.5"><TrueRankingRule board={board} /></div>
    </section>
  );
}
