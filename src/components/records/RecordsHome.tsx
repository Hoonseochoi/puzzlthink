"use client";

// The 기록실 (rebuilt 2026-12-31; src/lib/recordsUi.ts switches back). Three tabs, and under 전체 기록 seven boards; on a
// desktop the same list stands on the left. Only the board on screen is loaded; the two first screens (내 기록, AI 대전)
// come with the page, since a late part keeps its frame up for 0.3s more.
import { type ComponentType, type ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Bot, ChevronRight, Crown, DoorOpen, Flame, History, type LucideIcon, Sparkles, Trophy, UserRound } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { usePerkTier } from '@/lib/perks';
import { useNow } from '@/lib/useNow';
import AdBand from '../AdBand';
import { useAuth } from '../AuthProvider';
import { PuzzlePiece } from '../PuzzlePiece';
import SideStickyAd from '../SideStickyAd';
import { Piece } from '../Piece';
import { BlackPiece } from '../hell/BlackPiece';
import AiBoard from './AiBoard';
import MineTab from './MineTab';
import { PRIMARY, SkeletonRows } from './kit';
import { BOARDS, type Board, type View } from './nav';

/** A tab's code comes when it is opened. If it cannot be fetched (a page left open over an update), it offers a reload. */
const part = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>) => lazy<ComponentType<P>>(() => load().catch(() => ({ default: Broken as ComponentType<P> })));
function Broken() {
  const t = useTranslations('Records');
  return <button type="button" onClick={() => window.location.reload()} className={`mt-6 ${PRIMARY}`}>{t('mtRetry')}</button>;
}
const ReplayTab = part(() => import('./ReplayTab'));
const OpenBoard = part(() => import('./OpenBoard'));
const ChallengeBoard = part(() => import('./ChallengeBoard'));
const PuzzleBoard = part(() => import('./PuzzleBoard'));
const TotalBoard = part(() => import('./TotalBoard'));
const PieceBoard = part(() => import('../CompetitionBoard'));
const BlackBoard = part(() => import('../hell/BlackPieceBoard'));

const VIEWS: { id: View; label: string; icon: LucideIcon }[] = [{ id: 'mine', label: 'viewMine', icon: UserRound }, { id: 'replay', label: 'viewReplay', icon: History }, { id: 'all', label: 'viewAll', icon: Trophy }];
const line = (Icon: LucideIcon) => <Icon size={16} aria-hidden />;
/** The owner's order (12/30): three kinds of records, then the four rankings. `short`: on a phone's chip. */
const GROUPS: { label: string; boards: { id: Board; label: string; short: string; icon: ReactNode }[] }[] = [
  { label: 'rxByGame', boards: [{ id: 'ai', label: 'aiTab', short: 'aiTab', icon: line(Bot) }, { id: 'open', label: 'openTab', short: 'openTab', icon: line(DoorOpen) }, { id: 'challenge', label: 'challengeTab', short: 'challengeTab', icon: line(Flame) }] },
  { label: 'rxRankings', boards: [{ id: 'competition', label: 'competitionTab', short: 'rxPiece', icon: <Piece size={11} /> }, { id: 'puzzle-piece', label: 'puzzlePieceTab', short: 'rxPuzzle', icon: <PuzzlePiece size={14} /> }, { id: 'black-piece', label: 'blackPieceTab', short: 'rxBlack', icon: <BlackPiece size={11} glow={false} /> }, { id: 'total', label: 'totalTab', short: 'rxTotal', icon: <Crown size={15} className="text-[#d99a26]" aria-hidden /> }] },
];

/**
 * Before the first paint: a member (a kept session) or a link to one tab does not start on 전체 기록, so its list waits
 * behind a plain frame instead of being swapped a moment later. The board buttons wait too unless the link is to a board
 * ("all"): they are not on a phone's other tabs, and taking them away would move everything below.
 */
const WAIT = `(function(s){try{var h=location.hash.slice(1);if(localStorage.getItem('puzzlthink-auth-v2')||h)document.getElementById('record-tabs').setAttribute('data-wait',/^(${['all', ...BOARDS].join('|')})$/.test(h)?'all':'mine')}catch(e){}})()`;
const CSS = `
.rx-wait{display:none}[data-wait] .rx-body{display:none}[data-wait] .rx-wait{display:block}@media (max-width:1023px){[data-wait="mine"] .rx-boards{display:none}}
@media (min-width:1386px) and (max-width:1667px) and (hover:hover) and (pointer:fine){html:not([data-perk="2"]):not([data-app]) .rx-col[data-ads="1"]{margin-left:calc((100vw - 1334px)/2)}}`;

export default function RecordsHome() {
  const t = useTranslations('Records');
  const tl = useTranslations('Lab');
  const { user, ready } = useAuth();
  const live = useNow() > 0;
  const adFree = usePerkTier() === 2;
  // null until a tab is picked: members start on their own records, visitors on everybody's
  const [picked, setPicked] = useState<View | null>(null);
  const [board, setBoard] = useState<Board>('ai');
  const [profileOpen, setProfileOpen] = useState(0);
  const settled = ready || picked !== null;
  const view: View = picked ?? (user ? 'mine' : 'all');

  // Links and the back button open a tab directly: #competition, #black-piece, #total… (전체 기록), #matches (복기), #my-icon (내 기록).
  useEffect(() => {
    const open = (hash: string) => {
      const to = BOARDS.find((b) => b === hash);
      const next: View | null = to || hash === 'all' ? 'all' : hash === 'replay' || hash === 'matches' ? 'replay' : hash === 'mine' || hash === 'my-icon' ? 'mine' : null;
      if (!next) return;
      setPicked(next);
      if (hash === 'my-icon') setProfileOpen((n) => n + 1);
      if (to) { setBoard(to); requestAnimationFrame(toTabs); }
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
  const show = (next: View, to: Board = board) => {
    setPicked(next); setBoard(to);
    window.history.replaceState(window.history.state, '', `#${next === 'all' ? to === 'ai' ? 'all' : to : next}`);
  };
  const toBoard = (to: Board) => { show('all', to); requestAnimationFrame(toTabs); };

  const boardOn = (id: Board) => settled && view === 'all' && board === id;
  // A signed-out visitor's own tabs hold only a sign-in box: no ad there.
  const ads = !!user || view === 'all';
  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-20 pt-5 text-[#17201e] sm:px-5 lg:pt-9">
      <style href="records-home" precedence="low">{CSS}</style>
      <div className="rx-col relative mx-auto max-w-5xl" data-ads={ads && !adFree ? 1 : 0}>
        {ads && <SideStickyAd clear tone="light" />}
        <header className="flex min-h-11 items-center justify-between gap-3">
          <h1 className="text-[27px] font-black leading-8 tracking-[-0.05em] lg:text-[34px] lg:leading-10">{t('title')}</h1>
          <Link href="/icons" className="flex min-h-11 items-center gap-1 pl-1 text-[13px] font-extrabold text-black/65 transition hover:text-black"><Sparkles size={15} className="text-[#d99a26]" aria-hidden />{tl('iconsTab')}<ChevronRight size={15} aria-hidden /></Link>
        </header>

        <div id="record-tabs" suppressHydrationWarning className="mt-2 scroll-mt-20 lg:mt-6 lg:grid lg:grid-cols-[204px_minmax(0,1fr)] lg:gap-8">
          <nav aria-label={t('viewTabsLabel')} className="lg:sticky lg:top-24 lg:self-start">
            <div role="tablist" aria-label={t('viewTabsLabel')} className="grid grid-cols-3 border-b border-black/10 lg:grid-cols-1 lg:gap-1 lg:border-0">
              {VIEWS.map(({ id, label, icon: Icon }) => {
                const on = settled && view === id;
                return (
                  <button key={id} type="button" role="tab" aria-selected={on} data-testid={`view-${id}`} onClick={() => show(id)}
                    className={`-mb-px flex min-h-12 items-center justify-center gap-1.5 border-b-[3px] px-1 text-[15px] font-black tracking-[-0.03em] transition lg:mb-0 lg:min-h-11 lg:justify-start lg:gap-2.5 lg:rounded-[14px] lg:border-0 lg:px-3.5 ${on ? 'border-[#17201e] text-[#17201e] lg:bg-[#17201e] lg:text-white' : 'border-transparent text-black/55 hover:text-black lg:hover:bg-black/[.04]'}`}>
                    <Icon size={17} aria-hidden className="hidden lg:block" />{t(label)}
                  </button>
                );
              })}
            </div>
            <div className={`mt-3 space-y-1.5 lg:mt-5 lg:block lg:space-y-5 ${view === 'all' ? '' : 'hidden'} ${settled ? '' : 'rx-boards'}`}>
              {GROUPS.map((g) => (
                <div key={g.label} role="tablist" aria-label={t(g.label)}>
                  <p aria-hidden className="mb-1.5 hidden px-3.5 text-[12px] font-extrabold text-black/55 lg:block">{t(g.label)}</p>
                  <div className={`grid gap-1.5 lg:grid-cols-1 lg:gap-0.5 ${g.boards.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
                    {g.boards.map((b) => (
                      <button key={b.id} type="button" role="tab" aria-selected={boardOn(b.id)} data-testid={`board-${b.id}`} onClick={() => show('all', b.id)}
                        className={`flex min-h-11 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-[14px] px-1 text-[12.5px] font-black tracking-[-0.04em] transition lg:min-h-10 lg:justify-start lg:gap-2.5 lg:px-3.5 lg:text-[14px] ${boardOn(b.id) ? 'bg-[#17201e] text-white lg:bg-black/[.08] lg:text-[#17201e]' : 'bg-white text-black/65 ring-1 ring-black/[.07] hover:text-black lg:bg-transparent lg:ring-0 lg:hover:bg-black/[.04]'}`}>
                        <span className={`flex w-[18px] shrink-0 justify-center max-[374px]:hidden ${b.id === 'black-piece' && boardOn(b.id) ? 'max-lg:[&_svg]:drop-shadow-[0_0_1.5px_#ff8ea0]' : ''}`}>{b.icon}</span><span className="lg:hidden">{t(b.short)}</span><span className="hidden lg:inline">{t(b.label)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </nav>

          <div className="min-w-0">
            {!live && <script dangerouslySetInnerHTML={{ __html: WAIT }} />}
            {!settled && <div className="rx-wait mt-5 min-h-screen lg:mt-0"><SkeletonRows n={6} className="h-24" /></div>}
            <div className={`lg:-mt-5 ${settled ? '' : 'rx-body'}`}>
              <Suspense fallback={<div className="mt-5 min-h-screen"><SkeletonRows n={6} className="h-24" /></div>}>
                {view === 'mine' ? <MineTab onBoard={toBoard} profileOpen={profileOpen} /> : view === 'replay' ? <ReplayTab />
                  : board === 'open' ? <OpenBoard /> : board === 'challenge' ? <ChallengeBoard /> : board === 'competition' ? <PieceBoard /> : board === 'puzzle-piece' ? <PuzzleBoard /> : board === 'black-piece' ? <BlackBoard /> : board === 'total' ? <TotalBoard />
                    : <AiBoard onTotal={() => toBoard('total')} />}
              </Suspense>
            </div>
            {/* One ad at the end, under whichever board is open: the clear band above keeps it ~150px from the last card or link. */}
            {ads && <AdBand className="pt-36" />}
          </div>
        </div>
      </div>
    </main>
  );
}
const toTabs = () => document.getElementById('record-tabs')?.scrollIntoView({ block: 'start' });
