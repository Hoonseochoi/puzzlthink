"use client";

import { useEffect } from 'react';
import { usePathname } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { STATS_ID } from '@/lib/openRooms';
import { armGame, type GameId } from '@/lib/stats';

/** 히든 워드 and 확장판 share their room pages, so either page may record either game. */
const ALSO: Partial<Record<GameId, GameId[]>> = { hidden_word: ['hidden_word_plus'], hidden_word_plus: ['hidden_word'] };

/** The record ids a page can save results for: the game whose page (or room page under it) this is. */
export function gamesOfPath(path: string): GameId[] {
  const game = GAMES.find((g) => path === g.href || path.startsWith(`${g.href}/`));
  const id = game ? STATS_ID[game.id] : undefined;
  return id ? [id, ...(ALSO[id] ?? [])] : [];
}

/** Arms a result ticket (src/lib/stats.ts) for the game of the page as soon as the page opens. Renders nothing. */
export default function ResultTickets() {
  const path = usePathname();
  useEffect(() => { for (const game of gamesOfPath(path)) armGame(game); }, [path]);
  return null;
}
