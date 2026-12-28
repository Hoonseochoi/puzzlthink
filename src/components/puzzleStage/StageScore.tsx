'use client';
// 결과 맨 위 한 묶음 (오너 12/28): 작은 앨범아트 아래에 등급, 판정 차트, 랭킹이 스크롤 없이 한눈에. 색은 무대의 판정 글자와 같아요.
import type { CSSProperties, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Judge, Outcome } from '@/lib/stage/play';
import { pctText as pct } from '@/lib/stage/share';
import type { Song } from '@/lib/stage/songs';
import StageCover, { StageBy } from './StageCover';

const RAINBOW = 'linear-gradient(90deg,#7df0ff,#fff7c2,#ff9be0)';
const ROWS: [Judge, 'jPerfect' | 'jGreat' | 'jGood' | 'jMiss', string][] = [['perfect', 'jPerfect', RAINBOW], ['great', 'jGreat', '#7dffc6'], ['good', 'jGood', '#7cc7ff'], ['miss', 'jMiss', '#ff5c7a']];
const ink = (paint: string): CSSProperties => (paint === RAINBOW ? { backgroundImage: paint, backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' } : { color: paint });
/** 등급이 먼저, 막대가 이어서. 모두 0.9초 안에 끝나고, 움직임 줄이기에서는 바로 보여요. */
const MOVE = '@media (prefers-reduced-motion:no-preference){@keyframes stage-pop{from{opacity:0;transform:scale(1.5)}}@keyframes stage-fill{from{transform:scaleX(0)}}.stage-pop{animation:stage-pop .28s ease-out both}.stage-fill{animation:stage-fill .4s cubic-bezier(.2,.8,.3,1) both}}';

export default function StageScore({ song, title, o, best, rank }: { song: Song; /** 곡 이름 · 난이도 */ title: string; o: Outcome; best: boolean; /** 랭킹 칸. 순위가 꺼져 있으면 없어요 */ rank?: ReactNode }) {
  const t = useTranslations('PuzzleStage'), all = Math.max(1, ROWS.reduce((n, [j]) => n + o.tally[j], 0));
  return (
    <section data-stage-score>
      <style>{MOVE}</style>
      <div className="relative mx-auto w-20 overflow-hidden rounded-xl shadow-lg"><StageCover song={song} className="block w-full" /><StageBy song={song} small /></div>
      <p className="mt-2 text-sm font-bold text-(--sub)">{title}</p>
      <div className="mt-2.5 rounded-3xl bg-[#130c26] p-4 text-white shadow-[0_12px_30px_rgba(30,10,60,.28)]">
        <div className="flex items-center gap-4">
          <p className="stage-pop w-[88px] shrink-0 text-center text-[84px] font-black leading-[72px]" style={ink(RAINBOW)}>{o.grade}</p>
          <div className="min-w-0 flex-1 text-left">
            {best && <p className="mb-1 w-fit rounded-full bg-[#fff3b0] px-2 py-0.5 text-[11px] font-black leading-4 text-[#3a2500]">{t('newBest')}</p>}
            <p className="text-[27px] font-black leading-none tabular-nums">{o.score.toLocaleString('en-US')}</p>
            <p className="mt-1.5 text-[13px] font-bold leading-tight tabular-nums text-white/75">{pct(o.acc)} · {t('maxCombo')} {o.maxCombo}</p>
          </div>
        </div>
        <dl className="mt-3.5 space-y-1.5">
          {ROWS.map(([j, label, paint], i) => { const n = o.tally[j]; return (
            <div key={j} className="flex h-4 items-center gap-2.5 text-xs font-black" data-stage-judge={j}>
              <dt className="w-[62px] shrink-0 text-left italic" style={ink(paint)}>{t(label)}</dt>
              <dd className="flex min-w-0 flex-1 items-center gap-2.5">
                <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-white/12">{n > 0 && <i className="stage-fill block h-full origin-left rounded-full" style={{ width: `max(8px,${(n / all) * 100}%)`, background: paint, animationDelay: `${0.2 + i * 0.09}s` }} />}</span>
                <span className="w-9 shrink-0 text-right tabular-nums">{n}</span>
              </dd>
            </div>); })}
        </dl>
        {rank}
      </div>
    </section>);
}
