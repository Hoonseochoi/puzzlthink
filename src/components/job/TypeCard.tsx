'use client';

import { useSyncExternalStore } from 'react';
import { Link } from '@/i18n/routing';
import type { JobTypeId } from '@/content/job/types';
import TypeGlyph from './TypeGlyph';
import { jobRecords } from './store';

/** One practice set on the section home, with what this browser remembers of it. */
export default function TypeCard({ id, name, short, count }: { id: JobTypeId; name: string; short: string; count: number }) {
  const store = useSyncExternalStore(jobRecords.subscribe, jobRecords.get, jobRecords.server);
  const mine = Object.values(store[id] ?? {});
  const right = mine.filter((m) => m.r).length;
  return (
    <Link href={`/job/practice/${id}`} className="flex h-full items-center gap-3 rounded-[18px] border border-black/10 bg-white p-3.5 transition hover:border-black/30 active:scale-[.99]">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f3f0e8]"><TypeGlyph type={id} /></span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15.5px] font-black tracking-[-0.02em]">{name}</b>
        <span className="block break-keep text-[12.5px] font-bold leading-[1.5] text-black/55">{short}</span>
        <span className="mt-1 flex items-center gap-2 text-[11.5px] font-black tabular-nums">
          {mine.length > 0
            ? <><span className="h-1.5 w-16 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#e4572e]" style={{ width: `${(right / count) * 100}%` }} /></span>{count}문제 중 {right}개 정답</>
            : <span className="text-black/45">{count}문제</span>}
        </span>
      </span>
    </Link>
  );
}
