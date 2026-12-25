"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * A header button with a small dialog under it (board theme pickers). The dialog is portalled to <body> because the
 * header is its own stacking context; it closes on a tap outside, Escape, resize or scroll.
 */
export default function HeaderPopover({ label, title, icon, buttonClass, showLabel = false, className = '', style, testId, children }: {
  label: string; title: string; icon: ReactNode; buttonClass: string; showLabel?: boolean; className?: string; style?: CSSProperties; testId?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (open) { setOpen(null); return; }
    const r = box.current!.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 24), top = r.bottom + 8;
    setOpen({ top, width, left: Math.max(12, Math.min(window.innerWidth - width - 12, r.right - width)), maxHeight: Math.max(200, window.innerHeight - top - 12) });
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(null);
    const onDown = (e: PointerEvent) => { const el = e.target as Node; if (!box.current?.contains(el) && !pop.current?.contains(el)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, { passive: true });
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', close); window.removeEventListener('scroll', close); };
  }, [open]);
  return (
    <div ref={box} className={`relative ${className}`}>
      <button type="button" onClick={toggle} aria-expanded={!!open} aria-haspopup="dialog" aria-label={label} title={label} data-testid={testId} className={buttonClass}>
        {icon}<span className={showLabel ? undefined : 'hidden sm:inline'}>{label}</span>
      </button>
      {open && createPortal(
        <div ref={pop} role="dialog" aria-label={title} style={{ ...style, ...open }}
          className="fixed z-[90] overflow-y-auto overscroll-contain rounded-[14px] border border-white/15 bg-[#14161b]/95 p-3 text-left text-[#e6e9f0] shadow-2xl backdrop-blur">
          <p className="px-1 text-[10px] font-black uppercase tracking-[0.18em] text-white/45">{title}</p>
          {children}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** One choice in a theme list: a swatch, a name and a line about it. */
export function PopoverOption({ on, onClick, swatch, name, desc, check, ...data }: { on: boolean; onClick: () => void; swatch: ReactNode; name: string; desc: string; check: ReactNode } & Record<`data-${string}`, string>) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} {...data}
      className={`flex w-full items-center gap-3 rounded-[10px] border p-2 text-left transition ${on ? 'border-(--accent) bg-(--accent)/15' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'}`}>
      {swatch}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black text-white">{name}</span>
        <span className="block break-keep text-[11px] leading-4 text-white/50">{desc}</span>
      </span>
      {on && check}
    </button>
  );
}
