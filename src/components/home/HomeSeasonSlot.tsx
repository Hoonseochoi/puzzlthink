"use client";

import RecapStrip from '../yearRecap/RecapStrip';

/**
 * The one place under the hero for a seasonal entry (a strip that shows itself for a few days and takes no room
 * otherwise). Now: the year recap (12/30–1/3 KST); RecapStrip checks its own dates and renders nothing outside them.
 */
export default function HomeSeasonSlot({ className = '' }: { className?: string }) {
  return <RecapStrip className={className} />;
}
