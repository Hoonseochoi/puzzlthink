"use client";

// The switch between shows: four links that stay under the site header while the page scrolls. They are plain #links, so
// each show can be opened and shared by address and the switch works before (or without) JavaScript; the script only
// lights the show being read and scrolls softly.
import { useEffect, useState } from 'react';
import { MiniMark } from './MiniMark';
import type { WorldId } from './worlds';

export type SwitchItem = { anchor: string; label: string; world: WorldId | 'more' };

const ON: Record<SwitchItem['world'], string> = {
  devil: 'bg-[linear-gradient(180deg,#5a0f1a,#2a070d)] text-[#ffd9cc] ring-[1.5px] ring-[#ff4a38]',
  genius: 'bg-[linear-gradient(180deg,#14503a,#0a2a1e)] text-[#f8e6b8] ring-[1.5px] ring-[#d9ac52]',
  society: 'bg-[#ffc22e] text-[#16130f] ring-[1.5px] ring-[#16130f] shadow-[2px_2px_0_#f2592a]',
  more: 'bg-[#f3f0e8] text-[#17201e] ring-[1.5px] ring-white',
};

export default function ShowSwitch({ items, label }: { items: SwitchItem[]; label: string }) {
  const [on, setOn] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    // the show that crosses a line a third of the way down the screen
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) setOn((cur) => (e.isIntersecting ? e.target.id : cur === e.target.id ? null : cur));
    }, { rootMargin: '-33% 0px -66% 0px' });
    items.forEach((it) => { const el = document.getElementById(it.anchor); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);

  const go = (e: React.MouseEvent, anchor: string) => {
    const el = document.getElementById(anchor);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, '', `#${anchor}`);
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return (
    <nav aria-label={label} data-show-switch className="sticky top-16 z-30 border-y border-white/10 bg-[#0c0e0d]/95 backdrop-blur">
      <ul className="mx-auto grid max-w-3xl grid-cols-[1fr_1fr_1.18fr_.86fr] gap-1 px-2 py-1.5 sm:gap-2 sm:px-5">
        {items.map((it) => (
          <li key={it.anchor}>
            <a href={`#${it.anchor}`} onClick={(e) => go(e, it.anchor)} aria-current={on === it.anchor ? 'true' : undefined}
              className={`flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-[10px] px-0.5 text-[11.5px] font-black tracking-[-0.04em] transition sm:gap-2 sm:text-[14px] ${on === it.anchor ? ON[it.world] : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
              <MiniMark world={it.world} size={17} />{it.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
