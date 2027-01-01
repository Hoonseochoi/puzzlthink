'use client';
// 난이도 세 칸: 이름, 바둑알로 매긴 난이도, 그 난이도의 내 등급. STAGE 와 대결 대기실이 같이 써요.
import { useLocale, useTranslations } from 'next-intl';
import { ratingOf } from '@/lib/stage/level';
import { DIFFS, DIFF_EN, DIFF_KO, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import StageRating from './StageRating';
import { getBest } from './stageStore';

export default function StageDiffs({ song, diff, ready, onDiff }: { song: Song; diff: Diff; /** 이 브라우저의 기록을 읽어도 되는지 */ ready: boolean; onDiff: (d: Diff) => void }) {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en';
  return (
    <div role="radiogroup" aria-label={t('pick')} className="mt-3 grid grid-cols-3 gap-2">
      {DIFFS.map((d) => { const n = ratingOf(notesOf(song, d)), on = d === diff, b = ready ? getBest(`${song.id}:${d}`) : null; return (
        <button key={d} type="button" role="radio" aria-checked={on} onClick={() => onDiff(d)} className={`relative flex h-[62px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-white shadow-sm ${on ? 'border-(--main)' : 'border-transparent'}`}>
          <span className="text-[15px] font-black leading-none">{ko ? DIFF_KO[d] : DIFF_EN[d]}</span><StageRating value={n} label={t('rating', { n })} size={13} />
          {b && <span className="absolute -right-1 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-(--main) px-1.5 text-xs font-black text-white">{b.grade}</span>}
        </button>); })}
    </div>);
}
