'use client';

import { CalendarDays, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { JOB_TABS, tabOn, type JobTab } from '@/content/job/tabs';
import JobMark from './JobMark';

/** The marks of the two exams at tab size: the 3×3 with its blank, and the answer bubbles. */
function ExamGlyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true" className="-my-px">
      {id === 'gsat'
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <rect key={i} x={2.6 + (i % 3) * 6} y={2.6 + Math.floor(i / 3) * 6} width="4.8" height="4.8" rx="1.2" fill={[0, 2, 4, 6].includes(i) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeDasharray={i === 8 ? '1.6 1.2' : undefined} />)
        : [0, 1, 2].flatMap((y) => [0, 1, 2, 3].map((x) => <rect key={`${x}${y}`} x={2.2 + x * 4.7} y={2.4 + y * 6.2} width="3.4" height="5" rx="1.7" fill={[1, 2, 0][y] === x ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" />))}
    </svg>
  );
}

/**
 * The bottom bar inside 취업띵크 (phones, tablets and the app), in place of the site's own: the exams by name on the left,
 * the section's home raised in the middle, 시험정보 and 기록실 on the right. The site's home is the logo in the header.
 */
export default function JobTabBar({ path }: { path: string }) {
  const icon = (t: JobTab) => (t.id === 'info' ? <CalendarDays size={20} /> : t.id === 'records' ? <Trophy size={20} /> : <ExamGlyph id={t.id} />);
  return (
    <>
      <div data-focus-hide className="h-[calc(62px+env(safe-area-inset-bottom))] bg-[#eaf0fb] lg:hidden" aria-hidden="true" />
      <nav data-focus-hide data-install-avoid data-job-tabs aria-label="취업띵크 메뉴" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-end border-t border-[#1b3f9e]/15 bg-[#f8faff]/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] backdrop-blur sm:px-[max(4px,calc(50%-300px))] lg:hidden">
        {JOB_TABS.map((t) => {
          const on = tabOn(t, path);
          if (t.id === 'home') return (
            <Link key={t.id} href={t.href} aria-label="취업띵크 홈" aria-current={on ? 'page' : undefined} className="group relative flex flex-col items-center gap-[5px]">
              <span className={`relative -mt-6 flex h-[56px] w-[56px] items-center justify-center rounded-full ring-4 ring-[#f8faff] transition duration-200 group-active:scale-95 ${on ? 'bg-[#2f5bd3] shadow-[0_8px_22px_rgba(47,91,211,.55)]' : 'bg-[#17306f] shadow-[0_6px_16px_rgba(23,48,111,.4)]'}`}><JobMark size={36} uid="job-tab" tone="dark" /></span>
              <span className={`relative text-[10.5px] font-black leading-none ${on ? 'text-[#2349b3]' : 'text-[#14203a]/70'}`}>{t.label}{on && <i className="absolute -bottom-[5px] left-1/2 h-[2.5px] w-6 -translate-x-1/2 rounded-full bg-[#2f5bd3]" />}</span>
            </Link>
          );
          return (
            <Link key={t.id} href={t.href} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center gap-0.5 pt-2 text-[10.5px] font-black transition active:scale-95 ${on ? 'text-[#2349b3]' : 'text-[#14203a]/55'}`}>
              {on && <i className="absolute top-0 h-[3px] w-6 rounded-full bg-[#2f5bd3]" />}{icon(t)}{t.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

/** The same places as a link row under the site header, for desktops (which have no tab bar). */
export function JobLinkRow({ path }: { path: string }) {
  const tabs = [...JOB_TABS].sort((a, b) => Number(b.id === 'home') - Number(a.id === 'home'));
  return (
    <nav data-focus-hide aria-label="취업띵크 메뉴" className="hidden border-b border-white/10 bg-[#17306f] lg:block">
      <ul className="mx-auto flex max-w-7xl items-center gap-1 px-5">
        {tabs.map((t) => { const on = tabOn(t, path); return <li key={t.id}><Link href={t.href} aria-current={on ? 'page' : undefined} className={`flex h-11 items-center gap-2 border-b-[3px] px-3.5 text-[13.5px] font-black ${on ? 'border-[#8fb2ff] text-white' : 'border-transparent text-white/70 hover:text-white'}`}>{t.id === 'home' && <JobMark size={20} uid="job-row" tone="dark" />}{t.id === 'home' ? '취업띵크' : t.label}</Link></li>; })}
      </ul>
    </nav>
  );
}
