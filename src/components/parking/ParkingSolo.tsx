"use client";

// 오늘의 주차장 · 솔로 챌린지: a fixed, numbered list of boards (19 or fewer fewest moves) for members. No owners, no
// stealing: each board keeps the member's best, and the record is how many boards they cleared at the fewest moves.
// The list comes 100 numbers to a page; a cell shows the number, gold once cleared at the fewest, cyan once cleared.
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Loader2, Play, Target, Trophy } from 'lucide-react';
import { SOLO_PAGE, type SoloCell, type SoloStand } from '@/lib/parkingApi';

type Props = {
  stand: SoloStand | null; cells: SoloCell[] | null; offset: number; total: number; signedIn: boolean; signIn: React.ReactNode;
  onPage: (offset: number) => void; onOpen: (no: number) => void;
};

export default function ParkingSolo({ stand, cells, offset, total, signedIn, signIn, onPage, onOpen }: Props) {
  const t = useTranslations('Parking');
  const muted = 'text-white/55';
  const card = 'border-white/10 bg-[#0c0f18]/90';
  const pages = Math.max(1, Math.ceil(total / SOLO_PAGE));
  const page = Math.floor(offset / SOLO_PAGE);
  const mins = cells?.map((c) => c.min) ?? [];
  const lo = mins.length ? Math.min(...mins) : 0, hi = mins.length ? Math.max(...mins) : 0;
  const next = stand?.next ?? null;

  return (
    <div className="space-y-3">
      {/* what it is, and my record */}
      <section className={`relative overflow-hidden rounded-[22px] border p-3.5 ${card}`}>
        <h2 className="flex items-center gap-1.5 text-[15px] font-black text-white"><Target size={15} className="text-[#7bff9e]" />{t('soloTitle')}</h2>
        <p className={`mt-0.5 break-keep text-[11.5px] font-bold leading-5 ${muted}`}>{t('soloDesc', { n: total ? total.toLocaleString('en-US') : '—' })}</p>
        {signedIn && (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#ffd23e]/30 bg-[#ffd23e]/[0.07] px-3 py-2.5">
            <Trophy size={20} className="shrink-0 text-[#ffd23e]" />
            <div className="min-w-0 flex-1">
              <p className={`text-[10.5px] font-bold ${muted}`}>{t('soloMins')}</p>
              <p className="flex items-baseline gap-1.5">
                <span className="font-mono text-[24px] font-black leading-7 text-white">{stand ? stand.mins : '—'}</span>
                <span className={`text-[12px] font-bold ${muted}`}>{t('soloUnit')} · {t('soloClears', { n: (stand?.clears ?? 0).toLocaleString('en-US'), total: (stand?.total ?? total).toLocaleString('en-US') })}</span>
              </p>
            </div>
            <div className="text-right">
              {stand?.rank
                ? <><p className="font-mono text-[18px] font-black text-[#3ee8ff]">{t('rankN', { n: stand.rank })}</p><p className={`text-[10.5px] font-bold ${muted}`}>{t('ofN', { n: stand.players })}</p></>
                : <p className={`max-w-[110px] break-keep text-[10.5px] font-bold leading-4 ${muted}`}>{t('soloRankNone')}</p>}
            </div>
          </div>
        )}
        {signedIn && next !== null && (
          <button type="button" onClick={() => onOpen(next)}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(90deg,#7bff9e,#3ee8ff)] py-3 text-[15px] font-black text-[#04131a] transition active:scale-[0.98]">
            <Play size={16} />{t('soloNext', { n: next })}
          </button>
        )}
        {signedIn && stand && next === null && stand.total > 0 && <p className="mt-2.5 text-center text-[12.5px] font-black text-[#ffd23e]">{t('soloAllDone')}</p>}
      </section>
      {!signedIn && signIn}

      {/* the numbered list */}
      <section className={`rounded-[22px] border p-3 ${card}`}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label={t('stepBack')} disabled={page <= 0} onClick={() => onPage((page - 1) * SOLO_PAGE)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-white/70 disabled:opacity-30"><ChevronLeft size={16} /></button>
          <div className="min-w-0 text-center">
            <select aria-label={t('soloPagePick')} value={page} onChange={(e) => onPage(Number(e.target.value) * SOLO_PAGE)}
              className="rounded-lg border border-white/12 bg-[#0c0f18] px-2 py-1 font-mono text-[12.5px] font-black text-white">
              {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>#{i * SOLO_PAGE + 1}–{Math.min(total, (i + 1) * SOLO_PAGE)}</option>)}
            </select>
            <p className={`mt-0.5 text-[10.5px] font-bold ${muted}`}>{cells?.length ? (lo === hi ? t('soloPageMin', { n: lo }) : t('soloPageMins', { lo, hi })) : '\u00a0'}</p>
          </div>
          <button type="button" aria-label={t('stepFwd')} disabled={page >= pages - 1} onClick={() => onPage((page + 1) * SOLO_PAGE)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-white/70 disabled:opacity-30"><ChevronRight size={16} /></button>
        </div>
        {cells === null ? <div className="flex h-40 items-center justify-center"><Loader2 className={`animate-spin ${muted}`} /></div> : (
          <ol className="mt-2.5 grid grid-cols-10 gap-1">
            {cells.map((c) => {
              const atMin = c.best !== null && c.best <= c.min;
              const cleared = c.best !== null;
              const label = `#${c.no} · ${t('minN', { n: c.min })}${cleared ? ` · ${t('soloMyBest', { n: c.best ?? 0 })}` : ''}`;
              return (
                <li key={c.no}>
                  <button type="button" onClick={() => onOpen(c.no)} aria-label={label} title={label}
                    className={`flex aspect-square w-full items-center justify-center rounded-md border font-mono text-[9.5px] font-black tabular-nums transition active:scale-90 ${
                      atMin ? 'border-[#ffd23e] bg-[#ffd23e] text-[#1d1606] shadow-[0_0_10px_rgba(255,210,62,0.35)]'
                        : cleared ? 'border-[#3ee8ff]/70 bg-[#3ee8ff]/10 text-[#3ee8ff]'
                        : c.no === next ? 'border-[#7bff9e]/70 text-[#7bff9e]' : 'border-white/10 bg-white/[0.02] text-white/45'}`}>
                    {c.no}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <p className={`mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] font-bold ${muted}`}>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#ffd23e]" />{t('soloLegendMin')}</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-[#3ee8ff]/70 bg-[#3ee8ff]/10" />{t('soloLegendClear')}</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-white/15" />{t('soloLegendNone')}</span>
        </p>
      </section>
    </div>
  );
}
