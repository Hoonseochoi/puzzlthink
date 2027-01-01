"use client";

import { useLocale } from 'next-intl';
import { Hourglass } from 'lucide-react';
import { useRoomNext } from './RoomAgain';

/** In the lobby of a room the friends moved to: who has not arrived yet (sits under the 「카카오톡」 invite button). */
export default function RoomArrivals() {
  const snap = useRoomNext();
  const en = useLocale() === 'en';
  if (!snap?.on || !snap.arrived || snap.phase !== 'lobby' || !snap.arrived.missing.length) return null;
  const names = snap.arrived.missing.map((m) => m.name).join(', ');
  return (
    <p role="status" data-room-arrivals className="mt-2 flex w-full items-start justify-center gap-1.5 rounded-[10px] bg-[#1b2422] px-3 py-2 text-[12px] font-bold leading-[1.45] text-white">
      <Hourglass size={13} className="mt-0.5 shrink-0 text-[#ffd36e]" /><span className="min-w-0 break-words">{en ? `Not here yet: ${names}` : `아직 안 온 친구: ${names}`}</span>
    </p>
  );
}
