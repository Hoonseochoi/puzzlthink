'use client';

import { useEffect, useState } from 'react';
import type { JobMock, MockCard } from '@/content/job/types';
import { loadPaper } from '@/content/job/papers/load';
import MockPrint from './MockPrint';

/** Loaded by PrintRoom for members only; the questions of this one paper come with it. */
export default function PrintPaper({ mock }: { mock: MockCard }) {
  const [sections, setSections] = useState<JobMock['sections'] | null>(null);
  useEffect(() => {
    let on = true;
    void loadPaper[mock.id]?.().then((m) => { if (on) setSections(m.paper); });
    return () => { on = false; };
  }, [mock.id]);
  if (!sections) return <p className="py-24 text-center text-[14px] font-bold text-black/50">시험지를 펼치고 있어요</p>;
  return <MockPrint mock={{ id: mock.id, exam: mock.exam, round: mock.round, sections }} />;
}
