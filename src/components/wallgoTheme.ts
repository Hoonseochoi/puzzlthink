// WALLGO's display serif. The face is in globals.css, so other pages don't carry it or preload it.
export const cinzel = { className: 'font-cinzel' };

/** Seat colours: red, blue, gold. 벽바둑 II's are the broadcast's. */
export const PLAYER_COLORS: [string, string, string] = ['#f0502f', '#2f68e0', '#f0b01c'];
export const V2_PLAYER_COLORS: [string, string, string] = ['#cf2f3c', '#2390c8', '#e0a51f'];
export const SEATS = { 1: PLAYER_COLORS, 2: V2_PLAYER_COLORS } as const;
/** The page's accent (buttons, links), dark enough for white text. */
export const WALLGO_ACCENT = { 1: '#d8401f', 2: '#b8263a' } as const;
export const V2_TERRITORY_TINTS = ['rgba(226, 71, 79, 0.42)', 'rgba(43, 159, 216, 0.42)', 'rgba(224, 171, 44, 0.45)'];

export const FOG = 'radial-gradient(ellipse 70% 45% at 50% 18%, rgba(120, 110, 150, 0.22), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 105%, rgba(140, 18, 30, 0.22), transparent 70%)';
export const STEEL_TEXT = 'bg-gradient-to-b from-[#f4f6fb] via-[#aab2c4] to-[#5a6070] bg-clip-text text-transparent';
export const PANEL = 'rounded-[14px] border border-white/10 bg-[#121217]/85 p-4 backdrop-blur';
export const PANEL_TITLE = 'text-[10px] font-black uppercase tracking-[0.18em] text-white/40';
