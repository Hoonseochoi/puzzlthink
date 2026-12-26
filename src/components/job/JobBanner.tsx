"use client";

import { useLocale } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { JOB_PATH, mockPath } from '@/content/job/paths';
import { homeClick } from '../home/homeClick';
import JobMark from './JobMark';

const INK = '#14203a';
const BLUE = '#2f5bd3';

/** One cell of the little figure question: a circle, a triangle or a square, each once in every row and column. */
function Shape({ kind, x, y }: { kind: 0 | 1 | 2; x: number; y: number }) {
  const fill = [BLUE, '#ff6a5e', INK][kind];
  if (kind === 0) return <circle cx={x} cy={y} r="7" fill={fill} />;
  if (kind === 1) return <path d={`M${x} ${y - 7.5} L${x + 8} ${y + 6.5} H${x - 8} Z`} fill={fill} strokeLinejoin="round" />;
  return <rect x={x - 6.5} y={y - 6.5} width="13" height="13" rx="2.4" fill={fill} />;
}

/** The picture: a 3×3 figure question whose last cell is still open, with the 취업띵크 mark leaning on it. */
function Art({ uid }: { uid: string }) {
  const rows: (0 | 1 | 2)[][] = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
  return (
    <span className="relative block h-[104px] w-[104px] lg:h-[132px] lg:w-[132px]" aria-hidden="true">
      <svg viewBox="0 0 104 104" className="h-full w-full rotate-[5deg] drop-shadow-[0_10px_18px_rgba(4,12,40,.45)]">
        <rect x="4" y="4" width="96" height="96" rx="16" fill="#fffdf6" />
        {rows.flatMap((row, r) => row.map((k, c) => {
          const x = 22 + c * 30, y = 22 + r * 30, last = r === 2 && c === 2;
          return (
            <g key={`${r}-${c}`}>
              <rect x={x - 13} y={y - 13} width="26" height="26" rx="7" fill={last ? '#ffd84d' : '#eef2fb'} className={last ? 'jb-q' : undefined} />
              {last ? <text x={x} y={y + 6.5} textAnchor="middle" fontSize="19" fontWeight="900" fill={INK}>?</text> : <Shape kind={k} x={x} y={y} />}
            </g>
          );
        }))}
      </svg>
      <JobMark size={46} uid={uid} tone="dark" className="jb-bob absolute -bottom-2 -left-4 drop-shadow-[0_6px_10px_rgba(4,12,40,.5)] lg:-left-5" />
    </span>
  );
}

/**
 * The 취업띵크 banner on the home page: one question, two mock exams. The whole card goes to /job; the chips go straight to a mock.
 * Korean home only (the section has no English pages) and hidden in the Play app with the other article sections.
 */
export default function JobBanner({ uid = 'job-banner', className = '' }: { uid?: string; className?: string }) {
  if (useLocale() === 'en') return null;
  const chip = 'relative z-10 inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[12px] font-black tracking-[-0.04em] transition active:scale-95 min-[400px]:px-3.5 min-[400px]:text-[12.5px] lg:h-10 lg:px-4 lg:text-[13.5px]';
  return (
    <div data-play-hide="articles" className={`group relative isolate overflow-hidden rounded-[26px] bg-[linear-gradient(125deg,#2446ad_0%,#17306f_52%,#0e1f52_100%)] p-4 text-white shadow-[0_14px_30px_-12px_rgba(23,48,111,.75)] ring-1 ring-[#8fb2ff]/35 lg:rounded-[30px] lg:p-6 ${className}`}>
      <span className="pointer-events-none absolute -left-10 -top-16 -z-10 h-44 w-56 rounded-full bg-[#8fb2ff]/30 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-20 right-10 -z-10 h-40 w-52 rounded-full bg-[#ffd84d]/15 blur-3xl" />
      <span className="jb-shine pointer-events-none absolute inset-y-0 -left-1/3 -z-10 w-1/4 -skew-x-12 bg-white/10 blur-md" />

      <span className="absolute right-3 top-3 lg:right-7 lg:top-1/2 lg:-translate-y-1/2"><Art uid={uid} /></span>

      <div className="pr-[120px] lg:pr-[180px]">
        <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#ffd84d] px-2.5 text-[11px] font-black tracking-[-0.02em] text-[#14203a]">취업띵크 · 무료</span>
        <Link href={JOB_PATH} onClick={() => homeClick('job', 'banner')} className="mt-2 block break-keep text-[21px] font-black leading-[26px] tracking-[-0.05em] outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline lg:text-[28px] lg:leading-[34px]">
          삼성 GSAT,<br />나도 붙을 수 있을까?
        </Link>
        <p className="mt-1.5 break-keep [text-wrap:balance] text-[12.5px] font-bold leading-[18px] tracking-[-0.03em] text-white/70 lg:text-[14.5px] lg:leading-[21px]">논리·도형 문제 풀어 보고, 모의고사로 실력 확인.</p>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 min-[400px]:gap-2 lg:mt-4">
        <Link href={mockPath('gsat-1')} onClick={() => homeClick('job', 'gsat-mock')} className={`${chip} bg-[#ffd84d] text-[#14203a] shadow-[0_6px_14px_-6px_rgba(255,216,77,.9)] hover:bg-[#ffe27a]`}>GSAT 모의고사<ArrowRight size={13} strokeWidth={3} /></Link>
        <Link href={mockPath('ncs-1')} onClick={() => homeClick('job', 'ncs-mock')} className={`${chip} bg-white/12 text-white ring-1 ring-white/25 hover:bg-white/20`}>NCS 모의고사</Link>
        <Link href={`${JOB_PATH}/gsat`} onClick={() => homeClick('job', 'gsat-types')} className={`${chip} bg-white/12 text-white ring-1 ring-white/25 hover:bg-white/20`}>문제 풀기</Link>
      </div>
    </div>
  );
}
