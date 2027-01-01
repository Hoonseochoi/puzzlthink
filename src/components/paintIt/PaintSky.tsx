// The page behind Paint it: deep space with two far nebulas and still stars. It only breathes in the lobby; while a board is
// open everything holds still and dims, so that nothing moves but the board.
export function PaintSky({ quiet }: { quiet: boolean }) {
  // as tall as the game (never over the site's footer); the picture inside stays with the window while the page scrolls
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 bg-[#070a22]">
     <div className="sticky top-0 h-lvh max-h-full overflow-hidden bg-[linear-gradient(180deg,#070a22_0%,#0a0c2e_48%,#0d0a30_76%,#070a22_100%)]">
      <div className={`absolute inset-0 transition-opacity duration-500 ${quiet ? 'opacity-35' : 'opacity-100'}`}>
        <div className={`pa-neb pa-neb-a ${quiet ? '' : 'pa-drift'}`} />
        <div className={`pa-neb pa-neb-b ${quiet ? '' : 'pa-drift-b'}`} />
        <div className="pa-stars absolute inset-0" />
        <div className={`pa-stars-big absolute inset-0 ${quiet ? '' : 'pa-twinkle'}`} />
      </div>
     </div>
    </div>
  );
}
