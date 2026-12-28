'use client';
// 작업실 위에 뜨는 창 (자세히 보기, 설정). 뒤로 가기, Esc, 바깥 누르기는 이 창만 닫아요. 휴대폰은 아래에서, PC는 가운데에 떠요.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import type { Song } from '@/lib/stage/songs';
import { useBackClose } from '@/hooks/useBackClose';
import { paintOf } from '../stagePaint';

export default function StudioSheet({ song, title, onClose, children }: { song: Song; title: string; onClose: () => void; children: React.ReactNode }) {
  const t = useTranslations('PuzzleStage'), x = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useBackClose(true, onClose);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, { overflow } = document.body.style;
    x.current?.focus({ preventScroll: true }); document.body.style.overflow = 'hidden';
    // 이 창 위에 다른 창(업데이트, 오류 제보)이 떠 있으면 Esc 는 그 창의 것이에요
    const onKey = (e: KeyboardEvent) => {
      const over = [...document.querySelectorAll('[role="dialog"]')].at(-1) !== box.current; if (over) return;
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')], end = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; before?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center break-keep bg-black/60 text-(--ink) sm:items-center sm:p-4 [@media(min-width:1180px)_and_(pointer:fine)]:right-[324px]" style={paintOf(song)} onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[26px] bg-(--paper) shadow-2xl sm:rounded-[26px]">
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 pl-5 pr-2"><h2 className="min-w-0 truncate text-lg font-black">{title}</h2><button ref={x} type="button" onClick={onClose} aria-label={t('rwClose')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><X size={22} /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(env(safe-area-inset-bottom),20px)]">{children}</div>
      </div>
    </div>, document.body);
}
