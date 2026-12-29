"use client";

// A game's picture in its frame: home, search and the phone menu. Apart from the home's own parts, so the header (on
// every page) can show pictures without the home's script and messages.
import { Suspense, lazy, type CSSProperties, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { CatalogGame, GameId } from '@/lib/gameCatalog';
import { GALAXY_CARD } from '@/lib/galaxyTheme';
import type { SeasonId } from '@/lib/season';
import { useSeasonCards } from '@/lib/useSeason';
import { FitTile } from './FitTile';
import { PlanetFace } from './galaxy/GalaxyPieces';

const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const tint = (hex: string, a: number) => `rgba(${rgb(hex).join(', ')}, ${a})`;
/** Mix a colour toward another (0 = itself, 1 = the other). */
export const shade = (hex: string, t: number, to: string) => { const a = rgb(hex), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(v * (1 - t) + b[i] * t)).join(', ')})`; };

/** The home card of a puzzle dressed for the season (useSeasonCards) instead of the game's tint: candy-cane stripes, then deep space. */
export const SEASON_CARD: Record<SeasonId, CSSProperties> = { galaxy: GALAXY_CARD, christmas: { background: 'repeating-linear-gradient(135deg, #e23b4e 0 9px, #fff7f2 9px 18px)', boxShadow: 'inset 0 0 0 1px rgba(226,59,78,.45)' } };

// The pictures of every game are most of the old home's script. FitTile draws one only in the browser, when its tile
// comes near, so their code loads then too and never holds up the first screen. (No Suspense in the server HTML: nothing
// inside FitTile renders there.) If that code fails to load, the frame stays empty instead of taking the page part with it.
const Art = lazy<(p: { id: GameId }) => ReactNode>(() => import('./GamePreview').then((m) => ({ default: m.GamePreview }), () => ({ default: () => null })));
export const GameArt = ({ id }: { id: GameId }) => <Suspense fallback={null}><Art id={id} /></Suspense>;

/** A game's picture in its frame: the game's tint (or the season's frame) round the dark board. */
export function Picture({ game, className = '', children, inset = 'inset-[7%]', radius = 'rounded-[24px]' }: { game: CatalogGame; className?: string; children?: ReactNode; inset?: string; radius?: string }) {
  const tc = useTranslations('Common');
  const season = useSeasonCards()(game.id);
  return (
    <span className={`relative block aspect-square overflow-hidden ${radius} ${className}`} style={season ? SEASON_CARD[season] : { background: `linear-gradient(160deg, ${tint(game.color, 0.5)} 0%, ${tint(game.color, 0.2)} 100%)`, boxShadow: `inset 0 0 0 1px ${tint(game.color, 0.3)}` }}>
      <span className={`absolute ${inset} overflow-hidden rounded-[22%] bg-[#17201e]`}><FitTile title={tc(game.id)} className="h-full w-full"><GameArt id={game.id} /></FitTile></span>
      {season === 'galaxy' && <PlanetFace className="absolute bottom-[1.5%] right-[1.5%] h-[25%] w-[25%]" />}
      {children}
    </span>
  );
}

export const NewBadge = ({ className = 'left-2 top-2' }: { className?: string }) => <span className={`absolute z-[1] rounded-full bg-[#e0362a] px-1.5 py-[3px] text-[9px] font-black leading-none tracking-[0.08em] text-white ${className}`}>NEW</span>;

const UPDATE_SKIN = 'linear-gradient(120deg, #3ddc97, #2bb8ff)';
/** A redesigned game's picture: a bright border and the UPDATE tag, in the colours of the 업데이트 button inside the games. Goes inside Picture. */
export const UpdateMark = ({ tag = true, className = 'left-2 top-2' }: { tag?: boolean; className?: string }) => <>
  <span aria-hidden className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit]" style={{ padding: tag ? 4 : 3, background: UPDATE_SKIN, mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)', WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
  {tag && <span className={`absolute z-[2] rounded-full px-1.5 py-[3px] text-[9px] font-black leading-none tracking-[0.06em] text-[#06231a] shadow-[0_2px_8px_rgba(6,35,26,.35)] ${className}`} style={{ background: UPDATE_SKIN }}>UPDATE</span>}
</>;
