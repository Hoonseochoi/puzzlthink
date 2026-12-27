"use client";

// 퍼즐하프: the whole window for a cut (challenge, practice, first cut), in a portal with the page under it held still: on
// a phone no swipe may scroll, pull to refresh or go back while a line is being drawn. Also the sheet and small buttons.
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { dropLayer, pushLayer } from '@/lib/backStack';

const none = () => () => {};
const useMounted = () => useSyncExternalStore(none, () => true, () => false);

/** Holds the page still. iOS Safari scrolls a page whose body is only overflow:hidden, so the body is pinned as well. */
function useHoldPage() {
  useEffect(() => {
    const root = document.documentElement, b = document.body, y = window.scrollY, was = { position: b.style.position, top: b.style.top, width: b.style.width, overflow: b.style.overflow };
    root.classList.add('hf-hold'); Object.assign(b.style, { position: 'fixed', top: `${-y}px`, width: '100%', overflow: 'hidden' });
    return () => { root.classList.remove('hf-hold'); Object.assign(b.style, was); window.scrollTo(0, y); };
  }, []);
}

export default function HalfScreen({ label, children, scroll = false, tone = 'plain' }: { label: string; children: ReactNode; /** the summary scrolls, a cut never does */ scroll?: boolean; tone?: 'plain' | 'hell' }) {
  useHoldPage();
  if (!useMounted()) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} data-half-screen className={`${tone === 'hell' ? 'hf-hell' : 'hf-bg'} hf-screen fixed inset-x-0 top-0 z-[200] h-[100dvh] text-white ${scroll ? 'overflow-y-auto overflow-x-hidden overscroll-contain' : 'overflow-hidden'}`}>{children}</div>, document.body);
}

// One history entry serves every screen of the game: taking one away and adding another in the same moment would leave the
// history and the list of layers out of step (history.back() is not immediate), and the next back would leave the page.
let onBack: (() => void) | null = null;
/** What back does on this screen. */
export function useBack(back: () => void) {
  useEffect(() => { onBack = back; return () => { if (onBack === back) onBack = null; }; }, [back]);
}
/** Back (button, gesture) while `on` asks the open screen instead of leaving the page, as often as it is pressed. */
export function useBackLayer(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let id: number | null = null, live = true;
    const arm = () => { id = pushLayer(() => { id = null; onBack?.(); window.setTimeout(() => { if (live) arm(); }, 0); }); };
    arm();
    return () => { live = false; if (id !== null) dropLayer(id); };
  }, [on]);
}

export function HalfSheet({ label, onClose, children }: { label: string; onClose?: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!onClose) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[230] flex items-end justify-center bg-[#0b0711]/70 backdrop-blur-[3px] sm:items-center sm:p-4" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()} className="hf-rise max-h-[90dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] border border-white/10 bg-[#211630] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 text-white shadow-2xl sm:rounded-[28px]">{children}</section>
    </div>
  );
}

export function Dot({ label, onClick, on, children, className = '' }: { label: string; onClick: () => void; on?: boolean; children: ReactNode; className?: string }) {
  return <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition active:scale-95 ${className}`}>{children}</button>;
}
