"use client";

import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Boxes, Car, Box, Orbit, Castle, Check, DoorOpen, ChevronDown, Clock, Eye, Crown, Gamepad2, KeyRound, Map as MapIcon, Medal, Palette, Scale, Search, Snowflake, Spade, Skull, Sparkles, Swords, Trophy, Users, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import RecordsNav from './RecordsNav';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES, HARD_GAMES, HARD_MISSION_NEED } from '@/lib/hardClear';
import { hellGames } from '@/lib/hell';
import { hasCrown, gameFromSlug, rankSlug } from '@/lib/rankings';
import { getSupabase } from '@/lib/supabase';
import { GAMES } from '@/lib/gameCatalog';
import { hiddenGameOfPath } from '@/lib/playApp';
import { useAuth } from './AuthProvider';
import { STONE_COLORS, Stone } from './StoneAvatar';
import { useChampName } from './useIconLabel';
import { piecePeriodOf } from '@/lib/pieceWallet';
import { MY_ICON_ANCHOR } from './StonePicker';
import { RARITY_LOOK, rarityOf } from './match/rarity';
import { M2048_TIERS } from './ProfileIcons';
import { PLAY_HOURS } from './BadgeIcons';
import { MISSIONS, type Mission } from './MissionIcons';
import { TESTER_TIERS, type TesterTier } from './TesterIcons';
import { DETECTIVE_CASE, DETECTIVE_GRADES, DETECTIVE_RANKS, detectiveNameKey } from './DetectiveIcons';
import { MANSION_BADGES, MANSION_CASE, MANSION_GRADES, MANSION_RANKS, mansionNameKey } from './MansionIcons';
import { CONTEST_BADGES, CONTEST_CASE, CONTEST_GRADES, CONTEST_RANKS, contestNameKey } from './ContestIcons';
import { useMaker } from './sleepless/useMaker';
import { OWNER_DRAFT_EPISODES } from '@/lib/puzzleCrime';
import { REGION_TIERS, regionKey, regionNameKey } from './SlitherRegionIcons';
import { GSB_TIERS, gsbNameKey } from './goldSilverBronze/GsbIcons';
import { CH_TIERS, chNameKey } from './choiceHoldem/ChIcons';
import { PK_TIERS, pkNameKey } from './parking/ParkingIcons';
import { CB_TIERS, cbNameKey } from './puzzleCube/CubeIcons';
import { SD_TIERS, sdNameKey } from './iceDelivery/IceIcons';
import { PS_TIERS, psNameKey } from './puzzleSnug/SnugIcons';
import { TOWER_ICON_FLOORS, towerIconNameKey } from './puzzleTower/TowerIcons';
import { TD_BADGE_ROOMS, tdIconNameKey } from './threeDoors/TdIcons';
import { TD_CURSE_STREAK, curseOneIn } from '@/lib/threeDoors';
import { AppTesterStrip } from './AppTesterInvite';
import { usePlayApp } from './playApp/usePlayApp';
import { openShareEvent, shareEventOpen } from '@/lib/shareEvent';
import { SupporterCoverCard } from './SupporterCover';

const CROWN_GAMES = (Object.keys(CERT_GAMES) as GameId[]).filter((g) => hasCrown(g) && gameFromSlug(rankSlug(g)));

/** EP.3's icons: for everyone once the episode leaves its draft (stage in lib/puzzleCrime), for the maker alone until then. */
const EP3_DRAFT = OWNER_DRAFT_EPISODES.some((e) => e.no === 3);
function MakerOnly({ children }: { children: ReactNode }) { return useMaker('ep3') ? children : null; }
const ContestGate = ({ children }: { children: ReactNode }) => (EP3_DRAFT ? <MakerOnly>{children}</MakerOnly> : children);

/**
 * 아이콘 컬렉션 (/icons): every profile icon by theme with a one-line condition for getting it — the free colours,
 * 피스 경쟁전 champions (per week), 블랙피스 weekly top three, 2048, play time, match wins / 매우 어려움, each game's
 * 어려움 clear, 퍼즐 크라임's detective icons, and each game's #1 (with who holds it now).
 * Signed in, icons you own are ticked. Tapping an icon opens who has earned it; an icon with a single holder shows that name on its card.
 */
export default function IconCollection() {
  const t = useTranslations('IconCollection');
  const ti = useTranslations('Icons');
  const tr = useTranslations('Records');
  const champ = useChampName();
  const locale = useLocale();
  const { user } = useAuth();
  const app = usePlayApp();
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [holders, setHolders] = useState<Map<string, string>>(new Map());
  const [openTop, setOpenTop] = useState<Map<number, string>>(new Map());
  const [playSec, setPlaySec] = useState<number | null>(null);
  const [mission, setMission] = useState<{ hard: number; hardDone: Set<GameId>; hell: number; ranked: number; avg: number | null } | null>(null);
  // ALL HARD: the gauge opens the list of the games cleared and the ones left.
  const [hardOpen, setHardOpen] = useState(false);
  // Holders per icon key (every 블랙피스 week under h-1…h-3), with the name when there is exactly one.
  const [counts, setCounts] = useState<Map<string, { n: number; nickname: string | null }>>(new Map());
  const [detail, setDetail] = useState<{ key: string; icon: string; name: string; href?: string; dark?: boolean } | null>(null);
  const [list, setList] = useState<{ key: string; rows: { nickname: string; granted_at: string }[] } | null>(null);

  useEffect(() => {
    let alive = true;
    getSupabase()?.rpc('game_crowns_public').then(({ data }) => {
      if (alive && Array.isArray(data)) setHolders(new Map((data as { game: string; nickname: string }[]).map((r) => [r.game, r.nickname])));
    });
    getSupabase()?.rpc('open_total_ranking', { p_limit: 3 }).then(({ data }) => {
      if (alive && Array.isArray(data)) setOpenTop(new Map((data as { rank: number; nickname: string }[]).filter((r) => r.rank <= 3).map((r) => [r.rank, r.nickname])));
    });
    getSupabase()?.rpc('icon_holder_counts').then(({ data }) => {
      if (alive && Array.isArray(data)) setCounts(new Map((data as { icon: string; holders: number; nickname: string | null }[]).map((r) => [r.icon, { n: r.holders, nickname: r.nickname }])));
    });
    return () => { alive = false; };
  }, []);
  const detailKey = detail?.key;
  useEffect(() => {
    if (!detailKey) return;
    let alive = true;
    getSupabase()?.rpc('icon_holders', { p_icon: detailKey, p_limit: 60 }).then(({ data }) => {
      if (alive) setList({ key: detailKey, rows: Array.isArray(data) ? (data as { nickname: string; granted_at: string }[]) : [] });
    });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetail(null); };
    window.addEventListener('keydown', onKey);
    return () => { alive = false; window.removeEventListener('keydown', onKey); };
  }, [detailKey]);

  /** Under an icon: the holder's name when there is one holder, the number of holders when there are more. */
  const openApp = () => setDetail({ key: 'app-welcome', icon: 'app-welcome', name: ti('app_welcome'), dark: true });
  const holderLine = (key: string) => {
    const c = counts.get(key);
    return !c || c.n === 0 ? null : c.n === 1 ? c.nickname : t('holdersCount', { n: c.n });
  };
  useEffect(() => {
    let alive = true;
    if (!user) { setOwned(new Set()); return; }
    getSupabase()?.rpc('my_stone_options').then(({ data }) => {
      const earned = (data as { earned?: string[] } | null)?.earned;
      if (!alive || !Array.isArray(earned)) return;
      // A 블랙피스 icon looks the same every week, so owning any week's place counts for that place.
      setOwned(new Set([...earned, ...earned.filter((i) => /^h\d+-[123]$/.test(i)).map((i) => `h-${i.slice(-1)}`)]));
    });
    const sb = getSupabase();
    if (sb) Promise.all([sb.rpc('my_hard_clears'), sb.rpc('my_hell_clears'), sb.rpc('my_game_ranks')]).then(([h, l, r]) => {
      if (!alive) return;
      const games = (d: unknown) => new Set((Array.isArray(d) ? (d as { game: string }[]) : []).map((x) => x.game));
      const hard = games(h.data), hell = games(l.data);
      const ranks = Array.isArray(r.data) ? (r.data as { game: string; rank: number }[]) : [];
      const hardDone = new Set(HARD_GAMES.filter((g) => hard.has(g) || hell.has(g)));
      setMission({
        hard: hardDone.size,
        hardDone,
        hell: hellGames().filter((g) => hell.has(g.stat)).length, // the games in hell mode now (러시아장기 left at 2W)
        ranked: new Set(ranks.map((x) => x.game)).size,
        avg: ranks.length ? ranks.reduce((a, x) => a + x.rank, 0) / ranks.length : null,
      });
    });
    getSupabase()?.rpc('my_play_time').then(({ data }) => { if (alive && typeof data === 'number') setPlaySec(data); });
    return () => { alive = false; };
  }, [user]);

  const cell = (icon: string, name: string, sub?: React.ReactNode, ownKey = icon, href?: string) => {
    const mine = owned.has(ownKey);
    const free = ownKey === '__free__';
    const who = free ? null : holderLine(icon);
    const line = sub && who && sub !== who ? <>{sub} · {who}</> : sub ?? who;
    const crystal = rarityOf(icon) === 'crystal'; // 유리 블록's #1 crown: an icy card and a CRYSTAL tag
    const body = (
      <>
        {crystal && <span className="absolute left-1.5 top-1.5 rounded-full px-1.5 font-mono text-[8px] font-black leading-[14px] tracking-[0.08em] text-[#0a2442]" style={{ background: RARITY_LOOK.crystal.chip }}>CRYSTAL</span>}
        {mine && <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6b4a] text-white" title={t('owned')}><Check size={10} strokeWidth={3} /></span>}
        <Stone name={name} size={56} icon={icon} />
        <span className="mt-1.5 line-clamp-2 break-keep text-center text-[11px] font-black leading-tight">{name}</span>
        {line && <span className="mt-0.5 line-clamp-1 w-full break-all text-center text-[10px] font-bold text-black/45">{line}</span>}
      </>
    );
    const cls = `relative flex flex-col items-center rounded-2xl border px-1.5 pb-2.5 pt-3 ${mine ? 'border-[#ff6b4a]/60 bg-[#fff0eb]' : crystal ? 'border-[#7fcdf5] bg-[linear-gradient(160deg,#f2fcff,#e4f1ff_55%,#efe6ff)] shadow-[0_0_18px_rgba(124,220,255,.35)]' : 'border-black/10 bg-white'}`;
    return <li key={icon} data-play-game={href ? hiddenGameOfPath(href, GAMES) : undefined}>{free ? <div className={cls}>{body}</div> : <button type="button" onClick={() => setDetail({ key: icon, icon, name, href })} className={`${cls} w-full transition hover:border-black/25`}>{body}</button>}</li>;
  };

  const section = (key: string, icon: React.ReactNode, title: string, rule: string, items: React.ReactNode, dark = false) => (
    <section key={key} className={`mt-6 rounded-[26px] border p-5 sm:p-6 ${dark ? 'hell-surface border-[#ff3355]/40 text-white' : 'border-black/10 bg-[#f9f7f1]'}`}>
      <h2 className="flex items-center gap-2 text-lg font-black">{icon}{title}</h2>
      <p className={`mt-1.5 inline-flex break-keep rounded-full px-3 py-1 text-[11px] font-black ${dark ? 'bg-[#ff2448]/20 text-[#ff8ea0]' : 'bg-[#17201e] text-[#ffe08a]'}`}>{rule}</p>
      {items}
    </section>
  );
  const grid = 'mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6';
  const gameName = (g: GameId) => CERT_GAMES[g][locale === 'en' ? 'en' : 'ko'];

  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-10 text-[#17201e] sm:px-5 sm:pt-14">
      <div className="mx-auto max-w-4xl">
        <RecordsNav current="icons" />
        <span className="text-[10px] font-black tracking-[0.2em] text-[#ff6b4a]">ICON COLLECTION</span>
        <h1 className="mt-2 text-4xl font-black tracking-[-0.04em] sm:text-5xl">{t('title')}</h1>
        <p className="mt-3 max-w-2xl break-keep text-sm leading-6 text-black/55">{t('intro')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href={{ pathname: '/records', hash: MY_ICON_ANCHOR }} className="flex items-center gap-2 rounded-2xl bg-[#17201e] px-5 py-3 text-sm font-black text-white">{t('pick')}<ArrowRight size={15} /></Link>
          {user && <span className="rounded-full border border-[#ff6b4a]/40 bg-[#fff0eb] px-3 py-1.5 text-xs font-black text-[#c2410c]">{t('ownedCount', { n: [...owned].filter((i) => !i.startsWith('h-')).length })}</span>}
        </div>

        <div id="supporter" className="mt-6 scroll-mt-20"><SupporterCoverCard signedIn={!!user} place="cover_icons" /></div>

        {/* HIDDEN MISSION: the three rarest icons, with this player's progress */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#a98bff]/40 bg-[radial-gradient(ellipse_at_50%_0%,#2a1670,#0c0630_70%)] p-5 text-white sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff6bc4]/20 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-[#7cf3ff]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 font-mono text-lg font-black tracking-[0.18em]"><Eye size={18} className="text-[#ffd36b]" />{t('missionTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffe08a]">{t('missionRule')}</p>
          <ul className="relative mt-5 grid gap-3 sm:grid-cols-3">
            {MISSIONS.map((m: Mission) => {
              const icon = `hm-${m}`;
              const mine = owned.has(icon);
              const total = m === 'hard' ? HARD_MISSION_NEED : m === 'hell' ? hellGames().length : CROWN_GAMES.length;
              const done = m === 'hard' ? (mission ? Math.min(mission.hard, HARD_MISSION_NEED) : undefined) : m === 'hell' ? mission?.hell : mission?.ranked;
              const key = m === 'hard' ? 'Hard' : m === 'hell' ? 'Hell' : 'Rank';
              return (
                <li key={m} role="button" tabIndex={0} onClick={() => setDetail({ key: icon, icon, name: t(`mission${key}`), dark: true })} onKeyDown={(e) => { if (e.key === 'Enter') setDetail({ key: icon, icon, name: t(`mission${key}`), dark: true }); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-3 pb-4 pt-5 text-center transition hover:border-white/30 ${mine ? 'border-[#ffd36b]/70 bg-[#ffd36b]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#ffd36b] text-[#2a1d05]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={t(`mission${key}`)} size={96} icon={icon} />
                  <span className="mt-3 font-mono text-sm font-black tracking-[0.12em] text-[#ffe08a]">{t(`mission${key}`)}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`mission${key}Desc`)}</span>
                  {holderLine(icon) && <span className="mt-1.5 flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffe08a]"><Users size={10} />{holderLine(icon)}</span>}
                  {user ? (mission && done !== undefined && (m === 'hard' ? (
                    // ALL HARD: the gauge is a button that lists the games cleared and the ones left (links to play them).
                    <div className="mt-3 w-full" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <button type="button" aria-expanded={hardOpen} onClick={() => setHardOpen((o) => !o)} className="block w-full rounded-xl px-1 py-1 transition hover:bg-white/[0.06]">
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#7cf3ff,#a98bff,#ff6bc4,#ffd36b)]" style={{ width: `${Math.min(100, (done / total) * 100)}%` }} /></div>
                        <p className="mt-1.5 flex items-center justify-center gap-1 font-mono text-[10px] font-black text-white/55">
                          {mine ? t('missionDone') : t('missionCount', { n: done, total })}
                          <span className="font-sans text-[#7cf3ff]">· {t(hardOpen ? 'missionHardClose' : 'missionHardOpen')}</span>
                          <ChevronDown size={11} className={`text-[#7cf3ff] transition ${hardOpen ? 'rotate-180' : ''}`} />
                        </p>
                      </button>
                      {hardOpen && (() => {
                        const left = HARD_GAMES.filter((g) => !mission.hardDone.has(g));
                        const cleared = HARD_GAMES.filter((g) => mission.hardDone.has(g));
                        return (
                          <div className="mt-2 space-y-2.5 text-left">
                            <div>
                              <p className="text-[10.5px] font-black text-[#ff8ea0]">{t('missionHardLeft', { n: left.length })}</p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {left.length ? left.map((g) => (
                                  <Link key={g} href={CERT_GAMES[g].href} className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10.5px] font-bold text-white/85 transition hover:border-white/40">{gameName(g)}</Link>
                                )) : <span className="text-[10.5px] font-bold text-white/40">{t('missionHardNone')}</span>}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10.5px] font-black text-[#7cf3ff]">{t('missionHardCleared', { n: cleared.length })}</p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {cleared.length ? cleared.map((g) => (
                                  <span key={g} className="flex items-center gap-0.5 rounded-full bg-[#7cf3ff]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#c9f8ff]"><Check size={10} strokeWidth={3} />{gameName(g)}</span>
                                )) : <span className="text-[10.5px] font-bold text-white/40">{t('missionHardNone')}</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="mt-3 w-full">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#7cf3ff,#a98bff,#ff6bc4,#ffd36b)]" style={{ width: `${Math.min(100, (done / total) * 100)}%` }} /></div>
                      <p className="mt-1.5 font-mono text-[10px] font-black text-white/55">{mine ? t('missionDone') : m === 'rank' && mission.avg !== null ? t('missionAvg', { n: done, total, avg: mission.avg.toFixed(1) }) : t('missionCount', { n: done, total })}</p>
                    </div>
                  ))) : <p className="mt-3 text-[10px] font-bold text-white/40">{t('missionLocked')}</p>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* PLAY TESTER: Google Play app testers only (src/components/AppTesterInvite.tsx) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#b8ff3a]/35 bg-[radial-gradient(ellipse_at_50%_0%,#2a1670,#0b0626_72%)] p-5 text-white sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#b8ff3a]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 font-mono text-lg font-black tracking-[0.18em]"><Sparkles size={18} className="text-[#b8ff3a]" />{t('testerTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#d8ff7a]">{t('testerRule')}</p>
          <ul className="relative mt-5 grid gap-3 sm:grid-cols-3">
            {TESTER_TIERS.map((tier: TesterTier) => {
              const icon = `pt-${tier}`;
              const mine = owned.has(icon);
              const key = tier === 'tester' ? 'Tester' : tier === '14d' ? '14d' : 'Founder';
              const open = () => setDetail({ key: icon, icon, name: t(`tester${key}`), dark: true });
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-3 pb-4 pt-5 text-center transition hover:border-white/30 ${mine ? 'border-[#b8ff3a]/70 bg-[#b8ff3a]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#b8ff3a] text-[#12063a]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={t(`tester${key}`)} size={96} icon={icon} />
                  <span className="mt-3 font-mono text-sm font-black tracking-[0.12em] text-[#d8ff7a]">{t(`tester${key}`)}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`tester${key}Desc`)}</span>
                  {holderLine(icon) && <span className="mt-1.5 flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#d8ff7a]"><Users size={10} />{holderLine(icon)}</span>}
                </li>
              );
            })}
          </ul>
          <AppTesterStrip className="relative mt-4" />
        </section>

        {/* The Play app's welcome gift (20280101001100_app_welcome.sql). It is something a member finds inside the app, so the
            website never advertises it (Google Play policy: no reward for installing): shown here once owned, or in the app. */}
        {(owned.has('app-welcome') || app) && (
          <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#a5efe9]/45 bg-[radial-gradient(ellipse_at_50%_0%,#12408f,#060f28_75%)] p-5 text-white sm:p-6">
            <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#5fd9ff]/20 blur-3xl" />
            <h2 className="relative flex items-center gap-2 font-mono text-lg font-black tracking-[0.18em]"><Sparkles size={18} className="text-[#a5efe9]" />{t('appTitle')}</h2>
            <div role="button" tabIndex={0} onClick={openApp} onKeyDown={(e) => { if (e.key === 'Enter') openApp(); }}
              className={`relative mx-auto mt-5 flex max-w-[260px] cursor-pointer flex-col items-center rounded-2xl border px-3 pb-4 pt-5 text-center transition hover:border-white/40 ${owned.has('app-welcome') ? 'border-[#a5efe9]/70 bg-[#a5efe9]/10' : 'border-white/10 bg-white/[0.04]'}`}>
              {owned.has('app-welcome') && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#a5efe9] text-[#0b2a6b]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
              <Stone name={ti('app_welcome')} size={104} icon="app-welcome" />
              <span className="mt-3 text-sm font-black text-[#d6f6ff]">{ti('app_welcome')}</span>
              <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t('appWelcomeDesc')}</span>
              {holderLine('app-welcome') && <span className="mt-1.5 flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#a5efe9]"><Users size={10} />{holderLine('app-welcome')}</span>}
            </div>
          </section>
        )}

        {/* EVENT: limited-time event icons — ev-share (S, 우수 게시글) and ev-share-a (A, every verified post):
            20280101000500_share_event.sql, 20280101000600_share_event_tiers.sql, src/components/ShareEvent.tsx */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#ffe38a]/45 bg-[radial-gradient(ellipse_at_50%_0%,#5a1a2a,#2a0f4a_55%,#0d0620)] p-5 text-white sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff7a59]/25 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-[#7cf3ff]/12 blur-3xl" />
          <h2 className="relative flex items-center gap-2 font-mono text-lg font-black tracking-[0.18em]"><Sparkles size={18} className="text-[#ff8a6a]" />{t('eventTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffe9b8]">{t('eventRule')}</p>
          <ul className="relative mt-5 grid gap-3 sm:grid-cols-3">
            {([
              { icon: 'ev-share', name: ti('ev_share'), desc: t('evShareDesc'), join: t('evShareBest'), s: true },
              { icon: 'ev-share-a', name: ti('ev_shareA'), desc: t('evShareADesc'), join: t('evShareJoin'), s: false },
            ] as const).map(({ icon, name, desc, join, s }) => {
              const mine = owned.has(icon);
              const open = () => setDetail({ key: icon, icon, name, dark: true });
              return (
                <li key={icon} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-3 pb-4 pt-5 text-center transition hover:border-white/40 ${s
                    ? `shadow-[0_0_28px_rgba(255,140,110,.25)] ${mine ? 'border-[#ffe38a]/80 bg-[linear-gradient(160deg,rgba(255,122,89,.18),rgba(183,139,255,.14))]' : 'border-[#ffe38a]/35 bg-white/[0.05]'}`
                    : mine ? 'border-[#f2b5a5]/70 bg-[linear-gradient(160deg,rgba(242,181,165,.16),rgba(217,226,238,.08))]' : 'border-[#f2b5a5]/30 bg-white/[0.04]'}`}>
                  {mine && <span className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-[#2a0838] ${s ? 'bg-[#ffe38a]' : 'bg-[#f2b5a5]'}`} title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={s ? 112 : 96} icon={icon} />
                  <span className={`mt-3 text-sm font-black ${s ? 'text-[#ffe9b8]' : 'text-[#ffd9cf]'}`}>{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{desc}</span>
                  {holderLine(icon) && <span className="mt-1.5 flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffc2ad]"><Users size={10} />{holderLine(icon)}</span>}
                  {!mine && (shareEventOpen()
                    ? <button type="button" onClick={(e) => { e.stopPropagation(); openShareEvent(); }} className={`mt-2.5 rounded-full px-3 py-1 text-[11px] font-black text-[#2a0838] ${s ? 'bg-[linear-gradient(90deg,#ffe38a,#ffb36b_40%,#ff7aa8)]' : 'bg-[linear-gradient(90deg,#fff0ea,#f2b5a5_45%,#d9e2ee)]'}`}>{join}</button>
                    : <span className="mt-2.5 text-[10.5px] font-bold text-white/40">{t('evShareEnded')}</span>)}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 퍼즐 크라임 EP.1: clear and grades granted as a run finishes, the ranking places by refresh_ms_tops
            (20271215500000_missing_study_rewards.sql, 20271215900000_missing_study_icon_set.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#e0a43a]/40 bg-[radial-gradient(ellipse_at_50%_0%,#3a2716,#140f0b_72%)] p-5 text-[#f3e7d0] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#e0a43a]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Search size={18} className="text-[#ffd98a]" />{t('crimeTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffd98a]">{t('crimeRule')}</p>
          {([['crimeCase', 'crimeCaseNote', DETECTIVE_CASE, 'grid-cols-2'], ['crimeGrade', 'crimeGradeNote', DETECTIVE_GRADES, 'grid-cols-2 sm:grid-cols-4'],
            ['crimeRank', 'crimeRankNote', DETECTIVE_RANKS, 'grid-cols-2 sm:grid-cols-4']] as const).map(([title, note, tiers, cols]) => (
            <div key={title} className="relative mt-5">
              <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] font-black text-[#ffd98a]">{t(title)}<span className="text-[11px] font-bold text-white/45">{t(note)}</span></p>
              <ul className={`mt-2.5 grid gap-2.5 ${cols}`}>
                {tiers.map((tier) => {
                  const icon = `pc-${tier}`;
                  const mine = owned.has(icon);
                  const name = ti(detectiveNameKey(tier));
                  const open = () => setDetail({ key: icon, icon, name, href: '/missing-study', dark: true });
                  const who = holderLine(icon);
                  return (
                    <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#ffd98a]/70 bg-[#ffd98a]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                      {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#ffd98a] text-[#2b2118]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                      <Stone name={name} size={tiers === DETECTIVE_CASE ? 88 : 76} icon={icon} />
                      <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffd98a]">{name}</span>
                      <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`crimeDesc_${tier}`)}</span>
                      {(who || tiers === DETECTIVE_RANKS) && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffd98a]"><Users size={10} className="shrink-0" /><span className="truncate">{who ?? t('noHolder')}</span></span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>

        {/* 퍼즐 크라임 EP.2 「퍼즐 저택」: its own set (20271217000000_puzzle_crime_ep2_icons.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#e9c46a]/40 bg-[radial-gradient(ellipse_at_50%_0%,#24503d,#0c1a13_72%)] p-5 text-[#f3ece0] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#e9c46a]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><KeyRound size={18} className="text-[#e9c46a]" />{t('mansionTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#f6e3b0]">{t('mansionRule')}</p>
          {([['crimeCase', 'crimeCaseNote', MANSION_CASE, 'grid-cols-2'], ['mansionGrade', 'crimeGradeNote', MANSION_GRADES, 'grid-cols-2 sm:grid-cols-4'],
            ['crimeRank', 'crimeRankNote', MANSION_RANKS, 'grid-cols-2 sm:grid-cols-4'], ['mansionBadge', 'mansionBadgeNote', MANSION_BADGES, 'grid-cols-3']] as const).map(([title, note, tiers, cols]) => (
            <div key={title} className="relative mt-5">
              <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] font-black text-[#f6e3b0]">{t(title)}<span className="text-[11px] font-bold text-white/45">{t(note)}</span></p>
              <ul className={`mt-2.5 grid gap-2.5 ${cols}`}>
                {tiers.map((tier) => {
                  const icon = `pm-${tier}`;
                  const mine = owned.has(icon);
                  const name = ti(mansionNameKey(tier));
                  const open = () => setDetail({ key: icon, icon, name, href: '/puzzle-mansion', dark: true });
                  const who = holderLine(icon);
                  return (
                    <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#e9c46a]/70 bg-[#e9c46a]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                      {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#e9c46a] text-[#1a1208]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                      <Stone name={name} size={tiers === MANSION_CASE ? 88 : 76} icon={icon} />
                      <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#f6e3b0]">{name}</span>
                      <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`mansionDesc_${tier}`)}</span>
                      {(who || tiers === MANSION_RANKS) && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#f6e3b0]"><Users size={10} className="shrink-0" /><span className="truncate">{who ?? t('noHolder')}</span></span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>

        {/* 퍼즐 크라임 EP.3 「퍼즐대회 살인사건」: its own set (20280101002300_puzzle_crime_ep3_icons.sql); while the episode is a
            draft only the maker sees this section */}
        <ContestGate>
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#f9d45c]/40 bg-[radial-gradient(ellipse_at_50%_0%,#24497f,#0a1428_72%)] p-5 text-[#eef3ff] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#f9d45c]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Trophy size={18} className="text-[#f9d45c]" />{t('contestTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffe9a8]">{t('contestRule')}</p>
          {([['crimeCase', 'crimeCaseNote', CONTEST_CASE, 'grid-cols-2'], ['contestGrade', 'crimeGradeNote', CONTEST_GRADES, 'grid-cols-2 sm:grid-cols-4'],
            ['crimeRank', 'crimeRankNote', CONTEST_RANKS, 'grid-cols-2 sm:grid-cols-4'], ['contestBadge', 'contestBadgeNote', CONTEST_BADGES, 'grid-cols-3']] as const).map(([title, note, tiers, cols]) => (
            <div key={title} className="relative mt-5">
              <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] font-black text-[#ffe9a8]">{t(title)}<span className="text-[11px] font-bold text-white/45">{t(note)}</span></p>
              <ul className={`mt-2.5 grid gap-2.5 ${cols}`}>
                {tiers.map((tier) => {
                  const icon = `pg-${tier}`;
                  const mine = owned.has(icon);
                  const name = ti(contestNameKey(tier));
                  const open = () => setDetail({ key: icon, icon, name, href: '/puzzle-contest', dark: true });
                  const who = holderLine(icon);
                  return (
                    <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#f9d45c]/70 bg-[#f9d45c]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                      {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#f9d45c] text-[#1c1503]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                      <Stone name={name} size={tiers === CONTEST_CASE ? 88 : 76} icon={icon} />
                      <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffe9a8]">{name}</span>
                      <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`contestDesc_${tier}`)}</span>
                      {(who || tiers === CONTEST_RANKS) && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffe9a8]"><Users size={10} className="shrink-0" /><span className="truncate">{who ?? t('noHolder')}</span></span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
        </ContestGate>

        {/* 슬리더링크 대항전: its own set (20271217500000_slither_region_war.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#8f7cff]/40 bg-[radial-gradient(ellipse_at_50%_0%,#2c2170,#0d0a24_72%)] p-5 text-[#ecebff] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#8f7cff]/25 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><MapIcon size={18} className="text-[#b3a6ff]" />{t('regionTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#e2dcff]">{t('regionRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {REGION_TIERS.map((tier) => {
              const icon = `rw-${tier}`;
              const mine = owned.has(icon);
              const name = ti(regionNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/region-war', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#8f7cff]/70 bg-[#8f7cff]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#8f7cff] text-white" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#e2dcff]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`regionDesc_${regionKey(tier)}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#e2dcff]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 금은동: its own set (20271218300000_gold_silver_bronze_icons.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#f2c14e]/40 bg-[radial-gradient(ellipse_at_50%_0%,#3a2a10,#0a1820_72%)] p-5 text-[#fff4d6] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#f2c14e]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Scale size={18} className="text-[#f2c14e]" />{t('gsbTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffe9b0]">{t('gsbRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {GSB_TIERS.map((tier) => {
              const icon = `gs-${tier}`;
              const mine = owned.has(icon);
              const name = ti(gsbNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/gold-silver-bronze', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#f2c14e]/70 bg-[#f2c14e]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#f2c14e] text-[#1b1405]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffe9b0]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`gsbDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffe9b0]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 초이스 홀덤: its own set (20271218600000_choice_holdem_icons.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#4fe3c1]/40 bg-[radial-gradient(ellipse_at_50%_0%,#123a33,#0a1820_72%)] p-5 text-[#e6fff8] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#4fe3c1]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Spade size={18} className="text-[#4fe3c1]" />{t('chTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#b8fbe9]">{t('chRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CH_TIERS.map((tier) => {
              const icon = `ch-${tier}`;
              const mine = owned.has(icon);
              const name = ti(chNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/choice-holdem', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#4fe3c1]/70 bg-[#4fe3c1]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#4fe3c1] text-[#05241c]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#b8fbe9]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`chDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#b8fbe9]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 산타의 빙판 배달: two Christmas icons, earned until 2026-12-31 KST (20280101001300_ice_delivery.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#ff7a7e]/40 bg-[radial-gradient(ellipse_at_50%_0%,#5a1a2a,#0c1a38_72%)] p-5 text-[#fff1f1] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff5a5f]/20 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#9fe3ff]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Snowflake size={18} className="text-[#9fe3ff]" />{t('sdTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffd6d6]">{t('sdRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5">
            {SD_TIERS.map((tier) => {
              const icon = `sd-${tier}`;
              const mine = owned.has(icon);
              const name = ti(sdNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/ice-delivery', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#ff7a7e]/70 bg-[#ff5a5f]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#ff7a7e] text-[#2a0a10]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffd6d6]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`sdDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffd6d6]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 퍼즐띵크 큐브: its own two (20280101000800_puzzle_cube.sql); 1st place is lent for the three days after its period */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#5aa2ff]/40 bg-[radial-gradient(ellipse_at_50%_0%,#1c4478,#0b1424_72%)] p-5 text-[#eef6ff] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#5aa2ff]/20 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#ffd21a]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Box size={18} className="text-[#5aa2ff]" />{t('cbTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#d6e8ff]">{t('cbRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5">
            {CB_TIERS.map((tier) => {
              const icon = `cb-${tier}`;
              const mine = owned.has(icon);
              const name = ti(cbNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/puzzle-cube', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#5aa2ff]/70 bg-[#5aa2ff]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#5aa2ff] text-[#0b1424]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#d6e8ff]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`cbDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#d6e8ff]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 퍼즐 스너그: its own set (20280101000000_puzzle_snug.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#b49bff]/40 bg-[radial-gradient(ellipse_at_50%_0%,#2a1f6e,#050822_72%)] p-5 text-[#f3ecff] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#b49bff]/20 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#45d6f5]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Orbit size={18} className="text-[#b49bff]" />{t('psTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#e2d8ff]">{t('psRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PS_TIERS.map((tier) => {
              const icon = `ps-${tier}`;
              const mine = owned.has(icon);
              const name = ti(psNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/puzzle-snug', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#b49bff]/70 bg-[#b49bff]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#b49bff] text-[#140f33]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#e2d8ff]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`psDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#e2d8ff]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 오늘의 주차장: its own set (20271228100000_parking.sql) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#ff4fd8]/40 bg-[radial-gradient(ellipse_at_50%_0%,#2a1046,#080a18_72%)] p-5 text-[#f3ecff] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff4fd8]/20 blur-3xl" />
          <span className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#3ee8ff]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Car size={18} className="text-[#3ee8ff]" />{t('pkTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffc9f3]">{t('pkRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PK_TIERS.map((tier) => {
              const icon = `pk-${tier}`;
              const mine = owned.has(icon);
              const name = ti(pkNameKey(tier));
              const open = () => setDetail({ key: icon, icon, name, href: '/parking', dark: true });
              const who = holderLine(icon);
              return (
                <li key={tier} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#ff4fd8]/70 bg-[#ff4fd8]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4fd8] text-[#1a0516]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <Stone name={name} size={80} icon={icon} />
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffc9f3]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t(`pkDesc_${tier}`)}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffc9f3]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 3개의 문: the lucky set, plainer to legendary by how rare the room is (threeDoors/TdIcons) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#7dffb0]/30 bg-[radial-gradient(ellipse_at_50%_0%,#173a28,#0c0f1c_72%)] p-5 text-[#effff4] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ffd25e]/15 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><DoorOpen size={18} className="text-[#7dffb0]" />{t('tdTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#d9ffe6]">{t('tdRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[...TD_BADGE_ROOMS.map((rooms) => ({ icon: `td-${rooms}`, name: ti(tdIconNameKey(rooms)), desc: t('tdDesc', { n: rooms }), odds: t(`tdOdds_${rooms}`), big: rooms === 20 })),
              { icon: 'td-curse', name: ti('td_curse'), desc: t('tdCurseDesc', { n: TD_CURSE_STREAK }), odds: t('tdCurseOdds', { x: curseOneIn().toLocaleString('en-US'), pct: (100 / curseOneIn()).toFixed(2) }), big: false },
              { icon: 'c-three_doors', name: ti('crownLuck'), desc: t('tdCrownDesc'), odds: t('tdCrownOdds'), big: true }].map(({ icon, name, desc, odds, big }) => {
              const mine = owned.has(icon);
              const open = () => setDetail({ key: icon, icon, name, href: '/three-doors', dark: true });
              const who = holderLine(icon);
              return (
                <li key={icon} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#7dffb0]/70 bg-[#7dffb0]/10' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#7dffb0] text-[#0c2a18]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <span className={user && !mine ? 'opacity-45 grayscale-[.5]' : undefined}><Stone name={name} size={big ? 84 : 76} icon={icon} /></span>
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#d9ffe6]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{desc}</span>
                  <span className="mt-1 break-keep text-[10px] font-black leading-4 text-[#ffe9a0]">{odds}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#d9ffe6]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 퍼즐의 탑: one icon per ten floors cleared, plain at 10F to brilliant at 100F (puzzleTower/TowerIcons) */}
        <section className="relative mt-6 overflow-hidden rounded-[26px] border border-[#ffc93c]/35 bg-[radial-gradient(ellipse_at_50%_0%,#2b2350,#0c0b1f_72%)] p-5 text-[#fff6dc] sm:p-6">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ffc93c]/20 blur-3xl" />
          <h2 className="relative flex items-center gap-2 text-lg font-black"><Castle size={18} className="text-[#ffc93c]" />{t('ptowerTitle')}</h2>
          <p className="relative mt-1.5 inline-flex break-keep rounded-full bg-white/10 px-3 py-1 text-[11px] font-black text-[#ffe9a8]">{t('ptowerRule')}</p>
          <ul className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {TOWER_ICON_FLOORS.map((floor) => {
              const icon = `tw-${floor}`;
              const mine = owned.has(icon);
              const name = ti(towerIconNameKey(floor));
              const open = () => setDetail({ key: icon, icon, name, href: '/puzzle-tower', dark: true });
              const who = holderLine(icon);
              return (
                <li key={floor} role="button" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 pb-3.5 pt-4 text-center transition hover:border-white/30 ${mine ? 'border-[#ffc93c]/70 bg-[#ffc93c]/12' : 'border-white/10 bg-white/[0.04]'}`}>
                  {mine && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#ffc93c] text-[#2a1d05]" title={t('owned')}><Check size={12} strokeWidth={3} /></span>}
                  <span className={user && !mine ? 'opacity-45 grayscale-[.5]' : undefined}><Stone name={name} size={floor === 100 ? 84 : 76} icon={icon} /></span>
                  <span className="mt-2.5 break-keep text-[13px] font-black leading-tight text-[#ffe9a8]">{name}</span>
                  <span className="mt-1 break-keep text-[11px] font-bold leading-4 text-white/60">{t('ptowerDesc', { n: floor })}</span>
                  {who && <span className="mt-1.5 flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ffe9a8]"><Users size={10} className="shrink-0" /><span className="truncate">{who}</span></span>}
                </li>
              );
            })}
          </ul>
        </section>

        {section('colors', <Palette size={18} className="text-[#3f8cff]" />, t('colorsTitle'), t('colorsRule'),
          <ul className={grid}>{STONE_COLORS.map((c) => cell(c, tr(`stoneColor.${c}`), undefined, '__free__'))}</ul>)}

        {section('piece', <Crown size={18} className="text-[#e8a33c]" />, t('pieceTitle'), t('pieceRule'),
          Array.from({ length: piecePeriodOf() }, (_, i) => piecePeriodOf() - i).map((week) => (
            <div key={week} className="mt-4">
              <p className="text-[11px] font-black text-black/45">{t('pieceWeek', { n: week })}</p>
              <ul className={`${grid} mt-2`}>{([1, 2, 3] as const).map((place) => cell(`w${week}-${place}`, champ(week, place), t('place', { n: place })))}</ul>
            </div>
          )))}

        {section('hell', <Skull size={18} className="text-[#ff3355]" />, t('hellTitle'), t('hellRule'),
          <ul className={grid}>{([1, 2, 3] as const).map((place) => (
            <li key={place} role="button" tabIndex={0} onClick={() => setDetail({ key: `h-${place}`, icon: `h1-${place}`, name: ti(`hellName${place}`), dark: true })} onKeyDown={(e) => { if (e.key === 'Enter') setDetail({ key: `h-${place}`, icon: `h1-${place}`, name: ti(`hellName${place}`), dark: true }); }}
              className={`relative flex cursor-pointer flex-col items-center rounded-2xl border px-1.5 pb-2.5 pt-3 transition hover:border-white/30 ${owned.has(`h-${place}`) ? 'border-[#ff2bd6]/70 bg-[#ff2bd6]/10' : 'border-white/10 bg-white/[0.04]'}`}>
              {owned.has(`h-${place}`) && <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff2bd6] text-white"><Check size={10} strokeWidth={3} /></span>}
              <Stone name={ti(`hellName${place}`)} size={56} icon={`h1-${place}`} />
              <span className="mt-1.5 text-center text-[11px] font-black">{ti(`hellName${place}`)}</span>
              <span className="mt-0.5 line-clamp-1 break-all text-center text-[10px] font-bold text-[#ff8ea0]">{t('place', { n: place })}{holderLine(`h-${place}`) ? ` · ${holderLine(`h-${place}`)}` : ''}</span>
            </li>
          ))}</ul>, true)}

        {section('open', <Swords size={18} className="text-[#5b6cff]" />, t('openTitle'), t('openRule'),
          <ul className={grid}>{([1, 2, 3] as const).map((place) => cell(`o-${place}`, ti('openLabel', { place }), openTop.get(place) ?? t('noHolder')))}</ul>)}

        {section('m2048', <Sparkles size={18} className="text-[#e8b730]" />, t('m2048Title'), t('m2048Rule'),
          <ul className={grid}>{M2048_TIERS.map((n) => cell(`m${n}`, ti('m2048', { n })))}</ul>)}

        {section('play', <Clock size={18} className="text-[#7a4cff]" />, t('playTitle'), t('playRule'),
          <>
            {user && playSec !== null && (
              <div className="mt-3 max-w-md">
                <p className="text-[11px] font-black text-black/55">{t('playMine', { h: (playSec / 3600).toFixed(1) })}</p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#c77a45,#b9c2cf,#f5c53a,#b48cff)]" style={{ width: `${Math.min(100, playSec / 3600)}%` }} /></div>
              </div>
            )}
            <ul className={grid}>{PLAY_HOURS.map((h) => cell(`t${h}`, ti('playHours', { n: h })))}</ul>
          </>)}

        {section('tower', <Boxes size={18} className="text-[#8b6cff]" />, t('towerTitle'), t('towerRule'),
          <ul className={grid}>{([1, 3, 5] as const).map((n) => cell(`bt-${n}`, ti('towerN', { n }), t(`towerNeed${n}`), `bt-${n}`, '/block-stack'))}</ul>)}

        {section('badges', <Trophy size={18} className="text-[#ff8a5c]" />, t('badgeTitle'), t('badgeRule'),
          <ul className={grid}>{cell('fw', ti('friendWin'))}{cell('ow', ti('openWin'))}{cell('hc', ti('hellClear'))}</ul>)}

        {section('hard', <Medal size={18} className="text-[#8a94a3]" />, t('hardTitle'), t('hardRule'),
          <ul className={grid}>{HARD_GAMES.map((g) => cell(`x-${g}`, gameName(g), undefined, `x-${g}`, CERT_GAMES[g].href))}</ul>)}

        {section('crowns', <Gamepad2 size={18} className="text-[#ff6b4a]" />, t('crownTitle'), t('crownRule'),
          <ul className={grid}>{CROWN_GAMES.map((g) => cell(`c-${g}`, gameName(g), holders.get(g) ?? t('noHolder'), `c-${g}`, `/ranking/${rankSlug(g)}`))}</ul>)}
      </div>

      {detail && (() => {
        const rows = list?.key === detail.key ? list.rows : null;
        const total = counts.get(detail.key)?.n ?? rows?.length ?? 0;
        return (
          <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-center" onClick={() => setDetail(null)}>
            <div role="dialog" aria-modal="true" aria-label={detail.name} onClick={(e) => e.stopPropagation()} className="relative flex max-h-[80svh] w-full max-w-sm flex-col rounded-[26px] bg-white p-5 text-[#17201e] shadow-[0_24px_80px_rgba(0,0,0,.45)]">
              <button type="button" onClick={() => setDetail(null)} aria-label={t('close')} className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-black/60 hover:bg-black/10"><X size={16} /></button>
              <div className="flex items-center gap-3 pr-8">
                <span className={`flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl ${detail.dark ? 'bg-[#14101f]' : 'bg-[#f3f0e8]'}`}><Stone name={detail.name} size={60} icon={detail.icon} /></span>
                <div className="min-w-0">
                  <p className="break-keep text-lg font-black leading-tight">{detail.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-black text-[#c2410c]"><Users size={13} />{total === 1 && rows?.[0] ? t('holdersOne', { name: rows[0].nickname }) : t('holdersTotal', { n: total })}</p>
                </div>
              </div>
              <p className="mt-4 text-[11px] font-black tracking-[0.12em] text-black/40">{t('holdersTitle')}</p>
              <div className="mt-1.5 min-h-[72px] flex-1 overflow-y-auto">
                {!rows ? <p className="py-6 text-center text-xs font-bold text-black/40">…</p>
                  : rows.length === 0 ? <p className="rounded-2xl bg-[#f3f0e8] py-6 text-center text-xs font-bold text-black/50">{t('holdersNone')}</p> : (
                    <ol className="space-y-1">
                      {rows.map((r, i) => (
                        <li key={i} className="flex items-center gap-2 rounded-xl bg-[#f6f4ee] px-3 py-2">
                          <span className="w-5 shrink-0 text-center font-mono text-[10px] font-black text-black/35">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold">{r.nickname}</span>
                          <span className="shrink-0 font-mono text-[10px] font-bold text-black/40">{new Date(r.granted_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'numeric', day: 'numeric' })}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                {rows && total > rows.length && <p className="mt-2 text-center text-[11px] font-bold text-black/45">{t('holdersMore', { n: total - rows.length })}</p>}
              </div>
              {detail.href && <Link href={detail.href} className="mt-4 flex items-center justify-center gap-1.5 rounded-2xl bg-[#17201e] py-3 text-sm font-black text-white">{detail.icon.startsWith('c-') ? t('goRanking') : t('goGame')}<ArrowRight size={15} /></Link>}
            </div>
          </div>
        );
      })()}
    </main>
  );
}
