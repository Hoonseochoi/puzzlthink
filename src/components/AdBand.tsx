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
export default function AdBand({ placement = 'list', tone = 'light', className = '' }: {
  placement?: AdPlacement; tone?: 'light' | 'dark'; className?: string;
}) {
  return (
    <div data-play-hide="ads" data-focus-hide className={`ad-row [&:not(:has([data-ad-box]))]:hidden ${className}`}>
      <AdSlot placement={placement} tone={tone} card="h-[250px]" />
    </div>
  );
}
