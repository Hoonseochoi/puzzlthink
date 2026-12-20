import { TsoBoardArt } from './TsoStones';

const BG = 'radial-gradient(120% 80% at 50% 0%, rgba(245,184,61,.24) 0%, #17122a 45%, #08070c 85%)';

/** The entry-screen picture: the tilted board with a few stacks. */
export default function TsoPreview() {
  return (
    <div className="relative mx-auto flex h-[250px] w-[250px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-[#f5b83d]/30 md:w-full" style={{ background: BG }}>
      <p className="absolute left-3 top-3 font-mono text-[9px] font-black tracking-[0.25em] text-white/45">THREE-STORY OMOK</p>
      <div className="w-[96%]"><TsoBoardArt /></div>
    </div>
  );
}

/** Home-card picture (in the 300px preview box like the other games). */
export function TsoTile() {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#17201e] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl" style={{ background: BG }}>
      <div className="w-[96%]"><TsoBoardArt /></div>
      <span className="absolute left-2 top-2 rounded-full bg-[#f5b83d] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-black sm:left-3 sm:top-3">3F</span>
    </div>
  );
}
