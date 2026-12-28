'use client';
// 설정: 치는 소리 · 진동 · 박자, 그리고 업데이트 내역 · 오류 제보 · 문의하기. 값은 예전 작업실과 같은 자리(stageStore)에 남아요.
import { useTranslations } from 'next-intl';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import type { Song } from '@/lib/stage/songs';
import MailButtons from '../MailButtons';
import StageTiming from '../StageTiming';
import { canBuzz, getBuzz, getTick, getTouch, setBuzz, setTick } from '../stageStore';
import StudioSheet from './StudioSheet';

/** 메일 본문에는 기기와 브라우저 정보만 넣어요. 이름, 계정, 기록은 넣지 않아요. */
const device = () => `${navigator.userAgent}\n${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio || 1} · ${navigator.language}`;
export default function StudioSettings({ song, onChange, onPractice, onClose }: { song: Song; onChange: () => void; onPractice: () => void; onClose: () => void }) {
  const t = useTranslations('PuzzleStage'), tick = getTick(), buzz = getBuzz(), h3 = 'mt-6 text-[17px] font-black';
  const row = (label: string, on: boolean, flip: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={() => { flip(); onChange(); }} className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 font-black shadow-sm">
      {label}<span aria-hidden className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-[#6a22b8]' : 'bg-black/20'}`}><i className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} /></span>
    </button>
  );
  return (
    <StudioSheet song={song} title={t('rwSettings')} onClose={onClose}>
      <h3 className="text-[17px] font-black">{t('rwSound')}</h3>
      <div className="mt-2 flex flex-col gap-2.5">
        {row(t('tick'), tick, () => setTick(!tick))}
        {canBuzz() && row(t('buzz'), buzz, () => { setBuzz(!buzz); if (!buzz) navigator.vibrate(12); })}
        <StageTiming value={getTouch()} onChange={onChange} onPractice={onPractice} />
      </div>
      <h3 className={h3}>{t('rwAsk')}</h3>
      <p className="mt-1 text-pretty text-[15px] leading-relaxed text-(--sub)">{t('rwAskLead')}</p>
      <div className="mt-2 rounded-2xl bg-white p-4 pt-1 shadow-sm"><MailButtons subject={t('rwAskSubject')} body={`${t('rwAskBody')}\n${device()}`} /><p className="mt-2.5 text-pretty text-sm leading-relaxed text-(--sub)">{t('rwAskHint')}</p></div>
      {/* 정식으로 열 때 업데이트 내역(gameUpdates.ts)과 오류 제보(BugReport 의 GAMES)에 게임을 넣으면 저절로 나와요. 그 전에는 둘 다 비어서 줄이 안 보여요 */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5 empty:hidden"><GameUpdates game="puzzle-stage" wide /><BugReport dark={false} /></div>
    </StudioSheet>
  );
}
