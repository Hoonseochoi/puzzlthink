// /shows (방송별 게임): the second home page, for people who come from the shows. A hero with one door per show, a switch
// that stays on screen, then a world per show (its own scene, lettering, colours and card frame) with its seasons, the
// games to play as picture cards, the articles that fit, and the rest as a rule list; other shows follow, smaller.
// Which game was on which show, and which article belongs where, comes from src/content/showHub.ts (the show and article
// registries), so a new game or article joins by itself. The archive (/survival-games) keeps the rules of every show.
import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import SideStickyAd from '@/components/SideStickyAd';
import { planAds, type Block } from '@/components/showHub/adPlan';
import { SHOW_HUB_CSS } from '@/components/showHub/css';
import { Emblem } from '@/components/showHub/Emblems';
import { AgainRow, GameCard, Lettering, Pips, ReadRow, RuleList, Tile } from '@/components/showHub/Parts';
import Scene from '@/components/showHub/Scenes';
import ShowSwitch, { type SwitchItem } from '@/components/showHub/ShowSwitch';
import { SHOWS_HUB_PATH, buildWorlds, otherShows, type PlayCard, type SeasonBlock, type WorldBlock } from '@/content/showHub';
import { SECTION_PATH, SHOWS_UPCOMING, SHOWS_WRITTEN, showLocale, showPath, upcomingPath } from '@/content/shows';
import type { ShowLocale } from '@/content/shows/types';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { PUZZLE_CRIME_EPISODES, PUZZLE_CRIME_PATH } from '@/lib/puzzleCrime';
import { SITE_URL, breadcrumbJsonLd, faqJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

const COPY = {
  ko: {
    metaTitle: '방송별 게임 — 데블스플랜3·더 지니어스·소사이어티 게임 바로 하기',
    metaDescription: (n: number) => `데블스플랜3·2·1, 더 지니어스 시즌 1~4, 소사이어티 게임, 피의 게임, 더 타임 호텔에 나온 게임을 방송과 시즌별로 모았어요. 벽바둑, 히든 워드, 흑과 백, 십이장기 등 ${n}개를 설치 없이 무료로 하고, 나머지는 규칙으로 볼 수 있어요.`,
    keywords: ['방송별 게임', '데블스플랜3 게임', '데블스플랜 게임', '더지니어스 게임', '소사이어티게임', '피의 게임', '더 타임 호텔 게임', '두뇌 서바이벌 게임'],
    kicker: '방송별 게임', title: '어떤 방송 보고 오셨어요?',
    lead: (n: number) => `방송에 나온 게임 ${n}개를 시즌별로 모았어요. 문을 골라 들어가면 바로 할 수 있어요.`,
    play: (n: number) => `${n}개 플레이`, switchLabel: '방송 고르기', more: '그 밖',
    season: (n: number) => `SEASON ${n}`,
    pips: (on: number, all: number) => (on ? <>게임 {all}개 중 <b className="text-[color:var(--hot)]">{on}개</b>를 여기서 할 수 있어요</> : <>게임 {all}개를 규칙으로 정리했어요</>),
    again: '새 시즌에도 나온 게임', grown: '여기서 더 키운 게임 · 방송에는 안 나왔어요', grownFrom: (n: string) => `${n}에서 출발`, rulesNote: '규칙만 있어요',
    few: (n: number, all: number) => `방송 챌린지 ${all}개 대부분이 몸으로 겨루는 팀 대항전이라, 웹에서 할 수 있는 건 아직 ${n}개예요. 나머지는 규칙으로 읽고, 아래에서 비슷한 게임을 해 보세요.`,
    similar: '머리 쓰는 방식이 비슷한 게임', similarNote: '이 방송에 나온 게임은 아니에요. PUZZLTHINK에 있는 게임 중에서 골랐어요.',
    moreTitle: '그 밖의 방송', moreLead: '피의 게임부터 더 타임 호텔까지, 다른 두뇌 서바이벌에 나온 게임이에요.',
    rulesOf: (n: number) => `규칙 ${n}개`, onlyRules: '규칙으로 볼 수 있는 방송', crime: '추리·방탈출 방송을 좋아한다면', crimeTitle: '퍼즐 크라임', crimeText: '크라임씬, 대탈출, 여고추리반, 미스터리 수사단처럼 현장을 뒤지고 단서를 맞추는 오리지널 게임이에요. 방송에 나온 게임은 아니에요.', soon: '곧 시작하는 방송',
    archive: '서바이벌 게임 정리', archiveSub: (s: number, g: number) => `방송 ${s}편, 게임 ${g}개의 규칙을 한곳에서`,
    faqTitle: '자주 묻는 질문',
    faq: (dp: [number, number]) => [
      { q: '데블스플랜3에 나온 게임은 어디서 할 수 있나요?', a: `이 페이지의 데블스 플랜 시즌 3에서 바로 할 수 있어요. 방송에 나온 게임 ${dp[1]}개 중 ${dp[0]}개가 있고, 설치나 결제 없이 휴대폰과 PC 브라우저에서 열려요.` },
      { q: '더 지니어스 게임을 혼자서도 할 수 있나요?', a: '네. 흑과 백, 인디언 포커, 십이장기 같은 데스매치 게임은 AI와 혼자 둘 수 있고, 링크를 보내 친구와 둘 수도 있어요.' },
      { q: '방송과 규칙이 같은가요?', a: '방송에 나온 규칙을 바탕으로 만들었어요. 웹에서 하기 좋게 바꾼 부분은 각 게임의 방송 규칙 페이지에 적어 뒀어요.' },
      { q: '방송사에서 만든 공식 사이트인가요?', a: '아니요. PUZZLTHINK는 방송사나 제작사와 관계없는 비공식 팬 사이트예요. 이 페이지의 그림과 글씨도 직접 만든 거예요.' },
    ],
  },
  en: {
    metaTitle: 'Games by TV Show — Play The Devil’s Plan, The Genius and Society Game',
    metaDescription: (n: number) => `Every game from The Devil’s Plan seasons 1–3, The Genius seasons 1–4, The Society Game, The Bloody Game and The Time Hotel, sorted by show and season. Play ${n} of them free in your browser, from Wall Go to Black and White, and read the rules of the rest.`,
    keywords: ['games by TV show', "Devil's Plan games", "Devil's Plan season 3 games", 'The Genius games', 'Society Game', 'The Bloody Game', 'The Time Hotel', 'Korean survival show games'],
    kicker: 'Games by show', title: 'Which show brought you here?',
    lead: (n: number) => `${n} games you saw on screen, sorted by show and season. Pick a door and start playing.`,
    play: (n: number) => (n === 1 ? '1 to play' : `${n} to play`), switchLabel: 'Pick a show', more: 'More',
    season: (n: number) => `SEASON ${n}`,
    pips: (on: number, all: number) => (on ? <><b className="text-[color:var(--hot)]">{on}</b> of {all} games playable here</> : <>All {all} games, explained</>),
    again: 'Also in a later season', grown: 'Grown from these games here, not on the show', grownFrom: (n: string) => `from ${n}`, rulesNote: 'rules only',
    few: (n: number, all: number) => `Most of the ${all} challenges were physical team events, so only ${n === 1 ? 'one is' : `${n} are`} playable in a browser so far. Read the rules of the others, or try the similar games below.`,
    similar: 'Games that think the same way', similarNote: 'These were not on the show. They are our picks from the rest of PUZZLTHINK.',
    moreTitle: 'More shows', moreLead: 'From The Bloody Game to The Time Hotel: games from other brain-survival shows.',
    rulesOf: (n: number) => `${n} rule pages`, onlyRules: 'Shows to read about', crime: 'If you like mystery and escape shows', crimeTitle: 'Puzzle Crime', crimeText: 'Our own game of searching a scene and piecing clues together, for fans of shows like Crime Scene, Great Escape and Agents of Mystery. It was not on any of them.', soon: 'Coming up',
    archive: 'The show rules archive', archiveSub: (s: number, g: number) => `${g} games from ${s} seasons and shows, explained`,
    faqTitle: 'Questions people ask',
    faq: (dp: [number, number]) => [
      { q: "Where can I play the games from The Devil's Plan season 3?", a: `Right here, under The Devil’s Plan, season 3. ${dp[0]} of the season’s ${dp[1]} games are playable in a phone or desktop browser, with nothing to install and nothing to pay.` },
      { q: 'Can I play the games from The Genius alone?', a: 'Yes. Death-match games such as Black and White, Indian Poker and Twelve Janggi have an AI opponent, and you can also send a friend a link and play each other.' },
      { q: 'Are the rules the same as on the show?', a: 'They are based on the rules as aired. Where we changed something to make it work in a browser, the game’s “TV rules” page says so.' },
      { q: 'Is this an official site?', a: 'No. PUZZLTHINK is an unofficial fan site with no ties to the broadcasters or producers. The art and lettering on this page are our own.' },
    ],
  },
} as const;

/** How the cards of one row are laid out, so that phones (2 across) and desktops (4 across) both fill their rows. */
function layout(n: number, i: number): { big: boolean; className: string } {
  if (n % 2 === 0) return { big: false, className: n % 4 === 2 && i < 2 ? 'lg:col-span-2' : '' };
  if (i > 0) return { big: false, className: '' };
  return { big: true, className: n === 1 ? 'col-span-2 lg:col-span-4 lg:!flex-row lg:[&>.sh-pic]:!min-h-[270px] lg:[&>.sh-pic]:!flex-[2] lg:[&>.sh-body]:!flex-[3] lg:[&>.sh-body]:!p-8' : `col-span-2 ${n >= 5 && n % 4 === 1 ? 'lg:row-span-2' : ''}` };
}

/** A long row of cards in two parts, so an ad can stand between them; the second part is even, which fills its rows. */
const parts = (list: PlayCard[]): PlayCard[][] => { const n = list.length % 2 ? 5 : 6; return list.length >= 9 ? [list.slice(0, n), list.slice(n)] : [list]; };

/** The page's blocks in order with their rough heights, for the ad plan: a card row, an article or a rule row each. */
function blocksOf(worlds: WorldBlock[], others: number): Block[] {
  const cardRows = (n: number) => ({ phone: (n % 2 ? 390 : 0) + Math.floor(n / 2) * 240, desk: (n === 5 ? 2 : Math.ceil((n + (n % 2 ? 1 : 0)) / 4)) * 330 });
  const half = (n: number) => Math.ceil(n / 2);
  const out: Block[] = [];
  for (const w of worlds) {
    out.push({ key: w.id, phone: 690, desk: 780 });
    w.seasons.forEach((s) => {
      const k = s.show.slug, few = w.playable.length < 4 ? 6 : 3, rules = Math.min(s.rules.length, few + 1);
      out.push({ key: k, phone: 170, desk: 150, spot: 'pb-[30px]' });
      parts(s.play).forEach((p, j) => out.push({ key: `${k}-${j}`, ...cardRows(p.length), spot: j ? 'pb-[136px]' : undefined }));
      if (s.again.length) out.push({ key: `${k}-again`, phone: 40 + half(s.again.length) * 66, desk: 100 });
      if (s.grown.length) out.push({ key: `${k}-grown`, phone: 40 + half(s.grown.length) * 66, desk: 100 + (s.grown.length > 3 ? 66 : 0) });
      if (s.reads.length) out.push({ key: `${k}-reads`, phone: 60 + s.reads.length * 100, desk: 60 + half(s.reads.length) * 100, spot: 'pb-[94px]' });
      if (rules) out.push({ key: `${k}-rules`, phone: 60 + rules * 45 + 45, desk: 60 + half(rules) * 45 + 45, spot: 'pb-[94px]' });
    });
    if (w.similar.length) out.push({ key: `${w.id}-similar`, phone: 130 + half(w.similar.length) * 180, desk: 350, spot: 'pb-[24px]' });
  }
  out.push({ key: 'more', phone: 290 + others * 230, desk: 310 + half(others) * 200, spot: 'pb-[24px]' });
  out.push({ key: 'soon', phone: 640, desk: 330, spot: 'pb-[94px]' });
  out.push({ key: 'faq', phone: 420, desk: 420, spot: 'pb-[70px]' });
  return out;
}

const SHELL = 'mx-auto max-w-6xl px-4 sm:px-6 lg:px-8';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const loc = showLocale((await params).locale);
  const c = COPY[loc];
  return pageMetadata({ locale: loc, path: SHOWS_HUB_PATH, title: c.metaTitle, description: c.metaDescription(playableIds(loc).length), keywords: [...c.keywords] });
}

/** Every playable game of the page, once, in page order. */
const playableIds = (loc: ShowLocale): GameId[] => [...new Set([...buildWorlds(loc).flatMap((w) => w.playable), ...otherShows(loc).flatMap((o) => o.play.map((p) => p.id))])];

export default async function ShowsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = showLocale(locale), c = COPY[loc], ko = loc === 'ko';
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const th = await getTranslations({ locale, namespace: 'Home' });
  const worlds = buildWorlds(loc), others = otherShows(loc);
  const total = playableIds(loc);
  const name = (id: GameId) => tc(id);
  // a few games have no home-page line; their show summary stands in
  const desc = (card: PlayCard) => (th.has(`${card.id}Description`) ? th(`${card.id}Description`) : card.game[loc].summary);
  const hrefOf = (id: GameId) => GAMES.find((g) => g.id === id)?.href ?? '/';
  const dp3 = worlds[0].seasons[0];
  const faq = c.faq([dp3.play.length + dp3.again.length, dp3.show.games.length]);
  const items: SwitchItem[] = [...worlds.map((w) => ({ anchor: w.anchor, label: w.copy.name.replace(/^The /, ''), world: w.id })), { anchor: 'more', label: c.more, world: 'more' }];

  const crime = PUZZLE_CRIME_EPISODES[0];
  const playable = others.filter((o) => o.play.length);
  const plan = planAds(blocksOf(worlds, playable.length));
  /** The ad before a block, where the plan puts one. */
  const ad = (key: string, tone: 'light' | 'dark') => { const cls = plan.get(key); return cls ? <AdBand tone={tone} className={cls} /> : null; };

  const cards = (list: PlayCard[], season?: SeasonBlock) => (
    <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
      {list.map((card, i) => { const l = layout(list.length, i); return <GameCard key={card.id} card={card} show={season?.show} loc={loc} siteName={name(card.id)} desc={l.big ? desc(card) : undefined} big={l.big} className={l.className} />; })}
    </ul>
  );

  const seasonBlock = (w: WorldBlock, s: SeasonBlock, i: number) => {
    const on = s.play.length + s.again.length, k = s.show.slug, tone = w.id === 'society' ? 'light' : 'dark';
    return (
      <section key={s.show.slug} id={s.show.slug} aria-labelledby={`${s.show.slug}-t`} className={`scroll-mt-[136px] ${i ? 'pt-14' : 'pt-10'}`}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-[color:var(--line)] pb-4">
          <h3 id={`${s.show.slug}-t`} className="min-w-0">
            <span className={`sh-let f-${w.id} block text-[14px] tracking-[0.14em] text-[color:var(--hot)]`}>{c.season(s.no)}<span className="ml-2 font-sans text-[12px] font-extrabold tracking-normal text-[color:var(--sub)]">{s.year} · {s.show.network[loc]}</span></span>
            <span className={`sh-let f-${w.id} mt-1 block text-[32px] leading-[1.1] sm:text-[40px]`}>{s.title}</span>
          </h3>
          <Pips on={on} total={s.show.games.length} label={c.pips(on, s.show.games.length)} />
        </div>
        {s.play.length > 0 && parts(s.play).map((p, j) => <div key={j}>{ad(`${k}-${j}`, tone)}{cards(p, s)}</div>)}
        {s.again.length > 0 && <AgainRow cards={s.again} title={c.again} names={name} />}
        {s.grown.length > 0 && <AgainRow cards={s.grown.map((g) => ({ ...g, name: name(g.id), when: c.grownFrom(g.name) }))} title={c.grown} names={name} />}
        {ad(`${k}-reads`, tone)}
        <ReadRow articles={s.reads} title={w.copy.reads} loc={loc} world={w.id} uid={s.show.slug} />
        {ad(`${k}-rules`, tone)}
        <RuleList show={s.show} games={s.rules} loc={loc} title={w.copy.rules} note={c.rulesNote} head={w.playable.length < 4 ? 6 : 3} />
      </section>
    );
  };

  return (
    <main className="min-h-screen bg-[#0c0e0d]">
      <style dangerouslySetInnerHTML={{ __html: SHOW_HUB_CSS }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.metaTitle, description: c.metaDescription(total.length), inLanguage: loc, url: `${SITE_URL}/${loc}${SHOWS_HUB_PATH}`, image: thumbImages(loc, SHOWS_HUB_PATH),
          mainEntity: { '@type': 'ItemList', numberOfItems: total.length, itemListElement: total.map((id, i) => ({ '@type': 'ListItem', position: i + 1, name: name(id), url: `${SITE_URL}/${loc}${hrefOf(id)}` })) } },
        faqJsonLd(faq),
        breadcrumbJsonLd(loc, [{ name: 'PUZZLTHINK', path: '' }, { name: c.kicker, path: SHOWS_HUB_PATH }]),
      ] }} />

      {/* hero: one door per show */}
      <header className="relative overflow-hidden bg-[radial-gradient(80%_60%_at_50%_0%,#2b2f2c_0%,#141716_55%,#0c0e0d_100%)] text-[#f3f0e8]">
        <div className={`${SHELL} pb-7 pt-6 sm:pb-12 sm:pt-12`}>
          <h1 className="text-center">
            <span className="block text-[12.5px] font-black text-[#ffd36e] sm:text-[14px]">{c.kicker}</span>
            <span className="mt-1 block text-balance break-keep text-[27px] font-black leading-[1.15] tracking-[-0.055em] sm:text-[46px]">{c.title}</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md break-keep text-center text-[13.5px] sm:max-w-2xl font-medium leading-[21px] text-white/65 sm:text-[16px] sm:leading-7">{c.lead(total.length)}</p>
          <ul className="mx-auto mt-6 grid max-w-4xl grid-cols-3 gap-3 sm:mt-10 sm:gap-8">
            {worlds.map((w) => (
              <li key={w.id}>
                <a href={`#${w.anchor}`} className={`sh-door sh-door-${w.id} h-[232px] sm:h-[400px]`}>
                  <span className="sh-in">
                    <Scene world={w.id} uid={`door-${w.id}`} className="absolute inset-x-0 top-0 h-[74%] w-full sm:h-[78%]" />
                    <Emblem world={w.id} uid={`de-${w.id}`} className="absolute left-1/2 top-[27%] w-[74%] -translate-x-1/2 sm:top-[32%] sm:w-[52%]" />
                    <span className={`sh-${w.id} absolute inset-x-0 bottom-0 flex h-[35%] flex-col items-center justify-center gap-1 px-1 sm:h-[30%] sm:gap-2 ${w.id === 'society' ? 'border-t-[3px] border-[#16130f]' : ''}`}>
                      <Lettering world={w.id} text={w.copy.name.replace(/^The /, '')} stack className={`leading-[1.04] ${ko ? 'text-[19px] sm:text-[31px]' : 'text-[18px] sm:text-[29px]'}`} />
                      <span className="whitespace-nowrap text-[11px] font-black text-[color:var(--sub)] sm:text-[14px]">{c.play(w.playable.length)}</span>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <ShowSwitch items={items} label={c.switchLabel} />

      {worlds.map((w, wi) => (
        <div key={w.id}>
          <section id={w.anchor} aria-labelledby={`${w.anchor}-t`} className={`sh-${w.id} scroll-mt-[120px] pb-14`}>
            <div className="relative h-[290px] overflow-hidden sm:h-[430px]">
              <Scene world={w.id} uid={`sc-${w.id}`} className="absolute inset-0 h-full w-full" />
              {w.id !== 'society' && <span className={`absolute inset-x-0 bottom-0 h-24 ${w.id === 'devil' ? 'bg-[linear-gradient(180deg,transparent,#0f0406)]' : 'bg-[linear-gradient(180deg,transparent,#0a2a1e)]'}`} />}
              <Emblem world={w.id} uid={`em-${w.id}`} className="absolute bottom-3 left-1/2 w-[168px] -translate-x-1/2 sm:bottom-6 sm:w-[250px]" />
            </div>
            <div className={SHELL}>
              <div className={`relative flex flex-col items-center text-center ${w.id === 'society' ? '-mt-4' : 'mt-1'}`}>
                <h2 id={`${w.anchor}-t`}><Lettering world={w.id} text={w.copy.name} className={`leading-[1.08] ${ko ? 'text-[50px] sm:text-[84px]' : 'text-[42px] sm:text-[80px]'}`} /></h2>
                <p className="mt-3 text-[12.5px] font-black text-[color:var(--hot)]">{w.copy.kicker}</p>
                <p className="mt-1.5 max-w-xl break-keep text-[14px] font-medium leading-[23px] sm:text-[16px] sm:leading-7">{w.copy.lead}</p>
                {/* its seasons */}
                <ul className="mt-5 flex flex-wrap justify-center gap-2">
                  {w.seasons.map((s) => (
                    <li key={s.show.slug}><a href={`#${s.show.slug}`} className="flex min-h-11 items-center gap-1.5 rounded-[8px] border border-[color:var(--line)] bg-[color:var(--card)] px-3 text-[13px] font-black"><span className="text-[color:var(--hot)]">{ko ? `시즌 ${s.no}` : `S${s.no}`}</span>{s.title !== (ko ? `시즌 ${s.no}` : `Season ${s.no}`) && <span className="max-w-[120px] truncate">{s.title}</span>}</a></li>
                  ))}
                </ul>
              </div>
              {w.similar.length > 0 && <p className="mx-auto mt-6 max-w-xl break-keep border-l-4 border-[color:var(--hot)] bg-[color:var(--card)] px-3.5 py-3 text-[13.5px] font-bold leading-[21px]">{c.few(w.playable.length, w.total)}</p>}
              <div className="relative">
                {/* the page's one side ad (wide desktop windows), beside the longest and first show */}
                {/* 138: below the header (64) and the show switch stuck under it (58), so nothing covers the ad or its label */}
                {wi === 0 && <SideStickyAd top={138} />}
                {w.seasons.map((s, i) => <div key={s.show.slug}>{ad(s.show.slug, w.id === 'society' ? 'light' : 'dark')}{seasonBlock(w, s, i)}</div>)}
              </div>
              {ad(`${w.id}-similar`, 'light')}
              {w.similar.length > 0 && (
                <section className="pt-14">
                  <h3 className="text-[22px] font-black tracking-[-0.045em]">{c.similar}</h3>
                  <p className="mt-1 break-keep text-[13px] font-medium text-[color:var(--sub)]">{c.similarNote}</p>
                  <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
                    {w.similar.map((id) => (
                      <li key={id} data-play-game={id}>
                        <Link href={hrefOf(id)} className="block border-2 border-dashed border-[color:var(--ink)]/40 bg-white/50 p-1.5 transition active:scale-[.98]">
                          <span className="block aspect-[5/4] overflow-hidden bg-[color:var(--pic)]"><Tile id={id} title={name(id)} /></span>
                          <b className="block truncate px-0.5 pt-1.5 text-[14px] font-black tracking-[-0.03em]">{name(id)}</b>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </section>
        </div>
      ))}

      {/* every other show, smaller */}
      <div className="sh-more"><div className={SHELL}>{ad('more', 'light')}</div></div>
      <section id="more" aria-labelledby="more-t" className="sh-more scroll-mt-[120px] pb-20">
        <div className={SHELL}>
          <h2 id="more-t" className="pt-12 text-[30px] font-black tracking-[-0.055em] sm:text-[42px]">{c.moreTitle}</h2>
          <p className="mt-1.5 break-keep text-[14px] font-medium leading-[22px] text-[color:var(--sub)]">{c.moreLead}</p>
          <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
            {playable.map((o) => (
              <section key={o.key} aria-label={o.name} className="overflow-hidden rounded-[20px] bg-white p-3.5 ring-1 ring-black/10 sm:p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="flex min-w-0 items-center gap-2 text-[19px] font-black tracking-[-0.045em]"><i className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: o.color }} /><span className="truncate">{o.name}</span></h3>
                  <Link href={o.shows.length > 1 ? SECTION_PATH : showPath(o.shows[0])} data-play-hide="articles" className="flex min-h-11 shrink-0 items-center text-[12px] font-black text-black/50 hover:text-black">{c.rulesOf(o.total)}<ChevronRight size={13} /></Link>
                </div>
                <div className="mt-1"><AgainRow cards={o.play} names={name} /></div>
                {o.shows.length > 1 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5" data-play-hide="articles">
                    {o.shows.map((s) => <li key={s.slug}><Link href={showPath(s)} className="flex min-h-9 items-center rounded-full bg-[#f3f0e8] px-3 text-[12px] font-extrabold text-black/65 hover:text-black">{s.short[loc]}</Link></li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <Link href={PUZZLE_CRIME_PATH} className="mt-4 flex items-center gap-3.5 rounded-[20px] bg-[#17201e] p-3.5 text-white transition active:scale-[.99] sm:p-4">
            <Image src={crime.cover.src} alt="" width={crime.cover.w} height={crime.cover.h} sizes="80px" className="h-[104px] w-[72px] shrink-0 rounded-[12px] object-cover" />
            <span className="min-w-0 flex-1"><span className="block text-[12px] font-black text-[#ffd36e]">{c.crime}</span><b className="mt-0.5 block text-[19px] font-black tracking-[-0.045em]">{c.crimeTitle}</b><span className="mt-1 block break-keep text-[12.5px] font-medium leading-[18px] text-white/70">{c.crimeText}</span></span>
            <ChevronRight size={18} className="shrink-0 text-white/50" />
          </Link>

          {ad('soon', 'light')}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2" data-play-hide="articles">
            <div>
              <h3 className="text-[17px] font-black tracking-[-0.04em]">{c.soon}</h3>
              <ul className="mt-2.5 grid grid-cols-1 gap-2.5">
                {SHOWS_UPCOMING.map((s) => (
                  <li key={s.slug}>
                    <Link href={upcomingPath(s)} className="flex items-center gap-3 rounded-[16px] bg-[#17201e] p-4 text-white">
                      <i className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                      <span className="min-w-0 flex-1"><span className="block text-[11.5px] font-extrabold text-white/60">{s.status[loc]}</span><b className="block break-keep text-[15.5px] font-black tracking-[-0.03em]">{s[loc].name}</b></span>
                      <ChevronRight size={16} className="shrink-0 text-white/50" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[17px] font-black tracking-[-0.04em]">{c.onlyRules}</h3>
              <ul className="mt-1 sm:columns-2 sm:gap-8 [&>li]:break-inside-avoid">
                {others.filter((o) => !o.play.length).map((o) => (
                  <li key={o.key}><Link href={showPath(o.shows[0])} className="sh-rule-row"><BookOpen size={13} className="shrink-0 text-black/45" /><span className="min-w-0 flex-1 truncate text-[13.5px] font-bold">{o.name}</span><span className="text-[11px] font-medium text-black/50">{c.rulesOf(o.total)}</span></Link></li>
                ))}
              </ul>
            </div>
          </div>

          <Link href={SECTION_PATH} data-play-hide="articles" className="mt-8 flex items-center gap-3 rounded-[18px] bg-[#ffd36e] p-4 text-[#17201e]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#17201e] text-[#ffd36e]"><BookOpen size={19} /></span>
            <span className="min-w-0 flex-1"><b className="block text-[16px] font-black tracking-[-0.03em]">{c.archive}</b><span className="block break-keep text-[12.5px] font-bold text-black/60">{c.archiveSub(SHOWS_WRITTEN.length, SHOWS_WRITTEN.reduce((n, s) => n + s.games.length, 0))}</span></span>
            <ChevronRight size={18} className="shrink-0" />
          </Link>

          {ad('faq', 'light')}
          <section aria-labelledby="faq-t" className="mx-auto mt-12 max-w-3xl">
            <h2 id="faq-t" className="text-[20px] font-black tracking-[-0.045em]">{c.faqTitle}</h2>
            <div className="mt-2">
              {faq.map((f) => (
                <details key={f.q} className="sh-rules border-b border-black/10">
                  <summary className="flex min-h-[52px] items-center justify-between gap-3 text-[14.5px] font-extrabold">{f.q}<ChevronDown size={16} className="sh-chev shrink-0 transition" /></summary>
                  <p className="break-keep pb-4 text-[14px] leading-[23px] text-black/70">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 break-keep text-[12px] leading-[19px] text-black/55">{tc('unofficialNotice')}</p>
          </section>
        </div>
      </section>
    </main>
  );
}
