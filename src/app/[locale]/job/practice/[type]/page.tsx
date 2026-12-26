// /ko/job/practice/<type>: one practice set, solved on the page, with the type's guide under it.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import AdSlot from '@/components/AdSlot';
import JsonLd from '@/components/JsonLd';
import PracticePlayer from '@/components/job/PracticePlayer';
import { Crumbs, Unofficial } from '@/components/job/Shell';
import { GTSectionView } from '@/components/game-theory/GTBlocks';
import { PRACTICE } from '@/content/job';
import { JOB_ARTICLES } from '@/content/job/articles';
import { JOB_TYPES, typeInfo } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, jobMetadata, koOnly, mockPath, practicePath, readPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string; type: string }> };

export function generateStaticParams() {
  return JOB_TYPES.map((t) => ({ type: t.id }));
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = typeInfo((await params).type);
  return t ? jobMetadata({ path: practicePath(t.id), ...t.meta }) : {};
}

export default async function JobPracticePage({ params }: Params) {
  const { locale, type } = await params;
  const t = typeInfo(type);
  if (!t) notFound();
  const path = practicePath(t.id);
  koOnly(locale, path);
  setRequestLocale(locale);
  const qs = PRACTICE[t.id];
  const next = JOB_TYPES[(JOB_TYPES.indexOf(t) + 1) % JOB_TYPES.length];
  const reads = JOB_ARTICLES.filter((a) => a.practice.includes(t.id)).slice(0, 3);
  const mock = MOCKS.find((m) => m.exam === (t.exam === 'NCS' ? 'NCS' : 'GSAT'))!;
  return (
    <main className="min-h-screen bg-[#f3f0e8] text-[#17201e]">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Quiz', name: `${t.name} 연습문제`, description: t.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), isAccessibleForFree: true, dateModified: JOB_UPDATED, educationalUse: 'practice', about: { '@type': 'Thing', name: `${t.exam} ${t.area}` }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL } },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: t.name, path }]),
      ] }} />
      <div className="mx-auto max-w-3xl px-4 pt-5 sm:px-5 sm:pt-8">
        <Crumbs here={t.name} />
        <h1 className="mt-4 text-[30px] font-black leading-tight tracking-[-0.05em] sm:text-[38px]">{t.name} 연습문제</h1>
        <p className="mb-6 mt-1.5 break-keep text-[14.5px] font-bold leading-[1.7] text-black/65">{t.lead}</p>
        <PracticePlayer type={t.id} questions={qs} next={{ href: practicePath(next.id), name: next.name }} />
        <AdBand className="pb-14 pt-40" />
      </div>

      <div className="bg-[#0a0b10] px-5 pb-20 pt-4 text-[#eceff4]" style={{ ['--accent' as string]: '#ff8f6b' }}>
        <div className="mx-auto max-w-3xl">
          {t.sections.map((s, i) => <div key={s.id}><GTSectionView section={s} />{i === 0 && <AdSlot placement="articleMid" tone="dark" className="mt-14" />}</div>)}
          <section className="mt-16">
            <h2 className="text-2xl font-black tracking-[-0.03em]">이어서 해 볼 것</h2>
            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10 text-[15px] font-bold">
              <li><Link href={mockPath(mock.id)} className="block py-3.5 hover:text-(--accent)">{mock.title}로 시간 재고 풀어 보기</Link></li>
              {reads.map((a) => <li key={a.slug}><Link href={readPath(a.slug)} className="block break-keep py-3.5 hover:text-(--accent)">{a.title}</Link></li>)}
            </ul>
          </section>
          <Unofficial dark className="mt-10" />
        </div>
      </div>
    </main>
  );
}
