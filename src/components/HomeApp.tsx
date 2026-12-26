"use client";

/**
 * The home page on phones (and in the installed app): games first.
 * Profile strip (my icon, nickname, 피스 and 블랙피스) → 이어하기 → one swipeable event card → a news line that
 * swaps every few seconds → category chips → today's pick → every game as a picture tile, three across, with the
 * game's #1 under it and "[nickname] N위" on it. Wider screens keep the classic home (HomeClient).
 */
import { countPromo } from '@/lib/promoEvents';
import { type ComponentType, Fragment, type ReactNode, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Flame, Play, Skull } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { useAppGames, usePlayApp } from '@/components/playApp/usePlayApp';
import { hiddenGameOfPath } from '@/lib/playApp';
import { useAuth } from './AuthProvider';
import { Piece } from './CompetitionBoard';
import { SageToken } from './SageToken';
import { useWallet } from '@/lib/pieceWallet';
import { isHellNow } from '@/lib/hell';
import { BlackPiece } from './hell/BlackPiece';
import { useHallPodiums } from './HallPodium';
import IconCollectionLink from './IconCollectionLink';
import LabLink from './LabLink';
import JobLink from './job/JobLink';
import RankBlock from './merge2048/RankBlock';
import { FitTile } from './OpenMatchCard';
import StoneAvatar, { Stone } from './StoneAvatar';
import { AppTesterStrip } from './AppTesterInvite';
import { ShareEventStrip } from './ShareEvent';
import OriginalsRow from './OriginalsRow';
import HomeOriginalsStrip from './HomeOriginalsStrip';
import HomeShowsStrip from './HomeShowsStrip';
import OpenBar from './OpenBar';
import MastersBanner from './MastersBanner';
import { InvitesOffNote } from './OpenInvite';
import LiarHero from './hiddenWordLiar/LiarHero';
import { useSeasonCards } from '@/lib/useSeason';
import RegionHero from './slitherlink/region/RegionHero';
import NewGamesBanner from './NewGamesBanner';
import TowerBanner from './puzzleTower/TowerBanner';
import { CHANGED_TAG } from './changedTags';
import AdSlot from './AdSlot';
import SkinDecor from './BannerSkin';
import { NEW } from '@/lib/gameGroups';

import { SEASON_CARD, TODAY_PICK, CATS, newestGames, inCat, tint, shade, pushRecent, useMe, useRaces, useFeed, LiveFeed, MEDAL, PODIUM_STAT, TopOne, MyRank, useHomeEvents, type Cat } from './home/homeData';

// The classic web home (HomeWeb) reads these from here.
export { NEW, SEASON_CARD, TODAY_PICK, CATS, newestGames, inCat, tint, shade, pushRecent, useMe, useRaces, RacePodium, FEED_STYLE, useFeed, LiveFeed, MEDAL, PODIUM_STAT, TopOne, MyRank, useHomeEvents } from './home/homeData';
export type { Cat, Me, RaceRow, Races, FeedKind, FeedItem } from './home/homeData';

export default function HomeApp({ Preview, openMatch, Heading = 'h1' }: { Preview: ComponentType<{ id: GameId }>; openMatch: ReactNode; /** 'p' while the desktop layout (with its own h1) is in the same HTML */ Heading?: 'h1' | 'p' }) {
  const seasonCard = useSeasonCards();
  const t = useTranslations('Home');
  const th = useTranslations('HomeApp');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const { user, ready, nickname } = useAuth();
  const me = useMe(user?.id ?? null);
  const races = useRaces(user?.id ?? null);
  const myPiece = races.piece.find((r) => r.is_me), myBlack = races.black.find((r) => r.is_me);
  const wallet = useWallet(!!user);
  const podiums = useHallPodiums();
  const playApp = usePlayApp();
  const feed = useFeed().filter((item) => !(playApp && hiddenGameOfPath(item.href, GAMES))); // Google Play app: no hidden games
  const [cat, setCat] = useState<Cat>('all');
  const [ev, setEv] = useState(0);
  const games = useAppGames(); // without the games hidden in the Google Play app
  const newest = newestGames(games);
  const list = games.filter((g) => inCat(g, cat));
  // Today's pick is chosen by hand (TODAY_PICK); a category shows the first game of its list instead.
  const hero = cat === 'all' ? GAMES.find((g) => g.id === TODAY_PICK) ?? list[0] : list[0];
  // The grid skips the game shown big above it, except 슬리더링크 under the 지역대항전 hero (the event, not the game's own card).
  const rest = list.filter((g) => g !== hero || (cat === 'all' && hero.id === 'slitherlink'));
  const name = nickname?.trim() || '';
  const heroPodium = hero ? podiums?.get(hero.href) : undefined;

  const events = useHomeEvents(races);

  return (
    <div className="bg-[#f3f0e8] pb-10 text-[#17201e]">
      <Heading className="sr-only">{t('title1')} {t('title2')}</Heading>
      <p className="sr-only">{t('description1')} {t('description2')}</p>

      {/* profile strip: my icon and nickname, 피스 and 블랙피스 */}
      {ready && (
        <section className="px-4 pt-3">
          {user ? (
            <div className="flex items-center gap-2.5">
              <Link href={{ pathname: '/records', hash: 'my-icon' }} className="flex min-w-0 flex-1 items-center gap-2 active:scale-[.98]">
                <Stone name={name || 'me'} size={38} />
                <span className="min-w-0"><b className="block truncate text-[15px] font-black tracking-[-0.02em]">{name || th('noName')}</b><span className="flex items-center text-[10.5px] font-bold text-black/40">{th('myRecords')}<ChevronRight size={11} /></span></span>
              </Link>
              <Link href={{ pathname: '/records', hash: 'competition' }} className="flex shrink-0 flex-col items-center rounded-2xl bg-[#17201e] px-3 py-1.5 text-white active:scale-95" title={th('pieces')}>
                <span className="flex items-center gap-1 text-[13px] font-black text-[#ffd36e]"><Piece size={12} />{myPiece?.pieces ?? 0}</span>
                <span className="text-[9px] font-bold text-white/45">{myPiece ? th('piecesRank', { n: myPiece.rank }) : th('pieces')}</span>
              </Link>
              {!!wallet?.tokens && (
                <Link href={{ pathname: '/records', hash: 'competition' }} data-token-chip className="flex shrink-0 flex-col items-center rounded-2xl bg-[#2a1670] px-3 py-1.5 text-white ring-1 ring-[#b48cff]/40 active:scale-95" title={th('tokens')}>
                  <span className="flex items-center gap-1 text-[13px] font-black text-[#e3d8ff]"><SageToken size={14} />{wallet.tokens}</span>
                  <span className="text-[9px] font-bold text-white/45">{th('tokens')}</span>
                </Link>
              )}
              <Link href="/hell" className="flex shrink-0 flex-col items-center rounded-2xl bg-[#07060a] px-3 py-1.5 text-white ring-1 ring-[#ff3355]/40 active:scale-95" title={th('blackPieces')}>
                <span className="flex items-center gap-1 text-[13px] font-black text-[#ff5c77]"><BlackPiece size={12} glow={false} />{myBlack?.pieces ?? 0}</span>
                <span className="text-[9px] font-bold text-white/45">{myBlack ? th('blackRank', { n: myBlack.rank }) : th('blackPieces')}</span>
              </Link>
            </div>
          ) : (
            <Link href="/records" className="flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 ring-1 ring-black/10 active:scale-[.985]">
              <span className="flex items-center gap-1.5"><Piece size={14} /><BlackPiece size={14} glow={false} /></span>
              <span className="min-w-0 flex-1 break-keep text-[12px] font-black">{th('signInPitch')}</span>
              <span className="shrink-0 rounded-full bg-[#17201e] px-3 py-1.5 text-[11px] font-black text-white">{th('signIn')}</span>
            </Link>
          )}
        </section>
      )}

      {/* PUZZLTHINK ORIGINAL circles (owner 12/19: replaced the 이어하기 row) */}
      <HomeOriginalsStrip games={games} newIds={NEW} Preview={Preview} onOpen={pushRecent} />

      {/* events: one swipeable card, then the news line */}
      <section className="pt-3">
        <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 [scrollbar-width:none]"
          onScroll={(e) => { const el = e.currentTarget; setEv(Math.round(el.scrollLeft / (el.clientWidth - 22))); }}>
          {events.map((e) => (
            <Link key={e.key} href={e.hash ? { pathname: e.href, hash: e.hash } : e.href} onClick={() => { if (e.key.startsWith('puzzlecrime')) countPromo('banner_click', 'home'); }} className={`${'app' in e && e.app === 'only' ? 'play-only ' : ''}relative flex h-[150px] w-[calc(100%-22px)] shrink-0 snap-center items-stretch justify-between gap-2 overflow-hidden rounded-[22px] p-4 text-white active:scale-[.985]`} style={{ background: e.bg }}>
              <SkinDecor skin={e.skin} />
              <span className="relative flex min-w-0 flex-1 flex-col justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em]" style={{ color: e.accent }}>{e.icon}<span className="truncate">{e.eyebrow}</span></span>
                <span className="min-w-0"><b className="block break-keep text-[20px] font-black leading-[1.1] tracking-[-0.04em]">{e.title}</b>{'leader' in e && e.leader && <span className="mt-1 flex">{e.leader}</span>}<span className={`mt-1 block break-keep text-[11px] font-bold leading-[14px] text-white/75 ${'leader' in e && e.leader ? 'truncate' : 'line-clamp-2'}`}>{'subShort' in e && e.subShort ? e.subShort : e.sub}</span></span>
                <span className="w-fit rounded-full px-3.5 py-1.5 text-[12px] font-black" style={{ background: e.accent, color: e.skin.ink }}>{e.cta}</span>
              </span>
              <span className="relative flex shrink-0 items-center">{e.side}</span>
            </Link>
          ))}
        </div>
        <div className="mt-2 flex justify-center gap-1.5">{events.map((e, i) => <i key={e.key} className={`h-1.5 rounded-full transition-all ${i === ev ? 'w-4 bg-[#17201e]' : 'w-1.5 bg-black/20'}`} />)}</div>
        {/* 「고수들의 비법」: the ranker columns, one line (owner 12/20); the first ad is far below (under today's pick) */}
        <div className="px-4"><MastersBanner className="mt-2" /><OpenBar className="mt-2" /><InvitesOffNote className="mt-2" /><HomeShowsStrip className="mt-3" /></div>
        <LiveFeed items={feed} />
      </section>

      {/* category chips (stick while scrolling) */}
      <nav className="sticky top-0 z-10 mt-2 flex gap-1.5 overflow-x-auto bg-[#f3f0e8]/90 px-4 py-2.5 backdrop-blur [scrollbar-width:none]">
        {CATS.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-black transition active:scale-95 ${cat === c ? 'bg-[#17201e] text-white' : 'bg-white text-black/55 ring-1 ring-black/10'}`}>
            {th(`cat_${c}`)}<span className={`ml-1 text-[10.5px] ${cat === c ? 'text-white/50' : 'text-black/30'}`}>{games.filter((g) => inCat(g, c)).length}</span>
          </button>
        ))}
      </nav>

      <section className="px-4">
        {/* today's pick */}
        {hero && (cat === 'all' && hero.id === 'slitherlink' ? <RegionHero todayLabel={th('todayPick')} onOpen={() => pushRecent('/slitherlink')} />
          : hero.id === 'hiddenWordLiar' ? <LiarHero todayLabel={th('todayPick')} onOpen={() => pushRecent(hero.href)} /> : (
          <Link href={hero.href} onClick={() => pushRecent(hero.href)} className="relative flex min-h-[232px] items-center gap-3 overflow-hidden rounded-[26px] p-4 active:scale-[.985]"
            style={{ background: `radial-gradient(120% 90% at 0% 0%, ${shade(hero.color, 0.28, '#ffffff')} 0%, transparent 55%), radial-gradient(90% 80% at 100% 100%, ${shade(hero.color, 0.55, '#12062e')} 0%, transparent 60%), linear-gradient(135deg, ${hero.color} 0%, ${shade(hero.color, 0.35, '#12062e')} 100%)` }}>
            <span className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(255,255,255,.55)_1px,transparent_1.4px)] [background-size:14px_14px] [mask-image:linear-gradient(115deg,transparent_25%,#000_95%)]" />
            <span className="pointer-events-none absolute -right-14 top-1/2 h-[250px] w-[250px] -translate-y-1/2 rounded-full border-[22px] border-white/10" />
            <span className="pointer-events-none absolute -right-2 top-1/2 h-[150px] w-[150px] -translate-y-1/2 rounded-full bg-white/25 blur-2xl" />
            <span className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-white/25 blur-2xl" />
            <span className="home-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute left-[47%] top-3 h-5 w-5 text-white/80" aria-hidden="true"><path d="M50 0 L58 42 L100 50 L58 58 L50 100 L42 58 L0 50 L42 42Z" fill="currentColor" /></svg>
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute bottom-4 left-[52%] h-3 w-3 text-white/60" aria-hidden="true"><path d="M50 0 L58 42 L100 50 L58 58 L50 100 L42 58 L0 50 L42 42Z" fill="currentColor" /></svg>
            <span className="relative flex min-w-0 flex-1 flex-col justify-between gap-3 self-stretch text-white">
              <span className="flex flex-wrap items-center gap-1.5"><span className="flex w-fit items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-[10px] font-black tracking-[0.12em]"><Flame size={11} className="fill-white" />{th('todayPick')}</span>{hero.id === 'hiddenWordPlus' && <span className="rounded-full bg-[#7c5cff] px-2.5 py-1 text-[10px] font-black tracking-[0.02em] text-white shadow-[0_0_10px_rgba(124,92,255,.55)]">{t('partyOpenTag')}</span>}</span>
              <span>
                {heroPodium?.entries.length ? (
                  <span className="mb-2 flex flex-col gap-[3px]">
                    {heroPodium.entries.slice(0, 3).map((e, i) => (
                      <span key={e.rank} className="flex items-center gap-1.5 text-[11px] font-black">
                        <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full text-[9px] text-black/70" style={{ background: MEDAL[i] }}>{i + 1}</span>
                        <span className="shrink-0">{e.block ? <RankBlock block={e.block} name={e.nickname} size={16} /> : <StoneAvatar name={e.nickname} size={16} />}</span>
                        <span className="min-w-0 max-w-[92px] truncate">{e.nickname}</span>
                        <span className="shrink-0 font-bold text-white/65">{e.label ?? t(PODIUM_STAT[heroPodium.kind], { n: e.n })}</span>
                      </span>
                    ))}
                  </span>
                ) : null}
                {name && me.ranks.get(hero.href) ? <span className="mb-1.5 flex w-fit max-w-full items-center gap-1 rounded-full bg-[#17201e] px-2 py-1 text-[10.5px] font-black"><span className="min-w-0 max-w-[90px] truncate text-white/70">{name}</span>{th('rankN', { n: me.ranks.get(hero.href)! })}</span> : null}
                <b className="block break-keep text-[26px] font-black leading-[1.05] tracking-[-0.05em] drop-shadow-sm">{tc(hero.id)}</b>
                {t.has(`${hero.id}Description`) && <span className="mt-1 line-clamp-2 block break-keep text-[11.5px] font-bold leading-[15px] text-white/80">{t(`${hero.id}Description`)}</span>}
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12.5px] font-black text-[#17201e]"><Play size={12} className="fill-[#17201e]" />{th('playNow')}</span>
              </span>
            </span>
            <span className="home-float relative h-[136px] w-[136px] shrink-0 rotate-[4deg] overflow-hidden rounded-[22px] bg-[#17201e]/90 shadow-[0_18px_36px_rgba(0,0,0,.35)] ring-2 ring-white/40"><FitTile title={tc(hero.id)} className="h-full w-full"><Preview id={hero.id} /></FitTile></span>
          </Link>
        ))}

        {/* the newest games (owner 12/17), right under today's pick; 신작 shows them all in the grid instead */}
        {cat === 'all' && <NewGamesBanner games={newest} Preview={Preview} onOpen={pushRecent} onMore={() => setCat('new')} className="mt-2.5" />}
        {/* the ORIGINAL tab opens on 퍼즐의 탑 */}
        {cat === 'original' && <TowerBanner className="mt-2.5" />}

        {/* the ad sits under today's pick (the region-war card), not above the chips */}
        <AdSlot placement="top" card="h-[100px]" className="mt-3" />

        {/* every other game: picture tiles, three across */}
        <ul className="mt-2.5 grid grid-cols-3 gap-x-2.5 gap-y-3">
          {rest.map((g, i) => (<Fragment key={g.id}>
            {/* an off-screen card skips painting (big hi-dpi phones and foldables left some blank) */}
            <li className="[contain-intrinsic-size:auto_170px] [content-visibility:auto]">
              <Link href={g.href} onClick={() => pushRecent(g.href)} className="block active:scale-95">
                <span className="relative block aspect-square overflow-hidden rounded-[20px]" style={seasonCard(g.id) ? SEASON_CARD[seasonCard(g.id)!] : { background: `linear-gradient(160deg, ${tint(g.color, 0.3)} 0%, ${tint(g.color, 0.12)} 100%)`, boxShadow: `inset 0 0 0 1px ${tint(g.color, 0.28)}` }}>
                  <span className="absolute inset-[9%] overflow-hidden rounded-[14px] bg-[#17201e]/90"><FitTile title={tc(g.id)} className="h-full w-full"><Preview id={g.id} /></FitTile></span>
                  {g.id === 'hiddenWordPlus' ? <span className="absolute left-1.5 top-1.5 rounded-full bg-[linear-gradient(135deg,#ffe9a6,#e0a83a)] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.04em] text-[#2a1a04]">NEW+</span>
                    : seasonCard(g.id) === 'christmas' ? <span className="absolute left-1.5 top-1.5 rounded-full bg-[#e23b4e] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.04em] text-white shadow-[0_0_10px_rgba(226,59,78,.5)]">🎄 X-MAS</span>
                          : seasonCard(g.id) === 'galaxy' ? <span className="absolute left-1.5 top-1.5 rounded-full bg-[#7a3df0] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.04em] text-white shadow-[0_0_10px_rgba(222,54,200,.6)]">🪐 GALAXY</span>
                          : CHANGED_TAG[g.id] ? <span className="absolute left-1.5 top-1.5 rounded-full bg-[#3fb8ff] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.02em] text-[#04263a] shadow-[0_0_10px_rgba(63,184,255,.5)]">{tc(CHANGED_TAG[g.id]!)}</span>
                          : NEW.includes(g.id) && <span className="absolute left-1.5 top-1.5 rounded-full bg-[#ff4d5e] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.08em] text-white">NEW</span>}
                  {g.id === 'hiddenWordPlus' && <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-12px)] truncate rounded-full bg-[#7c5cff] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.02em] text-white shadow-[0_0_10px_rgba(124,92,255,.55)]">{t('partyOpenTag')}</span>}
                  {g.original && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[linear-gradient(135deg,#2c1470,#5b37c9)] px-1.5 py-0.5 text-[8px] font-black tracking-[0.1em] text-white ring-1 ring-[#c9b6ff]/60">{tc('originalTag')}</span>}
                  {isHellNow(g.id) && <span className="absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#07060a] text-[#ff3355] ring-1 ring-[#ff3355]/60"><Skull size={10} /></span>}
                  {name && <MyRank rank={me.ranks.get(g.href)} name={name} />}
                </span>
                <span className="mt-1.5 block truncate text-center text-[12px] font-black tracking-[-0.02em]">{tc(g.id)}</span>
                <TopOne podium={podiums?.get(g.href)} also={g.href === '/block-stack' ? podiums?.get('/block-stack-glass') : undefined} />
              </Link>
            </li>
            {/* an ad row every three rows of cards (three across, so rows stay whole) */}
            {(i + 1) % 9 === 0 && i + 1 < rest.length && <li className="ad-row col-span-full"><AdSlot placement="feed" card="h-[250px]" /></li>}
          </Fragment>))}
        </ul>

        {/* every game's rules and description: the /games page (it used to be the 게임 tab) */}
        <Link href="/games" className="mt-3 flex items-center justify-center gap-0.5 rounded-2xl bg-white py-2.5 text-[12px] font-black text-black/60 ring-1 ring-black/10 active:scale-[.985]">{t('gamesGuide')}<ChevronRight size={13} /></Link>

        {/* Below the game list: PUZZLTHINK ORIGINAL (the site's own games), then the tester's and the share event's cards. */}
        {cat === 'all' && <OriginalsRow Preview={Preview} isNew={(id) => NEW.includes(id)} onOpen={pushRecent} className="mt-5" />}
        <AppTesterStrip className="mt-4" />
        <ShareEventStrip className="mt-4" />

        <div id="open-match" className="mt-6 scroll-mt-16">{openMatch}</div>
        <IconCollectionLink className="mt-4" />
        <LabLink uid="lab-home-app" className="mt-3" />
        <JobLink uid="job-home-app" className="mt-3" />
        <p className="mt-3 text-center text-[10.5px] font-bold text-black/30">{locale === 'en' ? 'Ranks update every few minutes' : th('rankNote')}</p>
      </section>
    </div>
  );
}
