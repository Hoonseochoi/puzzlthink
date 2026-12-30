'use client';

// 퍼즐의 탑: the verdict over the board, under the tower's night sky. A clear bursts into stars and rises in a beam of
// starlight, shooting stars cross the sky; every 5th floor shows the new border, every
// 10th the new tower icon; then the next floor turns over like a card. A fail says why and offers a fresh try.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { RotateCcw, Sparkles, TowerControl } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { TowerResult } from '@/lib/puzzleTower/api';
import { NAME_KEY, TOWER_TOP, bandOf, floorOf, type TowerGame } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, floorFeel, floorLine } from '@/lib/puzzleTower/floorText';
import { TowerIconStone, isTowerIconFloor, towerIconNameKey } from './TowerIcons';
import { TowerBorderPreview } from './TowerBorderPreview';
import ResultAd from '@/components/ResultAd';
import ReadCard from '@/components/ReadCard';
import { GAMES } from '@/lib/gameCatalog';
import { MomentCard } from '@/components/MomentShare';

const WHY: Record<'ko' | 'en', Record<string, string>> = {
  ko: {
    board: '판을 끝까지 풀지 못했어요.', slow: '제한 시간 안에 끝내지 못했어요.', miss: '틀린 수가 나왔어요. 이 층은 실수 없이!',
    lost: '이기지 못했어요.', hint: '힌트를 쓴 판은 인정되지 않아요.', margin: '점수 차가 모자랐어요.', score: '목표 점수에 못 미쳤어요.', place: '1등이 아니었어요.',
    record: '게임 결과 저장을 확인하지 못했어요.', flag: '이번 기록은 인정되지 않았어요.', left: '층을 나갔어요.', error: '판정 서버에 닿지 못했어요.',
    passes: '시간 안에 목표한 방까지 연속으로 통과하지 못했어요.',
  },
  en: {
    board: 'The board was not finished.', slow: 'Not finished within the time limit.', miss: 'A wrong move. This floor needs a clean run!',
    lost: 'You did not win.', hint: 'A board played with hints does not count.', margin: 'The winning margin was too small.', score: 'You fell short of the target score.', place: 'You did not finish first.',
    record: 'The game result could not be confirmed.', flag: 'This run could not be accepted.', left: 'You left the floor.', error: 'Could not reach the judge.',
    passes: 'No run got through enough rooms in a row in time.',
  },
};

/** Fails that say nothing about how the floor was played. */
const NO_READ = new Set<string>(['record', 'flag', 'left', 'error', 'hint']);

const CSS = `
@keyframes tw-beam { 0% { transform: scaleY(0); opacity: 0 } 30% { opacity: 1 } 100% { transform: scaleY(1); opacity: .85 } }
@keyframes tw-pop { 0% { transform: scale(.6); opacity: 0 } 60% { transform: scale(1.08); opacity: 1 } 100% { transform: scale(1) } }
@keyframes tw-rise { 0% { transform: translateY(18px); opacity: 0 } 100% { transform: none; opacity: 1 } }
@keyframes tw-flip { 0% { transform: perspective(700px) rotateY(90deg); opacity: 0 } 100% { transform: perspective(700px) rotateY(0); opacity: 1 } }
@keyframes tw-twinkle { 0%,100% { opacity: .15; transform: scale(.45) rotate(0) } 50% { opacity: 1; transform: scale(1) rotate(45deg) } }
@keyframes tw-rays { to { transform: rotate(360deg) } }
@keyframes tw-burst { 0% { transform: rotate(var(--a)) translateX(0) scale(.3); opacity: 0 } 15% { opacity: 1 } 100% { transform: rotate(var(--a)) translateX(var(--d)) scale(1); opacity: 0 } }
@keyframes tw-shoot { 0% { transform: translate(0,0) rotate(-32deg); opacity: 0 } 4% { opacity: 1 } 22% { transform: translate(-70vw,44vw) rotate(-32deg); opacity: 0 } 100% { transform: translate(-70vw,44vw) rotate(-32deg); opacity: 0 } }
@keyframes tw-drift { from { background-position: 0 0, 0 0 } to { background-position: 0 -320px, 0 -180px } }
.tw-beam { transform-origin: bottom; animation: tw-beam .9s cubic-bezier(.2,.8,.2,1) both }
.tw-pop { animation: tw-pop .7s .35s cubic-bezier(.2,.8,.2,1) both }
.tw-rise { animation: tw-rise .5s both }
.tw-flip { animation: tw-flip .6s both }
.tw-twinkle { animation: tw-twinkle 2.4s ease-in-out infinite }
.tw-rays { animation: tw-rays 18s linear infinite }
.tw-orbit { animation: tw-rays 9s linear infinite }
.tw-burst { animation: tw-burst 1.3s .45s cubic-bezier(.15,.7,.3,1) both }
.tw-shoot { animation: tw-shoot 6s ease-in infinite; opacity: 0 }
.tw-sky { background-image: radial-gradient(1px 1px at 20px 30px, #fff, transparent), radial-gradient(1px 1px at 90px 120px, #dfe8ff, transparent), radial-gradient(1.4px 1.4px at 160px 60px, #fff3c4, transparent), radial-gradient(1px 1px at 230px 170px, #fff, transparent), radial-gradient(1px 1px at 300px 20px, #dfe8ff, transparent);
  background-size: 320px 320px; }
.tw-sky2 { background-image: radial-gradient(1px 1px at 50px 80px, #ffffffaa, transparent), radial-gradient(1px 1px at 140px 10px, #ffffffaa, transparent), radial-gradient(1px 1px at 120px 150px, #dfe8ffaa, transparent);
  background-size: 180px 180px; animation: tw-drift 60s linear infinite }
@media (prefers-reduced-motion: reduce) { .tw-beam,.tw-pop,.tw-rise,.tw-flip,.tw-twinkle,.tw-rays,.tw-orbit,.tw-burst,.tw-sky2 { animation: none } .tw-shoot,.tw-burst { display: none } }
`;

/** A four-point star (CSS clip-path), for the twinkles and the burst. */
const STAR4 = 'polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)';
/** The night behind the verdict: a deep navy sky, a violet nebula, two layers of stars. */
function NightSky({ shooting = true }: { shooting?: boolean }) {
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_90%_55%_at_20%_10%,#4a2f9e66_0%,transparent_60%),radial-gradient(ellipse_70%_50%_at_90%_40%,#1f4fb855_0%,transparent_60%),linear-gradient(180deg,#04061a_0%,#0e1546_55%,#1c1450_100%)]" />
      <div aria-hidden className="tw-sky pointer-events-none fixed inset-0 opacity-80" />
      <div aria-hidden className="tw-sky2 pointer-events-none fixed inset-0" />
      {shooting && [0, 1, 2].map((i) => (
        <span key={i} aria-hidden className="tw-shoot pointer-events-none fixed h-[2px] w-28 rounded-full bg-[linear-gradient(90deg,#fff,#ffffff00)]"
          style={{ right: `${-8 + i * 14}%`, top: `${6 + i * 17}%`, animationDelay: `${1.2 + i * 2.1}s` }} />
      ))}
    </>
  );
}

export default function TowerResultView({ result, floor, nickname, stone, onNext, onRetry }: {
  result: TowerResult & { timeUp?: boolean }; floor: number; nickname: string; stone: string | null; onNext: () => void; onRetry: () => void;
}) {
  const en = useLocale() === 'en';
  const l = en ? 'en' : 'ko';
  const tc = useTranslations('Common');
  const ti = useTranslations('Icons');
  const ts = useTranslations('ShareEvent');
  const [reveal, setReveal] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setReveal(true), result.ok && (floor % 5 === 0) ? 2600 : 1400); return () => window.clearTimeout(id); }, [result.ok, floor]);

  if (!result.ok) {
    // a 3개의 문 floor fails by the clock as a rule: say what fell short, not that time ran out
    const why = result.why === 'passes' ? WHY[l].passes : result.timeUp ? WHY[l].slow : WHY[l][result.why] ?? WHY[l].error;
    const gamePath = GAMES.find((g) => g.id === NAME_KEY[floorOf(floor)?.game as TowerGame])?.href;
    return (
      <div data-testid="tower-fail" className="fixed inset-0 z-[80] flex flex-col items-center overflow-y-auto overscroll-contain bg-[#04061a]/80 p-5 backdrop-blur-sm [&>div]:my-auto [&>div]:shrink-0">
        <style>{CSS}</style>
        <div className="tw-rise w-full max-w-sm rounded-[22px] border border-[#8f9dff]/20 bg-[linear-gradient(180deg,#141a4a,#0b0e2a)] p-6 text-center shadow-[0_20px_60px_-20px_#4a2f9e]">
          <p className="text-[11px] font-black tracking-[0.3em] text-[#ff8f8f]">{en ? 'FLOOR FAILED' : '도전 실패'}</p>
          <p className="mt-1 font-black tabular-nums text-white/90" style={{ fontSize: 56, lineHeight: 1 }}>{floor}<span className="text-2xl">F</span></p>
          <p className="mt-3 break-keep text-sm font-bold text-white/75">{why}</p>
          {typeof result.rooms === 'number' && <p data-testid="tower-rooms" className="mt-1 text-xs font-bold text-[#ffcf7a]">{en ? `Best run this try: ${result.rooms} room${result.rooms === 1 ? '' : 's'} in a row` : `이번 도전 최고: ${result.rooms}개 방 연속 통과`}</p>}
          <p className="mt-1 text-xs text-white/45">{en ? 'Your highest floor is kept. Every try is a new board.' : '최고 층은 그대로예요. 다시 하면 새 판이 나와요.'}</p>
          {/* the result's ad in 다시 도전's place, the buttons under it (owner, 12/20) */}
          <ResultAd placement="puzzle" tower className="mt-1" />
          <button type="button" onClick={onRetry} data-testid="tower-retry" className="flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3 text-sm font-black text-[#2a1903]"><RotateCcw size={16} />{en ? 'Try again' : '다시 도전'}</button>
          <Link href="/puzzle-tower" className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.07] py-3 text-sm font-bold text-white/75"><TowerControl size={16} />{en ? 'Back to the tower' : '탑으로'}</Link>
          {/* one thing to read on this floor's game, under both buttons; not when the judge refused or never saw the run */}
          {!NO_READ.has(result.why) && gamePath && <ReadCard path={gamePath} moment="tower" skin="quiet" className="mt-4" />}
        </div>
      </div>
    );
  }

  const next = floor < TOWER_TOP ? floorOf(floor + 1) : null;
  const icon = isTowerIconFloor(floor);
  const border = floor % 5 === 0 ? floor / 5 : 0;
  const nextName = next ? tc(NAME_KEY[next.game]) : '';
  return (
    <div data-testid="tower-clear" className="fixed inset-0 z-[80] overflow-y-auto">
      <style>{CSS}</style>
      <NightSky />
      <div aria-hidden className="tw-beam pointer-events-none fixed inset-x-0 bottom-0 mx-auto h-full w-40 bg-[linear-gradient(0deg,#ffe9a8bb,#c9d4ff33_60%,transparent)] blur-2xl" />
      {[...Array(12)].map((_, i) => (
        <span key={i} aria-hidden className="tw-twinkle pointer-events-none fixed"
          style={{ left: `${6 + ((i * 37) % 88)}%`, top: `${6 + ((i * 53) % 80)}%`, width: 8 + (i % 3) * 5, height: 8 + (i % 3) * 5, clipPath: STAR4, background: i % 2 ? '#fff3c4' : '#e3e9ff', filter: `drop-shadow(0 0 6px ${i % 2 ? '#ffe9a8' : '#c9d4ff'})`, animationDelay: `${(i * 0.31) % 2.4}s` }} />
      ))}
      <div className="relative mx-auto flex min-h-full max-w-sm flex-col items-center justify-center px-5 py-10 text-center">
        <p className="tw-rise text-[11px] font-black tracking-[0.35em] text-[#ffe9a8]">{floor === TOWER_TOP ? (en ? 'SUMMIT' : '정상 정복') : 'FLOOR CLEAR'}</p>
        <div aria-hidden className="pointer-events-none relative h-0 w-0" style={{ top: 52 }}>
          {[...Array(14)].map((_, i) => (
            <span key={i} className="tw-burst absolute left-0 top-0 -ml-1.5 -mt-1.5 h-3 w-3"
              style={{ ['--a' as string]: `${i * (360 / 14)}deg`, ['--d' as string]: `${110 + (i % 3) * 28}px`, clipPath: STAR4, background: i % 2 ? '#ffe9a8' : '#e3e9ff', animationDelay: `${0.45 + (i % 4) * 0.05}s` }} />
          ))}
        </div>
        <p className="tw-pop bg-[linear-gradient(180deg,#fffbe8,#f5c451_55%,#a86c0e)] bg-clip-text font-black tabular-nums text-transparent drop-shadow-[0_0_24px_#f5c45188]" style={{ fontSize: 96, lineHeight: 1 }}>{floor}<span className="text-4xl">F</span></p>
        <p className="tw-rise mt-2 text-xs font-bold text-white/60" style={{ animationDelay: '.6s' }}>
          {result.rank ? (en ? `Rank #${result.rank}` : `랭킹 ${result.rank}위`) : ''}{result.rank ? ' · ' : ''}{en ? `${result.passed} climbers have passed this floor` : `이 층을 넘은 사람 ${result.passed}명`}
        </p>

        {(icon || border > 0) && (
          <div className="tw-rise relative mt-6 flex flex-col items-center" style={{ animationDelay: '.9s' }}>
            <div aria-hidden className="tw-rays absolute -inset-10 rounded-full bg-[conic-gradient(from_0deg,transparent,#ffe9a833,transparent_20%,#c9d4ff33_30%,transparent_45%,#ffe9a833,transparent_70%,#c9d4ff33_80%,transparent)]" />
            <div aria-hidden className="absolute left-1/2 top-[56px] h-[126px] w-[126px] -translate-x-1/2 -translate-y-1/2">
              <div className="tw-orbit absolute inset-0 rounded-full border border-dashed border-[#c9d4ff]/35">
                <span className="absolute -top-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fffdf2,#ffe9a8_60%,#c99a3c)] shadow-[0_0_10px_#ffe9a8]" />
              </div>
            </div>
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
            <div data-testid="tower-next" className="tw-flip mt-7 w-full rounded-[18px] border bg-[#0d1236]/90 p-4 text-left backdrop-blur" style={{ borderColor: `${BAND_COLOR[bandOf(next.floor)]}66` }}>
              <p className="text-[10px] font-black tracking-[0.25em]" style={{ color: BAND_COLOR[bandOf(next.floor)] }}>{en ? 'NEXT FLOOR' : '다음 층'}{next.boss ? ' · BOSS' : ''}</p>
              <p className="mt-0.5 text-lg font-black"><span className="font-mono text-[#ffe9a8]">{next.floor}F</span> {nextName}</p>
              <p className="text-[13px] font-bold text-white/75">{floorLine(next, nextName, en)}</p>
              <p className="mt-1 break-keep text-xs text-white/50">{floorFeel(next, en)}</p>
            </div>
          ) : <div className="mt-7 h-[104px]" />
        ) : (
          <p className="tw-rise mt-7 flex items-center gap-1.5 text-sm font-black text-[#ffe9a8]"><Sparkles size={16} />{en ? 'You stand at the top of the tower.' : '탑의 꼭대기에 섰어요.'}</p>
        )}

        {/* the result's ad in 다음 층's place, the buttons under it (owner, 12/20) */}
        <ResultAd placement="puzzle" tower className="mt-1" />
        {next && <button type="button" onClick={onNext} disabled={!reveal} data-testid="tower-next-go" className="w-full rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-base font-black text-[#2a1903] shadow-[0_8px_30px_-8px_#f5b83d] transition disabled:opacity-0">{en ? `Climb to ${next.floor}F` : `${next.floor}층 도전`}</button>}
        <Link href="/puzzle-tower" className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.08] py-3 text-sm font-bold text-white/80"><TowerControl size={16} />{en ? 'Back to the tower' : '탑으로'}</Link>
        {/* 「SNS에 공유해 주세요!」 below the ad and the buttons (MomentShare) */}
        <MomentCard className="mt-5 w-full" moment={{ kind: 'clear', game: 'puzzle-tower', url: `/${en ? 'en' : 'ko'}/puzzle-tower`, text: ts('momentFloor', { floor }) }} />
      </div>
    </div>
  );
}
