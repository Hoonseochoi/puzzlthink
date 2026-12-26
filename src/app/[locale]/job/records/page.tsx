// /ko/job/records: 기록실, the last tab of the section: mock-exam rankings and my own records. Lists of nicknames, so it is
// noindex like the site's other ranking pages.
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import AdBand from '@/components/AdBand';
import { Crumbs, Unofficial } from '@/components/job/Shell';
import RecordsBoard, { type RecordsExam } from '@/components/job/RecordsBoard';
import { practiceOf } from '@/content/job';
import { EXAMS, examMocks } from '@/content/job/exams';
import { setOf, typesOf } from '@/content/job/info';
import { JOB_PATH, jobMetadata, koOnly } from '@/content/job/paths';

const PATH = `${JOB_PATH}/records`;
export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: PATH, title: '모의고사 랭킹과 내 기록 | 취업띵크', description: 'GSAT·NCS 모의고사 랭킹과 내 점수, 유형별 정답률을 한곳에서 봐요.', noIndex: 'follow' });
}

export default async function JobRecordsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  koOnly(locale, PATH);
  setRequestLocale(locale);
  const exams: RecordsExam[] = EXAMS.flatMap((e) => examMocks(e).map((m) => ({
    name: examMocks(e).length > 1 ? `${e.name} ${m.round}회` : e.name,
    mock: { id: m.id, round: m.round, total: m.sections.reduce((n, s) => n + s.questions.length, 0), minutes: m.sections.reduce((n, s) => n + s.minutes, 0), sections: m.sections.map((s) => s.name) },
    sets: typesOf(e.id).map((t) => ({ set: setOf(t), name: t.name, count: practiceOf(setOf(t)).length })),
  })));
  return (
    <main className="min-h-screen bg-[#eaf0fb] px-4 pb-20 pt-5 text-[#14203a] sm:px-6 sm:pt-8">
      <div className="mx-auto max-w-5xl">
        <Crumbs here="기록실" />
        <h1 className="mt-4 text-[32px] font-black leading-tight tracking-[-0.05em] sm:text-[42px]">기록실</h1>
        <RecordsBoard exams={exams} />
        <AdBand className="mx-auto max-w-3xl pb-4 pt-36" />
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
      </div>
    </main>
  );
}
