// /ko/job/info: 시험정보, the third tab of the section: what is coming up, then every article by exam.
import type { Metadata } from 'next';
import { Fragment } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import JsonLd from '@/components/JsonLd';
import DDay from '@/components/job/DDay';
import { ExamMark, lookVars } from '@/components/job/ExamArt';
import { H2, Reads } from '@/components/job/ExamParts';
import { Crumbs, Unofficial } from '@/components/job/Shell';
import { JOB_ARTICLES } from '@/content/job/articles';
import { EXAMS } from '@/content/job/exams';
import { JOB_NAME, JOB_PATH, SCHEDULE_PATH, examPath, jobMetadata, koOnly, readPath } from '@/content/job/paths';
import { EVENTS, dayKo } from '@/content/job/schedule';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

const PATH = `${JOB_PATH}/info`;
const TITLE = 'GSAT · NCS 시험정보 — 구성, 공부법, 채용 일정 | 취업띵크';
const DESC = `GSAT와 NCS가 어떤 시험인지, 영역과 시간은 어떤지, 무엇부터 공부할지 정리한 글 ${JOB_ARTICLES.length}편과 2027년 채용·시험 일정이에요. 확인한 자료의 출처를 함께 적었어요.`;

export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: PATH, title: TITLE, description: DESC, keywords: ['GSAT 시험정보', 'NCS 시험정보', 'GSAT 공부법', 'NCS 공부법', '2027 채용 일정', '공기업 필기 일정'] });
}

export default async function JobInfoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  koOnly(locale, PATH);
  setRequestLocale(locale);
  const both = JOB_ARTICLES.filter((a) => a.tag === '공통');
  return (
    <main className="min-h-screen bg-[#eaf0fb] px-4 pb-20 pt-5 text-[#14203a] sm:px-6 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: '취업띵크 시험정보', description: DESC, inLanguage: 'ko', url: `${SITE_URL}/ko${PATH}`, image: thumbImages('ko', PATH), hasPart: JOB_ARTICLES.map((a) => ({ '@type': 'Article', headline: a.title, url: `${SITE_URL}/ko${readPath(a.slug)}` })) },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: '시험정보', path: PATH }]),
      ] }} />
      <div className="mx-auto max-w-5xl">
        <Crumbs here="시험정보" />
        <h1 className="mt-4 text-[32px] font-black leading-tight tracking-[-0.05em] sm:text-[42px]">GSAT · NCS 시험정보</h1>
        <p className="mt-1 break-keep text-[14.5px] font-bold leading-[1.65] text-[#14203a]/70">GSAT와 NCS 시험정보를 다가오는 일정, 구성, 공부법으로 나눠 모았어요. 확인한 자료는 출처를 적었어요.</p>

        <section aria-labelledby="info-days" className="mt-6 rounded-[22px] bg-[#17306f] p-5 text-white sm:p-7">
          <h2 id="info-days" className={H2}>다가오는 일정</h2>
          <ul className="mt-3 divide-y divide-white/12">
            {EVENTS.slice(0, 5).map((e) => <li key={`${e.from}${e.what}`} className="flex items-center gap-3 py-2.5 text-[13.5px] font-bold"><span className="w-[92px] shrink-0 text-white/75">{dayKo(e.from)}</span><span className="min-w-0 flex-1 break-keep">{e.what}</span><DDay from={e.from} to={e.to} /></li>)}
          </ul>
          <Link href={SCHEDULE_PATH} className="mt-4 inline-flex h-12 items-center gap-2 rounded-2xl bg-[#8fb2ff] px-5 text-[14.5px] font-black text-[#14203a]">일정 모두 보기<ArrowRight size={16} /></Link>
        </section>

        {EXAMS.map((e) => (
          <Fragment key={e.id}>
          <section aria-labelledby={`info-${e.id}`} className="mt-11">
            <div className="mb-3 flex items-center gap-3"><span style={lookVars(e.look)} className="flex h-12 w-12 items-center justify-center rounded-2xl"><ExamMark look={e.look} uid={`i-${e.id}`} size={38} /></span><h2 id={`info-${e.id}`} className={`${H2} flex-1`}>{e.name}</h2><Link href={examPath(e.id)} className="inline-flex min-h-11 items-center gap-1 text-[14px] font-black text-[#2349b3]">문제 풀기<ArrowRight size={15} /></Link></div>
            <Reads list={JOB_ARTICLES.filter((a) => a.tag === e.name)} />
          </section>
          <AdBand className="pb-24 pt-32" />
          </Fragment>
        ))}
        <section aria-labelledby="info-both" className="mt-8">
          <h2 id="info-both" className={`${H2} mb-3`}>공부법과 시험 당일</h2>
          <Reads list={both} />
        </section>
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
        <AdSlot placement="multiplex" className="mt-14" />
      </div>
    </main>
  );
}
