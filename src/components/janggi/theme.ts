import { PANEL, PANEL_TITLE, STEEL_TEXT, fog } from '../ui/gameUi';

// Bold serif for the hanja on the tiles. The face (only the glyphs we draw) is in globals.css, see there.
export const hanjaFont = { className: 'font-hanja', style: { fontFamily: "'Noto Serif KR', 'Noto Serif KR Fallback'" } };

export const SIDE_COLORS = ['#ff5b3a', '#17c39a'] as const; // vermilion (bottom/you), jade
export const SIDE_SOFT = ['rgba(255, 91, 58, 0.14)', 'rgba(23, 195, 154, 0.12)'] as const;
/** The board: dark lacquered wood, each cell a shallow tray (gradients only). */
export const BOARD_WOOD = { background: 'repeating-linear-gradient(92deg, rgba(255,220,170,.03) 0 5px, transparent 5px 12px, rgba(0,0,0,.12) 12px 15px, transparent 15px 23px), linear-gradient(145deg, #3a2a1b, #20160e 55%, #2b1f14)', boxShadow: 'inset 0 1px 0 rgba(255,225,180,.18), inset 0 -10px 22px rgba(0,0,0,.4)' } as const;
export const CELL_WOOD = 'linear-gradient(180deg, rgba(0,0,0,.42), rgba(0,0,0,.1) 16%, rgba(255,220,170,.05)), repeating-linear-gradient(92deg, #4a3522 0 7px, #422f1e 7px 11px, #503a25 11px 19px)';
export const GOLD = '#e8c170';
export const JANGGI_FOG = fog('232, 193, 112');
export const J_PANEL = PANEL;
export const J_TITLE = PANEL_TITLE;
export const GOLD_TEXT = STEEL_TEXT;
