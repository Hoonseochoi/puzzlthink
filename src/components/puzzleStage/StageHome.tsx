'use client';
// STAGE: 음반을 넘겨 고르고, 미리 듣고, 난이도를 골라 무대로 가요.
import { useLocale, useTranslations } from 'next-intl';
import { ratingOf } from '@/lib/stage/level';
import { DIFFS, DIFF_EN, DIFF_KO, SONGS, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import StageAdSpace, { StageHomeAd } from './StageAdSpace';
import StageRating from './StageRating';
import StageShelf from './StageShelf';
import { getBest } from './stageStore';

export const nameOf = (s: Song, ko: boolean) => (ko ? s.ko.title : s.en.title);
export default function StageHome({ song, diff, ready, onSong, onDiff, onPlay, adHide }: { song: Song; diff: Diff; ready: boolean; onSong: (s: Song) => void; onDiff: (d: Diff) => void; onPlay: () => void; adHide: string }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', secs = Math.round(song.length);
  const best = ready ? getBest(`${song.id}:${diff}`) : null;
  return (
    <div className="relative mx-auto w-full max-w-[720px] pb-8 pt-4">
      <header className="flex items-center justify-center gap-2.5 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- 게임 아이콘 */}
        <img src="/puzzle-stage/mark.webp" alt="" width={44} height={44} className="h-11 w-11 drop-shadow-[0_4px_10px_rgba(90,26,156,.35)]" />
        <h1 className="text-[27px] font-black italic leading-none tracking-tight">PUZZL<span className="text-[#6a22b8]">STAGE</span></h1>
        <span className="rounded-full bg-[#6a22b8] px-2 py-1 text-[11px] font-bold leading-none text-white">{t('trial')}</span>
      </header>
      <StageShelf key={ready ? 'saved' : 'first'} song={song} onPick={onSong} nameOf={(s) => nameOf(s, ko)} />
      <div className="mx-auto max-w-md px-5 text-center">
        <h2 className="text-[22px] font-black leading-tight">{nameOf(song, ko)}</h2>
        <p className="mt-0.5 text-[13px] font-bold text-(--sub)">{ko ? song.ko.genre : song.en.genre} · {song.bpm} BPM · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</p>
        <div aria-hidden className="mt-2 flex justify-center gap-1.5">{SONGS.map((s) => <i key={s.id} className={`h-1.5 rounded-full transition-all ${s === song ? 'w-5 bg-(--main)' : 'w-1.5 bg-black/20'}`} />)}</div>
        <div role="radiogroup" aria-label={t('pick')} className="mt-3 grid grid-cols-3 gap-2">
          {DIFFS.map((d) => { const n = ratingOf(notesOf(song, d)), on = d === diff, b = ready ? getBest(`${song.id}:${d}`) : null; return (
            <button key={d} type="button" role="radio" aria-checked={on} onClick={() => onDiff(d)} className={`relative flex h-[62px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-white shadow-sm ${on ? 'border-(--main)' : 'border-transparent'}`}>
              <span className="text-[15px] font-black leading-none">{ko ? DIFF_KO[d] : DIFF_EN[d]}</span><StageRating value={n} label={t('rating', { n })} size={13} />
              {b && <span className="absolute -right-1 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-(--main) px-1.5 text-xs font-black text-white">{b.grade}</span>}
            </button>); })}
        </div>
        <button type="button" onClick={onPlay} className="mt-2.5 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white shadow-[0_8px_20px_rgba(60,20,40,.22)] active:scale-[.98]">{t('play')}</button>
        <p className="mt-2 min-h-5 text-[13px] font-bold tabular-nums text-(--sub)">{best ? t('best', { grade: best.grade, score: best.score.toLocaleString('en-US'), acc: `${(Math.floor(best.acc * 10000) / 100).toFixed(2)}%` }) : t('notes', { n: notesOf(song, diff).length })}</p>
        <StageAdSpace size="h-[100px] w-[320px] max-w-full" className={`mt-6 flex ${adHide}`} />
        <section className="mt-6 text-left text-[15px] leading-relaxed text-(--sub)"><h2 className="font-black text-(--ink)">{t('howTitle')}</h2>{(['howTap', 'howHold', 'howFlick', 'howSlide', 'howFever'] as const).map((k) => <p key={k} className="mt-1 text-pretty">{t(k)}</p>)}<p className="mt-1 hidden [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</p></section>
        <p className="mt-5 text-left text-xs text-(--sub)">{t('made', { by: song.made })}</p>
      </div>
      <StageHomeAd hide={adHide} />
    </div>
  );
}
