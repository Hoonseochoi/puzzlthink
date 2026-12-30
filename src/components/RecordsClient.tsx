"use client";

import { Fragment, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Award, Bot, Clock3, Crown, DoorOpen, Flame, Gamepad2, History, LogOut, type LucideIcon, Puzzle, Skull, Swords, Trophy, UserRound, UserX } from 'lucide-react';
import { Link } from '@/i18n/routing';
import RecordsNav from './RecordsNav';
import MatchRecords from './records/MatchRecords';
import RecapStrip from './yearRecap/RecapStrip';
import { type GameId, type HallEntry, type Profile, type ResultRow, fetchHallOfFame, fetchMyRecords, isNicknameRefused, isNicknameTaken, NICKNAME_REFUSED, saveProfile } from '@/lib/stats';
import { clearLabel } from '@/lib/hardClear';
import { getSupabase } from '@/lib/supabase';
import AuthButton from './AuthButton';
import { avatarUrl, displayName, useAuth } from './AuthProvider';
import StoneAvatar from './StoneAvatar';
import StonePicker, { MY_ICON_ANCHOR } from './StonePicker';
import OpenRankingBoard from './OpenRankingBoard';
import RankMove from './RankMove';
import ChallengeRecords from './ChallengeRecords';
import AdBand from './AdBand';
import SideStickyAd from './SideStickyAd';
import CompetitionBoard from './CompetitionBoard';
import BlackPieceBoard from './hell/BlackPieceBoard';
import TotalPieceBoard from './TotalPieceBoard';
import PuzzlePieceBoard from './PuzzlePieceBoard';
import { HallPerksBanner, HallPerksStrip } from './HallPerks';
import { hellLabel } from '@/lib/hell';
import PushSettingsLink from './push/PushSettingsLink';
import { byGameOrder } from './recordOrder';
import { AppTesterSettings } from './AppTesterInvite';

const GAMES: { id: GameId; href: string; color: string }[] = [
  { id: 'gyulhap', href: '/gyulhap', color: '#ffcf3f' },
  { id: 'indian_poker', href: '/indian-poker', color: '#e6b94f' },
  { id: 'wallgo', href: '/wallgo', color: '#ff6b4a' },
  { id: 'four_three', href: '/four-three', color: '#ffb52e' },
  { id: 'proposition_go', href: '/proposition-go', color: '#9b7bff' },
  { id: 'flip_omok', href: '/flip-omok', color: '#3fb8ff' },
  { id: 'nine_mens_morris', href: '/nine-mens-morris', color: '#3ec9d6' },
  { id: 'wallgo2', href: '/wallgo-2', color: '#e0283a' },
  { id: 'heavy13', href: '/heavy13', color: '#c9a061' },
  { id: 'janggi', href: '/janggi', color: '#e8a33c' },
  { id: 'russian_janggi', href: '/russian-janggi', color: '#f2b84b' },
  { id: 'russian_roulette', href: '/russian-roulette', color: '#65e5ff' },
  { id: 'blind_gomoku', href: '/blind-gomoku', color: '#d39b2f' },
  { id: 'laser_janggi', href: '/laser-janggi', color: '#28b9d7' },
  { id: 'black_white', href: '/black-white', color: '#e9c46a' },
  { id: 'black_white_2', href: '/black-white-2', color: '#ef3340' },
  { id: 'hexagon', href: '/hexagon', color: '#e8b04a' },
  { id: 'merge2048', href: '/2048', color: '#ff8fa3' },
  { id: 'point_omok', href: '/point-omok', color: '#ff5d8f' },
  { id: 'gradation', href: '/gradation', color: '#3fd67a' },
  { id: 'hidden_word_plus', href: '/hidden-word-plus', color: '#b79cff' },
  { id: 'hidden_word', href: '/hidden-word', color: '#a8ef70' },
  { id: 'equation_signal', href: '/equation-signal', color: '#b6e33a' },
  { id: 'equation_tower', href: '/equation-tower', color: '#f08c5a' },
  { id: 'card_janggi', href: '/card-janggi', color: '#b07cff' },
  { id: 'sniper_holdem', href: '/sniper-holdem', color: '#ff4f5e' },
  { id: 'hit_stay', href: '/hit-stay', color: '#6f7dff' },
  { id: 'time_auction', href: '/time-auction', color: '#ff3b30' },
  { id: 'mine_oblivion', href: '/mine-of-oblivion', color: '#ffb020' },
  { id: 'gold_silver_bronze', href: '/gold-silver-bronze', color: '#f2c14e' },
  { id: 'three_story_omok', href: '/three-story-omok', color: '#f5b83d' },
  { id: 'choice_holdem', href: '/choice-holdem', color: '#4fe3c1' },
  { id: 'three_doors', href: '/three-doors', color: '#ffcf7a' },
  { id: 'fog_slither', href: '/fog-slither', color: '#ffb547' },
  { id: 'ice_delivery', href: '/ice-delivery', color: '#ff5a5f' },
  { id: 'puzzle_stage', href: '/puzzle-stage', color: '#a56bff' },
  { id: 'ox_quiz', href: '/ox-quiz', color: '#e4203a' },
  { id: 'puzzle_half', href: '/puzzle-half', color: '#ff6b57' },
  { id: 'puzzle_cube', href: '/puzzle-cube', color: '#3d8bff' },
  { id: 'puzzle_snug', href: '/puzzle-snug', color: '#b49bff' },
  { id: 'parking', href: '/parking', color: '#ffc83d' },
  { id: 'mystery_sign', href: '/mystery-sign', color: '#ff5bd6' },
  { id: 'color_link_duel', href: '/color-link-duel', color: '#7c6cff' },
  { id: 'piggy_bank', href: '/piggy-bank', color: '#e0a91c' },
  { id: 'nemo_count', href: '/nemo-count', color: '#7d86a8' },
  { id: 'sudoku', href: '/play', color: '#4b7bff' },
];
/** Common message key for each game's name. */
const GAME_LABEL: Record<GameId, string> = { puzzle_stage: 'puzzleStage', ox_quiz: 'oxQuiz', puzzle_half: 'puzzleHalf', ice_delivery: 'iceDelivery', puzzle_cube: 'puzzleCube', puzzle_snug: 'puzzleSnug', parking: 'parking', three_doors: 'threeDoors', fog_slither: 'fogSlither', mystery_sign: 'mysterySign', choice_holdem: 'choiceHoldem', hidden_word_liar: 'hiddenWordLiar', proposition_go: 'propositionGo', sniper_holdem: 'sniperHoldem', hidden_word: 'hiddenWord', hidden_word_plus: 'hiddenWordPlus', equation_signal: 'equationSignal', equation_tower: 'equationTower', gradation: 'gradation', card_janggi: 'cardJanggi', color_link_duel: 'colorLinkDuel', hit_stay: 'hitStay', time_auction: 'timeAuction', mine_oblivion: 'mineOblivion', three_story_omok: 'threeStoryOmok', gold_silver_bronze: 'goldSilverBronze', point_omok: 'pointOmok', merge2048: 'merge2048', magicswap: 'magicswap', blockstack: 'blockstack', blockglass: 'blockglass', four_three: 'fourThree', binairo: 'binairo', onestroke: 'onestroke', colorlink: 'colorlink', starbattle: 'starbattle', nurikabe: 'nurikabe', hitori: 'hitori', kenken: 'kenken', hexslither: 'hexslither', lightup: 'lightup', kakuro: 'kakuro', masyu: 'masyu', nonogram: 'nonogram', two_sided_poker: 'twoSidedPoker', monorail: 'monorail', flip_omok: 'flipOmok', nine_mens_morris: 'nineMensMorris', wallgo2: 'wallgo2', slitherlink: 'slitherlink', gyulhap: 'gyulhap', indian_poker: 'indianPoker', wallgo: 'wallgo', heavy13: 'heavy13', janggi: 'janggi', russian_janggi: 'russianJanggi', russian_roulette: 'russianRoulette', blind_gomoku: 'blindGomoku', laser_janggi: 'laserJanggi', nemo_count: 'nemoCount', black_white: 'blackWhite', black_white_2: 'blackWhite2', piggy_bank: 'piggyBank', hexagon: 'hexagon', sudoku: 'sudoku' };
const MEDALS = ['🥇', '🥈', '🥉'];
type View = 'mine' | 'replay' | 'all';
type Board = 'ai' | 'open' | 'challenge' | 'competition' | 'puzzle-piece' | 'black-piece' | 'total';
const VIEWS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'mine', label: 'viewMine', icon: UserRound }, { id: 'replay', label: 'viewReplay', icon: History }, { id: 'all', label: 'viewAll', icon: Trophy },
];
const BOARDS: Board[] = ['ai', 'open', 'challenge', 'competition', 'puzzle-piece', 'black-piece', 'total'];
const BOARD_TABS: { id: Board; label: string; icon: LucideIcon; on: string }[] = [
  { id: 'ai', label: 'aiTab', icon: Bot, on: 'bg-[#17201e] text-white shadow-sm' },
  { id: 'open', label: 'openTab', icon: DoorOpen, on: 'bg-[#ff4d5e] text-white shadow-sm' },
  { id: 'challenge', label: 'challengeTab', icon: Flame, on: 'bg-[#8f7cff] text-white shadow-sm' },
  { id: 'competition', label: 'competitionTab', icon: Swords, on: 'bg-[#e8a33c] text-white shadow-sm' },
  { id: 'puzzle-piece', label: 'puzzlePieceTab', icon: Puzzle, on: 'bg-[#8a4fff] text-white shadow-sm' },
  { id: 'black-piece', label: 'blackPieceTab', icon: Skull, on: 'bg-[#07060a] text-[#ff3355] shadow-[0_0_16px_rgba(255,51,85,.45)] ring-1 ring-[#ff3355]/60' },
  { id: 'total', label: 'totalTab', icon: Crown, on: 'bg-[#241a0d] text-[#ffd36b] shadow-sm ring-1 ring-[#e8c77a]/60' },
];
/** Solo challenges have their own tab (they never appear in the AI Hall of Fame). */
const CHALLENGE_GAMES = new Set<GameId>(['puzzle_stage', 'ox_quiz', 'puzzle_half', 'ice_delivery', 'puzzle_cube', 'puzzle_snug', 'parking', 'three_doors', 'fog_slither', 'proposition_go', 'hidden_word', 'hidden_word_plus', 'slitherlink', 'gyulhap', 'nemo_count', 'hexagon', 'masyu', 'nonogram', 'starbattle', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'blockglass', 'merge2048', 'equation_signal', 'equation_tower', 'mystery_sign']);

function formatDuration(seconds: number, t: (k: string, v?: Record<string, number>) => string) {
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
  return h ? t('hoursMinutes', { h, m }) : t('minutes', { m });
}

function Avatar({ name, size = 40 }: { src?: string | null; name: string; size?: number }) {
  return <StoneAvatar name={name} size={size} />;
}

export default function RecordsClient() {
  const t = useTranslations('Records');
  const tc = useTranslations('Common');
  const { user, ready, saveNickname, signOut } = useAuth();
  const ta = useTranslations('Auth');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [hall, setHall] = useState<HallEntry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const [showInHall, setShowInHall] = useState(true);
  const [saved, setSaved] = useState(false);
  const [nameTaken, setNameTaken] = useState(false);
  const [nameRefused, setNameRefused] = useState(false);
  const [recordView, setRecordView] = useState<Board>('ai');
  // null until a tab is picked: members start on their own records, visitors on everybody's
  const [picked, setPicked] = useState<View | null>(null);
  const view: View = picked ?? (ready && !user ? 'all' : 'mine');
  const [certs, setCerts] = useState<{ id: string; game: GameId; clear_no: number }[]>([]);
  const [hellCerts, setHellCerts] = useState<{ id: string; game: GameId; clear_no: number }[]>([]);
  const locale = useLocale();

  // Links and the back button open a tab directly: #competition, #black-piece, #total… (전체 기록), #matches (복기), #my-icon (내 기록).
  useEffect(() => {
    const open = (hash: string) => {
      const board = BOARDS.find((b) => b === hash);
      const next: View | null = board || hash === 'all' ? 'all' : hash === 'replay' || hash === 'matches' ? 'replay' : hash === 'mine' || hash === MY_ICON_ANCHOR ? 'mine' : null;
      if (!next) return;
      setPicked(next);
      if (board) { setRecordView(board); requestAnimationFrame(() => document.getElementById('record-tabs')?.scrollIntoView({ block: 'start' })); }
    };
    const read = () => open(window.location.hash.slice(1));
    // a link to one of these from this very page (a popup, the header) moves no page and may fire no hashchange
    const onClick = (e: MouseEvent) => { const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="/records#"]') : null; if (a) open(a.hash.slice(1)); };
    read();
    window.addEventListener('hashchange', read);
    document.addEventListener('click', onClick);
    return () => { window.removeEventListener('hashchange', read); document.removeEventListener('click', onClick); };
  }, []);
  // The address follows the tab, so a reload, or coming back from a replay, lands on the same one.
  const show = (next: View, board: Board = recordView) => {
    setPicked(next); setRecordView(board);
    window.history.replaceState(window.history.state, '', `#${next === 'all' ? board === 'ai' ? 'all' : board : next}`);
  };
  useEffect(() => { fetchHallOfFame().then(({ entries, error }) => { setHall(entries); if (error) setLoadError(error); }); }, []);
  useEffect(() => {
    if (!user) return;
    fetchMyRecords().then(({ profile: p, results: r, error }) => {
      setProfile(p); setResults(r);
      if (p) { setNickname(p.nickname ?? ''); setShowInHall(p.show_in_hall); }
      if (error) setLoadError(error);
    });
    getSupabase()?.rpc('my_hard_clears').then(({ data }) => { if (Array.isArray(data)) setCerts(data); });
    getSupabase()?.rpc('my_hell_clears').then(({ data }) => { if (Array.isArray(data)) setHellCerts(data); });
  }, [user]);

  const onSave = async () => {
    const error = await saveProfile(nickname, showInHall);
    setNameTaken(isNicknameTaken(error));
    setNameRefused(isNicknameRefused(error));
    if (!error && nickname.trim().length >= 2) {
      const trimmed = nickname.trim();
      await saveNickname(trimmed); // rooms and rankings use it from now on
      setNickname(trimmed);
      setProfile((current) => current ? { ...current, nickname: trimmed } : current);
    }
    if (!error) { setSaved(true); window.setTimeout(() => setSaved(false), 1800); fetchHallOfFame().then(({ entries }) => setHall(entries)); }
  };

  const needsSetup = loadError && /relation|function|does not exist|schema cache/i.test(loadError);
  const hallGames = byGameOrder(GAMES.filter((g) => !CHALLENGE_GAMES.has(g.id) && g.id !== 'hidden_word_liar'), (g) => g.id, (g) => hall.some((e) => e.game === g.id));
  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-10 text-[#17201e] sm:px-5 sm:pt-14">
      <div className="relative mx-auto max-w-5xl">
        <SideStickyAd clear tone="light" />
        <RecordsNav current="records" />
        <span className="text-[10px] font-black tracking-[0.2em] text-[#ff6b4a]">RECORDS</span>
        <h1 className="mt-2 text-4xl font-black tracking-[-0.04em] sm:text-5xl">{t('title')}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-black/55">{t('intro')}</p>
        {needsSetup && <p className="mt-4 rounded-2xl border border-[#ff6b4a]/30 bg-[#fff0eb] px-4 py-3 text-xs font-bold text-[#c2410c]">{t('setupNeeded')}</p>}

        <div id="record-tabs" role="tablist" aria-label={t('viewTabsLabel')} className="mt-5 grid scroll-mt-20 grid-cols-3 border-b-2 border-black/10">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} data-testid={`view-${id}`} onClick={() => show(id)}
              className={`-mb-0.5 flex min-h-12 items-center justify-center gap-1.5 border-b-[3px] px-1 text-[15px] font-black transition sm:text-base ${view === id ? 'border-[#ff6b4a] text-[#17201e]' : 'border-transparent text-black/45 hover:text-black/70'}`}>
              <Icon size={16} className={view === id ? 'text-[#ff6b4a]' : ''} aria-hidden />{t(label)}
            </button>
          ))}
        </div>

        {view === 'mine' && <section className="mt-6">
          <RecapStrip className="mb-6" />
          <h2 className="flex items-center gap-2 text-xl font-black"><Crown size={20} className="text-[#ff6b4a]" />{t('nicknameTitle')}</h2>
          {!ready ? null : !user ? (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-[24px] border border-black/10 bg-[#f9f7f1] p-6">
              <p className="text-sm text-black/60">{t('loginPrompt')}</p>
              <AuthButton source="records" />
            </div>
          ) : (
            <>
              <StonePicker name={profile?.nickname || displayName(user)} form={
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <label className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">{t('nickname')}</span>
                    <input value={nickname} onChange={(event) => { setNickname(event.target.value); setNameTaken(false); }} maxLength={16} className="mt-1 w-full rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-bold text-white outline-none placeholder:text-white/30 focus:border-[#ffd36e]/70" />
                  </label>
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-white/65">
                      <input type="checkbox" checked={showInHall} onChange={(event) => setShowInHall(event.target.checked)} className="h-4 w-4 accent-[#ffd36e]" />{t('showInHall')}
                    </label>
                    <button onClick={onSave} className="rounded-2xl bg-[#ffd36e] px-5 py-2.5 text-xs font-black text-[#17201e] transition active:scale-95">{saved ? t('saved') : t('save')}</button>
                  </div>
                </div>
              } />
              {nameTaken && <p className="mt-2 text-xs font-bold text-[#c2410c]">{t('nicknameTaken')}</p>}
              {nameRefused && <p className="mt-2 text-xs font-bold text-[#c2410c]">{NICKNAME_REFUSED[locale === 'en' ? 'en' : 'ko']}</p>}
              <p className="mt-2 break-keep text-[11px] font-bold text-black/55">{t('nicknameNote')}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-black/40"><Crown size={11} />{t('privacyNote')}</p>

              <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <section className="flex items-center gap-4 rounded-[24px] border border-black/10 bg-[#f9f7f1] p-5">
                  <Avatar src={profile?.avatar_url ?? avatarUrl(user)} name={profile?.nickname ?? displayName(user)} size={56} />
                  <div className="min-w-0">
                    <p className="truncate text-lg font-black">{profile?.nickname || displayName(user)}</p>
                    <p className="truncate text-xs text-black/45">{user.email}</p>
                    {profile && <p className="mt-1 text-[11px] text-black/45">{t('joined', { date: new Date(profile.created_at).toLocaleDateString() })}</p>}
                  </div>
                </section>
                <div className="grid grid-cols-2 gap-3">
                  <section className="rounded-[24px] bg-[#17201e] p-4 text-white"><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50"><Clock3 size={12} />{t('playTime')}</p><p className="mt-1 text-2xl font-black">{formatDuration(profile?.total_seconds ?? 0, t)}</p></section>
                  <section className="rounded-[24px] border border-black/10 bg-white p-4"><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-black/40"><Gamepad2 size={12} />{t('gamesPlayed')}</p><p className="mt-1 text-2xl font-black">{results.length}</p></section>
                </div>
              </div>

              <AppTesterSettings className="mt-3" />
              <PushSettingsLink look="row" className="mt-3" />

              <section className="mt-3 rounded-[24px] border border-[#d9b25f]/40 bg-[#fbf5e6] p-5">
                <h3 className="flex items-center gap-1.5 text-sm font-black"><Award size={16} className="text-[#b8892e]" />{tc('myCerts')}</h3>
                {certs.length || hellCerts.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {certs.map((c) => (
                      <Link key={c.id} href={`/cert/${c.id}`} className="flex items-center gap-2 rounded-full border border-[#d9b25f]/50 bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#fff8e6]">
                        <span className="font-mono font-black text-[#b8892e]">#{c.clear_no}</span>{clearLabel(c.game, locale)}
                      </Link>
                    ))}
                    {hellCerts.map((c) => (
                      <Link key={c.id} href={`/cert/${c.id}`} className="flex items-center gap-2 rounded-full border border-[#ff3355]/60 bg-[#07060a] px-3 py-1.5 text-xs font-bold text-white shadow-[0_0_12px_rgba(255,51,85,.3)] hover:bg-[#1a0a10]">
                        <span className="font-mono font-black text-[#ff3355]">#{c.clear_no}</span>{hellLabel(c.game, locale)}
                      </Link>
                    ))}
                  </div>
                ) : <p className="mt-2 text-xs text-black/50">{tc('myCertsEmpty')}</p>}
              </section>
              {/* 로그아웃 (owner 11/30: the phone had no way out) and 회원탈퇴, under the account. */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => { signOut(); }} className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-bold text-black/70 hover:bg-black/[0.04]"><LogOut size={14} />{ta('signOut')}</button>
                <Link href="/account-deletion" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-black/40 hover:text-black/60"><UserX size={14} />{locale === 'en' ? 'Delete account' : '회원탈퇴'}</Link>
              </div>
            </>
          )}
        </section>}

        {view !== 'all' && (user || view === 'replay') && <MatchRecords part={view} />}
        {view === 'mine' && user && <ChallengeRecords part="mine" results={results} />}

        {/* three kinds of records, then the four rankings (owner 12/30: 피스 · 퍼즐피스 · 블랙피스 · 종합) */}
        {view === 'all' && <>
        <div role="tablist" aria-label={t('recordTabsLabel')} className="mt-5 grid grid-cols-12 gap-1 rounded-[20px] border border-black/10 bg-[#e9e5dc] p-1 lg:grid-cols-7">
          {BOARD_TABS.map(({ id, label, icon: Icon, on }, i) => (
            <button key={id} type="button" role="tab" aria-selected={recordView === id} data-testid={`board-${id}`} onClick={() => show('all', id)}
              className={`flex min-h-11 items-center justify-center gap-1.5 break-keep rounded-[15px] px-1 text-[12px] font-black leading-[15px] tracking-[-0.02em] transition sm:text-[13px] lg:col-span-1 ${i < 3 ? 'col-span-4' : 'col-span-3'} ${recordView === id ? on : 'text-black/50 hover:bg-white/60'}`}>
              <Icon size={15} className="hidden shrink-0 sm:block" aria-hidden />{t(label)}
            </button>
          ))}
        </div>

        {recordView === 'ai' ? (
          <>
            <HallPerksStrip onOpen={() => { show('all', 'total'); document.getElementById('record-tabs')?.scrollIntoView({ block: 'start' }); }} />
            <section className="mt-10">
              <h2 className="flex items-center gap-2 text-xl font-black"><Trophy size={20} className="text-[#e8a33c]" />{t('hallTitle')}</h2>
              <p className="mt-1 text-xs text-black/45">{t('hallDesc')}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {hallGames.map((game, gi) => {
                  const top = hall.filter((entry) => entry.game === game.id).sort((a, b) => a.rank - b.rank);
                  return (
                    <Fragment key={game.id}>
                    {/* A unit across the grid every 12 games (2 or 3 columns, so whole rows), about every two and a half
                        phone screens of a long board. The cards hold names and counts, no controls. */}
                    {gi > 0 && gi % 12 === 0 && hallGames.length - gi >= 6 && <AdBand className="col-span-full py-6" />}
                    <section data-play-game={game.id} className="rounded-[24px] border border-black/10 bg-[#f9f7f1] p-4">
                      <div className="flex items-center justify-between"><h3 className="text-sm font-black">{tc(GAME_LABEL[game.id])}</h3><span className="h-2.5 w-2.5 rounded-full" style={{ background: game.color }} /></div>
                      <ol className="mt-3 space-y-2">
                        {[0, 1, 2].map((index) => {
                          const entry = top[index];
                          return (
                            <li key={index} className={`flex items-center gap-2.5 rounded-2xl px-2.5 py-2 ${entry ? 'bg-white' : 'border border-dashed border-black/10'}`}>
                              <span className="w-6 text-center text-lg">{MEDALS[index]}</span>
                              {entry ? <><Avatar src={entry.avatar_url} name={entry.nickname} size={28} /><span className="min-w-0 flex-1 truncate text-xs font-extrabold">{entry.nickname}</span><span className="shrink-0 font-mono text-[11px] font-black text-black/55">{t(game.id === 'sudoku' ? 'solvedCount' : 'winsCount', { n: entry.wins })}</span><RankMove rank={entry.rank} prev={entry.prev_rank} /></> : <span className="text-[11px] text-black/30">{t('emptySpot')}</span>}
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                    </Fragment>
                  );
                })}
              </div>
            </section>
          </>
        ) : recordView === 'competition' ? (
          <CompetitionBoard />
        ) : recordView === 'puzzle-piece' ? (
          <PuzzlePieceBoard />
        ) : recordView === 'black-piece' ? (
          <BlackPieceBoard />
        ) : recordView === 'total' ? (
          <><HallPerksBanner /><TotalPieceBoard /></>
        ) : recordView === 'challenge' ? (
          <ChallengeRecords part="top" />
        ) : (
          <OpenRankingBoard />
        )}
        </>}
        {/* One ad at the end, under whichever board is open: a tall clear band above keeps it ~150px from that board's
            last cards and links. A signed-out visitor's own tabs hold only a sign-in box, so no ad there. */}
        {(user || view === 'all') && <AdBand className="pt-36" />}
      </div>
    </main>
  );
}
