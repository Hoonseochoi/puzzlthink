import { scaleArt, stoneArt } from './GsbArt';

const BG = 'radial-gradient(90% 60% at 50% 0%, rgba(255,200,120,.28) 0%, rgba(90,60,20,.2) 35%, transparent 65%), radial-gradient(120% 80% at 50% 110%, #0f3240 0%, #0a1a22 45%, #07090d 85%)';

/** The weighing-room scene: the brass scale, gold on one pan, a lid on the other. */
function Scene({ id }: { id: string }) {
  return (
    <div className="relative flex w-full flex-col items-center">
      <div className="w-[88%]">{scaleArt(id, { width: 260, tilt: 6, left: ['gold', 'silver', 'bronze'], right: [], lidRight: true })}</div>
      <div className="absolute bottom-[2%] left-[6%] flex items-end gap-[3%]">
        <span className="w-[22%] min-w-[26px]">{stoneArt(`${id}g`, { color: 'gold', size: 40 })}</span>
      </div>
    </div>
  );
}

export default function GsbPreview() {
  return (
    <div className="relative mx-auto flex h-[250px] w-[250px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-[#f2c14e]/30 md:w-full" style={{ background: BG }}>
      <p className="absolute left-3 top-3 font-mono text-[9px] font-black tracking-[0.25em] text-white/45">GOLD · SILVER · BRONZE</p>
      <div className="mt-4 w-[86%]"><Scene id="gp" /></div>
    </div>
  );
}

/** Home-card picture (in the 300px preview box like the other games). */
export function GsbTile() {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#17201e] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl" style={{ background: BG }}>
      <div className="mt-[6%] w-[86%]"><Scene id="gt" /></div>
      <span className="absolute left-2 top-2 rounded-full bg-[#f2c14e] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-[#1b1405] sm:left-3 sm:top-3">49g</span>
    </div>
  );
}
