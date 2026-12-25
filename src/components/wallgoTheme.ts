// WALLGO's display serif. The face is in globals.css, so other pages don't carry it or preload it.
export const cinzel = { className: 'font-cinzel' };

export const PLAYER_COLORS = ['#e0283a', '#6f86b8', '#9aa1ad'];
export const TERRITORY_TINTS = ['rgba(224, 40, 58, 0.16)', 'rgba(111, 134, 184, 0.16)', 'rgba(154, 161, 173, 0.14)'];
// 벽바둑 II, after the broadcast set: a coral board in a grey wooden frame, red / blue / gold pieces.
export const V2_PLAYER_COLORS = ['#e2474f', '#2b9fd8', '#e0ab2c'];
export const V2_TERRITORY_TINTS = ['rgba(226, 71, 79, 0.42)', 'rgba(43, 159, 216, 0.42)', 'rgba(224, 171, 44, 0.45)'];

/**
 * The board itself: tiles with a lit top edge and a shaded foot, in a frame. 벽바둑 is dark slate, 벽바둑 II the
 * broadcast's coral in grey painted wood. Plain gradients and inset shadows: nothing here moves or repaints.
 */
export const BOARD_LOOK = {
  1: {
    frame: { background: 'linear-gradient(145deg, #23262f, #0c0d11 45%, #181a21)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.08), inset 0 -10px 24px rgba(0,0,0,.45)' },
    field: { background: 'radial-gradient(circle at 32% 18%, #363b48, #23262f 48%, #191b22)' },
    cell: 'border border-black/45 shadow-[inset_0_1px_0_rgba(255,255,255,.09),inset_1px_0_0_rgba(255,255,255,.035),inset_0_-7px_12px_rgba(0,0,0,.2)]',
  },
  2: {
    frame: { background: 'repeating-linear-gradient(91deg, rgba(255,255,255,.05) 0 2px, transparent 2px 7px, rgba(0,0,0,.05) 7px 9px, transparent 9px 13px), linear-gradient(145deg, #8b8e96, #5f626a 55%, #74777f)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.3), inset 0 -8px 18px rgba(0,0,0,.28)' },
    field: { background: 'radial-gradient(circle at 32% 18%, #f3b3a3, #e79b8a 50%, #d98876)' },
    cell: 'border border-[#b9695a]/55 shadow-[inset_0_1px_0_rgba(255,255,255,.3),inset_1px_0_0_rgba(255,255,255,.12),inset_0_-7px_12px_rgba(140,50,35,.13)]',
  },
} as const;

export const FOG = 'radial-gradient(ellipse 70% 45% at 50% 18%, rgba(120, 110, 150, 0.22), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 105%, rgba(140, 18, 30, 0.22), transparent 70%)';
export const STEEL_TEXT = 'bg-gradient-to-b from-[#f4f6fb] via-[#aab2c4] to-[#5a6070] bg-clip-text text-transparent';
export const PANEL = 'rounded-[14px] border border-white/10 bg-[#121217]/85 p-4 backdrop-blur';
export const PANEL_TITLE = 'text-[10px] font-black uppercase tracking-[0.18em] text-white/40';
