// One 스도쿠 연구소 variant page: header, rules, the example puzzle (with a no-JS answer toggle), the article sections,
// references and links onward. Server-rendered; same look as the game-theory articles (GTArticlePage).
import { Fragment } from 'react';
import { BookOpen, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdSlot from '@/components/AdSlot';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import ArticleEngage from '@/components/article/ArticleEngage';
import ArticleViews from '@/components/article/ArticleViews';
import JsonLd from '@/components/JsonLd';
import { card } from '@/components/guide/GuideBlocks';
import { GTSectionView, richText } from '@/components/game-theory/GTBlocks';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';
import { FAMILIES, SUDOKU_LAB_PATH, labLocale, variantBySlug, variantPath } from '@/content/sudoku-lab';
import { EXAMPLES } from '@/content/sudoku-lab/data/puzzles';
import type { LabVariant } from '@/content/sudoku-lab/types';
import SudokuGrid from './SudokuGrid';

export const LAB_ACCENT = '#7aa2ff';

const UI = {
  ko: {
    hub: '스도쿠 연구소', toc: '목차', rules: '규칙', example: '예제 퍼즐', answer: '정답 보기', refs: '참고 자료', related: '다른 변형', updated: '마지막 수정',
    givens: (n: number) => `처음 주어진 숫자 ${n}개`, play: '클래식 스도쿠 바로 풀기', guide: '스도쿠 공략 읽기', all: '스도쿠 연구소 전체 보기',
    exampleLead: '이 연구소에서 직접 만든 퍼즐이에요. 답이 하나뿐이고, 찍지 않고 논리만으로 끝까지 풀린다는 것을 프로그램으로 확인했어요.',
    family: '규칙 유형', effort: '체감 난이도',
  },
  en: {
    hub: 'Sudoku Lab', toc: 'Contents', rules: 'Rules', example: 'Example puzzle', answer: 'Show the answer', refs: 'References', related: 'Other variants', updated: 'Last updated',
    givens: (n: number) => `${n} given digits`, play: 'Play classic sudoku now', guide: 'Read the sudoku guide', all: 'All of Sudoku Lab',
    exampleLead: 'Made in this lab. A program checked that it has exactly one solution and can be finished by logic alone, without guessing.',
    family: 'Rule type', effort: 'Felt difficulty',
  },
} as const;

export const effortDots = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n);

function ExampleFigure({ id, loc }: { id: string; loc: 'ko' | 'en' }) {
  const ex = EXAMPLES[id];
  const ui = UI[loc];
  const wide = ex.fig.cols > 12;
  const label = `${ex.fig.rows}×${ex.fig.cols} · ${ui.givens(ex.givensCount)}`;
  return (
    <figure className={`p-4 ${card}`}>
      <div className={wide ? 'overflow-x-auto' : ''}>
        <div className={`mx-auto ${wide ? 'min-w-[520px] max-w-[720px]' : ex.fig.cols <= 6 ? 'max-w-[300px]' : 'max-w-[440px]'}`}>
          <SudokuGrid fig={ex.fig} label={label} />
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs font-bold text-white/45">{label}</figcaption>
      <details className="group mt-4 border-t border-white/10 pt-4">
        <summary className="cursor-pointer list-none text-center text-sm font-black text-(--accent) hover:underline">{ui.answer}</summary>
        <div className={wide ? 'mt-4 overflow-x-auto' : 'mt-4'}>
          <div className={`mx-auto ${wide ? 'min-w-[520px] max-w-[720px]' : ex.fig.cols <= 6 ? 'max-w-[300px]' : 'max-w-[440px]'}`}>
            <SudokuGrid fig={ex.fig} showSolution label={`${label} — ${ui.answer}`} />
          </div>
        </div>
      </details>
    </figure>
  );
}

export default function LabVariantPage({ variant, locale }: { variant: LabVariant; locale: string }) {
  const loc = labLocale(locale);
  const c = variant[loc];
  const ui = UI[loc];
  const path = variantPath(variant.slug);
  const family = FAMILIES.find((f) => f.id === variant.family)!;
  const related = variant.related.map((s) => variantBySlug(s)).filter((v) => v !== null);
  // A thin banner under the 목차, the in-article unit after the first section, then a thin banner after every 2nd
  // section from there (SectionAd); never after the last one (참고 자료 links follow).
  const adAfter = sectionAdSpots(c.sections.length + 1).map((i) => i - 1);
  const toc = [{ id: 'rules', title: ui.rules }, { id: 'example', title: ui.example }, ...c.sections.map((s) => ({ id: s.id, title: s.title })), { id: 'refs', title: ui.refs }];

  return (
    <main className="min-h-screen bg-[#0a0b10] px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: LAB_ACCENT }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        {
          '@type': 'Article', headline: c.title, description: c.meta.description, inLanguage: locale, url: `${SITE_URL}/${locale}${path}`, image: thumbImages(locale, path),
          dateModified: variant.updated, author: { '@type': 'Organization', name: 'PUZZLTHINK' }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL },
          about: { '@type': 'Thing', name: c.name }, articleSection: ui.hub,
        },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: ui.hub, path: SUDOKU_LAB_PATH }, { name: c.name, path }]),
      ] }} />
      <article className="mx-auto max-w-3xl">
        <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-white/45">
          <Link href="/" className="hover:text-white">PUZZLTHINK</Link><span>/</span>
          <Link href={SUDOKU_LAB_PATH} className="hover:text-white">{ui.hub}</Link><span>/</span>
          <span className="text-white/60">{c.name}</span>
        </nav>
        <p className="mt-6 font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">SUDOKU LAB · {family.en.title.toUpperCase()}</p>
        <h1 className="mt-2 break-keep text-4xl font-black tracking-[-0.05em] sm:text-5xl">{c.title}</h1>
        <p className="mt-3 break-keep text-lg font-black text-white/80 sm:text-xl">{c.lead}</p>
        <div className="mt-5 space-y-4">{c.intro.map((p, i) => <p key={i} className="break-keep text-[15px] leading-8 text-white/60">{richText(p)}</p>)}</div>
        <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold text-white/45">
          <div className="flex gap-2"><dt>{ui.family}</dt><dd className="text-white/75">{family[loc].title}</dd></div>
          <div className="flex gap-2"><dt>{ui.effort}</dt><dd className="tracking-[0.1em] text-(--accent)" aria-label={`${variant.effort}/5`}>{effortDots(variant.effort)}</dd></div>
          <div className="flex gap-2"><dt>{ui.updated}</dt><dd className="text-white/75">{variant.updated}</dd></div>
          <div className="flex gap-2"><ArticleViews section="lab-sudoku" slug={variant.slug} locale={locale} /></div>
        </dl>

        <nav className={`mt-8 p-5 ${card}`} aria-label={ui.toc}>
          <p className="text-[11px] font-black tracking-[0.14em] text-white/40">{ui.toc}</p>
          <ol className="mt-3 space-y-1.5 text-sm font-bold">
            {toc.map((item, i) => (
              <li key={item.id}><a href={`#${item.id}`} className="text-white/70 hover:text-(--accent)"><span className="mr-2 font-mono text-(--accent)">{String(i + 1).padStart(2, '0')}</span>{item.title}</a></li>
            ))}
          </ol>
        </nav>

        <SectionAd />

        <section id="rules" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{ui.rules}</h2>
          <ol className="mt-6 space-y-2.5">
            {c.rules.map((rule, i) => (
              <li key={i} className="flex gap-3 break-keep text-[15px] leading-8 text-white/70">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--accent) text-xs font-black text-black/80">{i + 1}</span>
                <span>{richText(rule)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="example" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{ui.example}</h2>
          <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{ui.exampleLead}</p>
          <div className="mt-6 space-y-5">
            <ExampleFigure id={variant.example} loc={loc} />
            {variant.example2 && <ExampleFigure id={variant.example2} loc={loc} />}
            <p className="break-keep text-[15px] leading-8 text-white/70">{richText(c.exampleNote)}</p>
          </div>
        </section>

        {c.sections.map((section, i) => (
          <Fragment key={section.id}>
            <GTSectionView section={section} />
            {i === 0 ? <AdSlot placement="articleMid" tone="dark" className="mt-14" /> : adAfter.includes(i) && <SectionAd />}
          </Fragment>
        ))}

        <section id="refs" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em]">{ui.refs}</h2>
          <ul className="mt-5 space-y-2.5">
            {c.refs.map((r) => (
              <li key={r.title} className="flex gap-3 break-keep text-sm leading-7 text-white/60">
                <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-white/30" />
                <span>
                  {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-white/80 underline decoration-white/25 underline-offset-4 hover:text-(--accent)">{r.title}</a> : <span className="text-white/80">{r.title}</span>}
                  {r.note && <span className="text-white/45"> — {r.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section data-play-game="sudoku" className={`mt-14 flex flex-wrap items-center justify-between gap-3 p-5 ${card}`}>
          <Link href="/play" className="inline-flex items-center gap-1.5 font-black text-(--accent) hover:underline"><Play size={14} fill="currentColor" />{ui.play}</Link>
          <Link href="/play/guide" className="inline-flex items-center gap-1.5 text-sm font-black text-white/70 hover:text-(--accent)"><BookOpen size={14} />{ui.guide}</Link>
        </section>

        <AdSlot placement="inline" tone="dark" className="mt-12" />

        <ArticleEngage section="lab-sudoku" slug={variant.slug} locale={locale} title={c.title} path={path} />

        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-black tracking-[-0.03em]">{ui.related}</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {related.map((v) => (
                <li key={v.slug} className={`flex flex-col p-5 ${card}`}>
                  <Link href={variantPath(v.slug)} className="flex items-center gap-2 font-black hover:text-(--accent)"><BookOpen size={14} className="text-(--accent)" />{v[loc].name}</Link>
                  <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/55">{v[loc].summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Link href={SUDOKU_LAB_PATH} className="mt-8 inline-block text-sm font-black text-(--accent) hover:underline">{ui.all} →</Link>
      </article>
    </main>
  );
}
