import '../hell/hell.css';
// '매우 어려움' (hell) difficulty button: the hell page's five-colour fire, set apart from the accent-coloured levels.
// Shared by every game that offers the level in its side panel.
export const hellSeg = (on: boolean) => `flex items-center justify-center gap-1.5 rounded-lg text-[13px] font-black tracking-[-0.02em] transition ${on
  ? 'hx-btn'
  : 'bg-[#1a1028] text-[#ffc48a] ring-1 ring-inset ring-[#ff7a4a]/45 hover:ring-[#ffb52e] hover:text-[#ffe3b0]'}`;
export const HELL_HINT = 'mt-2 text-[11px] leading-[17px] text-[#ffb98a]';
