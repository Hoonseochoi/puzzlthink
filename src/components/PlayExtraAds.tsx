"use client";

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import AdSlot from '@/components/AdSlot';
import { DESKTOP } from '@/components/SideStickyAd';
import { useResultAdShown } from '@/components/ResultAd';

/** The phone banners. Their box is held whatever Google answers (.play-ad in globals.css), so nothing under it moves during
 *  a game. In 50px Google squeezes a video ad into a stamp under its own sound button, which looks broken (12/28): 100px
 *  wherever the board can spare the room. */
const BANNER = 'mx-auto h-[50px] w-[320px] max-w-full', BANNER_TALL = 'mx-auto h-[100px] w-[320px] max-w-full';
/** From this window height the banner above a game is the 100px one: the tallest boards still end on the screen. */
const TALL_FROM = 800;
/** The same on a screen of its own, whose board shrinks to the room that is left. */
const TALL_FROM_SCREEN = 700;
/** Label, band and padding around the banner. */
const ROW = 38;

/**
 * The ads beside and above a game while it is played (owner, 12/27). PlayAreaAd and DockGameAd render it, so every game
 * that has a play-area ad has these too; a game page never places it by hand.
 * - `side` (desktop): the window's empty right margin.
 * - `top` (phones): a banner as the page's first row, above the game's header: 320x100 on a tall screen (unless `tall` is
 *   false), else 320x50, and the 50px one only in a game with room to spare (owner, 12/29: the whole game and the banner
 *   fit on the first screen; see playRoom). It scrolls away with the page: AdSense allows sticky or fixed ads on desktop
 *   only, so never pin it on a phone.
 * Both step aside while a result shows its own ad (ResultAd); the top banner's row stays, so the page doesn't jump.
 * `bar` is the colour behind the banner: that of the game's own header, so the row doesn't look cut off from the page.
 * A game played on a screen of its own over the page (퍼즐하프, OX) puts a ScreenTopAd in that screen instead.
 */
export default function PlayExtraAds({ tone = 'dark', side = true, top = true, tall = true, bar }: { tone?: 'light' | 'dark'; side?: boolean; top?: boolean; tall?: boolean; bar?: string }) {
  const result = useResultAdShown();
  return <>
    {side && !result && <PlaySideAd tone={tone} />}
    {top && <PlayTopAd tone={tone} paused={result} tall={tall} bar={bar} />}
  </>;
}

/** The site's name where no ad is showing (Google sent none, or a result has its own): the row is never just empty. */
function Mark({ tone }: { tone: 'light' | 'dark' }) {
  return <p aria-hidden className={`play-ad-mark pointer-events-none absolute inset-0 items-center justify-center text-[12px] font-black tracking-[0.24em] ${tone === 'dark' ? 'text-white/20' : 'text-black/20'}`}>PUZZLTHINK</p>;
}

/**
 * The same banner for a game that covers the window with a screen of its own and does not scroll (퍼즐하프, OX:실력과운):
 * the first row of that screen's column, above its close button and far from what is drawn or tapped. Phones only, and
 * never on a screen so short that the game needs the room. Its height is picked once, when the screen opens.
 */
export function ScreenTopAd({ tone = 'dark', tall = true, min = 600, className = '' }: { tone?: 'light' | 'dark'; tall?: boolean; /** the shortest window that gets it */ min?: number; className?: string }) {
  const [h] = useState(() => (typeof window === 'undefined' || window.innerWidth >= 768 || window.innerHeight < min ? 0 : tall && window.innerHeight >= TALL_FROM_SCREEN ? 100 : 50));
  if (!h) return null;
  return (
    <div data-play-hide="ads" data-screen-ad data-tall={h === 100 || undefined} className={`play-ad relative w-full shrink-0 overflow-hidden md:hidden [&:not(:has([data-ad-box]))]:hidden ${className}`} style={{ height: h + 26 }}>
      <Mark tone={tone} />
      <AdSlot placement="lobby" tone={tone} thin size={h === 100 ? BANNER_TALL : BANNER} keepInFocus className="relative" />
    </div>
  );
}

/** Where a game ends on the page (PlayAreaAd and DockGameAd leave this hidden mark as their first node). `desktop`: the
 *  copy of a pair that phones don't show. `tight`: a panel is fixed over the phone screen. `dock`: the controls sit in a
 *  bar fixed to the bottom, and the element before the mark is the game's shell. */
export function PlayEnd({ kind = 'all' }: { kind?: 'all' | 'mobile' | 'desktop' | 'tight' | 'dock' }) {
  return <i hidden data-play-end={kind} />;
}

const seen = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
/** The bottom (viewport px) of what a dock game shows above its dock: its lowest board, card or button. */
function shellContentBottom(shell: Element, vh: number): number {
  let bottom = shell.getBoundingClientRect().top;
  shell.querySelectorAll<HTMLElement>('button, a, input, canvas, svg, img, [data-focus-board], [class*="border"]').forEach((el) => {
    if (el.closest('[data-focus-dock], [aria-hidden="true"], [data-ad-box], .play-ad')) return;
    const r = seen(el);
    if (!r || r.height > vh * 0.9 || r.bottom <= bottom) return; // not hidden things, nor full-screen layers
    bottom = r.bottom;
  });
  return bottom;
}
/**
 * How many px stay free under the game on a phone's first screen, with the page at its top and no banner above it.
 * Null: it cannot be told, or the game is tight by its layout. The 50px banner goes only where this is at least its row.
 */
function playRoom(rowShown: number): number | null {
  const vh = window.innerHeight, y = window.scrollY;
  const pad = parseFloat(getComputedStyle(document.body).paddingBottom) || 0; // 전체 모드's bar, an open room chat
  let room: number | null = null;
  for (const mark of document.querySelectorAll<HTMLElement>('[data-play-end]')) {
    const kind = mark.dataset.playEnd;
    if (kind === 'desktop') continue;
    if (kind === 'tight') return null;
    let before = mark.previousElementSibling, r = before && seen(before);
    while (before && !r) { before = before.previousElementSibling; r = before && seen(before); }
    let end: number, limit = vh - pad;
    if (kind === 'dock') {
      if (!before) return null;
      end = shellContentBottom(before, vh) + y;
      document.querySelectorAll<HTMLElement>('[data-focus-dock]').forEach((dock) => {
        const d = dock.getBoundingClientRect();
        if (d.height > 0 && d.top >= vh / 2 && getComputedStyle(dock).position === 'fixed') limit = Math.min(limit, d.top);
      });
    } else end = (r ? r.bottom : (mark.parentElement?.getBoundingClientRect().top ?? vh)) + y;
    const free = limit - (end - rowShown);
    room = room === null ? free : Math.min(room, free);
  }
  return room;
}
/** A game's height must change by this much (a lobby turning into a board) before the small banner is decided again:
 *  it never comes or goes over a hint line or a browser bar sliding away. */
const REDECIDE = 100;

function PlayTopAd({ tone, paused, tall, bar }: { tone: 'light' | 'dark'; paused: boolean; tall: boolean; bar?: string }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [big, setBig] = useState(false); // picked once, when the game opens: a browser bar sliding away never resizes it
  const [fits, setFits] = useState(false); // the 50px banner: only while the game has room for it
  useEffect(() => {
    const el = document.createElement('div');
    el.dataset.playTopAd = '';
    document.body.prepend(el);
    const isBig = tall && window.innerHeight >= TALL_FROM;
    const mark = (on: boolean) => { if (on) document.documentElement.dataset.playTop = isBig ? 'tall' : ''; else delete document.documentElement.dataset.playTop; }; // notices at the top of the screen move below it (globals.css)
    /* eslint-disable react-hooks/set-state-in-effect -- the row lives outside the game's own tree */
    setBig(isBig); setHost(el);
    /* eslint-enable react-hooks/set-state-in-effect */
    let timer = 0, tree: MutationObserver | null = null;
    if (isBig) mark(true);
    else if (window.innerWidth < 768) {
      const row = 50 + ROW;
      let shown = false, at: number | null = null;
      const check = () => {
        timer = 0;
        const rowNow = shown ? Math.round(el.getBoundingClientRect().height) : 0; // 0 while Google has sent no ad
        const room = playRoom(rowNow);
        if (room !== null && at !== null && Math.abs(room - at) < REDECIDE) return;
        at = room;
        const ok = room !== null && room >= row;
        if (ok !== shown) { shown = ok; setFits(ok); mark(ok); }
      };
      const schedule = () => { if (!timer) timer = window.setTimeout(check, 700); };
      check(); schedule();
      tree = new MutationObserver(schedule);
      tree.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      window.clearTimeout(timer); tree?.disconnect();
      el.remove();
      if (!document.querySelector('[data-play-top-ad]')) delete document.documentElement.dataset.playTop;
    };
  }, [tall]);
  if (!host || (!big && !fits)) return null;
  // z-[6]: over a game's own full-window background, under its header menus, dialogs and notices.
  return createPortal(
    <div data-play-hide="ads" data-tall={big || undefined} className={`play-ad relative z-[6] overflow-hidden pt-1.5 md:hidden [@media(max-height:500px)]:hidden ${paused ? '' : '[&:not(:has([data-ad-box]))]:hidden'} `}
      style={{ height: (big ? 100 : 50) + ROW, background: bar ?? (tone === 'dark' ? '#0b0b0e' : '#f3f0e8') }}>
      <Mark tone={tone} />
      {!paused && <AdSlot placement="lobby" tone={tone} thin size={big ? BANNER_TALL : BANNER} keepInFocus className="relative" />}
    </div>, host);
}

/** The banner under a game's last control on phones; the play-area unit follows it. */
export function PlayBottomAd({ tone, className = '' }: { tone: 'light' | 'dark'; className?: string }) {
  return (
    <div data-play-hide="ads" data-tall className={`play-ad w-full pt-[72px] md:hidden [&:not(:has([data-ad-box]))]:hidden ${className}`}>
      <AdSlot placement="lobby" tone={tone} thin size={BANNER_TALL} keepInFocus margin="0px" />
    </div>
  );
}

const SIZES = [{ w: 300, h: 600, cls: 'w-[300px] h-[600px]' }, { w: 160, h: 600, cls: 'w-[160px] h-[600px]' }, { w: 300, h: 250, cls: 'w-[300px] h-[250px]' }] as const;
/** Clear px from everything a player taps, and to the window's edge. */
const CLEAR = 150, EDGE = 12;
/** Below the game's header, about 85px from its buttons. */
const TOP = 148, LABEL_H = 18, BOTTOM = 12;

/** The right edge of the game: its furthest visible control or board. Null when it cannot be told. */
function gameRight(): number | null {
  const vw = document.documentElement.clientWidth;
  let right = 0;
  document.querySelectorAll<HTMLElement>('button, a, input, textarea, select, canvas, svg, [data-focus-board], main > *, main [class*="border"]').forEach((el) => {
    if (el.closest('header, footer, [data-play-side-ad], [data-play-top-ad], [data-side-ad], [data-ad-box], .focus-bar')) return;
    const r = el.getBoundingClientRect();
    // Skipped: hidden, wholly under the ad's rows, and full-width layers (backgrounds, a shell).
    if (r.width < 2 || r.height < 2 || r.top > TOP + LABEL_H + 600 + CLEAR || r.width > vw * 0.9) return;
    if (el.matches('svg') && el.closest('[aria-hidden="true"]') && !el.closest('main')) return;
    if (r.right <= right) return;
    // Only the part that shows: a board that pans has cells far outside its frame.
    let edge = Math.min(r.right, vw), from = r.left;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX === 'visible') continue;
      const c = p.getBoundingClientRect();
      edge = Math.min(edge, c.right); from = Math.max(from, c.left);
    }
    if (edge > from) right = Math.max(right, edge);
  });
  return right || null;
}

/** Whether something fixed to the screen lies over this point. */
function covered(x: number, y: number): boolean {
  for (let p = document.elementFromPoint(x, y); p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).position === 'fixed') return true;
  }
  return false;
}

/**
 * Desktop, during play: one unit fixed in the empty right margin, 150px clear of the board and every control, in a mouse
 * window of 1280px or more. The biggest size that fits, else nothing. AdSense's sticky rules: 300px wide or less, desktop
 * only, over nothing, one per page (it stays out while a SideStickyAd is on screen). Measured again whenever the layout
 * changes (전체 모드, a room chat, a panel opening); it hides if the room is gone and is never requested while hidden.
 */
function PlaySideAd({ tone }: { tone: 'light' | 'dark' }) {
  const [size, setSize] = useState<(typeof SIZES)[number] | null>(null); // picked once: a resize never re-requests
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    let picked: (typeof SIZES)[number] | null = null;
    let timer = 0;
    const check = () => {
      timer = 0;
      const other = [...document.querySelectorAll('[data-side-ad]')].some((el) => el.getClientRects().length > 0);
      const right = desktop.matches && !other && !document.documentElement.hasAttribute('data-exam') ? gameRight() : null;
      if (right === null) { setLeft(null); return; }
      const x = right + CLEAR;
      // A room chat docked at the side pads the body.
      const edge = document.documentElement.clientWidth - (parseFloat(getComputedStyle(document.body).paddingRight) || 0) - EDGE;
      const room = (s: { w: number; h: number }) => x + s.w <= edge && TOP + LABEL_H + s.h + BOTTOM <= window.innerHeight;
      if (!picked) {
        const fit = SIZES.find(room);
        // Not while a full-screen layer (a tutorial, rules) covers the spot: closing it changes the page, so this runs again.
        if (!fit || covered(x + fit.w / 2, TOP + fit.h / 2)) { setLeft(null); return; }
        picked = fit; setSize(fit);
      }
      setLeft(picked && room(picked) ? Math.round(x) : null);
    };
    const schedule = () => { if (!timer) timer = window.setTimeout(check, 700); };
    schedule();
    window.addEventListener('resize', schedule);
    desktop.addEventListener('change', schedule);
    const tree = new MutationObserver(schedule);
    tree.observe(document.body, { childList: true, subtree: true });
    const html = new MutationObserver(schedule);
    html.observe(document.documentElement, { attributes: true, attributeFilter: ['data-focus', 'data-room-chat', 'data-exam'] });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', schedule);
      desktop.removeEventListener('change', schedule);
      tree.disconnect(); html.disconnect();
    };
  }, []);

  if (!size) return null;
  return createPortal(
    <aside data-play-side-ad className="fixed z-[5]" style={{ top: TOP, left: left ?? 0, display: left === null ? 'none' : undefined }}>
      <AdSlot placement="stickySide" tone={tone} size={size.cls} keepInFocus />
    </aside>, document.body);
}
