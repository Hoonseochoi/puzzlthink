"use client";

import { usePathname } from '@/i18n/routing';
import { showsAds } from '@/lib/adFree';
import { GAMES } from '@/lib/gameCatalog';
import AdSlot from '../AdSlot';

/**
 * The phone menu's one banner (owner, 12/25), between two sections: the thin 100px form of the existing `inline` unit,
 * as SectionAd uses on reading pages.
 * - 32px clear above and 44px under it (a result's ad has 12 and 16), and its box is held from the start and kept when
 *   nothing fills it (.menu-ad in globals.css), so no row moves and no reach for a row ends on it.
 * - Asked for only when it scrolls into view inside the open menu (AdSlot's lazy fill; a closed menu renders nothing).
 * - Phones only: from 640px the menu is a drawer beside the page, whose own ad may still be in view.
 * - Not on the pages of a game that carries no ads; hidden in the Play app with every other ad (PLAY_APP_HIDE.ads).
 */
export default function MenuAd() {
  const pathname = usePathname();
  const game = GAMES.find((g) => pathname === g.href || pathname.startsWith(`${g.href}/`));
  if (game && !showsAds(game.id)) return null;
  return (
    <div data-play-hide="ads" className="menu-ad pb-6 pt-8 [&:not(:has([data-ad-box]))]:hidden sm:hidden">
      <AdSlot placement="inline" thin size="w-full h-[100px] rounded-xl" />
    </div>
  );
}
