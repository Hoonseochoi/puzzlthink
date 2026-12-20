// An announced show that has not aired yet (src/content/shows/upcoming): reported facts with their sources, our own
// reading of them, games on PUZZLTHINK tied to the show's people, an FAQ and the related columns. Server-rendered.
// Unofficial by design: no logos or key art, and the "비공식 팬 가이드" notice sits right under the header.
import { BookOpen, ExternalLink, Play } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import AdSlot from '@/components/AdSlot';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import SideStickyAd from '@/components/SideStickyAd';
import ArticleEngage from '@/components/article/ArticleEngage';
import ArticleViews from '@/components/article/ArticleViews';
import JsonLd from '@/components/JsonLd';
import { Section, card, prose, rich } from '@/components/guide/GuideBlocks';
import { GAMES } from '@/lib/gameCatalog';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';
import { SECTION_PATH, gameBySlugs, gamePath, showLocale, upcomingPath } from '@/content/shows';
import type { UpcomingShow } from '@/content/shows/types';
import { articleBySlug, articlePath } from '@/content/game-theory';
import { SHOW_UI } from './ui';

const UI = {
  ko: {
    unofficial: '비공식 팬 가이드', unofficialBody: '이 페이지는 방송사·제작사·출연자와 관계없이 PUZZLTHINK가 보도를 바탕으로 정리했어요. 공식 발표에 따라 내용이 바뀔 수 있어요.',
    facts: '지금까지 알려진 정보', factHead: ['항목', '내용', '출처'], picks: 'PUZZLTHINK에서 해 볼 게임', faq: '자주 묻는 질문', columns: '관련 칼럼',
    rules: '방송 규칙',
  },
  en: {
    unofficial: 'Unofficial fan guide', unofficialBody: 'PUZZLTHINK put this page together from news reports, with no connection to the broadcaster, the producers or the cast. Details may change with official announcements.',
    facts: 'What is known so far', factHead: ['Item', 'Details', 'Source'], picks: 'Games to play on PUZZLTHINK', faq: 'FAQ', columns: 'Related columns',
    rules: 'Show rules',
  },
} as const;

export default async function UpcomingShowPage({ show, locale }: { show: UpcomingShow; locale: string }) {
  const loc = showLocale(locale);
  const ui = SHOW_UI[loc];
  const u = UI[loc];
  const s = show[loc];
  const path = upcomingPath(show);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const columns = show.columns.map((slug) => articleBySlug(slug)).filter((a) => a !== null);
  // A thin banner under the 목차, the in-article unit after the first section, then a thin banner after every 2nd
  // section from there (SectionAd); never after the last one (the picks list, with 플레이 buttons, follows).
  const adAfter = sectionAdSpots(s.sections.length + 1).map((i) => i - 1);
  const toc = [
    { id: 'facts', title: u.facts },
    ...s.sections.map((x) => ({ id: x.id, title: x.title })),
    { id: 'picks', title: u.picks },
    { id: 'faq', title: u.faq },
    ...(columns.length ? [{ id: 'columns', title: u.columns }] : []),
    { id: 'sources', title: ui.sources },
  ];

  return (
    <main className="min-h-screen bg-[#0a0b10] px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: show.color }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        {
          '@type': 'Article', headline: s.title, description: s.meta.description, inLanguage: locale, url: `${SITE_URL}/${locale}${path}`, image: thumbImages(locale, path),
          dateModified: show.updated, author: { '@type': 'Organization', name: 'PUZZLTHINK' }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL },
          about: { '@type': 'TVSeries', name: s.name, ...(show.premiere ? { startDate: show.premiere } : {}) },
        },
        { '@type': 'FAQPage', mainEntity: s.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: ui.section, path: SECTION_PATH }, { name: s.name, path }]),
      ] }} />
      <article className="relative mx-auto max-w-3xl">
        <SideStickyAd />
        <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-white/45">
          <Link href={SECTION_PATH} className="hover:text-white">{ui.section}</Link>
        </nav>
        <p className="mt-6 font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">{show.status[loc].toUpperCase()}</p>
        <h1 className="mt-2 break-keep text-[34px] font-black leading-tight tracking-[-0.05em] sm:text-5xl">{s.title}</h1>
        <p className="mt-3 break-keep text-lg font-black text-white/80 sm:text-xl">{rich(s.lead)}</p>
        <ArticleViews section="show" slug={show.slug} locale={locale} className="mt-3" />

        <aside className="mt-6 rounded-[16px] border border-(--accent)/40 bg-(--accent)/[0.06] p-4">
          <p className="text-xs font-black text-(--accent)">{u.unofficial}</p>
          <p className="mt-1 break-keep text-[13px] leading-6 text-white/60">{u.unofficialBody}</p>
        </aside>

        <div className="mt-6 space-y-4">{s.intro.map((p, i) => <p key={i} className={`${prose} text-white/60`}>{rich(p)}</p>)}</div>

        <nav className={`mt-8 p-5 ${card}`} aria-label={ui.toc}>
          <p className="text-[11px] font-black tracking-[0.14em] text-white/40">{ui.toc}</p>
          <ol className="mt-3 space-y-1.5 text-sm font-bold">
            {toc.map((item, i) => (
              <li key={item.id}><a href={`#${item.id}`} className="text-white/70 hover:text-(--accent)"><span className="mr-2 font-mono text-(--accent)">{String(i + 1).padStart(2, '0')}</span>{item.title}</a></li>
            ))}
          </ol>
        </nav>

        <SectionAd />

        <section id="facts" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{u.facts}</h2>
          {/* A definition list rather than a table: three columns do not fit 375px, and rows read as label → value. */}
          <dl className={`mt-6 divide-y divide-white/[0.07] ${card}`}>
            {s.facts.map(([label, value, source]) => (
              <div key={label} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[96px_1fr] sm:gap-4">
                <dt className="text-xs font-black text-(--accent) sm:pt-0.5">{label}</dt>
                <dd className="min-w-0">
                  <p className="break-keep text-sm leading-6 text-white/75">{rich(value)}</p>
                  {source && source !== '—' && <p className="mt-0.5 text-[11px] font-bold text-white/35">{u.factHead[2]} · {source}</p>}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {s.sections.map((x, i) => (
          <div key={x.id}>
            <Section section={x} />
            {i === 0 ? <AdSlot placement="articleMid" tone="dark" className="mt-14" /> : adAfter.includes(i) && <SectionAd />}
          </div>
        ))}

        <section id="picks" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{u.picks}</h2>
          {show.pickGroups.map((group) => (
            <div key={group.id} id={`picks-${group.id}`} className="mt-8 scroll-mt-20">
              <h3 className="break-keep text-lg font-black">{group.title[loc]}</h3>
              <p className="mt-1.5 break-keep text-sm leading-7 text-white/55">{group.lead[loc]}</p>
              <ul className="mt-4 space-y-3">
                {group.picks.map((pick) => {
                  const site = pick.site ? GAMES.find((g) => g.id === pick.site) : undefined;
                  const found = pick.page ? gameBySlugs(pick.page.show, pick.page.game) : null;
                  const name = found ? found.game[loc].name : site ? tc(site.id) : '';
                  return (
                    <li key={`${pick.site ?? ''}${pick.page?.game ?? ''}`} data-play-game={pick.site} className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center ${card}`}>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-white/45">{pick.tag[loc]}</p>
                        <p className="mt-0.5 text-lg font-black">{found ? <Link href={gamePath(found.show, found.game)} className="hover:text-(--accent)">{name}</Link> : name}</p>
                        <p className="mt-1 break-keep text-sm leading-6 text-white/55">{pick.note[loc]}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2 self-start sm:flex-col sm:items-stretch sm:self-center">
                        {site && <Link href={site.href} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-(--accent) px-4 py-2 text-xs font-black text-black/85 hover:brightness-110"><Play size={12} fill="currentColor" />{ui.play}</Link>}
                        {found && <Link href={gamePath(found.show, found.game)} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-black text-white/75 hover:border-white/40 hover:text-white">{u.rules}</Link>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>

        {/* The picks above end in 지금 플레이 / 방송 규칙 buttons: a clear band keeps them ~150px away. */}
        <AdSlot placement="list" tone="dark" className="pt-36" />

        <section id="faq" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{u.faq}</h2>
          <div className="mt-6 space-y-3">
            {s.faq.map((f) => (
              <details key={f.q} className={`group p-5 ${card}`}>
                <summary className="cursor-pointer list-none break-keep font-black marker:hidden">{f.q}</summary>
                <p className="mt-2 break-keep text-sm leading-7 text-white/60">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {columns.length > 0 && (
          <section id="columns" className="mt-16 scroll-mt-20">
            <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{u.columns}</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {columns.map((a) => (
                <li key={a.slug} className={`flex flex-col p-5 ${card}`}>
                  <Link href={articlePath(a.slug)} className="flex items-start gap-2 break-keep font-black hover:text-(--accent)"><BookOpen size={14} className="mt-1 shrink-0 text-(--accent)" />{a[loc].title}</Link>
                  <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/55">{a[loc].summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="sources" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{ui.sources}</h2>
          <ul className="mt-4 space-y-2">
            {show.sources.map((src) => (
              <li key={src.label.ko} className="break-keep text-sm leading-6 text-white/60">
                {src.url ? <a href={src.url} rel="nofollow noopener" target="_blank" className="inline-flex items-center gap-1 hover:text-white">{src.label[loc]}<ExternalLink size={12} className="shrink-0" /></a> : src.label[loc]}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] font-bold text-white/35">{ui.updated} · {show.updated}</p>
        </section>

        <ArticleEngage section="show" slug={show.slug} locale={locale} title={s.title} path={path} />

        <Link href={SECTION_PATH} className="mt-12 inline-block text-sm font-black text-(--accent) hover:underline">← {ui.allShows}</Link>
        <p className="mt-14 text-[11px] leading-5 text-white/30">{s.disclaimer}</p>
      </article>
    </main>
  );
}
