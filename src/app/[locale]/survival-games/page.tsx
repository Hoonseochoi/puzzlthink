// /survival-games: the 두뇌 서바이벌 예능 hub — every written show grouped by the year it was first released (newest
// first), each with its network, release dates, game count and how many of its games are playable here; then the show
// games the site has made playable, and any shows still to be written up. Built from the registry alone, so a show
// added to SHOW_LIST appears here with no change to this file.
import { Fragment } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { ListViews } from '@/components/article/ArticleViews';
import AdBand, { adRuns } from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import { card, prose, rich } from '@/components/guide/GuideBlocks';
import { SHOW_UI } from '@/components/shows/ui';
import { SECTION_PATH, SHOWS_BY_YEAR, SHOWS_PLANNED, SHOWS_UPCOMING, SHOWS_WRITTEN, gamePath, playableCount, showLocale, showPath, upcomingPath } from '@/content/shows';
import type { Show } from '@/content/shows/types';
import { GAMES } from '@/lib/gameCatalog';
import { SITE_URL, breadcrumbJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

const COPY = {
  ko: {
    metaTitle: (shows: string) => `두뇌 서바이벌 게임 정리 — ${shows}${shows.endsWith('방송') ? '' : ' 방송'} 게임 규칙`,
    metaDescription: (shows: string, games: number) => `${shows}에 나온 게임 ${games}개를 방송 연도별로 정리했어요. 게임마다 인원·준비물, 진행 순서, 승리 조건, 예외 규칙과 승부를 가르는 지점, 비슷한 보드게임을 담았어요.`,
    keywords: ['두뇌 서바이벌 게임', '두뇌 서바이벌 예능', '두뇌 서바이벌 게임 규칙', '방송 보드게임'],
    eyebrow: 'BRAIN SURVIVAL SHOWS', title: '두뇌 서바이벌 게임 정리',
    lead: '방송에서 본 그 게임, 규칙부터 승부처까지 한 페이지에.',
    stats: (shows: number, games: number, playable: number) => [`방송 ${shows}개`, `게임 ${games}개`, `바로 플레이 ${playable}개`],
    intro: [
      '두뇌 서바이벌 예능은 출연자들이 제작진이 새로 만든 게임으로 겨루고, 진 사람이 차례로 떠나는 방송이에요. 국내에서는 2013년 tvN 「더 지니어스」가 이 장르를 널리 알렸고, 요즘은 넷플릭스·티빙·웨이브 같은 OTT가 시즌제로 이어 가고 있어요.',
      '뼈대는 방송마다 닮았어요. 여럿이 함께하는 메인 게임에서 하위권이 갈리고, 그중 누군가는 1:1 승부(데스매치·감옥 매치 등 이름은 방송마다 달라요)에서 살아남아야 해요. 게임 자체는 **경매·베팅·추리·기억·추상전략**처럼 보드게임에서 익숙한 원리를 새로 엮은 것이 많아서, 방송을 보지 않았어도 규칙만으로 충분히 재미있어요.',
      '여기서는 게임마다 한 페이지씩 **인원·준비물 → 진행 순서 → 승리 조건 → 예외 규칙** 순서로 다시 정리하고, 규칙만 보고 따져 본 "승부를 가르는 지점"과 같은 원리의 보드게임을 덧붙였어요. 누가 이기고 탈락했는지는 적지 않아요. PUZZLTHINK에서 만든 게임은 바로 플레이할 수 있게 연결했어요.',
    ],
    years: '연도별 보기', year: (y: number) => `${y}년`, showsIn: (n: number) => `방송 ${n}개`,
    upcoming: '공개 예정 방송', upcomingLead: '게임이 아직 공개되지 않은 방송이에요. 보도로 확인된 정보와, 관련 출연자가 직접 둔 게임을 먼저 정리했어요. 비공식 팬 가이드예요.',
    upcomingMore: '공개 전 정보 보기',
  },
  en: {
    metaTitle: (shows: string) => `Brain-survival show games — ${shows}: every game explained`,
    metaDescription: (shows: string, games: number) => `The ${games} games of ${shows}, grouped by year. Each game: players and components, how a round goes, how to win, edge cases, what decides it, and similar board games.`,
    keywords: ['Korean brain survival show games', 'Korean survival game shows', 'game show board games'],
    eyebrow: 'BRAIN SURVIVAL SHOWS', title: 'Brain-survival show games',
    lead: 'The game you saw on the show — rules to the deciding moves, on one page.',
    stats: (shows: number, games: number, playable: number) => [`${shows} shows`, `${games} games`, `${playable} playable here`],
    intro: [
      'A Korean brain-survival show puts its cast through games the producers invented, and players leave one by one as they lose. tvN’s The Genius (2013) made the format popular in Korea; today streaming services such as Netflix, TVING and Wavve carry it on in seasons.',
      'Most shows share a skeleton: a main game played by many sorts out the bottom places, and someone from there must survive a one-on-one match (a death match, prison match and so on — each show names it differently). The games themselves mostly recombine ideas familiar from board games — **auctions, betting, deduction, memory, abstract strategy** — so the rules are fun on their own even if you never saw the show.',
      'Each game gets a page laid out as **players and components → how a round goes → how to win → edge cases**, then what really decides it (reasoned from the rules alone) and board games built on the same idea. No page says who won or was eliminated. Games that PUZZLTHINK has built link straight to a playable version.',
    ],
    years: 'Browse by year', year: (y: number) => `${y}`, showsIn: (n: number) => `${n} show${n === 1 ? '' : 's'}`,
    upcoming: 'Coming soon', upcomingLead: 'Shows whose games are not public yet: what reports confirm, and games the people involved played themselves. Unofficial fan guides.',
    upcomingMore: 'What we know so far',
  },
} as const;

/** The shows written so far, for the title and description: they always say exactly what the section covers. */
function covered(loc: 'ko' | 'en') {
  const names = SHOWS_WRITTEN.map((s) => s.short[loc]);
  const list = names.length <= 3 ? names.join(loc === 'ko' ? '·' : ', ') : `${names.slice(0, 3).join(loc === 'ko' ? '·' : ', ')}${loc === 'ko' ? ` 외 ${names.length - 3}개 방송` : ` and ${names.length - 3} more shows`}`;
  return { list, games: SHOWS_WRITTEN.reduce((n, s) => n + s.games.length, 0) };
}

/** '2026.01.28 – 04.01', or with the end year when the run crosses a year. */
function airedRange(show: Show) {
  const { start, end } = show.aired;
  const s = start.replace(/-/g, '.');
  if (!end || end === start) return s;
  return `${s} – ${(end.slice(0, 4) === start.slice(0, 4) ? end.slice(5) : end).replace(/-/g, '.')}`;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const loc = showLocale(locale);
  const c = COPY[loc];
  const { list, games } = covered(loc);
  return pageMetadata({ locale, path: SECTION_PATH, title: c.metaTitle(list), description: c.metaDescription(list, games), keywords: [...c.keywords, ...SHOWS_UPCOMING.flatMap((s) => s[loc].meta.keywords.slice(0, 2)), ...SHOWS_WRITTEN.flatMap((s) => s[loc].meta.keywords.slice(0, 2))] });
}

export default async function SurvivalGamesHub({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = showLocale(locale);
  const c = COPY[loc];
  const ui = SHOW_UI[loc];
  const tc = await getTranslations({ locale, namespace: 'Common' });
  // A unit every 7 shows (about two and a half phone screens of cards), between or inside the years, and one halfway
  // down the playable-games list (src/components/AdBand.tsx).
  const yearOffsets = SHOWS_BY_YEAR.map((_, i) => SHOWS_BY_YEAR.slice(0, i).reduce((n, y) => n + y.shows.length, 0));
  const showTotal = SHOWS_BY_YEAR.reduce((n, y) => n + y.shows.length, 0);
  const playable = SHOWS_WRITTEN.flatMap((show) => show.games.filter((g) => g.site).map((g) => ({ show, game: g, site: GAMES.find((x) => x.id === g.site)! })));
  const { list, games } = covered(loc);

  return (
    <main className="min-h-screen bg-[#0a0b10] px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: '#ff5d6c' }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription(list, games), inLanguage: locale, url: `${SITE_URL}/${locale}${SECTION_PATH}`, image: thumbImages(locale, SECTION_PATH),
          mainEntity: { '@type': 'ItemList', itemListElement: [...SHOWS_UPCOMING.map((show) => ({ name: show[loc].name, path: upcomingPath(show) })), ...SHOWS_WRITTEN.map((show) => ({ name: show[loc].name, path: showPath(show) }))].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: `${SITE_URL}/${locale}${x.path}` })) } },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: SECTION_PATH }]),
      ] }} />
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-xs font-bold text-white/45 hover:text-white">← PUZZLTHINK</Link>
        <p className="mt-6 font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">{c.eyebrow}</p>
        <h1 className="mt-2 break-keep text-4xl font-black tracking-[-0.05em] sm:text-5xl">{c.title}</h1>
        <p className="mt-3 break-keep text-lg font-black text-white/80 sm:text-xl">{c.lead}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {c.stats(SHOWS_WRITTEN.length, games, playable.length).map((s) => <li key={s} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-black text-white/70">{s}</li>)}
        </ul>
        <div className="mt-6 max-w-3xl space-y-4">{c.intro.map((p, i) => <p key={i} className={`${prose} text-white/60`}>{rich(p)}</p>)}</div>

        {SHOWS_UPCOMING.length > 0 && (
          <section id="upcoming" className="mt-10 scroll-mt-20">
            <h2 className="flex items-baseline gap-3 border-b border-white/10 pb-2 text-2xl font-black tracking-[-0.03em]">{c.upcoming}<span className="text-xs font-bold text-white/40">{c.showsIn(SHOWS_UPCOMING.length)}</span></h2>
            <p className="mt-3 break-keep text-sm leading-7 text-white/50">{c.upcomingLead}</p>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {SHOWS_UPCOMING.map((show) => (
                <li key={show.slug} className={`flex flex-col p-5 ${card}`} style={{ ['--accent' as string]: show.color }}>
                  <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-(--accent)">{show.status[loc].toUpperCase()}</p>
                  <h3 className="mt-1.5 break-keep text-xl font-black tracking-[-0.03em]"><Link href={upcomingPath(show)} className="hover:text-(--accent)">{show[loc].name}</Link></h3>
                  <ListViews section="show" slug={show.slug} locale={locale} className="mt-1" />
                  <p className="mt-2.5 break-keep text-sm leading-6 text-white/60">{show[loc].summary}</p>
                  <Link href={upcomingPath(show)} className="mt-auto flex items-center gap-2 pt-4 text-sm font-black text-(--accent) hover:underline">{c.upcomingMore}<span aria-hidden>→</span></Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav aria-label={c.years} className="mt-10">
          <p className="text-[11px] font-black text-white/40">{c.years}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {SHOWS_BY_YEAR.map(({ year, shows }) => (
              <li key={year}><a href={`#y${year}`} className="inline-flex items-baseline gap-1 rounded-full border border-white/12 px-3 py-1.5 text-xs font-black text-white/75 hover:border-(--accent)/60 hover:text-white">{year}<span className="text-[10px] font-bold text-white/35">{shows.length}</span></a></li>
            ))}
          </ul>
        </nav>

        {SHOWS_BY_YEAR.map(({ year, shows }, yi) => {
          const runs = adRuns(shows, yearOffsets[yi], 7, showTotal);
          return (
          <Fragment key={year}>
          {/* The band clears the last card's link above; below it, a year title or a card's network line (text). */}
          {runs[0].bandBefore && <AdBand tone="dark" className="pb-8 pt-36" />}
          <section id={`y${year}`} className="mt-12 scroll-mt-20">
            <h2 className="flex items-baseline gap-3 border-b border-white/10 pb-2 text-2xl font-black tracking-[-0.03em]">{c.year(year)}<span className="text-xs font-bold text-white/40">{c.showsIn(shows.length)}</span></h2>
            {runs.map((run, ri) => (
            <Fragment key={ri}>
            {ri > 0 && <AdBand tone="dark" className="pb-28 pt-36" />}
            <ul className={`${ri ? 'mt-4' : 'mt-5'} grid gap-4 sm:grid-cols-2`}>
              {run.items.map((show) => {
                const s = show[loc];
                const live = show.games.filter((g) => g.site);
                return (
                  <li key={show.slug} className={`flex flex-col p-5 ${card}`} style={{ ['--accent' as string]: show.color }}>
                    <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-(--accent)">{show.network[loc].toUpperCase()} · {ui.episodes(show.episodes)}</p>
                    <h3 className="mt-1.5 break-keep text-xl font-black tracking-[-0.03em]"><Link href={showPath(show)} className="hover:text-(--accent)">{s.name}</Link></h3>
                    <ListViews section="show" slug={show.slug} locale={locale} className="mt-1" />
                    <p className="mt-1 font-mono text-[11px] text-white/45">{ui.aired} {airedRange(show)}</p>
                    <p className="mt-2.5 break-keep text-sm leading-6 text-white/60">{s.summary}</p>
                    {live.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {live.map((g) => (
                          <li key={g.slug} data-play-game={g.site}><Link href={gamePath(show, g)} className="inline-flex items-center gap-1 rounded-full border border-(--accent)/50 px-2.5 py-1 text-[11px] font-bold text-white/85 hover:text-white"><Play size={9} fill="currentColor" className="text-(--accent)" />{g[loc].name}</Link></li>
                        ))}
                      </ul>
                    )}
                    <Link href={showPath(show)} className="mt-auto flex items-center gap-2 pt-4 text-sm font-black text-(--accent) hover:underline">
                      {ui.gameCount(show.games.length)}<span className="text-white/25">·</span><span className={playableCount(show) ? '' : 'text-white/40'}>{ui.playableCount(playableCount(show))}</span><span aria-hidden>→</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            </Fragment>
            ))}
          </section>
          </Fragment>
          );
        })}

        <section className="mt-16">
          <h2 className="text-2xl font-black tracking-[-0.03em]">{ui.playableAll}</h2>
          {adRuns(playable, 0, Math.max(12, Math.ceil(playable.length / 2)), playable.length).map((run, ri) => (
          <Fragment key={ri}>
          {/* Rows carry links on both sides, so the band clears them by padding alone. */}
          {ri > 0 && <AdBand tone="dark" className="pb-36 pt-36" />}
          <ul className={`${ri ? 'mt-3' : 'mt-5'} grid gap-3 sm:grid-cols-2`}>
            {run.items.map(({ show, game, site }) => (
              <li key={`${show.slug}/${game.slug}`} data-play-game={game.site} className={`flex items-center gap-3 p-4 ${card}`}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: site.color }} />
                <div className="min-w-0 flex-1">
                  <Link href={gamePath(show, game)} className="font-black hover:underline">{game[loc].name}</Link>
                  <p className="text-[11px] font-bold text-white/40">{show[loc].name} · {game.when[loc]}</p>
                </div>
                <Link href={site.href} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-black text-white/85 hover:bg-white/20"><Play size={11} fill="currentColor" />{tc(site.id)}</Link>
              </li>
            ))}
          </ul>
          </Fragment>
          ))}
        </section>

        {SHOWS_PLANNED.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-black tracking-[-0.03em]">{ui.planned}</h2>
          <p className="mt-2 break-keep text-sm leading-7 text-white/50">{ui.plannedNote}</p>
          <ul className="mt-5 divide-y divide-white/[0.07] rounded-[18px] border border-white/10">
            {SHOWS_PLANNED.map((p) => (
              <li key={p.name.ko} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3.5">
                <span className="font-bold text-white/75">{p.name[loc]}</span>
                <span className="font-mono text-xs text-white/40">{p.network[loc]} · {p.released.replace('-', '.')}</span>
              </li>
            ))}
          </ul>
        </section>
        )}
      </div>
    </main>
  );
}
