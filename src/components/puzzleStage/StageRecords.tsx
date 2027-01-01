'use client';
// 기록실: 이 브라우저에 남은 내 최고 기록과, 순위가 켜져 있으면 곡별·종합 랭킹.
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { DUEL_IMAGE, duelPath } from '@/lib/stage/duelShare';
import { RANK_ON } from '@/lib/stage/rank';
import { albumPath, previewImage, stagePath } from '@/lib/stage/share';
import { DIFFS, DIFF_EN, DIFF_KO, SHELF, SONGS, type Diff, type Song } from '@/lib/stage/songs';
import StageCover from './StageCover';
import { StageDuelRanking } from './StageDuelRank';
import { StageHead, type Shared } from './StageShareSheet';
import { nameOf } from './names';
import { StageAlbumRanking, StageTotalRanking } from './StageRank';
import { getBest } from './stageStore';

const VIEWS = ['mine', 'album', 'total', 'duel'] as const;
export type RecordsView = (typeof VIEWS)[number];
export default function StageRecords({ song, diff, first = 'mine', onOpen, onDuel }: { song: Song; diff: Diff; first?: RecordsView; onOpen: (s: Song, d: Diff) => void; onDuel: () => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', [view, setView] = useState<RecordsView>(first), [at, setAt] = useState({ song, diff });
  const all = SONGS.flatMap((s) => DIFFS.map((d) => getBest(`${s.id}:${d}`))), done = all.filter((b) => b !== null), sum = done.reduce((n, b) => n + b.score, 0);
  /** 보고 있는 화면에 맞는 글로 공유해요 */
  const share = (): Shared => view === 'duel' ? { url: duelPath(!ko), text: t('duelShareText'), image: DUEL_IMAGE }
    : view === 'album' ? { url: albumPath(at.song, !ko), text: t('shareAlbumText', { name: nameOf(at.song, ko) }), image: previewImage(at.song) }
      : { url: stagePath(!ko), text: view === 'mine' && done.length ? t('shareMineText', { n: done.length, score: sum.toLocaleString('en-US') }) : t('shareGameText'), image: previewImage(null) };
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-8 pt-7">
      <StageHead title={t('records')} share={share} />
      {RANK_ON && (
        <div role="tablist" aria-label={t('records')} className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-white/70 p-1 shadow-sm">
          {VIEWS.map((v) => <button key={v} type="button" role="tab" aria-selected={v === view} onClick={() => setView(v)} className={`h-11 whitespace-nowrap rounded-xl text-[13px] font-black tracking-tight ${v === view ? 'bg-[#6a22b8] text-white' : 'text-(--sub)'}`}>{t(`view_${v}`)}</button>)}
        </div>)}
      {view === 'album' && <StageAlbumRanking song={at.song} diff={at.diff} onPick={(s, d) => setAt({ song: s, diff: d })} />}
      {view === 'total' && <StageTotalRanking onOpen={onOpen} />}
      {view === 'duel' && <StageDuelRanking onDuel={onDuel} />}
      {view === 'mine' && <>
      <p className={`${RANK_ON ? 'mt-3' : 'mt-1'} text-[15px] text-(--sub)`}>{t('recordsLead')}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-center">
        <div className="rounded-2xl bg-white py-3 shadow-sm"><dt className="text-xs font-bold text-(--sub)">{t('sumScore')}</dt><dd className="mt-0.5 text-xl font-black tabular-nums">{sum.toLocaleString('en-US')}</dd></div>
        <div className="rounded-2xl bg-white py-3 shadow-sm"><dt className="text-xs font-bold text-(--sub)">{t('doneStages')}</dt><dd className="mt-0.5 text-xl font-black tabular-nums">{done.length} / {all.length}</dd></div>
      </dl>
      {SHELF.map((s) => (
        <section key={s.id} className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex items-center gap-3"><StageCover song={s} size="s" className="block w-14 rounded-xl" /><h2 className="font-black leading-tight">{nameOf(s, ko)}</h2></div>
          <ul className="mt-2">
            {DIFFS.map((d) => { const b = getBest(`${s.id}:${d}`); return (
              <li key={d}><button type="button" onClick={() => onOpen(s, d)} className="flex h-11 w-full items-center gap-3 border-t border-black/5 px-1 text-sm font-bold">
                <span className="w-12 text-left">{ko ? DIFF_KO[d] : DIFF_EN[d]}</span><span className="w-5 text-lg font-black text-[#6a22b8]">{b?.grade ?? ''}</span>
                <span className="flex-1 text-right tabular-nums">{b ? b.score.toLocaleString('en-US') : <span className="text-(--sub)">{t('notYet')}</span>}</span>{b && <span className="w-16 text-right text-xs tabular-nums text-(--sub)">{(Math.floor(b.acc * 10000) / 100).toFixed(2)}%</span>}
              </button></li>); })}
          </ul>
        </section>))}
      </>}
    </div>
  );
}
