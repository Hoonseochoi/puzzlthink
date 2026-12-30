// /ko/job/<exam>/<type>: one question type as one exam asks it. How it works and its trap, the questions one after another,
// then the next type and the full mock. The longer guide is under the questions.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import ArticleEndAd from '@/components/ArticleEndAd';
import JsonLd from '@/components/JsonLd';
import AllQuestions from '@/components/job/AllQuestions';
import PracticePlayer from '@/components/job/PracticePlayer';
import SideStickyAd from '@/components/SideStickyAd';
import { Crumbs, Unofficial } from '@/components/job/Shell';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import { GTSectionView } from '@/components/game-theory/GTBlocks';
import { packsOf } from '@/content/job';
import { JOB_ARTICLES } from '@/content/job/articles';
import { examById, examMocks } from '@/content/job/exams';
import { JOB_TYPES, setOf, typeInfo, typesOf } from '@/content/job/info';
import { questionLd } from '@/content/job/ld';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, examPath, jobMetadata, koOnly, mockPath, readPath, setPath } from '@/content/job/paths';
import type { JobSetId, JobWork } from '@/content/job/types';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; exam: string; type: string }> };

/** What to have at hand, said before the first question. */
const WORK: Record<JobWork, string> = {
  eye: '휴대폰 화면만으로 풀 수 있어요. 종이는 없어도 돼요.',
  board: '종이가 없어도 돼요.',
  memo: '계산기는 없어요. ‘메모지’를 펴면 문제를 보면서 손가락으로 계산할 수 있어요.',
};

/** Games of the site that ask for the same thinking. */
const PLAY: Partial<Record<JobSetId, { name: string; href: string }>> = {
  'gsat/syllogism': { name: '명제로 두는 바둑, 명제 바둑', href: '/proposition-go' },
  'gsat/condition': { name: '조건만으로 답이 하나로 정해지는 로직 퍼즐', href: '/logic-puzzles' },
  'gsat/figure': { name: '도형의 색과 모양 규칙을 찾는 결! 합!', href: '/gyulhap' },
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
  const packs = packsOf(set), qs = packs.flat(), play = PLAY[set], own = t.query.startsWith(e.name);
  return (
    <main className="min-h-screen bg-[#eaf0fb] text-[#14203a]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Quiz', name: t.query, description: t.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, dateModified: JOB_UPDATED, educationalUse: 'practice', learningResourceType: '연습문제', about: { '@type': 'Thing', name: `${e.name} ${t.area}` }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL }, hasPart: qs.map(questionLd) },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: e.name, path: examPath(e.id) }, { name: t.name, path }]),
      ] }} />
      <div className="relative mx-auto max-w-3xl px-3 pt-5 sm:px-5 sm:pt-8">
        <SideStickyAd clear tone="light" />
        <div className="px-1">
          <Crumbs here={t.name} up={{ name: e.name, href: examPath(e.id) }} />
          <h1 className="mt-3 break-keep text-[28px] font-black leading-[1.15] tracking-[-0.05em] sm:text-[38px]">{own ? <><span className="text-[#2349b3]">{e.name}</span>{t.query.slice(e.name.length)}</> : t.query}</h1>
          <p className="mt-2 break-keep text-[14.5px] font-bold leading-[1.65]">{t.how}</p>
          <p className="mt-2 break-keep border-l-[3px] border-[#2f5bd3] pl-3 text-[14px] leading-[1.65] text-[#14203a]/85"><b className="font-black text-[#2349b3]">자주 걸리는 함정</b> {t.trap}</p>
          <p className="mb-5 mt-2 break-keep text-[13px] font-bold leading-[1.6] text-[#14203a]/70">{WORK[t.work]} {t.lead}</p>
        </div>
        <PracticePlayer set={set} packs={packs} next={{ href: setPath(setOf(next)), name: next.name }} mock={{ href: mockPath(mock.id), name: `${e.name} 전체 모의고사` }} />
        <nav aria-label="다음에 할 것" className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Link href={setPath(setOf(next))} className="flex min-h-14 items-center justify-between gap-2 rounded-2xl bg-white px-4 text-[14.5px] font-black ring-1 ring-black/10"><span><span className="mr-1.5 text-[12px] text-[#2349b3]">다음 유형</span>{next.name}</span><ArrowRight size={17} /></Link>
          <Link href={mockPath(mock.id)} className="flex min-h-14 items-center justify-between gap-2 rounded-2xl bg-[#17306f] px-4 text-[14.5px] font-black text-white">{e.name} 전체 모의고사<ArrowRight size={17} /></Link>
        </nav>
        <section aria-labelledby="job-all" className="mt-14 px-1">
          <h2 id="job-all" className="break-keep text-[22px] font-black tracking-[-0.045em] sm:text-[27px]">{t.query} 전체와 해설 한눈에 보기</h2>
          <p className="mt-1 break-keep text-[13.5px] leading-[1.7] text-[#14203a]/70">위에서 푼 {qs.length}문제를 모았어요. 문제를 누르면 보기와 정답, 해설이 함께 펼쳐지니 먼저 풀어 본 다음에 여세요.</p>
          {packs.map((list, i) => <div key={list[0].id}>{packs.length > 1 && <h3 className="mt-6 text-[16px] font-black tracking-[-0.03em]">{i + 1}묶음</h3>}<AllQuestions questions={list} uid="all" /></div>)}
        </section>
        <AdBand className="pb-14 pt-40" />
      </div>

      <div className="bg-[#0b1224] [&_table:not(:has(th:nth-child(3)))]:min-w-0 px-5 pb-20 pt-4 text-[#eceff4]" style={{ ['--accent' as string]: '#8fb2ff' }}>
        <div className="mx-auto max-w-3xl">
          {t.sections.map((s, i) => <div key={s.id}><GTSectionView section={s} />{i === 0 ? <AdSlot placement="articleMid" tone="dark" className="mt-14" /> : sectionAdSpots(t.sections.length - 1).includes(i - 1) && <SectionAd />}</div>)}
          <section className="mt-16">
            <h2 className="text-2xl font-black tracking-[-0.03em]">이어서 볼 것</h2>
            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10 text-[15px] font-bold">
              {play && <li><Link href={play.href} className="block break-keep py-3.5 hover:text-(--accent)">게임으로 쉬어 가기: {play.name}</Link></li>}
              {twin && <li><Link href={setPath(setOf(twin))} className="block break-keep py-3.5 hover:text-(--accent)">같은 유형이 {twin.exam.toUpperCase()}에서는 이렇게 나와요: {twin.exam.toUpperCase()} {twin.name}</Link></li>}
              {reads.map((a) => <li key={a.slug}><Link href={readPath(a.slug)} className="block break-keep py-3.5 hover:text-(--accent)">{a.title}</Link></li>)}
            </ul>
          </section>
          <Unofficial dark className="mt-10" />
          <ArticleEndAd />
        </div>
      </div>
    </main>
  );
}
