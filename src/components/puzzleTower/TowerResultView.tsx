'use client';

// 퍼즐의 탑: the verdict over the board. A clear rises in a beam of light; every 5th floor shows the new border, every
// 10th the new tower icon; then the next floor turns over like a card. A fail says why and offers a fresh try.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { RotateCcw, Sparkles, TowerControl } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { TowerResult } from '@/lib/puzzleTower/api';
import { NAME_KEY, TOWER_TOP, bandOf, floorOf } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, floorFeel, floorLine } from '@/lib/puzzleTower/floorText';
import { TowerIconStone, isTowerIconFloor, towerIconNameKey } from './TowerIcons';
import { TowerBorderPreview } from './TowerBorderPreview';

const WHY: Record<'ko' | 'en', Record<string, string>> = {
  ko: {
    board: '판을 끝까지 풀지 못했어요.', slow: '제한 시간 안에 끝내지 못했어요.', miss: '틀린 수가 나왔어요. 이 층은 실수 없이!',
    lost: '이기지 못했어요.', hint: '힌트를 쓴 판은 인정되지 않아요.', margin: '점수 차가 모자랐어요.', place: '1등이 아니었어요.',
    record: '게임 결과 저장을 확인하지 못했어요.', flag: '이번 기록은 인정되지 않았어요.', left: '층을 나갔어요.', error: '판정 서버에 닿지 못했어요.',
  },
  en: {
    board: 'The board was not finished.', slow: 'Not finished within the time limit.', miss: 'A wrong move. This floor needs a clean run!',
    lost: 'You did not win.', hint: 'A board played with hints does not count.', margin: 'The winning margin was too small.', place: 'You did not finish first.',
    record: 'The game result could not be confirmed.', flag: 'This run could not be accepted.', left: 'You left the floor.', error: 'Could not reach the judge.',
  },
};

const CSS = `
@keyframes tw-beam { 0% { transform: scaleY(0); opacity: 0 } 30% { opacity: 1 } 100% { transform: scaleY(1); opacity: .9 } }
@keyframes tw-pop { 0% { transform: scale(.6); opacity: 0 } 60% { transform: scale(1.08); opacity: 1 } 100% { transform: scale(1) } }
@keyframes tw-rise { 0% { transform: translateY(18px); opacity: 0 } 100% { transform: none; opacity: 1 } }
@keyframes tw-flip { 0% { transform: perspective(700px) rotateY(90deg); opacity: 0 } 100% { transform: perspective(700px) rotateY(0); opacity: 1 } }
@keyframes tw-spark { 0%,100% { opacity: 0; transform: scale(.4) } 50% { opacity: 1; transform: scale(1) } }
@keyframes tw-rays { to { transform: rotate(360deg) } }
.tw-beam { transform-origin: bottom; animation: tw-beam .9s cubic-bezier(.2,.8,.2,1) both }
.tw-pop { animation: tw-pop .7s .35s cubic-bezier(.2,.8,.2,1) both }
.tw-rise { animation: tw-rise .5s both }
.tw-flip { animation: tw-flip .6s both }
.tw-spark { animation: tw-spark 1.6s infinite }
.tw-rays { animation: tw-rays 18s linear infinite }
@media (prefers-reduced-motion: reduce) { .tw-beam,.tw-pop,.tw-rise,.tw-flip,.tw-spark,.tw-rays { animation: none } }
`;

export default function TowerResultView({ result, floor, nickname, stone, onNext, onRetry }: {
  result: TowerResult & { timeUp?: boolean }; floor: number; nickname: string; stone: string | null; onNext: () => void; onRetry: () => void;
}) {
  const en = useLocale() === 'en';
  const l = en ? 'en' : 'ko';
  const tc = useTranslations('Common');
  const ti = useTranslations('Icons');
  const [reveal, setReveal] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setReveal(true), result.ok && (floor % 5 === 0) ? 2600 : 1400); return () => window.clearTimeout(id); }, [result.ok, floor]);

  if (!result.ok) {
    const why = result.timeUp ? WHY[l].slow : WHY[l][result.why] ?? WHY[l].error;
    return (
      <div data-testid="tower-fail" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm">
        <style>{CSS}</style>
        <div className="tw-rise w-full max-w-sm rounded-[22px] border border-white/10 bg-[#120f1b] p-6 text-center">
          <p className="text-[11px] font-black tracking-[0.3em] text-[#ff8f8f]">{en ? 'FLOOR FAILED' : '도전 실패'}</p>
          <p className="mt-1 font-black tabular-nums text-white/90" style={{ fontSize: 56, lineHeight: 1 }}>{floor}<span className="text-2xl">F</span></p>
          <p className="mt-3 break-keep text-sm font-bold text-white/75">{why}</p>
          <p className="mt-1 text-xs text-white/45">{en ? 'Your highest floor is kept. Every try is a new board.' : '최고 층은 그대로예요. 다시 하면 새 판이 나와요.'}</p>
          <button type="button" onClick={onRetry} data-testid="tower-retry" className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3 text-sm font-black text-[#2a1903]"><RotateCcw size={16} />{en ? 'Try again' : '다시 도전'}</button>
          <Link href="/puzzle-tower" className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.07] py-3 text-sm font-bold text-white/75"><TowerControl size={16} />{en ? 'Back to the tower' : '탑으로'}</Link>
        </div>
      </div>
    );
  }

  const next = floor < TOWER_TOP ? floorOf(floor + 1) : null;
  const icon = isTowerIconFloor(floor);
  const border = floor % 5 === 0 ? floor / 5 : 0;
  const nextName = next ? tc(NAME_KEY[next.game]) : '';
  return (
    <div data-testid="tower-clear" className="fixed inset-0 z-[80] overflow-y-auto bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,#3a2a08_0%,#0b0812_60%,#05040a_100%)]/95 backdrop-blur-sm">
      <style>{CSS}</style>
      <div aria-hidden className="tw-beam pointer-events-none fixed inset-x-0 bottom-0 mx-auto h-full w-40 bg-[linear-gradient(0deg,#ffe9a8cc,#f5c45133_60%,transparent)] blur-2xl" />
      {[...Array(9)].map((_, i) => (
        <span key={i} aria-hidden className="tw-spark pointer-events-none fixed h-1.5 w-1.5 rounded-full bg-[#fff3c4] shadow-[0_0_10px_#ffe9a8]"
          style={{ left: `${12 + ((i * 37) % 76)}%`, top: `${10 + ((i * 53) % 60)}%`, animationDelay: `${(i * 0.23) % 1.6}s` }} />
      ))}
      <div className="relative mx-auto flex min-h-full max-w-sm flex-col items-center justify-center px-5 py-10 text-center">
        <p className="tw-rise text-[11px] font-black tracking-[0.35em] text-[#ffe9a8]">{floor === TOWER_TOP ? (en ? 'SUMMIT' : '정상 정복') : 'FLOOR CLEAR'}</p>
        <p className="tw-pop bg-[linear-gradient(180deg,#fffbe8,#f5c451_55%,#a86c0e)] bg-clip-text font-black tabular-nums text-transparent drop-shadow-[0_0_24px_#f5c45188]" style={{ fontSize: 96, lineHeight: 1 }}>{floor}<span className="text-4xl">F</span></p>
        <p className="tw-rise mt-2 text-xs font-bold text-white/60" style={{ animationDelay: '.6s' }}>
          {result.rank ? (en ? `Rank #${result.rank}` : `랭킹 ${result.rank}위`) : ''}{result.rank ? ' · ' : ''}{en ? `${result.passed} climbers have passed this floor` : `이 층을 넘은 사람 ${result.passed}명`}
        </p>

        {(icon || border > 0) && (
          <div className="tw-rise relative mt-6 flex flex-col items-center" style={{ animationDelay: '.9s' }}>
            <div aria-hidden className="tw-rays absolute -inset-10 rounded-full bg-[conic-gradient(from_0deg,transparent,#ffe9a833,transparent_20%,#ffe9a833_30%,transparent_45%,#ffe9a833,transparent_70%,#ffe9a833_80%,transparent)]" />
            {icon ? (
              <>
                <TowerIconStone id={`tw-${floor}`} name={nickname} size={112} floor={floor as Parameters<typeof towerIconNameKey>[0]} />
                <p className="relative mt-3 text-[11px] font-black tracking-[0.25em] text-[#ffe9a8]">{en ? 'NEW ICON' : '새 아이콘'}</p>
                <p className="relative text-lg font-black">{ti(towerIconNameKey(floor as Parameters<typeof towerIconNameKey>[0]))}</p>
              </>
            ) : (
              <>
                <TowerBorderPreview tier={border} size={104} name={nickname} stone={stone} />
                <p className="relative mt-3 text-[11px] font-black tracking-[0.25em] text-[#ffe9a8]">{en ? 'NEW BORDER' : '새 테두리'}</p>
                <p className="relative text-sm font-bold text-white/75">{en ? `Tower border · tier ${border}` : `탑 테두리 ${border}단계`}</p>
              </>
            )}
            {icon && border > 0 && <p className="relative mt-1 text-xs font-bold text-white/55">{en ? `and a tier ${border} border` : `테두리도 ${border}단계로`}</p>}
          </div>
        )}

        {next ? (
          reveal ? (
            <div data-testid="tower-next" className="tw-flip mt-7 w-full rounded-[18px] border bg-[#120f1b]/90 p-4 text-left" style={{ borderColor: `${BAND_COLOR[bandOf(next.floor)]}66` }}>
              <p className="text-[10px] font-black tracking-[0.25em]" style={{ color: BAND_COLOR[bandOf(next.floor)] }}>{en ? 'NEXT FLOOR' : '다음 층'}{next.boss ? ' · BOSS' : ''}</p>
              <p className="mt-0.5 text-lg font-black"><span className="font-mono text-[#ffe9a8]">{next.floor}F</span> {nextName}</p>
              <p className="text-[13px] font-bold text-white/75">{floorLine(next, nextName, en)}</p>
              <p className="mt-1 break-keep text-xs text-white/50">{floorFeel(next, en)}</p>
            </div>
          ) : <div className="mt-7 h-[104px]" />
        ) : (
          <p className="tw-rise mt-7 flex items-center gap-1.5 text-sm font-black text-[#ffe9a8]"><Sparkles size={16} />{en ? 'You stand at the top of the tower.' : '탑의 꼭대기에 섰어요.'}</p>
        )}

        {next && <button type="button" onClick={onNext} disabled={!reveal} data-testid="tower-next-go" className="mt-4 w-full rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-base font-black text-[#2a1903] shadow-[0_8px_30px_-8px_#f5b83d] transition disabled:opacity-0">{en ? `Climb to ${next.floor}F` : `${next.floor}층 도전`}</button>}
        <Link href="/puzzle-tower" className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.07] py-3 text-sm font-bold text-white/75"><TowerControl size={16} />{en ? 'Back to the tower' : '탑으로'}</Link>
      </div>
    </div>
  );
}
