"use client";

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocale } from 'next-intl';
import { usePathname } from '@/i18n/routing';
import { ADSENSE_CLIENT, AD_KIND, AD_SLOTS, type AdPlacement } from '@/lib/adsense';
import { isPlayApp, PLAY_APP_HIDE } from '@/lib/playApp';
import { useAdTrial } from '@/lib/adTrial';
import { adHidden, perkTier, usePerkTier } from '@/lib/perks';
import Island from './Island';

declare global {
  interface Window { adsbygoogle?: unknown[] }
}

/** The width under which a page is a phone's (Tailwind's md). A turn of the phone may cross it: the unit is then asked again. */
const PHONE = '(max-width: 47.99rem)';
const isPhone = () => window.matchMedia(PHONE).matches;
const onPhone = (tell: () => void) => { const q = window.matchMedia(PHONE); q.addEventListener('change', tell); return () => q.removeEventListener('change', tell); };

const LABEL = { ko: '광고', en: 'Advertisement' } as const;

/**
 * How far outside the viewport (above or below) a unit is requested. 300px is under half a phone screen and about a
 * third of a laptop's: at a reading scroll that is still several hundred ms before the unit enters, about what an
 * ad call takes to fill, so a reader who keeps going finds it filled; one who stops short never triggers a request
 * that would only count as an unseen impression. Fixed pixels rather than a share of the screen, so tall desktop
 * windows don't reach further ahead. Units already on screen when they mount (result screens and popups, which
 * stay visible in 전체 모드) intersect at once and are requested immediately, as before; every unit keeps its reserved
 * height, so a fill that lands as it scrolls in moves nothing.
 */
const LAZY_MARGIN = '300px 0px';

/**
 * One responsive AdSense display unit.
 * - `tone` matches the surrounding surface (dark game panels vs. the light site pages).
 * - `compact` caps the height for small spaces such as result panels.
 * - other units reserve 280px on phones so a late fill doesn't shift the page.
 * - in-article and multiplex placements (AD_KIND) get Google's fluid / autorelaxed code with a reserved min height.
 * Renders nothing when the publisher or slot ID is missing (except a placeholder in development),
 * and collapses itself if Google returns no ad. Requested from Google only when it comes within 300px
 * (LAZY_MARGIN) of the viewport (lazy). Every unit's box (the <ins>, or the development placeholder) carries data-ad-box, so floating
 * buttons can step aside while an ad scrolls under them (src/lib/useOverAd.ts).
 */
function AdSlotUnit({ placement, tone = 'light', compact = false, card: asked = false, fixedCard = false, size, keepInFocus = false, thin = false, margin = LAZY_MARGIN, className = '' }: {
  placement: AdPlacement; tone?: 'light' | 'dark'; compact?: boolean; className?: string;
  /** A thin banner (full width, 60px tall: Google fits a 320x50 or 468x60 banner) with no empty band above
   *  it. For a result screen's first view, placed under a non-interactive block (records) rather than right under
   *  the buttons, so it still sits apart from them. With `size`, that size instead of 60px (e.g. h-[100px] for a
   *  320x100 large mobile banner). */
  thin?: boolean;
  /** Stay visible in 전체 모드 (no data-focus-hide). Only the ads of a game being played use it (PlayAreaAd,
   *  DockGameAd, PlayExtraAds); every other ad is hidden there. */
  keepInFocus?: boolean;
  /** A fixed ad size as width/height classes (e.g. 'w-[300px] h-[600px]'): Google serves exactly that size. Used for
   *  sticky units, which AdSense allows only at 300px wide or less. */
  size?: string;
  /** How far outside the viewport the unit is requested (an IntersectionObserver rootMargin), LAZY_MARGIN by default. */
  margin?: string;
  /** Inside a white rounded card like the home game cards, with a small 광고 chip (home page). The ad is sized to
   *  the card (its height class, e.g. 'h-[250px]'), never wider than it. */
  card?: boolean | string;
  /** Never part of the `fluid` trial (src/lib/adTrial.ts): a card that has to keep its height. */
  fixedCard?: boolean;
}) {
  const slot = AD_SLOTS[placement];
  const kind = AD_KIND[placement];
  const locale = useLocale();
  const pathname = usePathname();
  const ref = useRef<HTMLModElement>(null);
  // The trial: on phones, on its days, these two card units are the plain unit Google sizes (as `inline` is).
  const phone = useSyncExternalStore(onPhone, isPhone, () => false), trial = useAdTrial();
  const gone = adHidden(usePerkTier(), placement); // 명예의 전당 특전: this member sees no such ad
  const card = trial && phone && !fixedCard && (placement === 'intro' || placement === 'list') ? false : asked;

  useEffect(() => {
    const ins = ref.current;
    // Each <ins> may be filled only once; StrictMode re-runs effects, so skip already-claimed units.
    if (!ins || ins.dataset.adsbygoogleStatus || (PLAY_APP_HIDE.ads && isPlayApp()) || adHidden(perkTier(), placement)) return; // skipped in the Play app while PLAY_APP_HIDE.ads is on
    const fill = () => {
      if (ins.dataset.adsbygoogleStatus) return;
      // `element` pins the request to this unit; a bare push({}) fills the first unclaimed <ins> on the page,
      // which with lazy loading could be a hidden or skipped one.
      try { (window.adsbygoogle = window.adsbygoogle || []).push({ element: ins }); } catch { /* blocked by an ad blocker */ }
    };
    if (typeof IntersectionObserver === 'undefined') { fill(); return; }
    // Ask Google for the ad only when the unit is about to scroll in (LAZY_MARGIN). Every requested unit counts as an
    // impression, seen or not, and the share that is seen (Active View) sets what advertisers bid. A full screen of
    // margin (12/16–12/20) still requested the play-area unit under a phone-height board and the next home/article
    // unit on load, and most of those were never scrolled to. A hidden unit (display:none, e.g. 전체 모드) never
    // intersects, so it is never requested.
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      fill();
    }, { rootMargin: margin });
    io.observe(ins);
    return () => io.disconnect();
  }, [slot, placement, pathname, margin, card, gone]);

  const label = LABEL[locale as keyof typeof LABEL] ?? LABEL.en;
  // Result-screen units (result, puzzle) stay visible in 전체 모드: a game turns 전체 모드 on when it starts and it is
  // still on when the result shows, so hidden there they were never requested (12/16–17: ~250 impressions against
  // ~12,800 finished games a day). They also open with an empty band under the result buttons (다시하기, 공유…):
  // with the panel's own margin that keeps the ad about 150px from them, the distance Google asks for around game
  // controls, so a tap meant for a button doesn't land on the ad. The band collapses with the unit (.ad-slot).
  const resultAd = placement === 'result' || placement === 'puzzle';
  const focusHide = keepInFocus || resultAd ? undefined : true;
  const gap = resultAd && !thin ? <div aria-hidden className="h-[120px]" /> : null;
  const fixed = thin ? (size ?? 'w-full h-[60px] rounded-xl') : size;
  const labelClass = `mb-1 text-center text-[9px] font-bold uppercase tracking-[0.2em] ${tone === 'dark' ? 'text-white/25' : 'text-black/30'}`;
  // Reserve the space a phone fill usually takes (Google sends ~300x250-336x280 there), so a unit that fills while
  // the reader is next to it doesn't push the text down (layout shift; Core Web Vitals). Wider screens mostly get a
  // short banner, so they keep the small reservation.
  const height = compact ? 'min-h-[100px] max-h-[120px]' : 'min-h-[280px] sm:min-h-[100px]';

  if (gone) return null;
  if (!ADSENSE_CLIENT || !slot) {
    if (process.env.NODE_ENV !== 'development') return null;
    return (
      <div className={className} data-play-hide="ads" data-focus-hide={focusHide}>
        {gap}
      <p className={labelClass}>{label}</p>
        <div data-ad-box className={`flex ${fixed ?? (card ? (typeof card === 'string' ? card : 'h-[250px]') : height)} items-center justify-center rounded-[12px] border border-dashed text-[10px] font-bold ${tone === 'dark' ? 'border-white/20 text-white/30' : 'border-black/20 text-black/30'}`}>
          AD · {placement}
        </div>
      </div>
    );
  }

  // Native units size themselves (Google sets the height), so they get no fixed height, only a reservation close
  // to a typical fill: an in-article ad is about 250-400px tall, a multiplex grid 300px and up (it sits at the very
  // end of an article, so a taller fill only moves the footer).
  if (kind) return (
    <div className={`ad-slot ${className}`} data-play-hide="ads" data-focus-hide={focusHide}>
      {gap}
      <p className={labelClass}>{label}</p>
      <ins
        key={`${slot}-${pathname}`}
        ref={ref}
        data-ad-box
        className={`adsbygoogle block w-full ${kind === 'in-article' ? 'min-h-[280px] text-center' : 'min-h-[300px]'}`}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={kind === 'in-article' ? 'fluid' : 'autorelaxed'}
        {...(kind === 'in-article' ? { 'data-ad-layout': 'in-article' } : {})}
      />
    </div>
  );

  if (fixed) return (
    <div className={`ad-slot ${className}`} data-play-hide="ads" data-focus-hide={focusHide}>
      {gap}
      <p className={labelClass}>{label}</p>
      <ins
        key={`${slot}-${pathname}`}
        ref={ref}
        data-ad-box
        className={`adsbygoogle block overflow-hidden ${fixed}`}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
      />
    </div>
  );

  if (card) return (
    <div className={`ad-slot rounded-[20px] p-2.5 ${tone === 'dark' ? 'bg-white/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)]' : 'bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)]'} ${className}`} data-play-hide="ads" data-focus-hide={focusHide}>
      <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-[9px] font-black tracking-[0.05em] ${tone === 'dark' ? 'bg-white/[0.08] text-white/45' : 'bg-[#17201e]/[0.06] text-black/45'}`}>{label} · AD</span>
      <ins
        key={`${slot}-${pathname}`}
        ref={ref}
        data-ad-box
        className={`adsbygoogle block w-full overflow-hidden rounded-xl ${typeof card === 'string' ? card : 'h-[250px]'}`}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-full-width-responsive="false"
      />
    </div>
  );

  return (
    <div className={`ad-slot ${className}`} data-play-hide="ads" data-focus-hide={focusHide}>
      {gap}
      <p className={labelClass}>{label}</p>
      <ins
        key={`${slot}-${pathname}-auto`}
        ref={ref}
        data-ad-box
        className={`adsbygoogle block w-full overflow-hidden ${height}`}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={compact ? 'horizontal' : 'auto'}
        data-full-width-responsive="true"
      />
    </div>
  );
}

/** An ad that breaks (or whose code fails to load) leaves an empty spot, never the whole page (src/components/Island.tsx). */
export default function AdSlot(props: Parameters<typeof AdSlotUnit>[0]) {
  return <Island name="ad"><AdSlotUnit {...props} /></Island>;
}
