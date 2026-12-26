// /ko/job/<exam>/<type>: one question type as one exam asks it. How it works and its trap, the questions one after another,
// then the next type and the full mock. The longer guide is under the questions.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import JsonLd from '@/components/JsonLd';
import PracticePlayer from '@/components/job/PracticePlayer';
import SideStickyAd from '@/components/SideStickyAd';
import { Crumbs, Unofficial } from '@/components/job/Shell';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import { GTSectionView } from '@/components/game-theory/GTBlocks';
import { practiceOf } from '@/content/job';
import { JOB_ARTICLES } from '@/content/job/articles';
import { examById, examMocks } from '@/content/job/exams';
import { JOB_TYPES, setOf, typeInfo, typesOf } from '@/content/job/info';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, examPath, jobMetadata, koOnly, mockPath, readPath, setPath } from '@/content/job/paths';
import type { JobWork } from '@/content/job/types';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; exam: string; type: string }> };

/** What to have at hand, said before the first question. */
const WORK: Record<JobWork, string> = {
  eye: '휴대폰 화면만으로 풀 수 있어요. 종이는 없어도 돼요.',
  board: '종이가 없어도 돼요.',
  memo: '계산기는 없어요. ‘메모지’를 펴면 문제를 보면서 손가락으로 계산할 수 있어요.',
};

export function generateStaticParams() {
  return JOB_TYPES.map((t) => ({ exam: t.exam, type: t.id }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await params, t = typeInfo(`${p.exam}/${p.type}`);
  return t ? jobMetadata({ path: setPath(setOf(t)), ...t.meta }) : {};
}

export default async function JobTypePage({ params }: Params) {
  const { locale, exam, type } = await params;
  const t = typeInfo(`${exam}/${type}`), e = examById(exam);
  if (!t || !e) notFound();
  const set = setOf(t), path = setPath(set);
  koOnly(locale, path);
  setRequestLocale(locale);
  const all = typesOf(e.id), next = all[(all.indexOf(t) + 1) % all.length], mock = examMocks(e)[0];
  const reads = JOB_ARTICLES.filter((a) => a.practice.includes(set)).slice(0, 3);
  // the same format under another exam
  const twin = JOB_TYPES.find((x) => x.id === t.id && x.exam !== t.exam);
  return (
    <main className="min-h-screen bg-[#eaf0fb] text-[#14203a]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Quiz', name: `${e.name} ${t.name} 연습문제`, description: t.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, dateModified: JOB_UPDATED, educationalUse: 'practice', about: { '@type': 'Thing', name: `${e.name} ${t.area}` }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL } },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: e.name, path: examPath(e.id) }, { name: t.name, path }]),
      ] }} />
      <div className="relative mx-auto max-w-3xl px-3 pt-5 sm:px-5 sm:pt-8">
        <SideStickyAd clear tone="light" />
        <div className="px-1">
          <Crumbs here={t.name} up={{ name: e.name, href: examPath(e.id) }} />
          <h1 className="mt-3 break-keep text-[28px] font-black leading-[1.15] tracking-[-0.05em] sm:text-[38px]"><span className="text-[#2349b3]">{e.name}</span> {t.name}</h1>
          <p className="mt-2 break-keep text-[14.5px] font-bold leading-[1.65]">{t.how}</p>
          <p className="mt-2 break-keep border-l-[3px] border-[#2f5bd3] pl-3 text-[14px] leading-[1.65] text-[#14203a]/85"><b className="font-black text-[#2349b3]">자주 걸리는 함정</b> {t.trap}</p>
          <p className="mb-5 mt-2 break-keep text-[13px] font-bold leading-[1.6] text-[#14203a]/70">{WORK[t.work]} {t.lead}</p>
        </div>
        <PracticePlayer set={set} questions={practiceOf(set)} next={{ href: setPath(setOf(next)), name: next.name }} mock={{ href: mockPath(mock.id), name: `${e.name} 전체 모의고사` }} />
        <nav aria-label="다음에 할 것" className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Link href={setPath(setOf(next))} className="flex min-h-14 items-center justify-between gap-2 rounded-2xl bg-white px-4 text-[14.5px] font-black ring-1 ring-black/10"><span><span className="mr-1.5 text-[12px] text-[#2349b3]">다음 유형</span>{next.name}</span><ArrowRight size={17} /></Link>
          <Link href={mockPath(mock.id)} className="flex min-h-14 items-center justify-between gap-2 rounded-2xl bg-[#17306f] px-4 text-[14.5px] font-black text-white">{e.name} 전체 모의고사<ArrowRight size={17} /></Link>
        </nav>
        <AdBand className="pb-14 pt-40" />
      </div>

      <div className="bg-[#0b1224] [&_table:not(:has(th:nth-child(3)))]:min-w-0 px-5 pb-20 pt-4 text-[#eceff4]" style={{ ['--accent' as string]: '#8fb2ff' }}>
        <div className="mx-auto max-w-3xl">
          {t.sections.map((s, i) => <div key={s.id}><GTSectionView section={s} />{i === 0 ? <AdSlot placement="articleMid" tone="dark" className="mt-14" /> : sectionAdSpots(t.sections.length - 1).includes(i - 1) && <SectionAd />}</div>)}
          <section className="mt-16">
            <h2 className="text-2xl font-black tracking-[-0.03em]">이어서 볼 것</h2>
            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10 text-[15px] font-bold">
              {twin && <li><Link href={setPath(setOf(twin))} className="block break-keep py-3.5 hover:text-(--accent)">같은 유형이 {twin.exam.toUpperCase()}에서는 이렇게 나와요: {twin.exam.toUpperCase()} {twin.name}</Link></li>}
              {reads.map((a) => <li key={a.slug}><Link href={readPath(a.slug)} className="block break-keep py-3.5 hover:text-(--accent)">{a.title}</Link></li>)}
            </ul>
          </section>
          <Unofficial dark className="mt-10" />
          <AdSlot placement="multiplex" tone="dark" className="mt-14" />
        </div>
      </div>
    </main>
  );
}
