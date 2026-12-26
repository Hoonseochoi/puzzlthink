// /ko/job/mock/<id>: a mock exam. The test itself runs in a full-screen sheet (MockPlayer); this page explains its shape.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import MockPlayer from '@/components/job/MockPlayer';
import { Crumbs, Prose, Refs, Unofficial } from '@/components/job/Shell';
import { TYPE_NAMES } from '@/content/job/info';
import { MOCKS, mockById } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, jobMetadata, koOnly, mockPath, practicePath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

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
  const other = MOCKS.find((x) => x.id !== m.id)!;
  const minutes = m.sections.reduce((n, s) => n + s.minutes, 0);
  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-24 pt-5 text-[#17201e] sm:px-5 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Quiz', name: m.title, description: m.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, dateModified: JOB_UPDATED, timeRequired: `PT${minutes}M`, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL } },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: m.title, path }]),
      ] }} />
      <div className="mx-auto max-w-3xl">
        <Crumbs here={m.title} />
        <h1 className="mt-4 text-[30px] font-black leading-tight tracking-[-0.05em] sm:text-[38px]">{m.title}</h1>
        <p className="mb-6 mt-1.5 break-keep text-[14.5px] font-bold leading-[1.7] text-black/65">{m.lead}</p>
        <MockPlayer mock={m} typeNames={TYPE_NAMES} />

        <section className="mt-14">
          <h2 className="text-[22px] font-black tracking-[-0.04em]">시험지 구성</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-black/10 bg-white">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead><tr className="bg-black/[0.04] text-[12px]"><th className="px-4 py-2.5 font-black">영역</th><th className="px-4 py-2.5 font-black">유형과 문항 수</th><th className="px-4 py-2.5 text-right font-black">시간</th></tr></thead>
              <tbody>{m.sections.map((s) => {
                const types = [...new Set(s.questions.map((q) => q.type))];
                return <tr key={s.name} className="border-t border-black/10 align-top"><th className="whitespace-nowrap px-4 py-3 font-black">{s.name}</th><td className="break-keep px-4 py-3 leading-[1.9]">{types.map((t, i) => <span key={t}>{i > 0 && ', '}<Link href={practicePath(t)} className="underline decoration-black/25 underline-offset-4">{TYPE_NAMES[t]}</Link> {s.questions.filter((q) => q.type === t).length}</span>)}</td><td className="whitespace-nowrap px-4 py-3 text-right font-bold">{s.minutes}분</td></tr>;
              })}</tbody>
            </table>
          </div>
          <h2 className="mb-3 mt-10 text-[22px] font-black tracking-[-0.04em]">왜 이 모양인가요</h2>
          <Prose items={m.shape} />
          <h2 className="mb-3 mt-10 text-[16px] font-black">참고한 자료</h2>
          <Refs refs={m.refs} />
        </section>
        <AdBand className="pb-28 pt-28" />
        <Link href={mockPath(other.id)} className="flex min-h-14 items-center justify-between rounded-2xl border-2 border-[#17201e] bg-white px-5 text-[15px] font-black">{other.title}<span aria-hidden>→</span></Link>
        <Unofficial className="mt-8" />
      </div>
    </main>
  );
}
