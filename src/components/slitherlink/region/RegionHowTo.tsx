"use client";

// 「하는 법」 for one of 지역대전's eight games: a picture, the rules in a few lines, how to put things on the board and,
// for 퍼즐 스너그, its four little lessons to play right in the window. Shown before the first try at each game
// (howToSeen), from the cell's panel, and by the ? button while a cell is played (the clock runs on).
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, CircleHelp, Star, Swords, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type CellGame, GAME_KEY, TD_MIN_ROOMS } from '@/lib/regionWar';
import LogicDiagram, { type Figure } from '@/components/logic/LogicDiagram';
import { BTN_ACCENT, accentVars } from '@/components/ui/gameUi';
import { GAME_COLOR, GameMark } from './GameMark';

const SnugTutorial = dynamic(() => import('@/components/puzzleSnug/SnugTutorial'), { ssr: false });

const SEEN_KEY = 'rw-howto-seen';
const seenList = (): string[] => { try { return (localStorage.getItem(SEEN_KEY) ?? '').split(','); } catch { return []; } };
/** Whether this device has seen a game's 「하는 법」 (it opens by itself before the first try). */
export const howToSeen = (game: CellGame) => seenList().includes(game);
const markSeen = (game: CellGame) => { try { localStorage.setItem(SEEN_KEY, [...new Set([...seenList(), game])].filter(Boolean).join(',')); } catch { /* optional */ } };

/** The game's own page, to practise with no record at stake. */
const PAGE: Record<CellGame, string> = {
  slither: '/slitherlink', fog: '/fog-slither', lightup: '/light-up', nonogram: '/nonogram', snug: '/puzzle-snug', colorlink: '/color-link', td: '/three-doors', hexslither: '/hex-slitherlink',
};

/** Small finished boards. */
/** Small finished boards. */
const FIG: Partial<Record<CellGame, Figure>> = {
  lightup: { kind: 'light', rows: ['#o3o.', '..o..', 'o1.2o', '...o.', '.o1.#'] },
  colorlink: {kind: 'link', rows: 5, cols: 5, ends: [[0, 0, 5], [0, 2, 2], [0, 3, 1], [1, 0, 4], [1, 1, 5], [2, 2, 3], [2, 3, 2], [2, 4, 1], [4, 0, 4], [4, 1, 3]], lines: [[[0, 0, 0, 1], 5], [[0, 3, 0, 4], 1], [[1, 2, 1, 3], 2], [[2, 0, 2, 1], 4], [[3, 0, 3, 1], 4], [[3, 2, 3, 3], 3], [[3, 3, 3, 4], 3], [[4, 1, 4, 2], 3], [[4, 2, 4, 3], 3], [[4, 3, 4, 4], 3], [[0, 1, 1, 1], 5], [[0, 2, 1, 2], 2], [[0, 4, 1, 4], 1], [[1, 0, 2, 0], 4], [[1, 3, 2, 3], 2], [[1, 4, 2, 4], 1], [[2, 1, 3, 1], 4], [[2, 2, 3, 2], 3], [[3, 0, 4, 0], 4], [[3, 4, 4, 4], 3]]},
  hexslither: {kind: 'hex', cells: [[0, -1, -1], [1, -1, 2], [-1, 0, 1], [0, 0, -1], [1, 0, -1], [-1, 1, 2], [0, 1, -1]], lines: [[0, 2], [1, 2], [1, 3], [2, 1], [3, 3], [4, 0], [4, 1], [4, 2], [5, 1], [6, 1], [6, 2], [6, 3]]},
};
/** A 5×5 nonogram with its numbers, and a small slitherlink loop: the two whose picture is the whole idea. */
function Pic({ game }: { game: 'nonogram' | 'slither' }) {
  if (game === 'nonogram') {
    const rows = ['.#.#.', '#####', '#####', '.###.', '..#..'], runs = (s: string) => s.split(/\.+/).filter(Boolean).map((x) => x.length);
    return <svg viewBox="0 0 84 84" className="block w-full" aria-hidden>
      <rect width="84" height="84" rx="8" fill="#f7f2e8" />
      {rows.map((r, y) => <text key={y} x="24" y={24 + y * 11.4 + 8.4} textAnchor="end" fontSize="7.4" fontWeight="900" fill="#2a2620">{runs(r).join(' ')}</text>)}
      {[0, 1, 2, 3, 4].map((c) => runs(rows.map((r) => r[c]).join('')).map((v, i, a) => <text key={`${c}${i}`} x={27 + c * 11 + 5.2} y={21 - (a.length - 1 - i) * 8} textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#2a2620">{v}</text>))}
      {rows.flatMap((r, y) => [...r].map((ch, x) => <rect key={`${x}-${y}`} x={27 + x * 11} y={24 + y * 11.4} width="10.4" height="10.4" rx="2" fill={ch === '#' ? '#ff5b45' : '#fff'} stroke="#ded3c1" strokeWidth=".6" />))}
    </svg>;
  }
  const D = 20, O = 12;
  return <svg viewBox="0 0 84 84" className="block w-full" aria-hidden>
    <rect width="84" height="84" rx="8" fill="#0d0b1f" />
    <path d={`M${O} ${O}H${O + D * 2}V${O + D}H${O + D * 3}V${O + D * 3}H${O + D}V${O + D * 2}H${O}Z`} fill="#a99bff" fillOpacity=".14" stroke="#a99bff" strokeWidth="3.4" strokeLinejoin="round" />
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={O + (i % 4) * D} cy={O + Math.floor(i / 4) * D} r="1.9" fill="#fff" />)}
    {[[0, 0, 2], [1, 0, 2], [2, 0, 2], [0, 1, 2], [1, 1, 0], [0, 2, 2], [2, 2, 2]].map(([c, r, v]) => <text key={`${c}${r}`} x={O + c * D + D / 2} y={O + r * D + D / 2 + 3.6} textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">{v}</text>)}
  </svg>;
}

/** The 3-point cells' badge, on the map's panel and over a board. */
export function HardChip() {
  const t = useTranslations('RegionWar');
  return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[linear-gradient(100deg,#ffe58a,#ffb52e)] px-2 py-0.5 text-[10.5px] font-black text-[#3a2200] shadow-[0_0_12px_rgba(255,190,60,.55)]" data-testid="rw-hard-chip"><Star size={10} className="fill-current" />{t('hardChip')}</span>;
}

export function RegionHowToWindow({ game, running = false, onClose, onStart }: { game: CellGame; running?: boolean; onClose: () => void; /** Before a first try: start from here. */ onStart?: () => void }) {
  const t = useTranslations('RegionWar');
  const ts = useTranslations('PuzzleSnug');
  const locale = useLocale();
  useEffect(() => {
    markSeen(game);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [game, onClose]);
  const color = GAME_COLOR[game], fig = FIG[game], name = t(GAME_KEY[game]);
  return createPortal(
    <div className="fixed inset-0 z-[92] flex items-end justify-center bg-black/70 p-2 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="rw-howto-title" onClick={onClose} data-testid="rw-howto">
      <div style={accentVars('#8f7cff')} className="flex max-h-[92svh] w-full max-w-[440px] flex-col overflow-hidden rounded-[22px] border border-white/12 bg-[#15132a] text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3.5">
          <h2 id="rw-howto-title" className="flex items-center gap-2 text-[16px] font-black"><GameMark game={game} size={22} />{t('howTitle', { game: name })}</h2>
          <button type="button" onClick={onClose} aria-label={t('howClose')} className="grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
          {fig && <div className="mx-auto mb-3 w-full max-w-[190px]"><LogicDiagram fig={fig} label={name} id={`rwh-${game}`} /></div>}
          {(game === 'nonogram' || game === 'slither') && <div className="mx-auto mb-3 w-full max-w-[170px]"><Pic game={game} /></div>}
          <ol className="grid gap-2">
            {(t.raw(`how_${game}`) as string[]).map((line, i) => (
              <li key={i} className="flex gap-2.5 text-[13px] font-bold leading-5 text-white/80">
                <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[10.5px] font-black text-[#12101f]" style={{ background: color }}>{i + 1}</span>
                <span className="break-keep">{line.replace('{n}', String(TD_MIN_ROOMS))}</span>
              </li>
            ))}
          </ol>
          {game === 'snug' && !running && <div className="mt-3"><p className="mb-1.5 text-[12.5px] font-black text-[#8fe0ff]">{t('howSnugTry')}</p><SnugTutorial t={ts} en={locale === 'en'} sound={false} onClose={onClose} /></div>}
          {running && <p className="mt-3 rounded-lg bg-[#ffb35c]/10 px-3 py-2 text-[11.5px] font-bold text-[#ffd29a]">{t('howClock')}</p>}
        </div>
        {!running && (
          <div className="grid gap-2 border-t border-white/10 px-4 py-3">
            {onStart && <button type="button" onClick={onStart} className={`${BTN_ACCENT} w-full py-3 text-sm`}><Swords size={15} />{t('howStart')}</button>}
            <Link href={PAGE[game]} target="_blank" className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[12.5px] font-black text-white/85 hover:bg-white/15"><BookOpen size={14} />{t('howPractice', { game: name })}</Link>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The ? button with its window. */
export default function RegionHowTo({ game, running = false }: { game: CellGame; running?: boolean }) {
  const t = useTranslations('RegionWar');
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-xs font-black text-white/85 hover:bg-white/20" data-testid="rw-howto-open"><CircleHelp size={14} />{t('howOpen')}</button>
    {open && <RegionHowToWindow game={game} running={running} onClose={() => setOpen(false)} />}
  </>;
}
