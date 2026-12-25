import { TdTile } from '@/components/threeDoors/TdParts';
import type { ReactNode } from 'react';
import type { GameId } from '@/lib/gameCatalog';
import { BinairoPreview, BlockStackPreview, ColorLinkPreview, HexSlitherPreview, HitoriPreview, KenKenPreview, LightUpPreview, MagicSwapPreview, MasyuPreview, NonogramPreview, NurikabePreview, OneStrokePreview, StarBattlePreview } from '@/components/logic/LogicPreview';
import SeasonHexArt from './SeasonHexArt';
import { KakuroPreview } from '@/components/kakuro/KakuroArt';
import Merge2048Preview from '@/components/merge2048/Merge2048Preview';
import { JanggiTile, LaserJanggiTile, PointOmokTile, WallGoTile } from '@/components/tiles/BoardTiles';
import { CjTile } from '@/components/cardJanggi/CjPreview';
import { CldTile } from '@/components/colorLinkDuel/CldPreview';
import { TsoTile } from '@/components/threeStoryOmok/TsoPreview';
import { MineOblivionTile } from '@/components/mineOblivion/MineOblivionPreview';
import { BlackWhite2Tile, NemoCountTile, RouletteTile, SudokuTile } from '@/components/tiles/BoardTiles';
import { SignalTile } from '@/components/equationSignal/SignalParts';
import { MsnTile } from '@/components/mysterySign/MsnParts';
import { HiddenWordPlusTile } from '@/components/hiddenWord/HiddenWordPlusArt';
import { PropTile } from '@/components/propositionGo/PropParts';
import { TowerTile } from '@/components/equationTower/TowerParts';
import { Heavy13Art, IndianPokerArt, PiggyBankArt } from '@/components/GameArt';
import TwoSidedPokerPreview from '@/components/twoSidedPoker/TwoSidedPokerPreview';
import { SniperHoldemTile } from '@/components/sniperHoldem/SniperHoldemPreview';
import { ChoiceHoldemTile } from '@/components/choiceHoldem/ChoiceHoldemPreview';
import { HitStayTile } from '@/components/hitStay/HitStayPreview';
import { TimeAuctionTile } from '@/components/timeAuction/TimeAuctionPreview';
import { GsbTile } from '@/components/goldSilverBronze/GsbPreview';
import { GradationTile } from '@/components/gradation/GradationPreview';
import { BlackWhitePreview, BlindGomokuPreview, FlipOmokPreview, FourThreePreview, GyulhapPreview, HexagonPreview, MonorailPreview, MorrisPreview, RussianJanggiPreview } from './HomeArt';

/**
 * Still key art for a title screen whose game has no animated one (KeyArt.tsx): the game's home-card picture,
 * drawn at the stage's full width. The pictures come from their own modules, never from HomeClient.
 */
const STILL: Partial<Record<GameId, () => ReactNode>> = {
  hexslither: () => <SeasonHexArt card><HexSlitherPreview /></SeasonHexArt>,
  nonogram: NonogramPreview,
  starbattle: StarBattlePreview,
  colorlink: ColorLinkPreview,
  onestroke: OneStrokePreview,
  binairo: BinairoPreview,
  nurikabe: NurikabePreview,
  hitori: HitoriPreview,
  kenken: KenKenPreview,
  lightup: LightUpPreview,
  kakuro: KakuroPreview,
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
  // brain and word games
  equationSignal: SignalTile,
  mysterySign: MsnTile,
  threeDoors: TdTile,
  gyulhap: GyulhapPreview,
  nemoCount: NemoCountTile,
  hexagon: HexagonPreview,
  piggyBank: PiggyBankArt,
  hiddenWordPlus: HiddenWordPlusTile,
  propositionGo: PropTile,
  equationTower: TowerTile,
  sudoku: SudokuTile,
  // mind games and betting
  indianPoker: IndianPokerArt,
  twoSidedPoker: TwoSidedPokerPreview,
  sniperHoldem: SniperHoldemTile,
  choiceHoldem: ChoiceHoldemTile,
  hitStay: HitStayTile,
  heavy13: Heavy13Art,
  timeAuction: TimeAuctionTile,
  goldSilverBronze: GsbTile,
  russianRoulette: RouletteTile,
  blackWhite: BlackWhitePreview,
  blackWhite2: BlackWhite2Tile,
  gradation: GradationTile,
};

/** Pictures drawn at a fixed 300×300 (GameArt.tsx): scaled to the stage instead of stretched. */
const FIXED_300: ReadonlySet<GameId> = new Set<GameId>(['piggyBank', 'indianPoker', 'heavy13']);
/** Pictures laid out in HtmlTile's fixed 300×300 box (tiles/TileFrame.tsx): shown whole at 300px, then scaled. */
const HTML_300: ReadonlySet<GameId> = new Set<GameId>(['propositionGo', 'gradation', 'cardJanggi']);

/** Width (share of the stage) for pictures taller than they are wide, so they stay inside the square stage. */
const WIDTH: Partial<Record<GameId, string>> = { blockstack: '74%' };

export const hasStillArt = (id: GameId) => id in STILL;

export function StillArt({ id }: { id: GameId }) {
  const Art = STILL[id];
  if (!Art) return null;
  if (FIXED_300.has(id)) return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="shrink-0 scale-[.787] drop-shadow-[0_24px_40px_rgba(0,0,0,.55)] md:scale-[1.267]"><Art /></div>
    </div>
  );
  // HtmlTile shrinks its 300px box to 62% from sm (.ka-html300 in globals.css undoes that) and clips it in a smaller frame.
  if (HTML_300.has(id)) return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="ka-html300 w-[300px] shrink-0 scale-[.787] drop-shadow-[0_24px_40px_rgba(0,0,0,.55)] md:scale-[1.267] [&>*]:!w-full"><Art /></div>
    </div>
  );
  // The home pictures size themselves for a card (w-full, then 62–66% from sm): here they fill the stage.
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="[&>*]:!w-full [&>*]:drop-shadow-[0_24px_40px_rgba(0,0,0,.55)]" style={{ width: WIDTH[id] ?? '100%' }}>
        <Art />
      </div>
    </div>
  );
}
