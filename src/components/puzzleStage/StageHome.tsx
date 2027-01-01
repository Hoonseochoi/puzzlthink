'use client';
// STAGE: 음반을 넘겨 고르고, 미리 듣고, 난이도를 골라 무대로 가요.
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Share2 } from 'lucide-react';
import { notesOf, type Diff, type Song } from '@/lib/stage/songs';
import { albumPath, previewImage } from '@/lib/stage/share';
import { RANK_ON } from '@/lib/stage/rank';
import StageAdSpace, { StageHomeAd } from './StageAdSpace';
import { nameOf } from './names';
import { StageTop } from './StageRank';
import PuzzlePieceNote from '@/components/PuzzlePieceNote';
import StageDiffs from './StageDiffs';
import StageShare from './StageShare';
import StageShareSheet, { type Shared } from './StageShareSheet';
import StageShelf from './StageShelf';
import { getBest } from './stageStore';

export { nameOf };
export default function StageHome({ song, diff, ready, onSong, onDiff, onPlay, onMake, onRank, onDuel, getShare, adHide }: { song: Song; diff: Diff; ready: boolean; onSong: (s: Song) => void; onDiff: (d: Diff) => void; onPlay: () => void; onMake: () => void; onRank: () => void; onDuel: () => void; /** 게임 자체를 공유 */ getShare: () => Shared; adHide: string }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', secs = Math.round(song.length);
  const best = ready ? getBest(`${song.id}:${diff}`) : null, [share, setShare] = useState(false);
  return (
    <div className="relative mx-auto w-full max-w-[720px] pb-8 pt-4">
      <header className="relative flex items-center justify-center gap-2.5 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- 게임 아이콘 */}
        <img src="/puzzle-stage/mark.webp" alt="" width={44} height={44} className="h-11 w-11 drop-shadow-[0_4px_10px_rgba(90,26,156,.35)]" />
        <h1 className="text-[27px] font-black italic leading-none tracking-tight">PUZZL<span className="text-[#6a22b8]">STAGE</span></h1>
        <StageShareSheet get={getShare} className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-(--ink) shadow-sm active:scale-95" />
      </header>
      <StageShelf key={ready ? 'saved' : 'first'} song={song} diff={diff} onPick={onSong} nameOf={(s) => nameOf(s, ko)} />
      <div className="mx-auto max-w-md px-5 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <h2 className="text-[22px] font-black leading-tight">{nameOf(song, ko)}</h2>
          {song.by && <span data-stage-by className="max-w-full truncate rounded-full bg-(--main) px-2.5 py-1 text-[13px] font-black leading-tight text-white">{song.by}</span>}
        </div>
        <p className="mt-0.5 text-[13px] font-bold text-(--sub)">{ko ? song.ko.genre : song.en.genre} · {Math.round(song.bpm)} BPM · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</p>
        <StageDiffs song={song} diff={diff} ready={ready} onDiff={onDiff} />
        <button type="button" onClick={onPlay} className="mt-2.5 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white shadow-[0_8px_20px_rgba(60,20,40,.22)] active:scale-[.98]">{t('play')}</button>
        <button type="button" onClick={onDuel} data-stage-duel className="mt-2.5 flex h-[68px] w-full items-center gap-3 overflow-hidden rounded-2xl bg-[#130c26] px-3.5 text-left text-white shadow-[0_8px_20px_rgba(30,10,60,.26)] active:scale-[.98]">
          <span aria-hidden className="relative flex h-10 w-[58px] shrink-0 items-center"><i className="h-9 w-9 rounded-full bg-[radial-gradient(circle_at_35%_28%,#6a6f86,#14151f_62%)] ring-2 ring-[#2fe0c8]" /><i className="-ml-3.5 h-9 w-9 rounded-full bg-[radial-gradient(circle_at_35%_28%,#fff,#d8d5e2_70%)] ring-2 ring-[#ff6a86]" /></span>
          <span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-tight">{t('duelTitle')}</b><span className="mt-1 block truncate text-[13px] font-bold text-white/80">{t('duelBanner')}</span></span><ChevronRight size={22} className="shrink-0" aria-hidden />
        </button>
        <p className="mt-2 min-h-5 text-[13px] font-bold tabular-nums text-(--sub)">{best ? t('best', { grade: best.grade, score: best.score.toLocaleString('en-US'), acc: `${(Math.floor(best.acc * 10000) / 100).toFixed(2)}%` }) : t('notes', { n: notesOf(song, diff).length })}</p>
        <PuzzlePieceNote game="puzzle_stage" tone="light" className="mt-2" />
        {RANK_ON && <StageTop song={song} diff={diff} onMore={onRank} />}
        <button type="button" aria-expanded={share} onClick={() => setShare(!share)} className="mx-auto mt-1 flex h-11 items-center gap-1.5 px-3 text-sm font-black text-(--cool)"><Share2 size={16} aria-hidden />{t('shareAlbum')}</button>
        {share && <StageShare key={song.id} url={albumPath(song, !ko)} text={t('shareAlbumText', { name: nameOf(song, ko) })} image={previewImage(song)} className="mt-1" />}
        <StageAdSpace size="h-[100px] w-[320px] max-w-full" className={`mt-6 flex ${adHide}`} />
        <StageHomeAd hide={adHide} />
        <button type="button" onClick={onMake} data-stage-make className="mt-6 flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-[#5a1a9c] to-[#a13bd6] p-4 text-left text-white shadow-[0_8px_20px_rgba(90,26,156,.28)] active:scale-[.99]">
          {/* eslint-disable-next-line @next/next/no-img-element -- 게임 아이콘 */}
          <img src="/puzzle-stage/mark.webp" alt="" width={52} height={52} className="h-13 w-13 shrink-0 rounded-full ring-2 ring-white/70" />
          <span className="min-w-0 flex-1"><b className="block text-pretty text-[17px] font-black leading-snug">{t('makeTitle')}</b><span className="mt-0.5 block text-pretty text-[13px] font-bold text-white/90">{t('makeBanner')}</span></span><ChevronRight size={22} className="shrink-0" aria-hidden />
        </button>
        <section className="mt-6 text-left text-[15px] leading-relaxed text-(--sub)"><h2 className="font-black text-(--ink)">{t('howTitle')}</h2>{(['howTap', 'howHold', 'howFlick', 'howSlide', 'howFever'] as const).map((k) => <p key={k} className="mt-1 text-pretty">{t(k)}</p>)}<p className="mt-1 hidden [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</p></section>
        <p className="mt-5 text-left text-xs text-(--sub)">{t('made', { by: song.made })}{song.by && ` · ${t('madeBy', { name: song.by })}`}</p>
      </div>
    </div>
  );
}
