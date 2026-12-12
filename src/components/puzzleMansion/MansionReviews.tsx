'use client';

// EP.2's 「플레이 후기」 list (the same list as EP.1's, reading ms_reviews for 'ep2'), for server pages that cannot hand
// the episode object to the provider themselves: the episode page (full list) and /puzzle-crime (compact).
import { CrimeReviews } from '@/components/missingStudy/Reviews';
import { EpisodeProvider } from '@/lib/missingStudy/episodeContext';
import { EPISODE2 } from '@/lib/missingStudy/episode2';

export default function MansionReviews({ compact = false }: { compact?: boolean }) {
  return <EpisodeProvider episode={EPISODE2}><CrimeReviews compact={compact} /></EpisodeProvider>;
}
