import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import GameBackLink from './GameBackLink';
import { HEADER, STEEL_TEXT, SUBTITLE } from './gameUi';
import PlayerStrip, { type StripPlayer } from './PlayerStrip';
import { TowerActions, TowerBackLink, TowerTitle } from '../puzzleTower/TowerHeaderBits';

/**
 * Game-page top bar in the 벽바둑 style: back link · steel title · accent subtitle, actions on the right.
 * The player strip (PlayerStrip) sits in the middle of the bar from 1024px and in its own row under it below that:
 * `players`/`me` in a room, `ai` against the AI, neither for a solo game.
 */
export default function GameHeader({ backHref, backLabel, title, titleClass = 'font-black', subtitle, children, players, me, ai }: {
  backHref: string; backLabel: string; title: ReactNode; titleClass?: string; subtitle?: ReactNode; children?: ReactNode;
  players?: StripPlayer[]; me?: number | null; ai?: string | boolean;
}) {
  return (
    <>
    <header className={HEADER}>
      {/* On a narrow screen the title gives way first (shrink-[1000]) down to the back arrow, which stays tappable;
          if the buttons still don't fit, their row scrolls sideways instead of pushing the last ones (new game,
          undo) off the screen or over the arrow. */}
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-3 overflow-hidden">
        {/* 퍼즐의 탑: as a tower floor, back goes to the tower and the actions give way to the floor's clock (TowerHeaderBits). */}
        <TowerBackLink><GameBackLink href={backHref} className="flex shrink-0 items-center gap-2 text-sm font-bold text-white/70 hover:text-white"><ArrowLeft size={17} /><span className="hidden sm:inline">{backLabel}</span></GameBackLink></TowerBackLink>
        <span className="h-5 w-px shrink-0 bg-white/15" />
        <div className="min-w-0 truncate">
          <TowerTitle /><strong className={`${titleClass} ${STEEL_TEXT} text-xl tracking-[0.12em]`}>{title}</strong>
          {subtitle && <span className={`ml-2 ${SUBTITLE}`}>{subtitle}</span>}
        </div>
      </div>
      <PlayerStrip players={players} me={me} ai={ai} place="header" />
      <TowerActions>{children && <div className="-my-2 -ml-1.5 -mr-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1.5 pr-2 sm:gap-1.5 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>}</TowerActions>
    </header>
    <PlayerStrip players={players} me={me} ai={ai} place="mobile" />
    </>
  );
}
