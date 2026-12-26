// The places of 취업띵크, for its tab bar on phones and its link row on desktops. Kept apart from exams.ts, which pulls in
// every question: these two bars are in the code of every page of the site.
import type { JobExamId } from './types';

export type JobTab = { id: JobExamId | 'home' | 'info' | 'records'; href: '/job' | '/job/info' | '/job/records' | `/job/${JobExamId}`; label: string; /** Paths it is lit on, besides its own. */ also?: string[] };
export const JOB_TABS: JobTab[] = [
  { id: 'gsat', href: '/job/gsat', label: 'GSAT', also: ['/job/mock/gsat'] },
  { id: 'ncs', href: '/job/ncs', label: 'NCS', also: ['/job/mock/ncs'] },
  { id: 'home', href: '/job', label: '홈' },
  { id: 'info', href: '/job/info', label: '시험정보', also: ['/job/read', '/job/schedule'] },
  { id: 'records', href: '/job/records', label: '기록실' },
];
export const inJob = (path: string) => path === '/job' || path.startsWith('/job/');
export const tabOn = (t: JobTab, path: string) => path === t.href || (t.id !== 'home' && path.startsWith(`${t.href}/`)) || !!t.also?.some((a) => path.startsWith(a));
