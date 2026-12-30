"use client";

// The per-game boards of 전체 기록 (AI 대전 · 오픈 대전 · 챌린지): one card per game, a first batch, and a picker.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES as CATALOG, type CatalogGame } from '@/lib/gameCatalog';
import { statsId } from '@/lib/openRooms';
import type { GameId } from '@/lib/stats';
import { Picture } from '../GamePicture';
import RankMove from '../RankMove';
import { Stone } from '../StoneAvatar';
import { CARD, QUIET } from './kit';

const BY_STATS = new Map<GameId, CatalogGame>(CATALOG.flatMap((g) => { const id = statsId(g.id); return id ? [[id, g] as const] : []; }));
export const catalogOf = (id: GameId) => BY_STATS.get(id) ?? null;

/** A game's picture, small, beside its name. */
export function GameMark({ game, className = 'w-10' }: { game: GameId; className?: string }) {
  const g = catalogOf(game);
  return g ? <Picture game={g} className={`shrink-0 ${className}`} radius="rounded-[11px]" inset="inset-[6%]" /> : <span aria-hidden className={`aspect-square shrink-0 rounded-[11px] bg-black/10 ${className}`} />;
}

const METAL: Record<number, string> = { 1: 'bg-[radial-gradient(circle_at_34%_28%,#fff2c0,#e9b83f_58%,#b57d1d)] text-[#3d2804]', 2: 'bg-[radial-gradient(circle_at_34%_28%,#fff,#c6ccd7_58%,#8f97a6)] text-[#22272f]', 3: 'bg-[radial-gradient(circle_at_34%_28%,#ffe3c8,#d09055_58%,#94592a)] text-[#331a05]' };
/** 1, 2, 3 as a gold, a silver and a bronze go stone; from 4 on a plain number. */
export const PlaceStone = ({ place }: { place: number }) => <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-black leading-none tabular-nums ${METAL[place] ?? 'text-black/60'}`}>{place}</span>;

export type BoardRow = { rank: number; name: string; value: ReactNode; prev?: number | null; mark?: ReactNode };
/** One game's first places. `rows` null = still loading (same height). `href`: the name opens the game (never on a board that carries an ad). */
export function BoardCard({ game, title, href, control, rows, places = 3, empty, more, footer }: {
  game: GameId; title: string; href?: string; control?: ReactNode; rows: BoardRow[] | null; places?: number; empty: string; more?: string; footer?: ReactNode;
}) {
  const [all, setAll] = useState(false);
  const count = all ? rows?.length ?? places : places;
  const name = <><GameMark game={game} /><span className="min-w-0 truncate">{title}</span></>;
  const head = 'flex min-w-0 items-center gap-2.5 text-[15px] font-black tracking-[-0.03em]';
  return (
    <section data-play-game={game} className={`min-w-0 p-3.5 ${CARD}`}>
      <h3 className="min-w-0">{href ? <Link href={href as '/games'} prefetch={false} className={`${head} min-h-11 transition hover:opacity-70`}>{name}</Link> : <span className={`${head} min-h-11`}>{name}</span>}</h3>
      {control && <div className="mt-2">{control}</div>}
      <ol className="mt-1.5">
        {Array.from({ length: count }, (_, i) => {
          const r = rows?.[i];
          return (
            <li key={i} className="flex h-9 items-center gap-2.5 px-1">
              <PlaceStone place={r?.rank ?? i + 1} />
              {r ? <>
                {r.mark ?? <Stone name={r.name} size={24} />}
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold tracking-[-0.02em]">{r.name}</span>
                <span className="shrink-0 text-[12.5px] font-black tabular-nums text-black/65">{r.value}</span>
                <RankMove rank={r.rank} prev={r.prev} />
              </> : rows ? <span className="truncate text-[12.5px] font-bold text-black/55">{empty}</span> : <span aria-hidden className="h-3.5 flex-1 animate-pulse rounded-full bg-black/[.07] motion-reduce:animate-none" />}
            </li>
          );
        })}
      </ol>
      {more && !all && rows && rows.length > places && <button type="button" onClick={() => setAll(true)} className="mt-1 flex min-h-11 w-full items-center justify-center gap-1 text-[12.5px] font-extrabold text-black/60 hover:text-black">{more}<ChevronDown size={14} aria-hidden /></button>}
      {footer && <div className="mt-2 border-t border-black/[.07] pt-2.5">{footer}</div>}
    </section>
  );
}

export const GRID = 'grid items-start gap-3 sm:grid-cols-2';
/** Cards shown before 더 보기: about two and a half phone screens. */
export const FIRST = 8;

/** A board's cards: the first FIRST, the rest with one tap, or only the game picked in the list. */
export function useBoardPick<T extends { key: string }>(items: T[], step = Infinity) {
  const [n, setN] = useState(FIRST);
  const [picked, setPicked] = useState('');
  const shown = picked ? items.filter((x) => x.key === picked) : items.slice(0, n);
  return { shown, picked, setPicked, left: picked ? 0 : items.length - shown.length, more: () => setN((v) => v + step) };
}

/** Straight to one game, for boards of thirty and more. */
export function GamePick({ items, value, onChange, all, label }: { items: { key: string; game: GameId; title: string }[]; value: string; onChange: (key: string) => void; all: string; label: string }) {
  return (
    <span className="relative inline-flex">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="min-h-11 max-w-[172px] appearance-none truncate rounded-full bg-white pl-4 pr-9 text-[13px] font-extrabold text-[#17201e] ring-1 ring-black/10">
        <option value="">{all}</option>
        {items.map((x) => <option key={x.key} value={x.key} data-play-game={x.game}>{x.title}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-black/50" />
    </span>
  );
}

export const MoreButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className={`mt-4 ${QUIET}`}><ChevronDown size={15} aria-hidden />{children}</button>;

/** Loads one answer per key, each once, only for the keys on screen. `load` must be stable (module level or useCallback). */
export function useEach<V>(keys: string[], load: (key: string) => Promise<V>, scope = ''): (key: string) => V | undefined {
  const [got, setGot] = useState<Record<string, V>>({});
  const asked = useRef(new Set<string>());
  const want = keys.join('|');
  useEffect(() => {
    for (const key of want.split('|')) {
      const id = `${scope}:${key}`;
      if (!key || asked.current.has(id)) continue;
      asked.current.add(id);
      load(key).then((v) => setGot((now) => ({ ...now, [id]: v })), () => { asked.current.delete(id); });
    }
  }, [want, scope, load]);
  return (key) => got[`${scope}:${key}`];
}
