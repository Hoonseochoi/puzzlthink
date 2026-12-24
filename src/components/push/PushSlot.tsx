"use client";

// The last thing on a 퍼즐 크라임 result, below every button: once the case is closed (TRUE or NORMAL END, not a BAD END the
// player wants to take back) the card asks about the next episode here. It has no height of its own, so nothing on the
// result moves when the card comes up. Whether it does is up to PushAsk; the place adds no story and names no episode.
import { useEffect } from 'react';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { offerPush } from '@/lib/push/offer';
import { setPushSlot } from '@/lib/push/slot';

export default function PushSlot({ ending }: { ending?: string | null }) {
  const { id } = useEpisode();
  const closed = /^(true|normal)/.test(ending ?? '');
  useEffect(() => { if (closed) offerPush('episode-done', 0, id); }, [closed, id]);
  return closed ? <div ref={setPushSlot} data-push-slot className="h-0 w-full max-w-[400px] shrink-0 self-center" /> : null;
}
