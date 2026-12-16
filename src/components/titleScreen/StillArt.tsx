import type { ReactNode } from 'react';
import type { GameId } from '@/lib/gameCatalog';
import { BinairoPreview, BlockStackPreview, ColorLinkPreview, HexSlitherPreview, HitoriPreview, KenKenPreview, MagicSwapPreview, MasyuPreview, NonogramPreview, NurikabePreview, OneStrokePreview, StarBattlePreview } from '@/components/logic/LogicPreview';
import Merge2048Preview from '@/components/merge2048/Merge2048Preview';
import { JanggiTile, LaserJanggiTile, PointOmokTile, WallGoTile } from '@/components/tiles/BoardTiles';
import { CjTile } from '@/components/cardJanggi/CjPreview';
import { CldTile } from '@/components/colorLinkDuel/CldPreview';
import { TsoTile } from '@/components/threeStoryOmok/TsoPreview';
import { MineOblivionTile } from '@/components/mineOblivion/MineOblivionPreview';
import { BlindGomokuPreview, FlipOmokPreview, FourThreePreview, MonorailPreview, MorrisPreview, RussianJanggiPreview } from './HomeArt';

/**
 * Still key art for a title screen whose game has no animated one (KeyArt.tsx): the game's home-card picture,
 * drawn at the stage's full width. The pictures come from their own modules, never from HomeClient.
 */
const STILL: Partial<Record<GameId, () => ReactNode>> = {
  hexslither: HexSlitherPreview,
  nonogram: NonogramPreview,
  starbattle: StarBattlePreview,
  colorlink: ColorLinkPreview,
  onestroke: OneStrokePreview,
  binairo: BinairoPreview,
  nurikabe: NurikabePreview,
  hitori: HitoriPreview,
  kenken: KenKenPreview,
  masyu: MasyuPreview,
  magicswap: MagicSwapPreview,
  blockstack: BlockStackPreview,
  merge2048: Merge2048Preview,
  // board games
  wallgo: WallGoTile,
  janggi: JanggiTile,
  russianJanggi: RussianJanggiPreview,
  laserJanggi: LaserJanggiTile,
  cardJanggi: CjTile,
  colorLinkDuel: CldTile,
  pointOmok: PointOmokTile,
  flipOmok: FlipOmokPreview,
  blindGomoku: BlindGomokuPreview,
  threeStoryOmok: TsoTile,
  nineMensMorris: MorrisPreview,
  monorail: MonorailPreview,
  fourThree: FourThreePreview,
  mineOblivion: MineOblivionTile,
};

/** Width (share of the stage) for pictures taller than they are wide, so they stay inside the square stage. */
const WIDTH: Partial<Record<GameId, string>> = { blockstack: '74%' };

export const hasStillArt = (id: GameId) => id in STILL;

export function StillArt({ id }: { id: GameId }) {
  const Art = STILL[id];
  if (!Art) return null;
  // The home pictures size themselves for a card (w-full, then 62–66% from sm): here they fill the stage.
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="[&>*]:!w-full [&>*]:drop-shadow-[0_24px_40px_rgba(0,0,0,.55)]" style={{ width: WIDTH[id] ?? '100%' }}>
        <Art />
      </div>
    </div>
  );
}
