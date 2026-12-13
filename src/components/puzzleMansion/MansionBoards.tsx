"use client";

// EP.2's records and ranking, as EP.1 has them on /missing-study (owner 12/13): the 기록 card (the seven-ending shelf,
// best grade, first-run place and the four-step icon board: 저택의 하룻밤 → 진실의 열쇠 → grade → ranking key) and the
// 추리 랭킹 TOP 5 (TRUE END only, 첫 플레이 | 재도전). Same components, EP.2's episode: the server works out everything.
import { CrimeRecordsCard } from '@/components/missingStudy/Records';
import { TrueRankingCard } from '@/components/missingStudy/TrueRanking';
import { EpisodeProvider } from '@/lib/missingStudy/episodeContext';
import { EPISODE2 } from '@/lib/missingStudy/episode2';

export function MansionRecords({ ranking = true }: { ranking?: boolean }) {
  return <EpisodeProvider episode={EPISODE2}><CrimeRecordsCard />{ranking && <TrueRankingCard className="mt-3" label="EP.2" />}</EpisodeProvider>;
}

/** EP.2's ranking TOP 5 alone (the series page shows one per episode). */
export function MansionRankingCard({ className = '' }: { className?: string }) {
  return <EpisodeProvider episode={EPISODE2}><TrueRankingCard className={className} label="EP.2" /></EpisodeProvider>;
}
