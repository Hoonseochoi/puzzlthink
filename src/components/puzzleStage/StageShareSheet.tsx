'use client';
// 화면마다 오른쪽 위에 있는 공유 단추와, 누르면 아래에서 올라오는 공유 창. 무엇을 공유하는지는 화면이 정해요.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Share2, X } from 'lucide-react';
import { useBackClose } from '@/hooks/useBackClose';
import StageShare from './StageShare';

export type Shared = { /** 사이트 안 주소 */ url: string; text: string; image: string };
export default function StageShareSheet({ get, label, className, children }: { /** 창을 여는 순간에 불러요 */ get: () => Shared; label?: string; className?: string; children?: ReactNode }) {
  const t = useTranslations('PuzzleStage'), [what, setWhat] = useState<Shared | null>(null), close = useRef<HTMLButtonElement>(null), open = !!what;
  useBackClose(open, () => setWhat(null));
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setWhat(null); };
    close.current?.focus(); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); before?.focus?.(); };
  }, [open]);
  return (
    <>
      <button type="button" data-stage-share-open aria-haspopup="dialog" aria-label={children ? undefined : label ?? t('share')} onClick={() => setWhat(get())} className={className ?? 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-(--ink) shadow-sm active:scale-95'}>{children ?? <Share2 size={21} aria-hidden />}</button>
      {what && createPortal(
        <div className="fixed inset-0 z-[10001] flex items-end justify-center bg-black/55 sm:items-center sm:p-5" onClick={() => setWhat(null)}>
          <section role="dialog" aria-modal="true" aria-label={label ?? t('share')} onClick={(e) => e.stopPropagation()} className="w-full max-w-md break-keep rounded-t-[26px] bg-[#f4f0fa] p-5 pb-[max(env(safe-area-inset-bottom),20px)] text-[#1b1030] shadow-2xl [--cool:#5a1a9c] [--ink:#1b1030] [--sub:#5f5470] sm:rounded-[26px]">
            <div className="flex items-center justify-between"><h2 className="text-lg font-black">{label ?? t('share')}</h2><button ref={close} type="button" aria-label={t('close')} onClick={() => setWhat(null)} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full"><X size={20} aria-hidden /></button></div>
            {/* eslint-disable-next-line @next/next/no-img-element -- 미리 구워 둔 미리보기 그림 */}
            <img src={what.image} alt="" width={1200} height={630} className="mt-2 aspect-[1200/630] w-full rounded-2xl object-cover" />
            <p className="mt-3 text-pretty text-[15px] font-bold leading-snug">{what.text}</p>
            <StageShare className="mt-4" url={what.url} text={what.text} image={what.image} />
          </section>
        </div>, document.body)}
    </>
  );
}

/** 탭 화면의 맨 윗줄: 이름, 공유, 그 밖의 단추. */
export function StageHead({ title, share, children }: { title: string; share: () => Shared; children?: ReactNode }) {
  return <div className="flex items-center justify-between gap-2"><h1 className="min-w-0 flex-1 truncate text-[26px] font-black">{title}</h1><StageShareSheet get={share} />{children}</div>;
}
