// /ko/job/<exam>: one exam. The full mock first, then its question types as picture cards by area, its articles, its dates.
// All of it from src/content/job/exams.ts and info.ts.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import JsonLd from '@/components/JsonLd';
import { ExamGround, ExamMark, lookVars } from '@/components/job/ExamArt';
import { Dates, Facts, H2, Reads, TypeGrid } from '@/components/job/ExamParts';
import Faq from '@/components/job/Faq';
import MockEntry from '@/components/job/MockEntry';
import { Unofficial } from '@/components/job/Shell';
import { EXAMS, examById, examMocks, examReads } from '@/content/job/exams';
import { EXAM_FAQ } from '@/content/job/faq';
import { setOf, typesOf } from '@/content/job/info';
import { mockCard } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, SCHEDULE_PATH, examPath, itemList, jobMetadata, koOnly, mockPath, setPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; exam: string }> };

export function generateStaticParams() {
  return EXAMS.map((e) => ({ exam: e.id }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const e = examById((await params).exam);
  return e ? jobMetadata({ path: examPath(e.id), ...e.meta }) : {};
}

export default async function JobExamPage({ params }: Params) {
  const { locale, exam } = await params;
  const e = examById(exam);
  if (!e) notFound();
  const path = examPath(e.id);
  koOnly(locale, path);
  setRequestLocale(locale);
  return (
    <main className="min-h-screen bg-[#eaf0fb] text-[#14203a]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: `${e.name} ${e.head}`, dateModified: JOB_UPDATED, description: e.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, about: { '@type': 'Thing', name: `${e.name} (${e.full})` },
          mainEntity: itemList([...examMocks(e).map((m) => ({ name: m.title, path: mockPath(m.id) })), ...typesOf(e.id).map((t) => ({ name: t.query, path: setPath(setOf(t)) }))]) },
        faqJsonLd(EXAM_FAQ[e.id]),
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: e.name, path }]),
      ] }} />
      <div style={lookVars(e.look)} className="relative overflow-hidden">
        <ExamGround look={e.look} uid={`x-${e.id}`} />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-5 sm:px-6 sm:pb-20 sm:pt-9">
          <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-xs font-bold text-(--sub)"><Link href="/" className="hover:underline">PUZZLTHINK</Link><span>/</span><Link href={JOB_PATH} className="hover:underline">취업띵크</Link><span>/</span><span>{e.name}</span></nav>
          <header className="mt-4 flex items-center gap-4">
            <ExamMark look={e.look} uid={`xm-${e.id}`} className="h-[76px] w-[76px] shrink-0 sm:h-[112px] sm:w-[112px]" />
            <div>
              <h1 className="font-black"><span className="block text-[42px] leading-none tracking-[-0.055em] sm:text-[64px]">{e.name}</span>{' '}<span className="mt-1.5 block break-keep text-[18px] leading-[1.25] tracking-[-0.04em] sm:text-[26px]">{e.head}</span></h1>
              <p className="mt-1 text-[13.5px] font-bold text-(--sub) sm:text-[17px]">{e.full}</p>
            </div>
          </header>
          <p className="mb-5 mt-4 max-w-2xl break-keep text-[15px] font-bold leading-[1.65] sm:text-[17px]">{e.what}</p>
          <div className="max-w-3xl"><MockEntry mocks={examMocks(e).map(mockCard)} name={e.name} /></div>

          <h2 className={`${H2} mt-11`}>유형별 연습</h2>
          <p className="mt-1 break-keep text-[13.5px] font-bold leading-[1.6] text-(--sub)">휴대폰으로 한 문제씩 풀기 좋아요. 푼 기록은 이 브라우저에만 남아요.</p>
          <TypeGrid e={e} />
          <div className="mt-10"><Facts e={e} /></div>
          {e.about.map((t) => <p key={t} className="mt-4 max-w-2xl break-keep text-[14.5px] font-bold leading-[1.75]">{t}</p>)}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <AdBand className="pb-24 pt-12" />
        <section aria-labelledby="exam-read">
          <h2 id="exam-read" className={`${H2} mb-3`}>{e.name} 준비 글</h2>
          <Reads list={examReads(e)} />
        </section>
        <section aria-labelledby="exam-days" className="mt-12">
          <h2 id="exam-days" className={`${H2} mb-2`}>{e.name} 일정</h2>
          <Dates e={e} />
          <Link href={SCHEDULE_PATH} className="mt-4 inline-flex h-12 items-center gap-2 rounded-2xl border-2 border-[#14203a] px-5 text-[15px] font-black">채용 일정 모두 보기<ArrowRight size={16} /></Link>
        </section>
        <Faq items={EXAM_FAQ[e.id]} className="mt-12" />
        <nav aria-label="다른 시험" className="mt-12 grid gap-3 sm:grid-cols-2">
          {EXAMS.filter((x) => x.id !== e.id).map((x) => (
            <Link key={x.id} href={examPath(x.id)} style={lookVars(x.look)} className="flex items-center gap-3 rounded-[20px] p-4"><ExamMark look={x.look} uid={`o-${x.id}`} size={52} /><span className="flex-1"><b className="block text-[19px] font-black tracking-[-0.04em]">{x.name}도 준비하세요?</b><span className="text-[13px] font-bold text-(--sub)">{x.full}</span></span><ArrowRight size={18} /></Link>
          ))}
        </nav>
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
        <AdSlot placement="multiplex" className="mt-14" />
      </div>
    </main>
  );
}
