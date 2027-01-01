"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from './AuthProvider';
import { Fireworks } from './HallCelebration';
import { Stone, refreshStoneChoices } from './StoneAvatar';
import { type IconRef, parseIcon } from './ProfileIcons';
import { MY_ICON_ANCHOR } from './StonePicker';
import { useIconLabel } from './useIconLabel';
import type { DetectiveTier } from './DetectiveIcons';
import type { MansionTier } from './MansionIcons';
import type { ContestTier } from './ContestIcons';
import { type RegionTier, regionKey } from './SlitherRegionIcons';
import type { GsbTier } from './goldSilverBronze/GsbIcons';
import type { ChTier } from './choiceHoldem/ChIcons';
import type { PkTier } from './parking/ParkingIcons';
import type { PsTier } from './puzzleSnug/SnugIcons';
import type { TdBadgeRooms } from './threeDoors/TdIcons';
import { TD_CURSE_STREAK, curseOneIn } from '@/lib/threeDoors';
import ResultAd from '@/components/ResultAd';

/** Ask for this after something may have earned an icon (e.g. 2048 just made a 2048 block). */
export const ICONS_CHECK_EVENT = 'puzzlthink:icons-check';
export const checkNewIcons = (delayMs = 0) => window.dispatchEvent(new CustomEvent<{ delayMs: number }>(ICONS_CHECK_EVENT, { detail: { delayMs } }));

/** 퍼즐 크라임: a ranking place sits with the #1 crowns, the S grade above the other grades, the clear last. */
const DETECTIVE_WEIGHT: Record<DetectiveTier, number> = { r1: 853, r2: 852, r3: 851, r10: 845, s: 820, a: 805, true: 790, b: 775, c: 765, clear: 760 };
/** 퍼즐 크라임 EP.2: the same steps just above EP.1's, the bonus badges with the grades below TRUE END. */
const MANSION_WEIGHT: Record<MansionTier, number> = { r1: 854, r2: 853, r3: 852, r10: 846, s: 821, a: 806, true: 791, star: 788, b: 776, ends: 770, map: 769, c: 766, clear: 761 };
/** 퍼즐 크라임 EP.3: the same steps just above EP.2's. */
const CONTEST_WEIGHT: Record<ContestTier, number> = { r1: 855, r2: 854, r3: 853, r10: 847, s: 822, a: 807, true: 792, full: 789, b: 777, ends: 771, lock: 770, c: 767, clear: 762 };
/** 지역대전: the throne with the #1 crowns, the PUZZLTHINK #1 region just above the winning region, the king and the winning region above the grades, the badge with the clears. */
const REGION_WEIGHT: Record<RegionTier, number> = { throne: 851, pt1: 833, 'ny27-1': 834, ny27: 763, 'champ-1': 850, 'champ-2': 849, 'champ-3': 848, win: 832, king: 830, badge: 762, join: 758 };
/** 금은동: the 3-player final with the region winners, kill weight above the clears, the two wins with friend/open wins. */
const GSB_WEIGHT: Record<GsbTier, number> = { trio: 834, kill: 764, open: 382, win: 372 };
/** 초이스 홀덤: all five 어려움 regulars beaten with the region winners, the open win with friend/open wins, the first win last. */
const CH_WEIGHT: Record<ChTier, number> = { five: 833, open: 381, win: 371 };
/** 오늘의 주차장: the special clear and 100 lots with the region winners, 50 lots and the lock with the kill weight, then the counts. */
const PK_WEIGHT: Record<PkTier, number> = { hell: 836, '100': 835, '50': 766, lock: 765, '10': 384, '1': 373 };
const PS_WEIGHT: Record<PsTier, number> = { hole: 836, '100': 835, '50': 766, flash: 700, '10': 384, '1': 373 };
/** 3개의 문: by how rare the room is — 20 rooms (1 in 3,325) next to the #1 crowns, 5 rooms with the first wins. */
const TD_WEIGHT: Record<TdBadgeRooms, number> = { 20: 848, 15: 836, 10: 600, 5: 373 };

/** Which new icon leads the popup: HIDDEN MISSION, then the contest / #1 / 2048 icons, then the achievement badges. */
function weight(ref: IconRef | null): number {
  if (!ref) return 0;
  switch (ref.kind) {
    case 'dev': return 2000;
    case 'mission': return 1000 + (ref.mission === 'rank' ? 3 : ref.mission === 'hell' ? 2 : 1);
    case 'tester': return ref.tier === 'founder' ? 960 : ref.tier === '14d' ? 955 : 950;
    case 'event': return ref.event === 'shareA' ? 990 : 1100; // 공유 이벤트: S (우수 게시글) above HIDDEN MISSION, A right below it
    case 'stage': return ref.tier === '5s' ? 888 : ref.tier === '5a' ? 858 : ref.tier === '5b' ? 378 : ref.tier === 'debut' ? 340 : 377; // S on five stones: above every #1 crown, like OX's twenty
    case 'perk': return ref.tier === 1000 ? 1500 : 1200; // told by their own popup (HallPerks); here only if that one was missed
    case 'composer': return 945; // their own song is in PUZZLSTAGE: given by hand, one member at a time
    case 'app': return 940; // the Play app's welcome gift, right below the tester icons
    case 'piece': case 'hell': case 'open': return 900 - ref.place;
    case 'crown': return ref.game === 'blockglass' ? 880 : ref.game === 'three_doors' ? 860 : 850; // the crystal and lucky crowns above the other #1 crowns
    case 'liar': return 800;
    case 'tower': return 320 + ref.tier;
    case 'detective': return DETECTIVE_WEIGHT[ref.tier];
    case 'mansion': return MANSION_WEIGHT[ref.tier];
    case 'contest': return CONTEST_WEIGHT[ref.tier];
    case 'region': return REGION_WEIGHT[ref.tier];
    case 'gsb': return GSB_WEIGHT[ref.tier];
    case 'choice': return CH_WEIGHT[ref.tier];
    case 'parking': return PK_WEIGHT[ref.tier];
    case 'half': return ref.tier === 'radiant' ? 895 : ref.tier === 'exact' ? 860 : ref.tier === 'first' ? 846 : 373; // an exact half of a HELL shape above the #1 crowns, then one of a hard shape
    case 'ox': return { skill: 375, solo: 376, fate: 855, first: 847, king: 885 }[ref.tier]; // all twenty right is a once-in-a-season run: above every #1 crown
    case 'cube': return ref.tier === 'king' ? 852 : 374; // the 3-day 1st place sits with the #1 crowns, the clear with the first wins
    case 'paint':
    case 'santa': return ref.tier === 'first' ? 845 : 372; // the day's 1st sits with the #1 crowns, the clear with the first wins
    case 'snug': return PS_WEIGHT[ref.tier];
    case 'luck': return TD_WEIGHT[ref.rooms];
    case 'curse': return 720; // 1 in 243: between room 10 (1 in 58) and room 15 (1 in 438)
    case 'ptower': return ref.floor === 100 ? 870 : 320 + ref.floor * 5; // 퍼즐의 탑: 10F 370 … 90F 770, the summit with the #1 crowns
    case 'm2048': return 700 + Math.log2(ref.tier);
    case 'play': return 500 + ref.hours;
    case 'hellClear': return 400;
    case 'openWin': return 380;
    case 'friendWin': return 370;
    case 'hard': return 300;
  }
}

type Theme = { kicker: string; card: string; glow: string; rays: string; ring: string; accent: string; ink: string; label: string };
const GOLD: Theme = {
  kicker: 'NEW ICON', card: 'from-[#2a2212] via-[#17201e] to-[#0f130f]', glow: 'rgba(255,204,77,.35)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(255,214,110,.55) 10deg 14deg, transparent 16deg 30deg)',
  ring: '#ffcc4d', accent: '#ffcc4d', ink: '#2a1d05', label: '#ffe08a',
};
const MISSION: Theme = {
  kicker: 'HIDDEN MISSION CLEAR', card: 'from-[#2a1670] via-[#150b44] to-[#08041f]', glow: 'rgba(169,139,255,.45)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(124,243,255,.5) 10deg 13deg, transparent 15deg 22deg, rgba(255,107,196,.45) 24deg 27deg, transparent 29deg 36deg)',
  ring: '#a98bff', accent: '#ffd36b', ink: '#1a0a4a', label: '#ffe08a',
};

/** 퍼즐 크라임 EP.2 「퍼즐 저택」: the mansion's green wallpaper and brass, key-gold rays. */
const MANSION: Theme = {
  kicker: 'PUZZLE MANSION', card: 'from-[#1f4a37] via-[#10261c] to-[#0a140f]', glow: 'rgba(233,196,106,.42)',
  rays: 'conic-gradient(from 0deg, transparent 0 9deg, rgba(233,196,106,.5) 11deg 14deg, transparent 16deg 30deg)',
  ring: '#e9c46a', accent: '#e9c46a', ink: '#1a1208', label: '#f6e3b0',
};
/** 퍼즐 크라임 EP.3 「퍼즐대회 살인사건」: a winter night, gold deco rays and snow-blue ones between them. */
const CONTEST: Theme = {
  kicker: 'PUZZLE CONTEST', card: 'from-[#1b3a6b] via-[#0c1c3a] to-[#060d1c]', glow: 'rgba(143,190,255,.45)',
  rays: 'conic-gradient(from 0deg, transparent 0 7deg, rgba(249,212,92,.6) 9deg 12deg, transparent 14deg 22deg, rgba(173,214,255,.45) 24deg 26deg, transparent 28deg 36deg)',
  ring: '#f9d45c', accent: '#f9d45c', ink: '#1c1503', label: '#ffe9a8',
};

/** 슬리더링크 대항전: the map's violet night and the nine regions' colours turning round the stage. */
const REGION: Theme = {
  kicker: 'REGION CLASH', card: 'from-[#2c2170] via-[#151040] to-[#08061c]', glow: 'rgba(143,124,255,.5)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(255,91,110,.45) 10deg 13deg, transparent 15deg 22deg, rgba(63,140,255,.45) 24deg 27deg, transparent 29deg 36deg, rgba(255,210,63,.5) 38deg 41deg, transparent 43deg 50deg, rgba(63,207,106,.45) 52deg 55deg, transparent 57deg 64deg)',
  ring: '#8f7cff', accent: '#ffd36b', ink: '#1a0a4a', label: '#e2dcff',
};

/** 3개의 문: a night room lit by an open door, clover-green and rainbow rays. */
const LUCK: Theme = {
  kicker: 'LUCKY DOOR', card: 'from-[#163a26] via-[#121a2e] to-[#1c0f33]', glow: 'rgba(125,255,176,.4)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(255,210,94,.6) 10deg 13deg, transparent 15deg 22deg, rgba(125,255,176,.5) 24deg 27deg, transparent 29deg 36deg, rgba(255,122,176,.45) 38deg 41deg, transparent 43deg 50deg)',
  ring: '#7dffb0', accent: '#ffd25e', ink: '#1f1406', label: '#d9ffe6',
};

/** 3개의 문's 지옥의 네잎클로버: the hell room, crimson and ember rays. */
const CURSE: Theme = {
  kicker: 'HELL CLOVER', card: 'from-[#4a0814] via-[#1c0509] to-[#0a0204]', glow: 'rgba(255,36,72,.5)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(255,36,72,.55) 10deg 13deg, transparent 15deg 22deg, rgba(255,140,60,.5) 24deg 27deg, transparent 29deg 36deg, rgba(255,210,94,.4) 38deg 41deg, transparent 43deg 50deg)',
  ring: '#ff3355', accent: '#ff8a5c', ink: '#2a0308', label: '#ffd6dc',
};

/** 블록쌓기 유리 블록's #1: the crystal crown gets an icy stage with spectrum rays. */
const CRYSTAL: Theme = {
  kicker: 'CRYSTAL CROWN', card: 'from-[#0d3a5c] via-[#0a1f3a] to-[#140a33]', glow: 'rgba(124,220,255,.5)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(124,243,255,.55) 10deg 13deg, transparent 15deg 20deg, rgba(255,214,242,.5) 22deg 25deg, transparent 27deg 32deg, rgba(201,162,255,.5) 34deg 36deg, transparent 38deg 45deg)',
  ring: '#9ad8ff', accent: '#bdf1ff', ink: '#0a2442', label: '#dff6ff',
};

const DEV: Theme = {
  kicker: 'DEVELOPER ONLY', card: 'from-[#3a0a14] via-[#121528] to-[#07080f]', glow: 'rgba(255,90,74,.45)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(255,216,107,.55) 10deg 13deg, transparent 15deg 22deg, rgba(255,107,74,.5) 24deg 27deg, transparent 29deg 36deg)',
  ring: '#ffd86b', accent: '#ffd86b', ink: '#3a0a14', label: '#ffe08a',
};

/** 공유 이벤트 ev-share, S tier: a sunset-to-violet stage, holographic rays (gold, pink, cyan, violet), a gold ring. */
const EVENT: Theme = {
  kicker: 'SHARE EVENT', card: 'from-[#5a1a2a] via-[#2a0f4a] to-[#0d0620]', glow: 'rgba(255,120,110,.55)',
  rays: 'conic-gradient(from 0deg, transparent 0 6deg, rgba(255,227,138,.7) 8deg 11deg, transparent 13deg 18deg, rgba(255,79,139,.55) 20deg 23deg, transparent 25deg 30deg, rgba(124,243,255,.55) 32deg 35deg, transparent 37deg 42deg, rgba(183,139,255,.55) 44deg 47deg, transparent 49deg 54deg)',
  ring: '#ffe38a', accent: 'linear-gradient(90deg,#ffe38a,#ffb36b 40%,#ff7aa8)', ink: '#2a0838', label: '#ffe9b8',
};
/** 공유 이벤트 ev-share-a, A tier: a rose-gold stage, pearl and blush rays, a rose-gold ring (a step below S). */
const EVENT_A: Theme = {
  kicker: 'SHARE EVENT', card: 'from-[#4a1e2c] via-[#24141f] to-[#100a10]', glow: 'rgba(242,170,155,.45)',
  rays: 'conic-gradient(from 0deg, transparent 0 9deg, rgba(255,217,207,.6) 11deg 14deg, transparent 16deg 26deg, rgba(217,226,238,.5) 28deg 31deg, transparent 33deg 45deg)',
  ring: '#f2b5a5', accent: 'linear-gradient(90deg,#fff0ea,#f2b5a5 55%,#e3c0d0)', ink: '#3a1430', label: '#ffd9cf',
};
/** The Play app's welcome gift: a clear blue stage with mint ribbon rays. */
const APP: Theme = {
  kicker: 'WELCOME GIFT', card: 'from-[#12408f] via-[#0b2355] to-[#060f28]', glow: 'rgba(90,180,255,.5)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(165,239,233,.6) 10deg 13deg, transparent 15deg 22deg, rgba(120,190,255,.55) 24deg 27deg, transparent 29deg 36deg)',
  ring: '#a5efe9', accent: 'linear-gradient(90deg,#dcfff8,#9fe9ea 45%,#8cc8ff)', ink: '#0b2a6b', label: '#d6f6ff',
};
const TESTER: Theme = {
  kicker: 'PLAY TESTER', card: 'from-[#1d1060] via-[#120a3a] to-[#071a14]', glow: 'rgba(184,255,58,.35)',
  rays: 'conic-gradient(from 0deg, transparent 0 8deg, rgba(184,255,58,.5) 10deg 13deg, transparent 15deg 22deg, rgba(169,139,255,.5) 24deg 27deg, transparent 29deg 36deg)',
  ring: '#b8ff3a', accent: '#b8ff3a', ink: '#12063a', label: '#d8ff7a',
};

/**
 * "새 아이콘을 얻었어요!" — shown once per new icon, the next time the player opens the site signed in (or right away
 * when a game asks with checkNewIcons). The best new icon takes the stage with turning light rays; the rest line up
 * under it. A HIDDEN MISSION icon gets its own cosmic version. 확인하기 opens 기록실 › 내 프로필 아이콘.
 */
export default function IconUnlock() {
  const { user } = useAuth();
  const [icons, setIcons] = useState<string[]>([]);
  const [equipped, setEquipped] = useState<string | null>(null);
  const busy = useRef(false);

  const check = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase || busy.current) return;
    busy.current = true;
    const { data } = await supabase.rpc('my_new_icons');
    busy.current = false;
    const fresh = (Array.isArray(data) ? (data as { icon: string }[]) : []).map((r) => r.icon).filter((i) => parseIcon(i));
    if (!fresh.length) return;
    setIcons((cur) => [...new Set([...fresh, ...cur])].sort((a, b) => weight(parseIcon(b)) - weight(parseIcon(a))));
    supabase.rpc('mark_icons_seen', { p_icons: fresh }).then(() => {});
    supabase.rpc('my_stone_options').then(({ data: opts }) => setEquipped((opts as { chosen?: string | null } | null)?.chosen ?? null));
    refreshStoneChoices();
    window.dispatchEvent(new Event('puzzlthink:icons-changed'));
  }, []);

  useEffect(() => {
    if (!user) return;
    const timers: number[] = [window.setTimeout(check, 1500)];
    const onCheck = (e: Event) => { timers.push(window.setTimeout(check, (e as CustomEvent<{ delayMs?: number }>).detail?.delayMs ?? 0)); };
    window.addEventListener(ICONS_CHECK_EVENT, onCheck);
    return () => { window.removeEventListener(ICONS_CHECK_EVENT, onCheck); timers.forEach((id) => window.clearTimeout(id)); };
  }, [user, check]);

  if (!icons.length || !user) return null;
  return <UnlockCard icons={icons} equipped={equipped} name={user.user_metadata?.nickname ?? ''} onClose={() => setIcons([])} />;
}

/** The celebration card itself (icons sorted best first). */
export function UnlockCard({ icons, equipped, name, onClose: close }: { icons: string[]; equipped: string | null; name: string; onClose: () => void }) {
  const t = useTranslations('Icons');
  const label = useIconLabel();
  const [hero, ...rest] = icons;
  const heroRef = parseIcon(hero);
  const crystal = heroRef?.kind === 'crown' && heroRef.game === 'blockglass';
  const lucky = heroRef?.kind === 'luck' || heroRef?.kind === 'curse' || (heroRef?.kind === 'crown' && heroRef.game === 'three_doors');
  const curseArgs = { n: TD_CURSE_STREAK, x: curseOneIn().toLocaleString('en-US'), pct: (100 / curseOneIn()).toFixed(2) };
  const theme = heroRef?.kind === 'dev' ? DEV : heroRef?.kind === 'mission' ? MISSION : heroRef?.kind === 'tester' ? TESTER : heroRef?.kind === 'event' ? (heroRef.event === 'shareA' ? EVENT_A : EVENT) : heroRef?.kind === 'app' ? APP : heroRef?.kind === 'mansion' ? MANSION : heroRef?.kind === 'contest' ? CONTEST : heroRef?.kind === 'region' ? REGION : crystal ? CRYSTAL : heroRef?.kind === 'curse' ? CURSE : lucky ? LUCK : GOLD;
  const crown = icons.some((i) => parseIcon(i)?.kind === 'crown');

  return (
    <div className="fixed inset-0 z-[115] flex flex-col items-center overflow-y-auto overscroll-contain bg-black/80 p-4 backdrop-blur-md [&>div]:my-auto [&>div]:shrink-0" role="dialog" aria-modal="true" aria-labelledby="icon-unlock-title">
      <Fireworks />
      <div className={`hall-pop relative my-auto w-full max-w-sm overflow-hidden rounded-[30px] border border-white/15 bg-gradient-to-b ${theme.card} px-6 pb-6 pt-7 text-center text-white`} style={{ boxShadow: `0 0 140px ${theme.glow}, inset 0 1px 0 rgba(255,255,255,.12)` }}>
        <span className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl" style={{ background: theme.glow }} />
        <span className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
        <button type="button" onClick={close} aria-label={t('close')} className="absolute right-4 top-4 z-10 text-white/40 hover:text-white"><X size={18} /></button>

        <span className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-black tracking-[0.22em]" style={{ background: theme.accent, color: theme.ink }}><Sparkles size={11} />{theme.kicker}</span>
        <h2 id="icon-unlock-title" className="relative mt-3 break-keep text-[26px] font-black leading-tight tracking-[-0.03em]">{heroRef?.kind === 'dev' ? t('popupTitleDev') : heroRef?.kind === 'mission' ? t('popupTitleMission') : heroRef?.kind === 'tester' ? t('popupTitleTester') : heroRef?.kind === 'event' ? t(heroRef.event === 'shareA' ? 'popupTitleEventA' : 'popupTitleEvent') : heroRef?.kind === 'app' ? t('popupTitleApp') : heroRef?.kind === 'mansion' ? t('popupTitleMansion') : heroRef?.kind === 'contest' ? t('popupTitleContest') : heroRef?.kind === 'region' ? t('popupTitleRegion') : crystal ? t('popupTitleCrystal') : heroRef?.kind === 'luck' ? t('popupTitleLuck') : heroRef?.kind === 'curse' ? t('popupTitleCurse') : lucky ? t('popupTitleLuckCrown') : icons.length > 1 ? t('popupTitleN', { n: icons.length }) : t('popupTitle')}</h2>

        {/* the stage: turning rays, a pulsing ring, the icon rising in */}
        <div className="relative mx-auto mt-4 flex h-[200px] w-[200px] items-center justify-center">
          <span className="icon-rays absolute inset-[-30px] rounded-full opacity-80" style={{ background: theme.rays, maskImage: 'radial-gradient(circle, #000 30%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, #000 30%, transparent 70%)' }} />
          <span className="icon-ring absolute inset-6 rounded-full border-2" style={{ borderColor: theme.ring }} />
          <span className="absolute inset-10 rounded-full blur-2xl" style={{ background: theme.glow }} />
          <span className="icon-rise relative" style={{ filter: `drop-shadow(0 0 22px ${theme.glow})` }}><Stone name={name} size={140} icon={hero} /></span>
        </div>

        <p className="icon-chip relative mt-1 break-keep text-lg font-black leading-tight" style={{ color: theme.label, animationDelay: '.45s' }}>{label(hero)}</p>
        {heroRef?.kind === 'mansion' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`mansionLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'contest' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`contestLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'region' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`regionLine_${regionKey(heroRef.tier)}`)}</p>}
        {heroRef?.kind === 'gsb' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`gsbLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'choice' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`chLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'parking' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`pkLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'event' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`evLine_${heroRef.event}`)}</p>}
        {heroRef?.kind === 'app' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t('appLine')}</p>}
        {heroRef?.kind === 'stage' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`stLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'composer' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t('composerLine')}</p>}
        {heroRef?.kind === 'ox' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`oxLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'half' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`hfLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'cube' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`cbLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'paint' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`paLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'santa' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`sdLine_${heroRef.tier}`)}</p>}
        {heroRef?.kind === 'snug' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`psLine_${heroRef.tier}`)}</p>}
        {lucky && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/80" style={{ animationDelay: '.55s' }}>{heroRef?.kind === 'curse' ? t('tdLine_curse', curseArgs) : t(heroRef?.kind === 'luck' ? `tdLine_${heroRef.rooms}` : 'tdLine_crown')}</p>}
        {heroRef?.kind === 'luck' && <p className="icon-chip relative mt-2 inline-flex items-center gap-1 rounded-full bg-[#ffd25e]/15 px-3 py-1 text-[12px] font-black text-[#ffe9a0]" style={{ animationDelay: '.6s' }}>{t(`tdOdds_${heroRef.rooms}`)}</p>}
        {heroRef?.kind === 'curse' && <p className="icon-chip relative mt-2 inline-flex items-center gap-1 rounded-full bg-[#ff3355]/20 px-3 py-1 text-[12px] font-black text-[#ffc2cb]" style={{ animationDelay: '.6s' }}>{t('tdOdds_curse', curseArgs)}</p>}
        {heroRef?.kind === 'ptower' && <p className="icon-chip relative mt-1.5 break-keep text-[13px] font-bold leading-5 text-white/75" style={{ animationDelay: '.55s' }}>{t(`ptowerLine_${heroRef.floor}`)}</p>}
        {equipped === hero && <p className="icon-chip relative mt-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-black text-white/80" style={{ animationDelay: '.6s' }}><Check size={12} strokeWidth={3} />{t('popupEquipped')}</p>}

        {rest.length > 0 && (
          <ul className="relative mt-5 flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {rest.map((icon, i) => (
              <li key={icon} className="icon-chip flex w-[84px] shrink-0 snap-start flex-col items-center rounded-2xl border border-white/10 bg-white/[0.05] px-1.5 pb-2 pt-2.5" style={{ animationDelay: `${0.65 + i * 0.08}s` }}>
                <Stone name={name} size={52} icon={icon} />
                <span className="mt-1.5 line-clamp-2 break-keep text-[10px] font-black leading-tight text-white/75">{label(icon)}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="relative mt-4 break-keep text-xs leading-5 text-white/60">{t('popupDesc')}</p>
        {crown && <p className="relative mt-2 break-keep text-[11px] leading-4 text-white/45">{t('popupCrownNote')}</p>}
        {/* the popup's ad in its first button's place, the buttons under it (owner, 12/20) */}
        <ResultAd className="mt-1" />
        <Link href={{ pathname: '/records', hash: MY_ICON_ANCHOR }} onClick={close} className="relative flex w-full items-center justify-center gap-2 rounded-[14px] py-3 text-sm font-black transition hover:brightness-105" style={{ background: theme.accent, color: theme.ink }}>{t('confirm')}<ArrowRight size={16} /></Link>
        <button type="button" onClick={close} className="relative mt-2 w-full rounded-[14px] border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white/70 hover:bg-white/10">{t('close')}</button>
      </div>
    </div>
  );
}
