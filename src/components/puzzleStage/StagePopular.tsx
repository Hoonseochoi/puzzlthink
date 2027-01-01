'use client';
// 인기차트: 이번 주에 많이 친 음반 (오너 12/28). 순위, 지난주와 비교한 변동, 이번 주와 전체 플레이 수. 줄을 누르면 STAGE 에서 그 음반이 나오고, 앨범아트를 누르면 미리 들어요.
import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, Pause, Play } from 'lucide-react';
import { popularRows, shortNum, type PopularRow } from '@/lib/stage/popular';
import { SONGS, songById, type Song } from '@/lib/stage/songs';
import { stagePopular } from '@/lib/stageApi';
import { stagePath, previewImage } from '@/lib/stage/share';
import StageCover from './StageCover';
import { StageHead } from './StageShareSheet';
import { nameOf } from './names';
import { useAsked } from './useAsked';
import { usePreview } from './usePreview';

/** 색과 모양 둘 다로: ▲ 초록, ▼ 빨강, – 그대로, NEW */
function Move({ n, light = false }: { n: number | null; light?: boolean }) {
  const t = useTranslations('PuzzleStage');
  if (n === null) return <span className={`text-[11px] font-black tracking-tight ${light ? 'text-[#ffe27a]' : 'text-[#6a22b8]'}`}>NEW</span>;
  if (n === 0) return <span className={`text-sm font-black ${light ? 'text-white/80' : 'text-(--sub)'}`} role="img" aria-label={t('moveSame')}>–</span>;
  return <span role="img" aria-label={t(n > 0 ? 'moveUp' : 'moveDown', { n: Math.abs(n) })} className={`text-xs font-black tabular-nums ${light ? 'text-white' : n > 0 ? 'text-[#0b7a4b]' : 'text-[#c22b55]'}`}>{n > 0 ? '▲' : '▼'}{Math.abs(n)}</span>;
}

/** 앨범아트 위에 얹는 미리듣기 단추 (줄을 여는 단추의 안이 아니라 형제예요). */
function Listen({ song, on, name, big = false, className, onClick }: { song: Song; on: boolean; name: string; big?: boolean; className: string; onClick: () => void }) {
  const t = useTranslations('PuzzleStage'), Icon = on ? Pause : Play;
  return (
    <button type="button" data-stage-listen={song.id} aria-pressed={on} aria-label={t(on ? 'previewOff' : 'previewOn', { name })} onClick={onClick} className={`absolute flex ${big ? 'items-end justify-end rounded-2xl p-1.5' : 'items-center justify-center rounded-xl'} ${on ? 'ring-[3px] ring-inset ring-[#ffe27a]' : ''} ${className}`}>
      <span aria-hidden className={`flex items-center justify-center rounded-full bg-black/65 text-white ${big ? 'h-10 w-10' : 'h-6 w-6'}`}><Icon size={big ? 17 : 11} fill="currentColor" className={on ? '' : 'translate-x-[1px]'} /></span>
    </button>);
}

export default function StagePopular({ onOpen }: { onOpen: (s: Song) => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en', [got, again] = useAsked('popular', stagePopular), { on, toggle } = usePreview();
  const rows = got ? popularRows(got.songs, SONGS.map((s) => s.id)) : [], label = (r: PopularRow, s: Song) => t('popularRow', { n: r.place, name: nameOf(s, ko) });
  const count = (r: PopularRow) => ({ week: t('playsWeek', { n: shortNum(r.week, ko) }), total: t('playsTotal', { n: shortNum(r.total, ko) }) });
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-8 pt-7">
      <StageHead title={t('popular')} share={() => { const top = songById(rows[0]?.song ?? ''); return { url: stagePath(!ko, 'popular'), text: top ? t('sharePopularText', { name: nameOf(top, ko) }) : t('shareGameText'), image: previewImage(top) }; }} />
      <p className="mt-1 text-pretty text-[15px] text-(--sub)">{t('popularLead')}</p>
      {got === undefined ? <Loader2 size={26} className="mx-auto my-24 animate-spin text-(--sub)" aria-label={t('popularWait')} />
        : !got ? <div className="py-20 text-center"><p className="text-sm font-bold text-(--sub)">{t('popularError')}</p><button type="button" onClick={again} className="mt-3 h-11 rounded-full bg-white px-6 text-sm font-black text-(--cool) shadow-sm">{t('retry')}</button></div>
          : <ol className="mt-4 space-y-2">{rows.map((r) => { const s = songById(r.song)!, n = count(r); return r.place === 1 ? (
            <li key={r.song} data-stage-popular={r.song} className="relative"><button type="button" onClick={() => onOpen(s)} aria-label={label(r, s)} style={{ '--a': s.art.main } as CSSProperties} className="relative flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-[#130c26] p-3.5 text-left text-white shadow-[0_12px_30px_rgba(30,10,60,.28)] active:scale-[.99]">
              <i aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,var(--a),transparent_70%)] opacity-60" />
              <StageCover song={s} className="relative block w-28 shrink-0 rounded-2xl shadow-lg" />
              <span className="relative min-w-0 flex-1">
                <span className="flex items-baseline gap-2.5"><b className="text-5xl font-black italic leading-none">1</b><Move n={r.move} light /></span>
                <b className="mt-2 block truncate text-lg font-black leading-tight">{nameOf(s, ko)}</b>
                {s.by && <span className="block truncate text-xs font-bold text-white/85">{s.by}</span>}
                <span className="mt-1.5 block text-[15px] font-black tabular-nums">{n.week}</span><span className="block text-xs font-bold tabular-nums text-white/85">{n.total}</span>
              </span>
            </button><Listen song={s} on={on === s.id} name={nameOf(s, ko)} big className="left-3.5 top-1/2 h-28 w-28 -translate-y-1/2" onClick={() => toggle(s)} /></li>) : (
            <li key={r.song} data-stage-popular={r.song} className="relative"><button type="button" onClick={() => onOpen(s)} aria-label={label(r, s)} className="flex h-[68px] w-full items-center gap-1.5 rounded-2xl bg-white pl-2 pr-3 text-left shadow-sm active:scale-[.99]">
              <b className="w-5 shrink-0 text-center text-lg font-black tabular-nums">{r.place}</b><span className="w-8 shrink-0 text-center"><Move n={r.move} /></span>
              <StageCover song={s} size="s" className="block w-11 shrink-0 rounded-xl" />
              <span className="ml-1 min-w-0 flex-1"><b className={`${s.by ? 'line-clamp-1' : 'line-clamp-3'} text-pretty text-[15px] font-black leading-[1.2]`}>{nameOf(s, ko)}</b>{s.by && <span className="block truncate text-xs font-bold text-(--sub)">{s.by}</span>}</span>
              <span className="min-w-[62px] shrink-0 whitespace-nowrap text-right leading-tight"><b className="block text-[15px] font-black tabular-nums">{n.week}</b><span className="block text-[11px] font-bold tabular-nums text-(--sub)">{n.total}</span></span>
            </button><Listen song={s} on={on === s.id} name={nameOf(s, ko)} className="left-[72px] top-3 h-11 w-11" onClick={() => toggle(s)} /></li>); })}</ol>}
    </div>);
}
