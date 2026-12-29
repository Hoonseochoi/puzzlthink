"use client";

// 퍼즐띵크 큐브: the whole screen for the cube (challenge, practice, tutorial). Laid over the page in a portal, the page
// under it held still: on a phone no swipe may scroll, pull to refresh or go back while a layer is being turned.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, RotateCw } from 'lucide-react';
import { DESIGNS, type DesignId } from '@/lib/cube/designs';

const none = () => () => {};
export const useMounted = () => useSyncExternalStore(none, () => true, () => false);

const SHORT = '(max-height: 480px) and (orientation: landscape)';
const watchShort = (f: () => void) => { const m = window.matchMedia(SHORT); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
/** A phone on its side: the clock and the panel go beside the cube instead of above and below it. */
export const useShort = () => useSyncExternalStore(watchShort, () => window.matchMedia(SHORT).matches, () => false);

/** Holds the page still. iOS Safari scrolls a page whose body is only overflow:hidden, so the body is pinned as well. */
function useHoldPage() {
  useEffect(() => {
    const root = document.documentElement, b = document.body, y = window.scrollY;
    const was = { position: b.style.position, top: b.style.top, width: b.style.width, overflow: b.style.overflow };
    root.classList.add('pc-hold');
    Object.assign(b.style, { position: 'fixed', top: `${-y}px`, width: '100%', overflow: 'hidden' });
    return () => { root.classList.remove('pc-hold'); Object.assign(b.style, was); window.scrollTo(0, y); };
  }, []);
}

export function CubeScreen({ design, label, children }: { design: DesignId; label: string; children: ReactNode }) {
  useHoldPage();
  const mounted = useMounted();
  if (!mounted) return null;
  const d = DESIGNS[design], night = design === 'starlight';
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} data-cube-screen data-night={night || undefined}
      className={`pc-screen fixed inset-x-0 top-0 z-[200] h-[100dvh] overflow-hidden ${night ? 'text-white' : 'text-[#1b2436]'}`}
      style={{ background: `radial-gradient(120% 80% at 50% 38%, ${d.sky[0]} 0%, ${d.sky[1]} 100%)` }}>
      {children}
    </div>, document.body);
}

/** A sheet over the cube: from the bottom on a phone, in the middle on a computer. Taps in it never turn a layer. */
export function Sheet({ label, onClose, children, night = false, wide = false }: { label: string; onClose?: () => void; children: ReactNode; night?: boolean; wide?: boolean }) {
  useEffect(() => {
    if (!onClose) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div data-no-turn className="absolute inset-0 z-30 flex items-end justify-center bg-[#0b1020]/45 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
        className={`pc-rise max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-[26px] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 shadow-2xl sm:rounded-[26px] ${wide ? 'max-w-[560px]' : 'max-w-[420px]'} ${night ? 'bg-[#1a1640] text-white' : 'bg-white text-[#1b2436]'}`}>
        {children}
      </section>
    </div>
  );
}

/** PUZZLTHINK's mark and name: the only thing on a challenge's screen besides the clock and the cube. */
export function Brand({ className = '' }: { className?: string }) {
  return (
    <p className={`pointer-events-none flex items-center justify-center gap-1.5 text-[13px] font-black tracking-[-0.02em] opacity-70 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the site's mark, already cached by every page */}
      <img src="/icons/icon-192.png" alt="" width={20} height={20} className="h-5 w-5 rounded-[6px]" />PUZZLTHINK
    </p>
  );
}

/** Round button on the cube's screen. */
export function Dot({ label, onClick, on, children, className = '' }: { label: string; onClick: () => void; on?: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick}
      className={`pc-dot pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full transition active:scale-95 ${className}`}>{children}</button>
  );
}

/** The height in px of a panel at the bottom, for the cube to stay clear of. It only grows, so the cube never bobs with the text. */
export function useFoot(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const ro = new ResizeObserver(() => { const now = Math.round(el.getBoundingClientRect().height); setH((was) => Math.max(was, now)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [on]);
  return [ref, on ? h : 0] as const;
}

/** Two buttons that turn the face in front, for touch screens: a finger alone cannot (it takes two, twisting in the centre,
 *  which a 1-star review of 12/28 never found). In the bottom corners, away from where swipes start; a mouse has the F key. */
/** Shown where there is no mouse. */
export const TOUCH_ONLY = '[@media(hover:hover)_and_(pointer:fine)]:hidden';
export function FrontTurn({ onTurn, ccw, cw, lift = 0 }: { onTurn: (q: 1 | -1) => void; ccw: string; cw: string; /** px a panel covers at the bottom */ lift?: number }) {
  return (
    <div className={`pointer-events-none absolute inset-x-0 flex justify-between px-3 ${TOUCH_ONLY}`} style={{ bottom: `calc(max(14px, env(safe-area-inset-bottom)) + ${lift}px)` }} data-cube-front>
      <Dot label={ccw} onClick={() => onTurn(-1)}><RotateCcw size={19} /></Dot>
      <Dot label={cw} onClick={() => onTurn(1)}><RotateCw size={19} /></Dot>
    </div>
  );
}
