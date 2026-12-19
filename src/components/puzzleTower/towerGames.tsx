// 퍼즐의 탑: the game each floor page plays, by the game's own route (its slug). The logic floors play on
// TowerLogicPlayer and have no element here. Each game is its own component, as on its own page, inside the tower's
// TowerContext (see src/lib/puzzleTower/towerContext.tsx).
//
// The i18n script (scripts/i18n/client-namespaces.mjs) does not follow this file's imports: the floor page's layout
// sends the messages of the game's own route instead (<RouteMessages route={slug}>), so a floor page carries one game's
// messages, not all of them.
import type { ReactNode } from 'react';
import CldGame from '@/components/colorLinkDuel/CldGame';
import WallGoGame from '@/components/WallGoGame';
import HitStayGame from '@/components/hitStay/HitStayGame';
import GyulhapGame from '@/components/gyulhap/GyulhapGame';
import Heavy13Game from '@/components/heavy13/Heavy13Game';
import EquationSignalGame from '@/components/equationSignal/EquationSignalGame';
import NemoGame from '@/components/nemoCount/NemoGame';
import PropositionGoGame from '@/components/propositionGo/PropositionGoGame';
import JanggiGame from '@/components/janggi/JanggiGame';
import ChoiceHoldemGame from '@/components/choiceHoldem/ChoiceHoldemGame';
import EquationTowerGame from '@/components/equationTower/EquationTowerGame';
import ThreeStoryOmokGame from '@/components/threeStoryOmok/ThreeStoryOmokGame';
import PointOmokGame from '@/components/pointOmok/PointOmokGame';
import FogSlitherGame from '@/components/fogSlither/FogSlitherGame';
import HiddenWordGame from '@/components/hiddenWord/HiddenWordGame';
import ThreeDoorsGame from '@/components/threeDoors/ThreeDoorsGame';

export const TOWER_GAME_ELEMENT: Record<string, () => ReactNode> = {
  'color-link-duel': () => <CldGame />,
  'wallgo-2': () => <WallGoGame variant={2} />,
  wallgo: () => <WallGoGame />,
  'hit-stay': () => <HitStayGame />,
  gyulhap: () => <GyulhapGame />,
  heavy13: () => <Heavy13Game />,
  'equation-signal': () => <EquationSignalGame />,
  'nemo-count': () => <NemoGame />,
  'proposition-go': () => <PropositionGoGame />,
  janggi: () => <JanggiGame />,
  'choice-holdem': () => <ChoiceHoldemGame />,
  'equation-tower': () => <EquationTowerGame />,
  'three-story-omok': () => <ThreeStoryOmokGame />,
  'point-omok': () => <PointOmokGame />,
  'fog-slither': () => <FogSlitherGame />,
  'hidden-word': () => <HiddenWordGame />,
  'hidden-word-plus': () => <HiddenWordGame level="plus" />,
  'three-doors': () => <ThreeDoorsGame />,
};
