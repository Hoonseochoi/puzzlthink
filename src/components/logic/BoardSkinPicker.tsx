"use client";

import { useTranslations } from 'next-intl';
import { Check, Palette } from 'lucide-react';
import HeaderPopover, { PopoverOption } from '@/components/ui/HeaderPopover';
import { accentVars } from '@/components/ui/gameUi';
import { BOARD_SKINS, type BoardSkinId } from '@/lib/boardSkin';
import { XMAS } from '@/lib/xmasTheme';
import { glintPath } from '../galaxy/GalaxyPieces';

/** A corner of a board in the skin: a black and a white stone with a line between them. */
function Swatch({ id }: { id: BoardSkinId }) {
  const skin = id === 'classic' || id === 'xmas' ? null : BOARD_SKINS[id];
  const look = skin ? { bg: skin.paper, grid: skin.grid, line: skin.line } : id === 'xmas' ? { bg: XMAS.paper, grid: XMAS.grid, line: XMAS.pine } : { bg: '#f7f2e8', grid: '#e6dccb', line: '#ff8a2b' };
  return (
    <svg viewBox="0 0 3 3" className="h-14 w-14 shrink-0 rounded-md" style={{ background: look.bg, ...(id === 'xmas' ? { boxShadow: `inset 0 0 0 3px ${XMAS.pine}` } : {}) }} aria-hidden>
      <path d="M1 0V3M2 0V3M0 1H3M0 2H3" stroke={look.grid} strokeWidth={0.05} />
      {id === 'galaxy' && <path d="M.5 1.5V.5H2.5V2.5H1.5" fill="none" stroke={BOARD_SKINS.galaxy.glow!} strokeOpacity={0.35} strokeWidth={0.42} strokeLinecap="round" strokeLinejoin="round" />}
      <path d="M.5 1.5V.5H2.5V2.5H1.5" fill="none" stroke={look.line} strokeWidth={0.2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={0.5} cy={1.5} r={0.36} fill="#22242b" stroke={skin?.rim ?? '#000'} strokeWidth={0.05} />
      <circle cx={1.5} cy={2.5} r={0.36} fill="#f4f2ec" stroke="#9b978c" strokeWidth={0.04} />
      {id === 'xmas' && <circle cx={1.5} cy={0.5} r={0.14} fill={XMAS.gold} />}
      {id === 'galaxy' && <path transform="translate(1.5 .5)" d={glintPath(0.3, 0.5)} fill="#ffcf4d" />}
    </svg>
  );
}

/** Header button + popover: the look of the board (useBoardSkin). */
export default function BoardSkinPicker({ id, options, onPick, accent, ink }: { id: BoardSkinId; options: BoardSkinId[]; onPick: (id: BoardSkinId) => void; accent: string; ink: string }) {
  const t = useTranslations('BoardSkin');
  if (!options.length) return null;
  return (
    <HeaderPopover label={t('button')} title={t('title')} icon={<Palette size={14} />} testId="board-skin" style={accentVars(accent, ink)}
      buttonClass="inline-flex items-center gap-1.5 rounded-md border border-(--accent)/50 bg-(--accent)/15 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-(--accent)/25">
      <div className="mt-2 space-y-1.5">
        {options.map((o) => (
          <PopoverOption key={o} on={o === id} onClick={() => onPick(o)} swatch={<Swatch id={o} />} name={t(o)} desc={t(`${o}Desc`)}
            check={<Check size={16} className="shrink-0 text-(--accent)" />} data-skin-option={o} />
        ))}
      </div>
    </HeaderPopover>
  );
}
