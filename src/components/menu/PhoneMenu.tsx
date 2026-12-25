"use client";

/**
 * The phone menu (behind the header's ☰, under 1024px), in about two and a half screens. Search and close stay on top.
 * - Signed out, a map of the site: sign-in, the games played last, what renews today, a few popular games of every genre,
 *   the places and the small things. Not a list of every game: 게임 리스트 and the search are that.
 * - Signed in, my page (owner, 12/25): my record, my games in the order I play them, my last results, my icons, guides of
 *   my games; then today and the places in short. A member with nothing played yet gets the map, plus the icons to earn.
 * One banner sits in the middle of either (MenuAd).
 * Links keep plain <a> tags inside <li>, so the Play app's link rules (src/lib/playApp.ts) hide them as everywhere else.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, Check, ChevronRight, Download, Fingerprint, Heart, Languages, LayoutGrid, NotebookPen, Search, Skull, TowerControl, Trophy, X } from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { dropLayer, forgetLayer, hasLayer, pushLayer } from '@/lib/backStack';
import type { CatalogGame } from '@/lib/gameCatalog';
import { GENRE, GENRES, GENRE_LABEL, pickGenre, type Genre } from '@/lib/gameGenre';
import { HELL_LIVE } from '@/lib/hell';
import { ICE_SEASON_END, byChart, isNewGame, knownChart } from '@/lib/homeToday';
import { STATS_ID } from '@/lib/openRooms';
import { PLAY_STORE_URL } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { pushRecent, readRecent } from '@/lib/recentGames';
import { getSupabase } from '@/lib/supabase';
import { useNow } from '@/lib/useNow';
import { useAppGames } from '../playApp/usePlayApp';
import { HeaderTesterButton } from '../AppTesterInvite';
import AuthButton from '../AuthButton';
import { useAuth } from '../AuthProvider';
import { GameArt, NewBadge, Picture } from '../GamePicture';
import { FitTile } from '../FitTile';
import LabMark from '../LabMark';
import { closeLanguageHint } from '../LanguageHint';
import OriginalFace from '../OriginalFace';
import ShowMark from '../ShowMark';
import { Stone } from '../StoneAvatar';
import { trackSupportClick, useSupportUrl } from '../SupportLink';
import { useDailyEntries } from '../home/dailyEntries';
import { menuClick } from '../home/homeClick';
import { boardNow, useHomeBoard } from '../home/useHomeBoard';
import MenuAd from './MenuAd';
import { MyGames, MyGuides, MyHistory, MyIcons, MyLoading, useMyLine } from './MyPage';
import { CARD, FOCUS, MORE, Section } from './parts';
import { useMyPage } from './useMyPage';

const PER_ROW = 4;
/** With fewer games of my own than this, my page still shows the genres to pick from. */
const FEW = 3;

/**
 * The games played last, newest first: this browser's own list, and for a member on a new device the results the site
 * keeps (`ask`: only when my_menu_page(), which has them, could not be read). undefined while those are on their way, so
 * their row holds its place.
 */
function useRecentGames(games: readonly CatalogGame[], ask: boolean): CatalogGame[] | undefined {
  const { user, ready } = useAuth();
  const uid = (ask && user?.id) || null;
  const [local] = useState(readRecent);
  const [played, setPlayed] = useState<{ uid: string; games: string[] }>();
  const enough = local.length >= PER_ROW;
  useEffect(() => {
    if (!uid || enough) return;
    let alive = true;
    const done = (ids: string[]) => { if (alive) setPlayed({ uid, games: ids }); };
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.from('game_results').select('game').order('played_at', { ascending: false }).limit(60)
      .then(({ data }) => done(((data as { game: string }[] | null) ?? []).map((r) => r.game)), () => done([]));
    return () => { alive = false; };
  }, [uid, enough]);
  const mine = uid && played?.uid === uid ? played.games : null;
  if (!local.length && (!ready || (uid && !mine))) return undefined;
  const list = local.map((href) => games.find((g) => g.href === href));
  for (const id of mine ?? []) list.push(games.find((g) => g.id !== 'missingStudy' && STATS_ID[g.id] === id));
  return [...new Set(list)].filter((g): g is CatalogGame => !!g).slice(0, PER_ROW);
}

/** Four pictures with their names; the names may take two lines. */
function GameRow({ games, onPick }: { games: readonly CatalogGame[]; onPick: (g: CatalogGame) => void }) {
  const tc = useTranslations('Common');
  const now = useNow();
  return (
    <ul className="grid grid-cols-4 gap-x-1">
      {games.map((g) => (
        <li key={g.id} data-play-game={g.id} className="min-w-0">
          <Link href={g.href} onClick={() => onPick(g)} className={`block rounded-2xl px-0.5 pb-1.5 pt-1 text-center transition active:scale-95 ${FOCUS}`}>
            <Picture game={g} radius="rounded-[18px]" className="mx-auto w-[60px]">
              {isNewGame(g.id, now) && <NewBadge className="left-0.5 top-0.5" />}
            </Picture>
            <span className="mt-1 line-clamp-2 block break-keep text-[11.5px] font-extrabold leading-[14px] tracking-[-0.05em]">{tc(g.id)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 지역대전 in a small round: a few cells of its board, each in a region's colour. */
const REGION_CELLS = ['#2482ff', '#2482ff', '#ff1f6b', '#00cdfd', '#2482ff', '#ff1f6b', '#ff1f6b', '#95ff0a', '#e228ff', '#e228ff', '#95ff0a', '#95ff0a', '#e228ff', '#05e6c3', '#05e6c3', '#95ff0a'];
const RegionMark = () => (
  <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden>
    {REGION_CELLS.map((c, i) => <rect key={i} x={5 + (i % 4) * 7.7} y={5 + Math.floor(i / 4) * 7.7} width="6.9" height="6.9" rx="1.6" fill={c} />)}
  </svg>
);

const KIND = 'text-[14px] font-black tracking-[-0.04em]';
const PLACE_ICON = 'flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[12px]';

export default function PhoneMenu({ app, tester, onClose, onSearch }: {
  /** Whether 앱 설치 shows (the header's own rule), and whether it is the former testers' version of it. */
  app: boolean; tester: boolean;
  onClose: () => void; onSearch: () => void;
}) {
  const t = useTranslations('Menu');
  const td = useTranslations('Daily');
  const tc = useTranslations('Common');
  const ta = useTranslations('Auth');
  const locale = useLocale();
  const lang = locale === 'en' ? 'en' : 'ko';
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, configured, nickname, signOut } = useAuth();
  const supportUrl = useSupportUrl();
  const now = useNow();
  const all = useAppGames();
  const my = useMyPage();
  // my_menu_page() brings home_board()'s answer with it; everyone else asks for that alone
  const asked = useHomeBoard(my === null);
  const board = my ? boardNow(my.board, now) : asked;
  const recent = useRecentGames(all, my === null);
  const daily = useDailyEntries(board, board ? board.region?.ends ?? null : undefined);
  const box = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const left = useRef(false); // closing because a link was followed
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  // The order is fixed while the menu is open, so no picture changes places under a finger.
  const [chart] = useState(knownChart);
  // 퍼즐 크라임's episode has its own place below; 산타's game leaves with its season
  const games = byChart(all.filter((g) => g.id !== 'missingStudy' && (g.id !== 'iceDelivery' || now < ICE_SEASON_END)), chart);

  useEffect(() => {
    closer.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab' || !box.current) return; // Tab stays inside
      const items = [...box.current.querySelectorAll<HTMLElement>('a[href], button, iframe')].filter((el) => el.getClientRects().length > 0);
      const first = items[0], last = items[items.length - 1], at = document.activeElement;
      if (!box.current.contains(at)) { e.preventDefault(); first?.focus(); }
      else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    const wide = window.matchMedia('(min-width: 1024px)'); // the desktop header has no menu
    const grew = () => { if (wide.matches) close.current(); };
    wide.addEventListener('change', grew);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); wide.removeEventListener('change', grew); document.body.style.overflow = overflow; };
  }, []);

  // The system back closes the menu instead of leaving the page. After a followed link the entry is only forgotten:
  // stepping back here would race the page change.
  useEffect(() => {
    let id: number | null = null;
    const timer = window.setTimeout(() => { id = pushLayer(() => { id = null; close.current(); }); }, 0);
    return () => { window.clearTimeout(timer); if (hasLayer(id) && !left.current) dropLayer(id); else forgetLayer(id); };
  }, []);

  const go = (count: () => void) => () => { count(); left.current = true; onClose(); };
  const play = (section: 'main' | 'recent' | 'kind') => (g: CatalogGame) => go(() => { pushRecent(g.href); menuClick(section, g.href); })();
  const toList = (genre: Genre | null) => go(() => { menuClick('all', genre ?? 'games'); pickGenre(genre); });

  const done = daily.filter((e) => e.done).length;
  const mine = my && my.top.length > 0 ? my : null;
  const waiting = !!user && my === undefined;
  const myLine = useMyLine();
  const places = [
    { href: '/puzzle-tower', name: t('tower'), sub: t('towerSub'), skin: 'bg-[linear-gradient(160deg,#1d2470,#060a24)] text-[#f5c451]', icon: <TowerControl size={20} /> },
    { href: '/records', name: tc('records'), sub: t('recordsSub'), skin: 'bg-[#ffe7a3] text-[#7a5200]', icon: <Trophy size={19} /> },
    { href: '/originals', name: t('original'), sub: t('originalSub'), skin: 'bg-[radial-gradient(90%_90%_at_32%_18%,#5b37c9_0%,#2c1470_48%,#120a2c_100%)]', icon: <OriginalFace size={40} uid="menu-orig-g" /> },
    { href: '/puzzle-crime', name: t('crime'), sub: t('crimeSub'), skin: 'bg-[#0b0a0e] text-[#e8c77a]', icon: <Fingerprint size={21} /> },
    { href: '/shows', name: t('shows'), sub: t('showsSub'), skin: 'bg-[#f3f0e8]', icon: <ShowMark size={24} /> },
    ...(HELL_LIVE.length > 0 ? [{ href: '/hell', name: tc('hellMode'), sub: t('hellSub'), skin: 'bg-[#07060a] text-[#ff3355]', icon: <Skull size={19} /> } as const] : []),
    { href: '/lab', name: tc('gameLab'), sub: t('labSub'), skin: 'bg-[#dff7f0]', icon: <LabMark size={25} uid="lab-menu" still /> },
    { href: '/icons', name: tc('iconCollection'), sub: t('iconsSub'), skin: 'bg-[#f3f0e8]', icon: <Stone name="PUZZLTHINK" size={26} icon="" cover={false} border={0} /> },
    { href: '/devlog', name: tc('devBlog'), sub: t('blogSub'), skin: 'bg-[#17201e] text-[#ffcc4d]', icon: <NotebookPen size={18} /> },
    { href: '/games', name: tc('gamesIntro'), sub: t('gamesSub'), skin: 'bg-[#e8eefc] text-[#2f55c8]', icon: <BookOpen size={18} /> },
  ] as const;
  const small = [{ href: '/guides', name: tc('guides') }, { href: '/about', name: t('about') }, { href: '/contact', name: tc('contact') }] as const;
  const FOOT = `flex min-h-12 w-full items-center gap-3 px-4 text-left text-[14px] font-extrabold tracking-[-0.03em] transition active:bg-black/[.04] ${FOCUS}`;
  const SMALL = `flex min-h-11 min-w-11 items-center justify-center px-2.5 text-[12.5px] font-bold text-black/60 ${FOCUS}`;

  // The parts both layouts place, each in its own spot.
  const icons = my ? <MyIcons page={my} onOpen={go(() => menuClick('icons', 'icons'))} /> : null;
  const last = recent !== undefined && !recent.length ? null : (
    <Section title={t('recent')}>
      <div className={`${CARD} min-h-[96px] p-1.5`}>{recent && <GameRow games={recent} onPick={play('recent')} />}</div>
    </Section>
  );
  const todays = (
    <Section title={td('daily')} note={board?.me ? done === daily.length ? <span className="text-[#0b7a4b]">{td('dailyAll')}</span> : td('dailyDone', { n: done, m: daily.length }) : null}>
      <ul className="grid grid-cols-2 gap-2">
        {daily.map((e) => {
          const game = all.find((g) => g.id === e.game);
          return (
            <li key={e.key} data-play-game={e.game} className="min-w-0 odd:last:col-span-2">
              <Link href={e.href} onClick={go(() => { if (e.game) pushRecent(e.href); menuClick('daily', e.href); })} className={`flex min-h-[56px] items-center gap-2.5 rounded-[18px] bg-white px-2 py-1.5 ring-1 transition active:scale-[.98] ${e.done ? 'ring-[#16a566]/50' : 'ring-black/[.07]'} ${FOCUS}`}>
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#0a0817]" style={game ? { boxShadow: `0 0 0 2px ${game.color}` } : undefined}>
                  {e.game ? <FitTile title={e.name} className="h-full w-full bg-[#17201e]"><GameArt id={e.game} /></FitTile> : <RegionMark />}
                  {e.done && <span className="absolute inset-0 flex items-center justify-center bg-[#0a3c28]/65 text-white"><Check size={20} strokeWidth={3.6} aria-label={td('done')} /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[13.5px] font-black leading-[18px] tracking-[-0.05em]">{e.name}</b>
                  <span className={`block truncate text-[11.5px] font-bold leading-4 tracking-[-0.03em] ${e.done ? 'text-[#0b7a4b]' : 'text-black/60'}`}>{e.sub}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
  const kinds = (
    <Section title={t('kinds')} action={<Link href="/game-list" onClick={toList(null)} className={MORE}>{t('allGames', { n: all.length })}<ChevronRight size={14} /></Link>}>
      <div className={`${CARD} divide-y divide-black/[.07]`}>
        {GENRES.map((genre) => {
          const kind = GENRE_LABEL[genre][lang];
          const list = games.filter((g) => GENRE[g.id] === genre);
          return (
            <div key={genre} className="px-1.5 pb-1 pt-0.5">
              {/* a genre that is all here has nothing more to open */}
              <h3>{list.length > PER_ROW ? (
                <Link href={{ pathname: '/game-list', hash: genre }} onClick={toList(genre)} aria-label={t('seeKind', { kind })} className={`flex min-h-11 items-center gap-1.5 rounded-xl px-2 ${FOCUS}`}>
                  <b className={KIND}>{kind}</b><span className="text-[12px] font-extrabold text-black/60">{all.filter((g) => GENRE[g.id] === genre).length}</span>
                  <span className="ml-auto flex items-center gap-0.5 text-[12px] font-extrabold tracking-[-0.02em] text-black/60">{t('seeAll')}<ChevronRight size={14} /></span>
                </Link>
              ) : <b className={`flex min-h-10 items-center px-2 ${KIND}`}>{kind}</b>}</h3>
              <GameRow games={list.slice(0, PER_ROW)} onPick={play('kind')} />
            </div>
          );
        })}
      </div>
    </Section>
  );

  return (
    <div data-focus-hide className="fixed inset-0 z-[55] bg-black/40 lg:hidden" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} id="phone-menu" role="dialog" aria-modal="true" aria-label={t('title')} className="ml-auto flex h-full w-full flex-col bg-[#f3f0e8] text-[#17201e] sm:max-w-[440px] sm:shadow-2xl">
        {/* search and close: always there. The ✕ stands where the ☰ was. */}
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-black/[0.07] px-4">
          <button type="button" onClick={() => { menuClick('search', 'open'); onSearch(); }} className={`flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-white px-4 text-left text-[14px] font-bold tracking-[-0.02em] text-black/60 ring-1 ring-black/15 ${FOCUS}`}>
            <Search size={17} strokeWidth={2.6} className="shrink-0 text-[#17201e]" /><span className="truncate">{tc('gameSearchHint')}</span>
          </button>
          <button ref={closer} type="button" onClick={onClose} aria-label={t('close')} className={`-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${FOCUS}`}><X size={22} /></button>
        </div>

        <nav aria-label={t('title')} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
          {/* who I am */}
          {configured && (
            <div className={`${CARD} ${user ? '' : 'min-h-[92px]'}`}>
              {!ready ? null : user ? (
                <Link href="/records" onClick={go(() => menuClick('me', 'records'))} className={`flex min-h-[72px] items-center gap-3 rounded-[20px] bg-[#17201e] px-3.5 py-2.5 text-white transition active:scale-[.99] ${FOCUS} focus-visible:ring-offset-2`}>
                  <Stone name={nickname?.trim() || 'me'} size={48} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[17px] font-black leading-[22px] tracking-[-0.04em]">{nickname?.trim() || t('noName')}</b>
                    <span className="block break-keep text-[12px] font-bold leading-4 tracking-[-0.03em] text-white/75">{mine ? myLine(mine) : waiting ? '\u00a0' : t('mine')}</span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-white/50" />
                </Link>
              ) : (
                <div className="flex flex-col items-center gap-1.5 px-3 pb-2 pt-3">
                  <p className="text-center text-[13px] font-extrabold leading-[18px] tracking-[-0.03em]">{t('signInLead')}</p>
                  <AuthButton full large source="header_menu" />
                </div>
              )}
            </div>
          )}

          {waiting ? <MyLoading /> : mine ? (
            <>
              <MyGames page={mine} onPick={play('main')} />
              <MyHistory page={mine} onMore={go(() => menuClick('history', 'records'))} />
              <MenuAd />
              {icons}
              <MyGuides page={mine} onOpen={(path) => go(() => menuClick('guide', path.replace(/\/guide$/, '')))()} />
              {todays}
              {mine.top.length < FEW ? kinds : (
                <Link href="/game-list" onClick={toList(null)} className={`${CARD} mt-5 flex min-h-[52px] items-center gap-2.5 px-3.5 transition active:scale-[.99] ${FOCUS}`}>
                  <LayoutGrid size={18} className="shrink-0 text-[#e92c3c]" />
                  <b className={`flex-1 ${KIND}`}>{t('everyGame')}</b><span className="text-[12px] font-extrabold tracking-[-0.02em] text-black/60">{all.length}</span>
                  <ChevronRight size={15} className="shrink-0 text-black/35" />
                </Link>
              )}
              <Section title={t('places')}>
                <ul className={`${CARD} grid grid-cols-5 gap-y-1 p-1.5`}>
                  {places.map((p) => {
                    const here = pathname === p.href;
                    return (
                      <li key={p.href} className="min-w-0">
                        <Link href={p.href} aria-current={here ? 'page' : undefined} onClick={go(() => menuClick('place', p.href))} className={`flex min-h-[76px] flex-col items-center rounded-2xl px-0.5 pb-1 pt-1.5 text-center transition active:scale-95 ${here ? 'bg-black/[.06]' : ''} ${FOCUS}`}>
                          <span className={`${PLACE_ICON} ${p.skin}`}>{p.icon}</span>
                          <span className="mt-1.5 line-clamp-2 break-keep text-[11.5px] font-extrabold leading-[14px] tracking-[-0.06em]">{p.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            </>
          ) : (
            <>
              {last}
              {todays}
              {kinds}
              <MenuAd />
              {my && icons}
              <Section title={t('places')}>
                <ul className="grid grid-cols-2 gap-2">
                  {places.map((p) => {
                    const here = pathname === p.href;
                    return (
                      <li key={p.href} className="min-w-0 odd:last:col-span-2">
                        <Link href={p.href} aria-current={here ? 'page' : undefined} onClick={go(() => menuClick('place', p.href))} className={`flex min-h-[56px] items-center gap-2.5 rounded-[18px] bg-white px-2.5 py-1.5 ring-1 transition active:scale-[.98] ${here ? 'ring-2 ring-[#17201e]' : 'ring-black/[.07]'} ${FOCUS}`}>
                          <span className={`${PLACE_ICON} ${p.skin}`}>{p.icon}</span>
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-[13.5px] font-black leading-[18px] tracking-[-0.05em]">{p.name}</b>
                            <span className="block truncate text-[11.5px] font-bold leading-4 tracking-[-0.04em] text-black/60">{p.sub}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            </>
          )}

          <div className="mt-5">
            {tester ? <div data-play-hide="install" className="mb-2"><HeaderTesterButton /></div> : null}
            <ul className={`${CARD} divide-y divide-black/[.07] overflow-hidden`}>
              {app && !tester && <li data-play-hide="install"><a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => countPromo('app_click', 'app-menu', false)} className={FOOT}><Download size={17} className="shrink-0 text-[#e92c3c]" />{tc('getApp')}</a></li>}
              <li><button type="button" lang={lang === 'ko' ? 'en' : 'ko'} onClick={go(() => { menuClick('foot', 'language'); closeLanguageHint(); router.replace(pathname, { locale: lang === 'ko' ? 'en' : 'ko' }); })} className={FOOT}><Languages size={17} className="shrink-0 text-black/55" />{t('language')}</button></li>
              <li><a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('header')} className={FOOT}><Heart size={17} fill="currentColor" className="shrink-0 text-[#ff6b4a]" />{tc('supportShort')}</a></li>
            </ul>
            <ul className="mt-1.5 flex flex-wrap justify-center">
              {small.map((s) => <li key={s.href}><Link href={s.href} onClick={go(() => menuClick('foot', s.href))} className={SMALL}>{s.name}</Link></li>)}
              {user && <li><button type="button" onClick={() => { onClose(); signOut(); }} className={SMALL}>{ta('signOut')}</button></li>}
              {user && <li><Link href="/account-deletion" onClick={go(() => menuClick('foot', 'account-deletion'))} className={SMALL}>{lang === 'en' ? 'Delete account' : '회원탈퇴'}</Link></li>}
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
}
