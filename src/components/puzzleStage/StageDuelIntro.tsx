'use client';
// 친구랑 1:1 대결의 첫 화면: 무엇인지, 방 만들기와 들어가기, 어떻게 이기는지, 이번 주 랭킹.
import { useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { prepareStageDuelRoom } from '@/hooks/useStageDuelRoom';
import { isRoomCode } from '@/lib/room';
import { DUEL_IMAGE, duelPath, duelRoomPath } from '@/lib/stage/duelShare';
import StageDuelBar from './StageDuelBar';
import { StageDuelTop } from './StageDuelRank';
import StageShareSheet from './StageShareSheet';
import { unlock } from './stageAudio';

const STEPS = ['duelStep1', 'duelStep2', 'duelStep3', 'duelStep4'] as const;
export default function StageDuelIntro({ onBack, onRank }: { onBack: () => void; onRank: () => void }) {
  const t = useTranslations('PuzzleStage'), en = useLocale() === 'en', router = useRouter(), [busy, setBusy] = useState(false), [code, setCode] = useState(''), [wrong, setWrong] = useState(false), [failed, setFailed] = useState(false);
  const make = async () => { if (busy) return; setBusy(true); setFailed(false); void unlock(); try { router.push(duelRoomPath(await prepareStageDuelRoom())); } catch { setBusy(false); setFailed(true); } };
  const enter = (e: FormEvent) => { e.preventDefault(); const v = code.trim().toLowerCase(); if (!isRoomCode(v)) { setWrong(true); return; } void unlock(); router.push(duelRoomPath(v)); };
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-5" data-stage-duel-intro>
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} aria-label={t('toStage')} className="-ml-2 flex h-12 w-12 items-center justify-center rounded-full"><ChevronLeft size={26} aria-hidden /></button>
        <StageShareSheet get={() => ({ url: duelPath(en), text: t('duelShareText'), image: DUEL_IMAGE })} />
      </div>
      <section className="mt-2 overflow-hidden rounded-3xl bg-[#130c26] p-5 text-white shadow-[0_14px_34px_rgba(30,10,60,.3)]">
        <StageDuelBar share={0.5} moving />
        <div aria-hidden className="mt-3 flex items-end justify-between px-3 text-[40px] font-black italic leading-none"><span className="text-[#7df5de]">128</span><span className="text-[#ff9db0] opacity-45">97</span></div>
        <h1 className="mt-4 text-[26px] font-black leading-tight">{t('duelTitle')}</h1>
        <p className="mt-1.5 text-pretty text-[15px] leading-relaxed text-white/80">{t('duelLead')}</p>
      </section>
      <button type="button" onClick={() => void make()} disabled={busy} data-stage-duel-make className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-(--main) text-lg font-black text-white shadow-[0_8px_20px_rgba(60,20,40,.22)] active:scale-[.98] disabled:opacity-70">{busy && <Loader2 size={20} className="animate-spin" aria-hidden />}{t('duelMake')}</button>
      {failed && <p role="status" className="mt-2 text-center text-sm font-bold text-(--sub)">{t('duelNoLine')}</p>}
      <form onSubmit={enter} className="mt-3 flex gap-2">
        <input value={code} onChange={(e) => { setCode(e.target.value.replace(/[^0-9a-z]/gi, '').slice(0, 6)); setWrong(false); }} inputMode="numeric" autoComplete="off" aria-label={t('duelCode')} placeholder={t('duelCode')} className="h-14 min-w-0 flex-1 rounded-2xl border-2 border-transparent bg-white px-4 text-center text-lg font-black tabular-nums shadow-sm outline-none placeholder:text-[15px] placeholder:font-bold placeholder:text-(--sub) focus:border-(--main)" />
        <button type="submit" className="h-14 shrink-0 rounded-2xl bg-white px-6 font-black text-(--cool) shadow-sm active:scale-[.98]">{t('duelEnter')}</button>
      </form>
      {wrong && <p role="alert" className="mt-2 text-center text-sm font-bold text-[#b3123c]">{t('duelCodeWrong')}</p>}
      <section className="mt-6 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-black">{t('duelHow')}</h2>
        <ol className="mt-3 space-y-3">{STEPS.map((k, i) => <li key={k} className="flex gap-3 text-[15px] leading-relaxed"><b aria-hidden className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${i % 2 ? 'border border-black/15 bg-white' : 'bg-[#17131f] text-white'}`}>{i + 1}</b><span className="text-pretty">{t(k)}</span></li>)}</ol>
      </section>
      <StageDuelTop onMore={onRank} />
      <button type="button" onClick={onRank} className="mx-auto mt-2 flex h-11 items-center gap-0.5 px-3 text-sm font-black text-(--cool)">{t('duelRankMore')}<ChevronRight size={17} aria-hidden /></button>
    </div>);
}
