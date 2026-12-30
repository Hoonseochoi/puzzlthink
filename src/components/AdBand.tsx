import AdSlot from '@/components/AdSlot';
import type { AdPlacement } from '@/lib/adsense';

/**
 * One display ad in a card (250px tall, held before it fills, so nothing moves), set apart from the page around it by
 * clear bands: for pages that are not a game screen (hub and list pages, a game's entry screen).
 *
 * Accidental-click guard: no control (button, link, input) within about 150px of the ad, above or below. The bands
 * are padding on this wrapper (`className`, e.g. 'pt-24 pb-10'): size them so that, with the page's own non-interactive
 * content next to the ad (text, a ranking card's rows), the nearest control stays that far away; check with a
 * measurement at 375px and on desktop, not by eye.
 * - Reuses an existing unit (`placement`); no new AdSense unit.
 * - The whole band collapses when Google sends no ad (.ad-row), is hidden in the Google Play app (data-play-hide) and in
 *   전체 모드 (data-focus-hide), and takes no room when the unit renders nothing (no publisher or slot ID).
 */
export default function AdBand({ placement = 'list', tone = 'light', fixed = false, className = '' }: {
  placement?: AdPlacement; tone?: 'light' | 'dark'; className?: string;
  /** Always the 250px card, also on the `fluid` days of src/lib/adTrial.ts. */
  fixed?: boolean;
}) {
  return (
    <div data-play-hide="ads" data-focus-hide className={`ad-row [&:not(:has([data-ad-box]))]:hidden ${className}`}>
      <AdSlot placement={placement} tone={tone} card="h-[250px]" fixedCard={fixed} />
    </div>
  );
}

/**
 * A hub page's list in runs with an AdBand between them: a band before item g (counted over the whole page, from
 * `offset`) whenever g is a multiple of `every`, and not when fewer than every/2 items would follow it (the footer or a
 * closing block is next). Pick `every` so that many items make about two phone screens; a page's sections each call
 * it with their first item's page-wide index as `offset`. A band that falls on a section's first item goes before the
 * section's title (`bandBefore` of the first run).
 */
export function adRuns<T>(items: T[], offset: number, every: number, total: number): { items: T[]; bandBefore: boolean }[] {
  const out: { items: T[]; bandBefore: boolean }[] = [];
  items.forEach((item, i) => {
    const g = offset + i;
    const band = g > 0 && g % every === 0 && total - g >= every / 2;
    if (!out.length || band) out.push({ items: [], bandBefore: band });
    out[out.length - 1].items.push(item);
  });
  return out;
}
