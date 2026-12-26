// /ko/job/mock/<id>: a mock exam. The test itself runs in a full-screen sheet (MockPlayer); this page explains its shape.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import SideStickyAd from '@/components/SideStickyAd';
import AllQuestions from '@/components/job/AllQuestions';
import Faq from '@/components/job/Faq';
import MockPlayer from '@/components/job/MockPlayer';
import RoundStrip from '@/components/job/RoundStrip';
import { Crumbs, Prose, Refs, Unofficial } from '@/components/job/Shell';
import { EXAMS, examById, examMocks, typeNames } from '@/content/job/exams';
import { questionById } from '@/content/job';
import { mockFaq } from '@/content/job/faq';
import { questionLd } from '@/content/job/ld';
import { mockById, MOCKS } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, jobMetadata, koOnly, MOCKS_PATH, examPath, mockPath, setPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; exam: string }> };

export function generateStaticParams() {
  return MOCKS.map((m) => ({ exam: m.id }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const m = mockById((await params).exam);
  return m ? jobMetadata({ path: mockPath(m.id), ...m.meta }) : {};
}

export default async function JobMockPage({ params }: Params) {
  const { locale, exam } = await params;
  const m = mockById(exam);
  if (!m) notFound();
  const path = mockPath(m.id);
  koOnly(locale, path);
  setRequestLocale(locale);
  const e = examById(m.exam)!, names = typeNames(e.id);
  const rounds = examMocks(e).map((x) => ({ id: x.id, round: x.round })), next = MOCKS.find((x) => x.exam === m.exam && x.round === m.round + 1), faq = mockFaq(m);
  const samples = m.samples.map((id) => questionById(id)!);
  const minutes = m.sections.reduce((n, s) => n + s.minutes, 0);
  return (
    <main className="min-h-screen bg-[#eaf0fb] px-4 pb-24 pt-5 text-[#14203a] sm:px-5 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Quiz', name: m.title, description: m.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, dateModified: JOB_UPDATED, timeRequired: `PT${minutes}M`, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL } },
        { '@type': 'Quiz', name: `${m.title} 예시 문제`, inLanguage: 'ko', url: `${SITE_URL}/ko${path}#mock-samples`, isAccessibleForFree: true, about: { '@type': 'Thing', name: `${e.name} (${e.full})` }, hasPart: samples.map(questionLd) },
        faqJsonLd(faq),
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: e.name, path: examPath(e.id) }, { name: m.title, path }]),
      ] }} />
      <div className="relative mx-auto max-w-3xl">
        <SideStickyAd clear tone="light" />
        <Crumbs here={`모의고사 제${m.round}회`} up={{ name: e.name, href: examPath(e.id) }} />
        <h1 className="mt-4 text-[30px] font-black leading-tight tracking-[-0.05em] sm:text-[38px]">{m.title}</h1>
        <p className="mb-6 mt-1.5 break-keep text-[14.5px] font-bold leading-[1.7] text-black/65">{m.lead}</p>
        <RoundStrip rounds={rounds} here={m.id} name={e.name} />
        <MockPlayer mock={m} typeNames={names} next={next && { id: next.id, round: next.round }} />

        <section className="mt-14">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">시험지 구성</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-black/10 bg-white">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead><tr className="bg-black/[0.04] text-[12px]"><th className="px-4 py-2.5 font-black">영역</th><th className="px-4 py-2.5 font-black">유형과 문항 수</th><th className="px-4 py-2.5 text-right font-black">시간</th></tr></thead>
              <tbody>{m.sections.map((s) => {
                const types = [...new Set(s.questions.map((q) => q.type))];
                return <tr key={s.name} className="border-t border-black/10 align-top"><th className="whitespace-nowrap px-4 py-3 font-black">{s.name}</th><td className="break-keep px-4 py-3 leading-[1.9]">{types.map((t, i) => <span key={t}>{i > 0 && ', '}<Link href={setPath(`${e.id}/${t}`)} className="underline decoration-black/25 underline-offset-4">{names[t]}</Link> {s.questions.filter((q) => q.type === t).length}</span>)}</td><td className="whitespace-nowrap px-4 py-3 text-right font-bold">{s.minutes}분</td></tr>;
              })}</tbody>
            </table>
          </div>
          {m.topics && <p className="mt-3 break-keep text-[14px] leading-[1.8]"><b className="font-black">제{m.round}회에 나오는 소재</b> {m.topics}</p>}
          <h2 id="mock-samples" className="mt-10 scroll-mt-20 text-[22px] font-black tracking-[-0.04em]">이런 문제가 나와요</h2>
          <p className="mt-1 break-keep text-[13.5px] leading-[1.7] text-black/65">시험지와 같은 유형의 예시 {samples.length}문제예요. 모의고사에는 없는 문제라 미리 봐도 괜찮아요.</p>
          <AllQuestions questions={samples} uid="s" />
          <h2 className="mb-3 mt-10 text-[22px] font-black tracking-[-0.04em]">왜 이 모양인가요</h2>
          <Prose items={m.shape} />
          <h2 className="mb-3 mt-10 text-[16px] font-black">참고한 자료</h2>
          <Refs refs={m.refs} />
        </section>
        <Faq items={faq} className="mt-12" />
        <AdBand className="pb-36 pt-28" />
        {next && <Link href={mockPath(next.id)} className="mb-2.5 flex min-h-14 items-center justify-between rounded-2xl border-2 border-[#14203a] bg-white px-5 text-[15px] font-black">{next.title}<span aria-hidden>→</span></Link>}
        {EXAMS.filter((x) => x.id !== e.id).map((x) => <Link key={x.id} href={mockPath(examMocks(x)[0].id)} className="flex min-h-14 items-center justify-between rounded-2xl border-2 border-[#14203a]/25 bg-white px-5 text-[15px] font-black">{examMocks(x)[0].title}<span aria-hidden>→</span></Link>)}
        <Link href={MOCKS_PATH} className="mt-2.5 flex min-h-14 items-center justify-between rounded-2xl bg-[#17306f] px-5 text-[15px] font-black text-white">인적성 무료 모의고사 모음<span aria-hidden>→</span></Link>
        <Unofficial className="mt-8" />
      </div>
    </main>
  );
}
