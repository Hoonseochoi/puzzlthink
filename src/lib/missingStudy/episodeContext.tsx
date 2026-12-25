"use client";

// Which 퍼즐 크라임 episode the shared pieces of components/missingStudy are showing: its id (runs, records, rankings,
// reviews), its people and its locks. The default is EP.1, so EP.1's page and every place that shows EP.1's records
// or reviews work without a provider; an episode page wraps its game (and its cards) in <EpisodeProvider>.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Character, EpisodeBase, LockSpec } from './types';
import { EPISODE } from './episode1';

export type EpisodeView = {
  id: string;
  title: string;
  characters: Character[];
  /** People by id. */
  CHAR: Record<string, Character>;
  /** Locks by id (title, prompt, free hint tiers). */
  LOCK: Record<string, LockSpec>;
  /** The town on the episode's postmarks ("2026.11.13 솔밭우체국" → 솔밭). */
  town: string;
  /** Free first tiers of hint-only rows (EP.1's 결정적 증거). */
  hintFree: Partial<Record<string, number>>;
};
type EpisodeLike = Pick<EpisodeBase, 'id' | 'title' | 'characters' | 'locks' | 'letter' | 'hintFree'>;

export function episodeView(e: EpisodeLike): EpisodeView {
  return {
    id: e.id, title: e.title, characters: e.characters, town: e.letter.postmark.match(/(\S+)(?:우체국| Post Office)/)?.[1] ?? '',
    CHAR: Object.fromEntries(e.characters.map((c) => [c.id, c])),
    LOCK: Object.fromEntries(e.locks.map((l) => [l.id, l])),
    hintFree: e.hintFree ?? {},
  };
}

const EP1_VIEW = episodeView(EPISODE);
const Ctx = createContext<EpisodeView>(EP1_VIEW);

export function EpisodeProvider({ episode, children }: { episode: EpisodeLike; children: ReactNode }) {
  const view = useMemo(() => episodeView(episode), [episode]);
  return <Ctx.Provider value={view}>{children}</Ctx.Provider>;
}

export const useEpisode = () => useContext(Ctx);
