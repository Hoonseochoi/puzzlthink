'use client';

import { useSyncExternalStore } from 'react';
import { Link } from '@/i18n/routing';
import type { JobSetId } from '@/content/job/types';
import TypePreview from './TypePreview';
import { clock, jobRecords } from './store';

/** One set on an exam's page: what a question looks like, how many there are, and how this browser has done. */
export default function TypeCard({ set, name, short, count, sec }: { set: JobSetId; name: string; short: string; count: number; sec: number }) {
  const store = useSyncExternalStore(jobRecords.subscribe, jobRecords.get, jobRecords.server);
  const mine = Object.values(store[set] ?? {});
  const right = mine.filter((m) => m.r).length;
  return (
    <Link href={`/job/${set}`} className="flex h-full flex-col overflow-hidden rounded-[18px] bg-(--card) text-(--cink) transition active:scale-[.985]">
      <TypePreview set={set} className="aspect-[160/92] w-full bg-[#dfe8f8]" />
      <span className="flex flex-1 flex-col p-3 sm:p-4">
        <b className="break-keep text-[15.5px] font-black leading-[1.3] tracking-[-0.03em] sm:text-[17px]">{name}</b>
        <span className="mt-0.5 break-keep text-[12px] font-bold leading-[1.5] opacity-65">{short}</span>
        <span className="mt-auto pt-2.5 text-[11.5px] font-black tabular-nums">
          {mine.length > 0 ? (
            <>
              <span className="flex justify-between"><span>정답률 {Math.round((right / mine.length) * 100)}%</span><span className="opacity-60">{mine.length}/{count} 풂</span></span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#2f5bd3]" style={{ width: `${(right / mine.length) * 100}%` }} /></span>
            </>
          ) : <span className="opacity-60">{count}문제 · 한 문제 {clock(sec)}</span>}
        </span>
      </span>
    </Link>
  );
}
