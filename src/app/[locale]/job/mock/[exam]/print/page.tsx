// /ko/job/mock/<id>/print: the mock on A4 (paper, OMR sheet, answers), for signed-in members. For the printer, not for search; no ads.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import PrintRoom from '@/components/job/PrintRoom';
import { MOCKS, mockById } from '@/content/job/mocks';
import { jobMetadata, koOnly, mockPath } from '@/content/job/paths';

type Params = { params: Promise<{ locale: string; exam: string }> };

export function generateStaticParams() {
  return MOCKS.map((m) => ({ exam: m.id }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const m = mockById((await params).exam);
  return m ? jobMetadata({ path: `${mockPath(m.id)}/print`, title: `PUZZLTHINK 모의고사 제${m.round}회 ${m.exam.toUpperCase()}형 (인쇄용)`, description: `${m.title}를 A4로 인쇄해요. 문제지, OMR 답안지, 정답과 해설.`, noIndex: 'follow' }) : {};
}

export default async function JobMockPrintPage({ params }: Params) {
  const { locale, exam } = await params;
  const m = mockById(exam);
  if (!m) notFound();
  koOnly(locale, `${mockPath(m.id)}/print`);
  setRequestLocale(locale);
  return <main className="min-h-screen bg-[#dde5f3] pb-20 pt-6"><PrintRoom mock={m.id} pages={m.pdf.pages} /></main>;
}
