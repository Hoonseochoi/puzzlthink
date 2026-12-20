"use client";

// The home card's game picture inside a small square, for 「게임 해보러 가기」 (loaded lazily by GamePlayIcon, so an
// article page only fetches the home pictures' code when the section is reached).
import { FitTile } from '@/components/OpenMatchCard';
import { GamePreview } from '@/components/HomeClient';
import type { GameId } from '@/lib/gameCatalog';

export default function GameIconArt({ id, title }: { id: GameId; title: string }) {
  return <FitTile title={title} className="h-full w-full"><GamePreview id={id} /></FitTile>;
}
