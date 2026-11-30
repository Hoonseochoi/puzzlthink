"use client";

// 「추리 랭킹 · TRUE END」 (20271216000000_missing_study_true_ranking.sql): a grade board of TRUE END runs only, one row
// per member (their best TRUE END run, replays included). Shown as a tab of the in-game ranking sheet and as a compact
// top-5 card on /puzzle-crime and the /missing-study intro. The server sends no user id and nothing about the case
// beyond the fact that the run reached the TRUE END.
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eye, Lightbulb, Search, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { EPISODE } from '@/lib/missingStudy/episode1';
import { type TrueRankRow, clock, msTrueRanking } from '@/lib/missingStudy/client';
import { GradeSeal } from './Records';

const MEDAL = ['#f2c53d', '#c9d2dc', '#d39a62'];

/** The board's rows (null while loading); reloads when the signed-in member changes, so "my row" follows. */
export function useTrueRanking(limit: number) {
  const { user, ready } = useAuth();
  const [rows, setRows] = useState<TrueRankRow[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    msTrueRanking(EPISODE.id, limit).then(({ data }) => { if (alive) setRows(data ?? []); });
    return () => { alive = false; };
  }, [ready, user?.id, limit]);
  return rows;
}

/** "11/29", in KST like the rest of the site. */
function day(ms: number) {
  const d = new Date(ms + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/** The rows. `compact`: one line each (the top-5 cards); otherwise the counts and the date sit under the name. */
export function TrueRankingList({ rows, compact }: { rows: TrueRankRow[] | null; compact?: boolean }) {
  const t = useTranslations('PuzzleCrimeRanking');
  if (!rows) return <p className="py-6 text-center text-[13px] text-[#f3e7d0]/60">{t('loading')}</p>;
  if (!rows.length) return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#e0a43a]/35 bg-black/20 px-4 py-6 text-center">
      <Search size={22} className="text-[#ffd98a]/70" />
      <p className="break-keep text-[13px] font-bold leading-relaxed text-[#f3e7d0]/75">{t('empty')}</p>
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
            <span className="truncate text-[14px] font-black">{r.nickname}</span>
            {r.is_me && <span className="shrink-0 rounded-full bg-[#e0a43a] px-1.5 py-px text-[9.5px] font-black text-[#2b2118]">{t('me')}</span>}
            <span className={`shrink-0 rounded-full px-1.5 py-px text-[9px] font-black ${r.first_play ? 'bg-[#ffd98a]/20 text-[#ffd98a]' : 'bg-white/10 text-[#f3e7d0]/60'}`}>{r.first_play ? t('first') : t('replay')}</span>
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
          {compact && <span className="font-mono text-[10px] text-[#f3e7d0]/50">{t('helpShort', { n: r.hints + r.peeks })}</span>}
        </span>
        <GradeSeal grade={r.grade} size={compact ? 26 : 30} />
      </div>
    </li>;
  })}</ol>;
}

/** The order, in one line under the title. */
export function TrueRankingRule() {
  const t = useTranslations('PuzzleCrimeRanking');
  return <p className="break-keep text-[11.5px] font-bold text-[#f3e7d0]/50">{t('rule')}</p>;
}

/** The compact top-5 card (and my place below it when I am further down). */
export function TrueRankingCard({ className = '' }: { className?: string }) {
  const t = useTranslations('PuzzleCrimeRanking');
  const rows = useTrueRanking(5);
  return (
    <section className={`rounded-2xl border border-[#e0a43a]/30 bg-[#140f0b]/85 p-4 sm:p-5 ${className}`} aria-label={t('title')}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-black tracking-[0.2em] text-[#e0a43a]">TRUE END ONLY</p>
          <h3 className="mt-0.5 text-[15px] font-black text-white">{t('title')}</h3>
        </div>
        <span className="shrink-0 rotate-[6deg] rounded border-2 border-[#b8292c] px-1.5 font-mono text-[10px] font-black text-[#ff8a7a]">TOP 5</span>
      </div>
      <TrueRankingList rows={rows} compact />
      <div className="mt-2.5"><TrueRankingRule /></div>
    </section>
  );
}
