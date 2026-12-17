// 퍼즐의 탑's night sky behind its pages: deep navy, a violet nebula top left and a blue one right, and two layers of
// small stars (gold and silver) drawn with CSS gradients, no images. Purely decorative; the page sits above it.
// Fixed to the viewport, so the night fills the screen even when a page is shorter than it (or when an ad script sets
// `min-height: 0` on an ad slot's ancestors, as auto ads do).
const STARS = [
  'radial-gradient(1px 1px at 24px 36px, #ffffffcc, transparent)', 'radial-gradient(1px 1px at 110px 140px, #dfe8ffbb, transparent)',
  'radial-gradient(1.5px 1.5px at 182px 64px, #fff3c4, transparent)', 'radial-gradient(1px 1px at 236px 196px, #ffffffaa, transparent)',
  'radial-gradient(1.2px 1.2px at 290px 22px, #dfe8ff, transparent)', 'radial-gradient(1px 1px at 64px 250px, #ffffff99, transparent)',
].join(',');
const STARS2 = [
  'radial-gradient(1px 1px at 40px 90px, #ffffff77, transparent)', 'radial-gradient(1px 1px at 150px 20px, #fff3c488, transparent)',
  'radial-gradient(1px 1px at 120px 160px, #dfe8ff77, transparent)',
].join(',');

export const SKY_BG = 'radial-gradient(70% 38% at 12% 0%, #4a2f9e59 0%, transparent 70%), radial-gradient(55% 32% at 100% 14%, #1f4fb84d 0%, transparent 70%), linear-gradient(180deg, #060a24 0%, #0b1038 38%, #090c2a 100%)';

/** `fade`: the stars thin out down the page (the play page keeps them behind the header only). */
export default function TowerSky({ fade = false }: { fade?: boolean }) {
  const mask = fade ? 'linear-gradient(180deg, #000 0, #000 220px, transparent 460px)' : 'linear-gradient(180deg, #000 0, #000 60%, #0008 100%)';
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ background: SKY_BG }}>
      <div className="absolute inset-0" style={{ backgroundImage: STARS, backgroundSize: '320px 300px', maskImage: mask, WebkitMaskImage: mask }} />
      <div className="absolute inset-0" style={{ backgroundImage: STARS2, backgroundSize: '190px 190px', maskImage: mask, WebkitMaskImage: mask }} />
    </div>
  );
}
