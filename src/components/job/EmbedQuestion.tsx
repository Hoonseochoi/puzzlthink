'use client';

import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { JobQ } from '@/content/job/types';
import QuestionCard from './QuestionCard';
import { recordAnswer } from './store';

/** A practice question solved inside an article; the answer counts toward its set's record. */
export default function EmbedQuestion({ q, setName }: { q: JobQ; setName: string }) {
  return (
    <QuestionCard q={q} no="바로 풀어 보기" onDone={(right, sec) => recordAnswer(`${q.exam}/${q.type}`, q.id, right, sec)}
      footer={<Link href={`/job/${q.exam}/${q.type}`} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#2f5bd3] text-[15px] font-black text-white">{setName} 더 풀기<ArrowRight size={17} /></Link>} />
  );
}
