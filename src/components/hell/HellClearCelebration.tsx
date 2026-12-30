"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import './hell.css';
import { useLocale, useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { certImagePath } from '@/lib/hardClear';
import { HELL_CLEAR_EVENT, type HellClearDetail, hellLabel } from '@/lib/hell';
import AuthButton from '../AuthButton';
import CertShare from '../CertShare';
import { BlackPiece } from './BlackPiece';
import { Burst, Embers } from './Eclipse';
import { FLAME_BY_STAT } from './flame';
import { HellClearStone } from './HellIcons';
import ResultAd from '@/components/ResultAd';

/** "N번째 매우 어려움 클리어!" popup: the clear stone bursts in over its game's fire, then the certificate, share and save. Signed out: sign in to get the number. */
export default function HellClearCelebration() {
  const t = useTranslations('Hell');
  const locale = useLocale();
  const [shown, setShown] = useState<HellClearDetail | null>(null);
  const [imgReady, setImgReady] = useState(false);

  useEffect(() => {
    const timers: number[] = [];
    const onClear = (e: Event) => {
      const detail = (e as CustomEvent<HellClearDetail>).detail;
      timers.push(window.setTimeout(() => { setImgReady(false); setShown(detail); }, detail.delayMs));
    };
    window.addEventListener(HELL_CLEAR_EVENT, onClear);
    return () => { window.removeEventListener(HELL_CLEAR_EVENT, onClear); timers.forEach((id) => window.clearTimeout(id)); };
  }, []);

  if (!shown) return null;
  const close = () => setShown(null);
  const label = hellLabel(shown.game, locale);
  const numbered = shown.id && shown.no;

  return (
    <div className="fixed inset-0 z-[111] flex flex-col items-center overflow-y-auto overscroll-contain bg-[#07050f]/90 p-4 [&>div]:my-auto [&>div]:shrink-0" role="dialog" aria-modal="true" aria-labelledby="hell-clear-title">
      <div style={{ '--f': FLAME_BY_STAT[shown.game] } as CSSProperties} className="hall-pop hx hx-card relative my-auto w-full max-w-md !rounded-[28px] p-6 text-center text-white sm:p-7">
        <button type="button" onClick={close} aria-label={t('close')} className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white/75 hover:text-white"><X size={18} /></button>
        <Burst /><Embers n={6} />
        <div className="relative mx-auto mt-1 h-[126px] w-[126px]"><span className="hx-ring" /><span className="hx-ring two" /><div className="hx-burst-in relative"><HellClearStone id="hell-clear" name={t('certEyebrow')} size={126} /></div></div>
        <p className="relative mt-4 text-xs font-black tracking-[0.2em] text-[#ffdf94]">{t('certEyebrow')}</p>
        <h2 id="hell-clear-title" className="relative mt-1 break-keep text-[31px] font-black leading-tight tracking-[-0.04em]">
          <span className="hx-title">{numbered ? t('popupTitle', { n: shown.no! }) : t('popupTitleSignedOut')}</span>
        </h2>
        <p className="relative mt-2 break-keep text-[15px] leading-6 text-white/85">{numbered ? t('popupDesc', { label, n: shown.no! }) : t('popupDescSignedOut', { label })}</p>

        {numbered ? (
          <>
            <div className="relative mt-5 aspect-[1200/630] w-full overflow-hidden rounded-[14px] bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG */}
              <img src={certImagePath(shown.id!, locale)} alt={t('imageAlt', { label, n: shown.no! })} onLoad={() => setImgReady(true)} className={`h-full w-full transition-opacity duration-500 ${imgReady ? 'opacity-100' : 'opacity-0'}`} />
              {!imgReady && <span className="absolute inset-0 flex items-center justify-center text-xs text-white/40">{t('imageLoading')}</span>}
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#ffdf94]"><BlackPiece size={13} />{t('popupNudge')}</p>
            <div className="mt-3"><CertShare id={shown.id!} text={t('shareText', { n: shown.no!, label })} /></div>
            <Link href={`/cert/${shown.id}`} onClick={close} className="relative mt-3 inline-block text-[13px] font-bold text-white/75 underline-offset-4 hover:text-white hover:underline">{t('openPage')}</Link>
          </>
        ) : (
          <div className="mt-5 relative rounded-[18px] bg-black/35 p-4">
            <p className="hx-title text-4xl font-black">#???</p>
            <p className="mt-2 break-keep text-[13px] leading-6 text-white/80">{t('signInPrompt')}</p>
            <div className="mt-3 flex justify-center"><AuthButton full source="hell_clear" /></div>
          </div>
        )}
        {/* the popup's ad in its first button's place, the buttons under it (owner, 12/20) */}
        <ResultAd className="mt-1" />
        <button type="button" onClick={close} className="relative mt-4 w-full rounded-[14px] bg-white/10 py-3 text-sm font-bold text-white/85 hover:bg-white/15">{t('close')}</button>
      </div>
    </div>
  );
}
