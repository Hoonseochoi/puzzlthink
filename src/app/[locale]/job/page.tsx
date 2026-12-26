// /ko/job: 취업띵크, the front of the aptitude-test section. Laid out like 방송별 게임 (/shows): a door per exam, then a block
// per exam in its own colours with its mock and its sets. Everything about an exam comes from src/content/job/exams.ts.
// Korean only (koOnly).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Fragment } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import JsonLd from '@/components/JsonLd';
import EmbedQuestion from '@/components/job/EmbedQuestion';
import { ExamGround, ExamMark, lookVars } from '@/components/job/ExamArt';
import { Facts, H2, Reads, TypeLinks } from '@/components/job/ExamParts';
import Faq from '@/components/job/Faq';
import MockEntry from '@/components/job/MockEntry';
import { Unofficial } from '@/components/job/Shell';
import { ALL_QUESTIONS, questionById } from '@/content/job';
import { articleBySlug } from '@/content/job/articles';
import { EXAMS, examMocks } from '@/content/job/exams';
import { HUB_FAQ } from '@/content/job/faq';
import { JOB_TYPES, setOf, typeInfo, typesOf } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, MOCKS_PATH, examPath, itemList, jobMetadata, koOnly, mockPath, setPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string }> };
const names = EXAMS.map((e) => e.name).join(' · ');
const TITLE = `인적성검사 무료 문제 — ${names} 유형별 풀이와 모의고사 | 취업띵크`;
const DESC = `인적성검사 무료 문제를 유형별로 풀어요. 직접 만든 ${names} 문제 ${ALL_QUESTIONS.length}개와 해설, 시간 재는 온라인 모의고사까지 가입 없이 쓸 수 있어요. 모의고사 PDF는 로그인 후 무료예요.`;

export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: JOB_PATH, title: TITLE, description: DESC, keywords: ['인적성검사 무료 문제', '인적성 문제', '인적성검사 문제 예시', '인적성 무료 사이트', 'GSAT 문제', 'NCS 문제', '취업띵크'] });
}

export default async function JobHome({ params }: Params) {
  const { locale } = await params;
  koOnly(locale, JOB_PATH);
  setRequestLocale(locale);
  const taste = questionById('fig-03')!;
  const reads = ['gsat-vs-ncs', 'study-plan', 'time-budget', 'wrong-answers'].map((s) => articleBySlug(s)!);
  return (
    <main className="min-h-screen bg-[#eaf0fb] text-[#14203a]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: JOB_NAME, description: DESC, inLanguage: 'ko', url: `${SITE_URL}/ko${JOB_PATH}`, image: thumbImages('ko', JOB_PATH), isAccessibleForFree: true, dateModified: JOB_UPDATED,
          mainEntity: itemList([...EXAMS.map((e) => ({ name: `${e.name} ${e.head}`, path: examPath(e.id) })), ...MOCKS.map((m) => ({ name: m.title, path: mockPath(m.id) })), ...JOB_TYPES.map((t) => ({ name: t.query, path: setPath(setOf(t)) }))]) },
        faqJsonLd(HUB_FAQ),
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }]),
      ] }} />

      {/* a door per exam */}
      <header className="mx-auto max-w-5xl px-4 pb-9 pt-6 sm:px-6 sm:pb-14 sm:pt-11">
        <h1 className="text-center"><span className="block text-[14px] font-black text-[#2349b3]">취업띵크</span><span className="mt-1 block break-keep text-[29px] font-black leading-[1.2] tracking-[-0.055em] sm:text-[46px]">인적성검사 무료 문제</span></h1>
        <p className="mx-auto mt-2 max-w-xl break-keep text-center text-[14px] font-bold leading-[1.6] text-[#14203a]/70 sm:text-[16px]">인적성검사 무료 문제 {ALL_QUESTIONS.length}개를 유형별로 풀고, 모의고사로 실력을 재 보세요. 어떤 시험을 준비하세요?</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6">
          {EXAMS.map((e) => (
            <li key={e.id}>
              <a href={`#${e.id}`} style={lookVars(e.look)} className="relative flex h-full flex-col items-center overflow-hidden rounded-[22px] px-3 pb-4 pt-6 text-center transition active:scale-[.985] sm:py-10">
                <ExamGround look={e.look} uid={`d-${e.id}`} />
                <ExamMark look={e.look} uid={`dm-${e.id}`} className="relative h-[92px] w-[92px] sm:h-[132px] sm:w-[132px]" />
                <b className="relative mt-3 text-[32px] font-black leading-none tracking-[-0.05em] sm:text-[48px]">{e.name}</b>
                <span className="relative mt-1.5 text-[12.5px] font-bold text-(--sub) sm:text-[15px]">{e.full}</span>
                <span className="relative mt-2.5 flex items-center gap-1 text-[13px] font-black text-(--hot)">유형 {typesOf(e.id).length}개<ChevronDown size={15} /></span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {/* a block per exam, in its colours */}
      {EXAMS.map((e, i) => (
        <Fragment key={e.id}>
        {/* between two blocks: the text of facts above, the next exam's title below, no control near */}
        {i > 0 && <div className="mx-auto max-w-3xl px-4"><AdBand className="py-10" /></div>}
        <section id={e.id} aria-labelledby={`${e.id}-t`} style={lookVars(e.look)} className="relative scroll-mt-16 overflow-hidden">
          <ExamGround look={e.look} uid={`g-${e.id}`} />
          <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
            <div className="flex items-center gap-4">
              <ExamMark look={e.look} uid={`m-${e.id}`} className="h-[72px] w-[72px] shrink-0 sm:h-[104px] sm:w-[104px]" />
              <div>
                <h2 id={`${e.id}-t`} className="text-[40px] font-black leading-none tracking-[-0.055em] sm:text-[60px]">{e.name}</h2>
                <p className="mt-1 text-[13.5px] font-bold text-(--sub) sm:text-[16px]">{e.full}</p>
              </div>
            </div>
            <p className="mb-5 mt-4 max-w-2xl break-keep text-[15.5px] font-bold leading-[1.65] sm:text-[17px]">{e.what}</p>
            <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-10">
              <div className="space-y-4">{examMocks(e).map((m) => <MockEntry key={m.id} mock={m} name={e.name} />)}</div>
              <div>
                <h3 className={H2}>유형별 연습</h3>
                <div className="mt-3"><TypeLinks e={e} /></div>
                <Link href={examPath(e.id)} className="mt-5 inline-flex h-12 items-center gap-2 rounded-2xl bg-(--hot) px-5 text-[15px] font-black text-(--onhot)">{e.name} 유형 그림으로 보기<ArrowRight size={17} /></Link>
              </div>
            </div>
            <div className="mt-8"><Facts e={e} /></div>
          </div>
        </section>
        </Fragment>
      ))}

      <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <section aria-labelledby="job-taste" className="mx-auto max-w-2xl">
          <h2 id="job-taste" className={H2}>한 문제 풀어 볼까요?</h2>
          <div className="mt-3"><EmbedQuestion q={taste} setName={typeInfo(`${taste.exam}/${taste.type}`)!.name} /></div>
        </section>
        <AdBand className="pb-24 pt-40" />
        <section aria-labelledby="job-read">
          <h2 id="job-read" className={`${H2} mb-3`}>두 시험 모두에 도움 되는 글</h2>
          <Reads list={reads} />
          <Link href="/job/info" className="mt-3 inline-flex h-12 items-center gap-2 rounded-2xl border-2 border-[#14203a] px-5 text-[15px] font-black">시험정보와 채용 일정 보기<ArrowRight size={16} /></Link>
        </section>
        <Link href={MOCKS_PATH} className="mt-8 flex min-h-14 items-center justify-between gap-2 rounded-2xl bg-[#17306f] px-5 text-[15px] font-black text-white">인적성 무료 모의고사 모음<ArrowRight size={17} /></Link>
        <Faq items={HUB_FAQ} className="mt-12" />
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
        <AdSlot placement="multiplex" className="mt-14" />
      </div>
    </main>
  );
}
