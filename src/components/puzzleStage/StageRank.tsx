'use client';
// 순위: 결과 화면의 한 줄(StageRankLine)과 로그인 안내(StageGuest), 기록실의 음반별·종합 순위(StageRanking). RANK_ON 이 꺼져 있으면 아무것도 안 나와요.
import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { checkNewIcons } from '@/components/IconUnlock';
import AuthButton from '@/components/AuthButton';
import { Stone } from '@/components/StoneAvatar';
import { DIFFS, DIFF_EN, DIFF_KO, SONGS, type Diff, type Song } from '@/lib/stage/songs';
import { stageBoard, stageTotal, type StageBoard, type StageRow, type StageTold, type StageTotalRow } from '@/lib/stageApi';
import StageCover from './StageCover';
import { nameOf } from './StageHome';

const num = (n: number) => n.toLocaleString('en-US'), pct = (acc: number) => `${(acc / 100).toFixed(2)}%`;

/** `sent`: 서버의 답. null 이면 손님이에요. 답이 와도 아래 광고가 움직이지 않게 높이를 미리 잡아 둬요. */
export function StageRankLine({ sent }: { sent: Promise<StageTold | null> | null }) {
  const t = useTranslations('PuzzleStage');
  const [told, setTold] = useState<StageTold | null | undefined>(undefined);
  useEffect(() => { let on = true; void sent?.then((v) => { if (v?.icons.some((x) => x.startsWith('icon:'))) checkNewIcons(1200); if (on) setTold(v); }); return () => { on = false; }; }, [sent]);
  return (
    <p className="mt-2 flex h-8 items-center justify-center text-[15px] font-bold" aria-live="polite" data-stage-rank={told?.rank ?? ''}>
      {!sent ? <span className="text-(--sub)">{t('rankGuest')}</span>
        : told === undefined ? <span className="flex items-center gap-1.5 text-(--sub)"><Loader2 size={15} className="animate-spin" aria-hidden />{t('rankWait')}</span>
          : !told ? <span className="text-(--sub)">{t('rankFail')}</span>
            : !told.ranked ? <span className="text-(--sub)">{t('rankOut')}</span>
              : told.rank === null ? <span className="text-(--sub)">{t('rankHidden')}</span>
                : <span className="rounded-full bg-(--main) px-3.5 py-1 font-black text-white">{t(told.best ? 'rankNow' : 'rankKept', { rank: num(told.rank), players: num(told.players) })}</span>}
    </p>);
}

export function StageGuest({ className = '' }: { className?: string }) {
  const t = useTranslations('PuzzleStage');
  return <div className={`rounded-2xl bg-white p-4 text-center shadow-sm ${className}`}><p className="mb-3 text-[15px] font-bold">{t('signIn')}</p><AuthButton full source="puzzle_stage" /></div>;
}

function Row({ r, main, sub }: { r: { rank: number; name: string; stone: string | null; me: boolean }; main: string; sub: ReactNode }) {
  return (
    <li className={`flex h-12 items-center gap-2.5 rounded-xl px-2.5 ${r.me ? 'bg-[#6a22b8] text-white' : r.rank <= 3 ? 'bg-[#6a22b8]/[.07]' : ''}`} data-stage-row={r.rank}>
      <span className={`w-6 shrink-0 text-center text-sm font-black tabular-nums ${r.me ? '' : r.rank <= 3 ? 'text-[#6a22b8]' : 'text-(--sub)'}`}>{r.rank}</span>
      <Stone name={r.name} size={28} stone={r.stone} />
      <span className="min-w-0 flex-1 truncate text-left text-sm font-bold">{r.name}</span>
      <span className="shrink-0 text-right leading-none"><span className="block text-[15px] font-black tabular-nums">{main}</span><span className={`mt-1 flex items-center justify-end gap-1 text-[11px] font-bold tabular-nums ${r.me ? 'text-white/80' : 'text-(--sub)'}`}>{sub}</span></span>
    </li>);
}

type Loaded<R> = StageBoard<R> | null | undefined;
function Rows<R extends { rank: number; me: boolean }>({ board, row, onAgain }: { board: Loaded<R>; row: (r: R) => ReactNode; onAgain: () => void }) {
  const t = useTranslations('PuzzleStage');
  if (board === undefined) return <Loader2 size={24} className="mx-auto my-16 animate-spin text-(--sub)" aria-label={t('rankWait')} />;
  if (!board) return <div className="py-12 text-center"><p className="text-sm font-bold text-(--sub)">{t('rankError')}</p><button type="button" onClick={onAgain} className="mt-3 h-11 rounded-full bg-(--soft) px-6 text-sm font-black text-(--cool)">{t('retry')}</button></div>;
  if (!board.ranking.length) return <p className="py-14 text-center text-sm font-bold text-(--sub)">{t(board.open ? 'rankEmpty' : 'rankClosed')}</p>;
  return <><ol className="space-y-1">{board.ranking.map(row)}</ol>{board.me && !board.ranking.some((r) => r.me) && <ol className="mt-1 border-t border-dashed border-black/15 pt-1">{row(board.me)}</ol>}</>;
}

/** 답이 어느 물음의 것인지 함께 둬서, 음반을 빨리 넘겨도 다른 음반의 순위가 잠깐 보이지 않아요. */
function useAsked<R>(key: string, ask: () => Promise<StageBoard<R> | null>): [Loaded<R>, () => void] {
  const [n, again] = useState(0), id = `${key}#${n}`, [got, setGot] = useState<{ id: string; v: StageBoard<R> | null } | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `id` says what is asked
  useEffect(() => { let on = true; void ask().then((v) => { if (on) setGot({ id, v }); }); return () => { on = false; }; }, [id]);
  return [got?.id === id ? got.v : undefined, () => again((x) => x + 1)];
}

export function StageAlbumRanking({ song, diff, onPick }: { song: Song; diff: Diff; onPick: (s: Song, d: Diff) => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', [board, again] = useAsked<StageRow>(`${song.id}:${diff}`, () => stageBoard(song, diff));
  return (
    <>
      <div className="-mx-5 mt-4 flex gap-2.5 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-width:none]" role="radiogroup" aria-label={t('rankAlbum')}>
        {SONGS.map((s) => <button key={s.id} type="button" role="radio" aria-checked={s === song} aria-label={nameOf(s, ko)} onClick={() => onPick(s, diff)} className={`shrink-0 rounded-2xl p-[3px] transition ${s === song ? 'bg-[#6a22b8]' : 'opacity-60'}`}><StageCover song={s} size="s" className="block w-16 rounded-[13px]" /></button>)}
      </div>
      <section className="mt-2 rounded-2xl bg-white p-3 shadow-sm">
        <h2 className="flex items-baseline justify-between px-1 font-black">{nameOf(song, ko)}{!!board?.players && <span className="text-xs font-bold text-(--sub)">{t('rankPlayers', { n: num(board.players) })}</span>}</h2>
        <div className="my-3 grid grid-cols-3 gap-1 rounded-xl bg-(--soft) p-1" role="radiogroup" aria-label={t('pick')}>
          {DIFFS.map((d) => <button key={d} type="button" role="radio" aria-checked={d === diff} onClick={() => onPick(song, d)} className={`h-10 rounded-lg text-sm font-black ${d === diff ? 'bg-white text-(--ink) shadow-sm' : 'text-(--sub)'}`}>{ko ? DIFF_KO[d] : DIFF_EN[d]}</button>)}
        </div>
        <Rows board={board} onAgain={again} row={(r) => <Row key={r.rank} r={r} main={num(r.score)} sub={<>{r.full && <span className="font-black">{t('rankFull')}</span>}{pct(r.acc)}</>} />} />
      </section>
    </>);
}

export function StageTotalRanking() {
  const t = useTranslations('PuzzleStage'), [board, again] = useAsked<StageTotalRow>('total', stageTotal);
  return (
    <section className="mt-4 rounded-2xl bg-white p-3 shadow-sm">
      <p className="px-1 pb-3 text-left text-[13px] font-bold leading-relaxed text-(--sub)">{t('totalNote')}</p>
      <Rows board={board} onAgain={again} row={(r) => <Row key={r.rank} r={r} main={num(r.score)} sub={t('albumsIn', { n: r.albums })} />} />
    </section>);
}
