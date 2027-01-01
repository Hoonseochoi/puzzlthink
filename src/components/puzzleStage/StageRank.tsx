'use client';
// 랭킹: 결과 화면의 칸(StageRankCell)과 로그인 안내(StageGuest), 음반 화면의 1~3등(StageTop), 기록실의 곡별·종합 랭킹. RANK_ON 이 꺼져 있으면 아무것도 안 나와요.
import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { checkNewIcons } from '@/components/IconUnlock';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { DIFFS, DIFF_EN, DIFF_KO, SHELF, type Diff, type Song } from '@/lib/stage/songs';
import { stageBoard, stageTotal, type StageBoard, type StageRow, type StageTold } from '@/lib/stageApi';
import StageCover from './StageCover';
import { nameOf } from './names';
import { useAsked } from './useAsked';

const num = (n: number) => n.toLocaleString('en-US'), pct = (acc: number) => `${(acc / 100).toFixed(2)}%`;

/** 결과 맨 위 묶음의 랭킹 칸. `sent`: 서버의 답, null 이면 손님이에요. 답이 늦거나 없어도 아래가 움직이지 않게 높이가 늘 같아요. */
export function StageRankCell({ sent }: { sent: Promise<StageTold | null> | null }) {
  const t = useTranslations('PuzzleStage');
  const [told, setTold] = useState<StageTold | null | undefined>(undefined);
  useEffect(() => { let on = true; void sent?.then((v) => { if (v?.rewards.some((r) => r.startsWith('icon:'))) checkNewIcons(1200); if (on) setTold(v); }); return () => { on = false; }; }, [sent]);
  const say = (text: string) => <p className="m-auto text-sm font-bold text-white/80">{text}</p>;
  const more = told && [told.gap !== null && t('rankGap', { n: num(Math.max(1, told.gap)) }), told.overall && t('rankOverall', { rank: num(told.overall.rank) })].filter(Boolean).join(' · ');
  return (
    <div className="-mb-1 mt-3.5 flex h-[58px] flex-col justify-center border-t border-white/15 pt-3" aria-live="polite" data-stage-rank={told?.rank ?? ''}>
      {!sent ? say(t('rankGuest')) : told === undefined ? <p className="m-auto flex items-center gap-1.5 text-sm font-bold text-white/80"><Loader2 size={15} className="animate-spin" aria-hidden />{t('rankWait')}</p>
        : !told ? say(t('rankFail')) : !told.ranked ? say(t('rankOut')) : told.rank === null ? say(t('rankHidden')) : <>
          <p className="flex items-baseline justify-center gap-1.5 leading-none">
            {!told.best && <span className="text-[13px] font-bold text-white/80">{t('rankKept')}</span>}<b className="text-[22px] font-black tabular-nums">{t('rankPlace', { rank: num(told.rank) })}</b>
            {!!told.up && told.up > 0 && <b className="text-sm font-black tabular-nums text-[#7dffc6]">▲{num(told.up)}</b>}<span className="text-[13px] font-bold tabular-nums text-white/75">/ {t('rankPlayers', { n: num(told.players) })}</span>
          </p>
          <p className="mt-1.5 h-4 truncate text-xs font-bold leading-4 tabular-nums text-white/75">{more}</p></>}
    </div>);
}

export function StageGuest({ className = '' }: { className?: string }) {
  const t = useTranslations('PuzzleStage');
  return <div className={`rounded-2xl bg-white p-4 text-center shadow-sm ${className}`}><p className="mb-3 text-[15px] font-bold">{t('signIn')}</p><AuthButton full source="puzzle_stage" /></div>;
}

export function Row({ r, main, sub }: { r: { rank: number; name: string; stone: string | null; me: boolean }; main: string; sub: ReactNode }) {
  return (
    <li className={`flex h-12 items-center gap-2.5 rounded-xl px-2.5 ${r.me ? 'bg-[#6a22b8] text-white' : r.rank <= 3 ? 'bg-[#6a22b8]/[.07]' : ''}`} data-stage-row={r.rank}>
      <span className={`w-6 shrink-0 text-center text-sm font-black tabular-nums ${r.me ? '' : r.rank <= 3 ? 'text-[#6a22b8]' : 'text-(--sub)'}`}>{r.rank}</span>
      <Stone name={r.name} size={28} stone={r.stone} />
      <span className="min-w-0 flex-1 truncate text-left text-sm font-bold">{r.name}</span>
      <span className="shrink-0 text-right leading-none"><span className="block text-[15px] font-black tabular-nums">{main}</span><span className={`mt-1 flex items-center justify-end gap-1 text-[11px] font-bold tabular-nums ${r.me ? 'text-white/80' : 'text-(--sub)'}`}>{sub}</span></span>
    </li>);
}

type Loaded<R> = StageBoard<R> | null | undefined;
export function Rows<R extends { rank: number; me: boolean }>({ board, row, onAgain, empty }: { board: Loaded<R>; row: (r: R) => ReactNode; onAgain: () => void; /** 아직 아무도 없을 때의 글 */ empty?: string }) {
  const t = useTranslations('PuzzleStage');
  if (board === undefined) return <Loader2 size={24} className="mx-auto my-16 animate-spin text-(--sub)" aria-label={t('rankWait')} />;
  if (!board) return <div className="py-12 text-center"><p className="text-sm font-bold text-(--sub)">{t('rankError')}</p><button type="button" onClick={onAgain} className="mt-3 h-11 rounded-full bg-(--soft) px-6 text-sm font-black text-(--cool)">{t('retry')}</button></div>;
  if (!board.ranking.length) return <p className="py-14 text-center text-sm font-bold text-(--sub)">{board.open && empty ? empty : t(board.open ? 'rankEmpty' : 'rankClosed')}</p>;
  return <><ol className="space-y-1">{board.ranking.map(row)}</ol>{board.me && !board.ranking.some((r) => r.me) && <ol className="mt-1 border-t border-dashed border-black/15 pt-1">{row(board.me)}</ol>}</>;
}

/** STAGE: 가운데 온 음반의 1~3등과 나. 넘기는 동안은 묻지 않고 멈추면 물어요. 높이가 늘 같아서 아래가 움직이지 않아요. */
export function StageTop({ song, diff, onMore }: { song: Song; diff: Diff; onMore: () => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', { user } = useAuth(), [board] = useAsked(`${song.id}:${diff}`, () => stageBoard(song, diff), 350);
  const top = board?.ranking.slice(0, 3) ?? [], me = board?.me, last = me && me.rank > 3 ? me : top.length === 3 && me ? board?.ranking[3] : undefined;
  const line = (r: StageRow) => (
    <li key={r.rank} data-stage-top={r.rank} className={`flex h-9 items-center gap-2 rounded-lg px-2 text-sm ${r.me ? 'bg-[#6a22b8] text-white' : ''}`}>
      <b className={`w-7 shrink-0 text-center font-black tabular-nums ${r.me ? '' : r.rank <= 3 ? 'text-[#6a22b8]' : 'text-(--sub)'}`}>{r.rank}</b><Stone name={r.name} size={22} stone={r.stone} />
      <span className="min-w-0 flex-1 truncate text-left font-bold">{r.name}</span><b className="shrink-0 font-black tabular-nums">{num(r.score)}</b>
    </li>);
  return (
    <button type="button" onClick={onMore} data-stage-board={song.id} className="mt-2 flex h-[190px] w-full flex-col justify-start rounded-2xl bg-white p-2.5 text-center shadow-sm active:scale-[.99]">
      <span className="flex h-7 items-center justify-between px-1.5"><b className="text-[15px] font-black">{t('rankOf', { level: ko ? DIFF_KO[diff] : DIFF_EN[diff] })}</b><span className="flex items-center text-xs font-bold text-(--sub)">{!!board?.players && t('rankPlayers', { n: num(board.players) })}<ChevronRight size={16} aria-hidden /></span></span>
      {board === undefined ? <Loader2 size={22} className="mx-auto mt-14 animate-spin text-(--sub)" aria-label={t('rankWait')} />
        : !top.length ? <>
          {[1, 2, 3].map((n) => <span key={n} aria-hidden className="mt-1 flex h-8 items-center gap-2 rounded-lg bg-[#6a22b8]/[.05] px-2"><b className="w-7 shrink-0 text-sm font-black text-[#6a22b8]/45">{n}</b><i className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-dashed border-[#6a22b8]/25" /><i className="h-2 w-24 rounded-full bg-[#6a22b8]/10" /><i className="ml-auto h-2 w-14 rounded-full bg-[#6a22b8]/10" /></span>)}
          <span className="flex min-h-0 flex-1 items-center justify-center text-pretty px-1 pt-1 text-[13px] font-bold leading-snug text-(--sub)">{t(!board ? 'rankError' : board.open ? 'rankEmpty' : 'rankClosed')}</span></>
          : <ol className="mt-1">{top.map(line)}{last ? line(last) : !me && <li className="flex h-9 items-center justify-center text-[13px] font-bold text-(--sub)">{t(user ? 'rankNone' : 'rankGuest')}</li>}</ol>}
    </button>);
}

export function StageAlbumRanking({ song, diff, onPick }: { song: Song; diff: Diff; onPick: (s: Song, d: Diff) => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', [board, again] = useAsked(`${song.id}:${diff}`, () => stageBoard(song, diff));
  return (
    <>
      <div className="-mx-5 mt-4 flex gap-2.5 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-width:none]" role="radiogroup" aria-label={t('rankAlbum')}>
        {SHELF.map((s) => <button key={s.id} type="button" role="radio" aria-checked={s === song} aria-label={nameOf(s, ko)} onClick={() => onPick(s, diff)} className={`shrink-0 rounded-2xl p-[3px] transition ${s === song ? 'bg-[#6a22b8]' : 'opacity-60'}`}><StageCover song={s} size="s" className="block w-16 rounded-[13px]" /></button>)}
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

export function StageTotalRanking({ onOpen }: { onOpen: (s: Song, d: Diff) => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', { user } = useAuth(), [board, again] = useAsked('total', stageTotal);
  return (
    <section className="mt-4 rounded-2xl bg-white p-3 shadow-sm">
      <p className="px-1 pb-3 text-left text-[13px] font-bold leading-relaxed text-(--sub)">{t('totalNote')}</p>
      {user && board?.open && (
        <details className="group mb-3 rounded-xl bg-(--soft) text-left" data-stage-mine>
          <summary className="flex h-11 cursor-pointer list-none items-center justify-between px-3 text-sm font-black [&::-webkit-details-marker]:hidden">{t('mineByAlbum')}<ChevronDown size={18} className="transition group-open:rotate-180" aria-hidden /></summary>
          <ul className="px-1.5 pb-1.5">{SHELF.map((s) => <li key={s.id}><button type="button" onClick={() => onOpen(s, 'hard')} className="flex h-12 w-full items-center gap-2.5 rounded-lg bg-white/70 px-2 text-sm font-bold not-last:mb-1"><StageCover song={s} size="s" className="block w-8 rounded-md" /><span className="min-w-0 flex-1 truncate text-left">{nameOf(s, ko)}</span>{board.mine[s.id] ? <b className="font-black tabular-nums">{num(board.mine[s.id])}</b> : <span className="text-(--cool)">{t('mineNone')}</span>}</button></li>)}</ul>
        </details>)}
      <Rows board={board} onAgain={again} row={(r) => <Row key={r.rank} r={r} main={num(r.score)} sub={t('albumsIn', { n: r.albums })} />} />
    </section>);
}
