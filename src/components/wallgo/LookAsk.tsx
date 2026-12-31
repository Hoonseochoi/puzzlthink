"use client";

import './wallgo.css';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useBackClose } from '@/hooks/useBackClose';
import { countPromo } from '@/lib/promoEvents';
import type { Variant } from '@/lib/wallgo';
import { type WallLook, chooseWallLook, lookAsked } from './look';
import { SceneArt, type SceneSpec } from './WallScene';

/** One and the same position, so only the look differs. */
const spec = (variant: Variant): SceneSpec => {
  const kind = (k: 'square' | 'circle') => (variant === 2 ? k : undefined);
  return {
    cols: 4, rows: 4,
    land: [[0, [[0, 0], [1, 0], [0, 1], [1, 1]]], [1, [[2, 2], [3, 2], [2, 3], [3, 3]]]],
    pieces: [[0, 1, 1, kind('square')], [1, 2, 2, kind('circle')], [0, 3, 0, kind('circle')], [1, 0, 3, kind('square')]],
    walls: [{ d: 'v', at: [2, 0] }, { d: 'v', at: [2, 1] }, { d: 'h', at: [0, 2] }, { d: 'h', at: [1, 2] }, { d: 'v', at: [2, 2], by: 1 }, { d: 'v', at: [2, 3] }, { d: 'h', at: [2, 2] }, { d: 'h', at: [3, 2] }],
  };
};

/**
 * Before the first game of a player who has been here before: the raised board and the flat one from before 12/30, side by
 * side, once (owner, 12/31; a player asked for the old one two hours after the change). A tap on a picture is the answer;
 * closing it keeps the look as it is. It is changed at any time with the palette button.
 */
export default function LookAsk({ variant, onClose }: { variant: Variant; onClose: () => void }) {
  const t = useTranslations('WallGo');
  useEffect(() => { lookAsked(); countPromo('row_shown', 'wallgo-look-ask'); }, []);
  useBackClose(true, onClose);
  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col items-center overflow-y-auto overscroll-contain bg-[#0c1215]/75 p-3.5 [&>div]:my-auto [&>div]:shrink-0" role="dialog" aria-modal="true" aria-labelledby="look-ask-title" data-testid="look-ask">
      <div className="relative w-full max-w-[420px] rounded-[24px] bg-[#f3f0e8] px-4 pb-5 pt-6 text-center text-[#17201e]">
        <button type="button" onClick={onClose} aria-label={t('lookAskClose')} className="absolute right-2 top-2 grid h-11 w-11 place-items-center text-black/50 hover:text-black"><X size={20} /></button>
        <h2 id="look-ask-title" className="break-keep px-8 text-[21px] font-black leading-[1.3] tracking-[-0.04em]">{t('lookAskTitle')}</h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {(['new', 'old'] as WallLook[]).map((id) => (
            <button key={id} type="button" data-testid={`look-ask-${id}`} onClick={() => { chooseWallLook(id, 'ask'); onClose(); }}
              className="rounded-[18px] bg-white p-2 pb-3 ring-1 ring-black/10 transition hover:ring-2 hover:ring-[#17201e] active:scale-[.98]">
              <span className="block rounded-[13px] p-2" style={{ background: id === 'old' ? '#0b0b0e' : variant === 1 ? '#c9dce0' : '#e9b6a6' }}>
                <svg aria-hidden viewBox="-10 -10 180 188" className="h-auto w-full"><SceneArt variant={variant} spec={spec(variant)} look={id} /></svg>
              </span>
              <b className="mt-2.5 block text-[16px] font-black leading-5 tracking-[-0.03em]">{t(id === 'old' ? 'lookOld' : 'lookNew')}</b>
              <span className="mt-0.5 block break-keep text-[13px] font-medium leading-[18px] text-black/65">{t(id === 'old' ? 'lookOldDesc' : 'lookNewDesc')}</span>
            </button>
          ))}
        </div>
        <p className="mt-3.5 break-keep text-[13px] font-medium leading-[19px] text-black/65">{t('lookAskNote')}</p>
      </div>
    </div>, document.body);
}
