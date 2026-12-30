// One 취업띵크 article: the lab's dark reading page, with practice questions solved between the sections.
import { Fragment } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdSlot from '@/components/AdSlot';
import ArticleEndAd from '@/components/ArticleEndAd';
import SideStickyAd from '@/components/SideStickyAd';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import ArticleEngage from '@/components/article/ArticleEngage';
import ArticleViews from '@/components/article/ArticleViews';
import JsonLd from '@/components/JsonLd';
import { card } from '@/components/guide/GuideBlocks';
import { GTSectionView, richText } from '@/components/game-theory/GTBlocks';
import { practiceOf, questionById } from '@/content/job';
import { articleBySlug } from '@/content/job/articles';
import { typeInfo } from '@/content/job/info';
import { JOB_NAME, JOB_PATH, setPath, readPath } from '@/content/job/paths';
import type { JobArticle } from '@/content/job/types';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';
import EmbedQuestion from './EmbedQuestion';
import { Crumbs, Unofficial } from './Shell';
import TypePreview from './TypePreview';

export default function JobArticlePage({ article: a }: { article: JobArticle }) {
  const path = readPath(a.slug);
  const adAfter = sectionAdSpots(a.sections.length, { closing: true });
  const related = a.related.map(articleBySlug).filter((x) => x !== undefined);
  return (
    <main className="min-h-screen bg-[#0b1224] [&_table:not(:has(th:nth-child(3)))]:min-w-0 px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: '#8fb2ff' }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Article', headline: a.title, description: a.meta.description, inLanguage: 'ko', url: `${SITE_URL}/ko${path}`, image: thumbImages('ko', path), datePublished: a.published, dateModified: a.updated,
          author: { '@type': 'Organization', name: 'PUZZLTHINK' }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL }, articleSection: JOB_NAME },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: a.title, path }]),
      ] }} />
      <article className="relative mx-auto max-w-3xl">
        <SideStickyAd />
        <Crumbs here={a.tag === '공통' ? '수험 글' : a.tag} dark />
        <h1 className="mt-6 break-keep text-[32px] font-black leading-[1.2] tracking-[-0.05em] sm:text-[44px]">{a.title}</h1>
        <p className="mt-3 break-keep text-lg font-black leading-[1.5] text-white/80 sm:text-xl">{a.lead}</p>
        <div className="mt-5 space-y-4">{a.intro.map((p, i) => <p key={i} className="break-keep text-[15px] leading-8 text-white/65">{richText(p)}</p>)}</div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold text-white/50"><span>마지막 수정 <b className="text-white/75">{a.updated}</b></span><ArticleViews section="job" slug={a.slug} locale="ko" /></div>

        <nav className={`mt-8 p-5 ${card}`} aria-label="목차">
          <p className="text-[12px] font-black text-white/50">목차</p>
          <ol className="mt-3 space-y-1.5 text-sm font-bold">{a.sections.map((s, i) => <li key={s.id}><a href={`#${s.id}`} className="text-white/75 hover:text-(--accent)"><span className="mr-2 font-mono text-(--accent)">{i + 1}</span>{s.title}</a></li>)}</ol>
        </nav>
        <SectionAd />

        {a.sections.map((s, i) => {
          const qs = a.embeds.filter((e) => e.after === s.id).map((e) => questionById(e.question)!);
          return (
            <Fragment key={s.id}>
              <GTSectionView section={s} />
              {qs.map((q) => <div key={q.id} className="mt-8"><EmbedQuestion q={q} setName={typeInfo(`${q.exam}/${q.type}`)!.name} /></div>)}
              {adAfter.includes(i) && (i === adAfter[0] ? <AdSlot placement="articleMid" tone="dark" className={qs.length ? 'mt-40' : 'mt-14'} /> : <SectionAd className={qs.length ? 'pt-40' : 'pt-14'} />)}
            </Fragment>
          );
        })}

        <section className="mt-16">
          <h2 className="text-2xl font-black tracking-[-0.03em]">이 글과 함께 풀 문제</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {a.practice.map((id) => { const t = typeInfo(id)!; return (
              <li key={id}><Link href={setPath(id)} className="flex items-center gap-3 rounded-2xl bg-[#eaf0fb] p-3 pr-4 text-[#14203a]"><span className="rounded-xl bg-white p-2"><TypePreview set={id} className="h-10 w-[62px]" /></span><span className="flex-1"><b className="block text-[15px] font-black">{t.exam.toUpperCase()} {t.name}</b><span className="text-[12px] font-bold text-black/55">{practiceOf(id).length}문제</span></span><ArrowRight size={17} /></Link></li>
            ); })}
          </ul>
        </section>

        {a.refs.length > 0 && (
          <section id="refs" className="mt-16 scroll-mt-20">
            <h2 className="text-2xl font-black tracking-[-0.03em]">참고 자료</h2>
            <ul className="mt-5 space-y-2 text-sm leading-7 text-white/60">{a.refs.map((r) => <li key={r.title} className="break-keep">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-white/85 underline decoration-white/25 underline-offset-4 hover:text-(--accent)">{r.title}</a> : r.title}{r.note && ` — ${r.note}`}</li>)}</ul>
          </section>
        )}
        <AdSlot placement="inline" tone="dark" className="mb-10 mt-32" />
        <ArticleEngage section="job" slug={a.slug} locale="ko" title={a.title} path={path} />

        {related.length > 0 && <section className="mt-14">
          <h2 className="text-xl font-black tracking-[-0.03em]">이어서 읽기</h2>
          <ul className="mt-3 divide-y divide-white/10 border-y border-white/10">{related.map((r) => <li key={r.slug}><Link href={readPath(r.slug)} className="block py-4 hover:text-(--accent)"><b className="break-keep text-[16px] font-black">{r.title}</b><span className="mt-0.5 block break-keep text-[13px] leading-6 text-white/55">{r.summary}</span></Link></li>)}</ul>
        </section>}
        <Unofficial dark className="mt-10" />
        <ArticleEndAd />
      </article>
    </main>
  );
}
