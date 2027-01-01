'use client';
// 친구대전 랭킹: 기록실의 이번 주·전체 순위(StageDuelRanking), 대결 첫 화면의 1~3등(StageDuelTop), 결과의 승점 칸(StageDuelCell).
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { stageDuelBoard, type DuelRow, type DuelTold } from '@/lib/stageApi';
import { Row, Rows } from './StageRank';
import { useAsked } from './useAsked';

type Period = 'week' | 'all';
const useBoard = (p: Period) => useAsked(`duel:${p}`, () => stageDuelBoard(p));
function Line({ r }: { r: DuelRow }) { const t = useTranslations('PuzzleStage'); return <Row r={r} main={t('duelPoints', { n: r.points })} sub={t(r.draw ? 'duelTallyDraw' : 'duelTally', { win: r.win, draw: r.draw, loss: r.loss })} />; }

export function StageDuelRanking({ onDuel }: { onDuel: () => void }) {
  const t = useTranslations('PuzzleStage'), [period, setPeriod] = useState<Period>('week'), [board, again] = useBoard(period);
  return (
    <section className="mt-4 rounded-2xl bg-white p-3 shadow-sm" data-stage-duel-board={period}>
      <p className="text-pretty px-1 pb-3 text-left text-[13px] font-bold leading-relaxed text-(--sub)">{t('duelRankNote')}</p>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-(--soft) p-1" role="radiogroup" aria-label={t('view_duel')}>
        {(['week', 'all'] as const).map((p) => <button key={p} type="button" role="radio" aria-checked={p === period} onClick={() => setPeriod(p)} className={`h-10 rounded-lg text-sm font-black ${p === period ? 'bg-white text-(--ink) shadow-sm' : 'text-(--sub)'}`}>{t(p === 'week' ? 'duelWeek' : 'duelAll')}</button>)}
      </div>
      <Rows board={board} onAgain={again} empty={t('duelRankEmpty')} row={(r) => <Line key={r.rank} r={r} />} />
      <button type="button" onClick={onDuel} className="mt-3 h-12 w-full rounded-2xl bg-[#130c26] font-black text-white active:scale-[.99]">{t('duelGo')}</button>
    </section>);
}

export function StageDuelTop({ onMore }: { onMore: () => void }) {
  const t = useTranslations('PuzzleStage'), [board] = useBoard('week');
  if (!board?.ranking.length) return null;
  return <button type="button" onClick={onMore} className="mt-4 block w-full rounded-3xl bg-white p-4 text-center shadow-sm active:scale-[.99]"><b className="mb-2 block px-1 text-left text-lg font-black">{t('duelWeekTop')}</b><ol className="space-y-1">{board.ranking.slice(0, 3).map((r) => <Line key={r.rank} r={r} />)}</ol></button>;
}

/** 결과의 승점 칸. 높이가 늘 같아서 아래가 움직이지 않아요. `told`: 서버의 답, null 이면 손님이에요. */
export function StageDuelCell({ told }: { told: Promise<DuelTold | null> | null }) {
  const t = useTranslations('PuzzleStage'), { user } = useAuth(), [got, setGot] = useState<DuelTold | null | undefined>(undefined);
  useEffect(() => { let on = true; void told?.then((v) => { if (on) setGot(v); }); return () => { on = false; }; }, [told]);
  const say = (text: string) => <p className="m-auto text-pretty px-2 text-center text-sm font-bold leading-snug text-white/80">{text}</p>;
  return (
    <div className="mt-4 flex h-[62px] flex-col justify-center border-t border-white/15 pt-3" aria-live="polite" data-stage-duel-told={got?.state ?? ''}>
      {!told ? say(t(user ? 'duelTold_fail' : 'duelTold_signin')) : got === undefined ? <p className="m-auto flex items-center gap-1.5 text-sm font-bold text-white/80"><Loader2 size={15} className="animate-spin" aria-hidden />{t('duelTold_ask')}</p>
        : !got ? say(t('duelTold_fail')) : got.state !== 'done' ? say(t(`duelTold_${got.state}`)) : <>
          <p className="text-center text-[17px] font-black leading-none tabular-nums">{t('duelGain', { n: got.points })}{got.week && <span className="ml-2 text-[13px] font-bold text-white/80">{t('duelWeekPlace', { rank: got.week.rank, n: got.week.points })}</span>}</p>
          <p className="mt-2 truncate text-center text-xs font-bold tabular-nums leading-4 text-white/75">{t(got.counted ? 'duelVersus' : 'duelCapped', got.versus)}</p></>}
    </div>);
}
