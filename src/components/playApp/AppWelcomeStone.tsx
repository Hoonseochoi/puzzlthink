/**
 * app-welcome 「반가운 바둑알」 / "Hello Stone": the welcome gift a member finds the first time they open the Google Play app
 * signed in (supabase/migrations/20280101001100_app_welcome.sql, AppWelcomeGift.tsx).
 * A glossy blue go stone shaped as a soft triangle that points right, "play", in a pearl rim, with the site's face (two
 * slanted white eyes, as on the app icon) and a mint-blue gift ribbon wrapped round it. Original artwork: no store logo,
 * mark or colour scheme.
 * From 48px up it moves (it nods, blinks, a light crosses it, the sparks twinkle: globals.css .apw-*, off under
 * prefers-reduced-motion); smaller copies stay still. Drawn in the 100×100 box every stone icon shares.
 */

// An arc-sided triangle (corners 14 round, sides bowed like a stone's edge) and the same shape 4.4 wider for the rim.
const BODY = 'M32.89 19.42 A134 134 0 0 1 85.93 46.22 A14 14 0 0 1 85.93 67.78 A134 134 0 0 1 32.89 94.58 A14 14 0 0 1 15.78 83.80 A134 134 0 0 1 15.78 30.20 A14 14 0 0 1 32.89 19.42 Z';
const RIM = 'M33.95 15.15 A138.4 138.4 0 0 1 88.73 42.83 A18.4 18.4 0 0 1 88.73 71.17 A138.4 138.4 0 0 1 33.95 98.85 A18.4 18.4 0 0 1 11.47 84.68 A138.4 138.4 0 0 1 11.47 29.32 A18.4 18.4 0 0 1 33.95 15.15 Z';
const INK = '#0b2a6b';

function spark(x: number, y: number, r: number, fill: string, cls?: string, delay?: string) {
  const k = r * 0.28;
  return (
    <path className={cls} style={delay ? { animationDelay: delay } : undefined}
      d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z`} fill={fill} />
  );
}

export function AppWelcomeStone({ id, name, size }: { id: string; name: string; size: number }) {
  const live = size >= 48;
  const g = (k: string) => `apw${k}${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={g('glow')} cx="50%" cy="57%" r="50%">
          <stop offset="0%" stopColor="#5fb4ff" stopOpacity=".6" /><stop offset="60%" stopColor="#5fd9ff" stopOpacity=".18" /><stop offset="100%" stopColor="#5fd9ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g('body')} gradientUnits="userSpaceOnUse" cx="34" cy="33" r="66">
          <stop offset="0%" stopColor="#b9e2ff" /><stop offset="22%" stopColor="#5aa9ff" /><stop offset="58%" stopColor="#1f6bf2" /><stop offset="100%" stopColor="#0f2f9e" />
        </radialGradient>
        <linearGradient id={g('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="32%" stopColor="#c4e6ff" /><stop offset="55%" stopColor="#f4fbff" /><stop offset="82%" stopColor="#7fb2ea" /><stop offset="100%" stopColor="#d8efff" />
        </linearGradient>
        <linearGradient id={g('band')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8fe6e6" /><stop offset="28%" stopColor="#dcfff8" /><stop offset="52%" stopColor="#a5efe9" /><stop offset="78%" stopColor="#e6fffb" /><stop offset="100%" stopColor="#8fdcf0" />
        </linearGradient>
        <linearGradient id={g('loop')} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0%" stopColor="#f3fffd" /><stop offset="55%" stopColor="#b4f3ea" /><stop offset="100%" stopColor="#5fc7da" />
        </linearGradient>
        <linearGradient id={g('sweep')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" /><stop offset="50%" stopColor="#ffffff" stopOpacity=".6" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={g('clip')}><path d={BODY} /></clipPath>
      </defs>

      <circle cx="50" cy="57" r="50" fill={`url(#${g('glow')})`} />
      <g className={live ? 'apw-nod' : undefined}>
        {/* pearl rim and the stone */}
        <path d={RIM} transform="translate(0 3)" fill="rgba(4,16,48,.3)" />
        <path d={RIM} fill={`url(#${g('rim')})`} stroke={INK} strokeWidth="1.5" />
        <path d={BODY} fill={`url(#${g('body')})`} stroke={INK} strokeWidth="1.3" />
        <g clipPath={`url(#${g('clip')})`}>
          <path d="M12 96 Q58 96 94 54 V104 H12 Z" fill="#071f78" opacity=".28" />
          {/* the ribbon: one soft wave across, light on its folds */}
          <path d="M6 71 C24 62 38 80 56 74 S82 60 98 63 V77 C82 74 74 82 58 88 S24 77 6 86 Z" transform="translate(0 2.6)" fill="#061c66" opacity=".35" />
          <path d="M6 71 C24 62 38 80 56 74 S82 60 98 63 V77 C82 74 74 82 58 88 S24 77 6 86 Z" fill={`url(#${g('band')})`} />
          <path d="M6 71 C24 62 38 80 56 74 S82 60 98 63" fill="none" stroke="#ffffff" strokeWidth="1.8" />
          <path d="M98 77 C82 74 74 82 58 88 S24 77 6 86" fill="none" stroke="#4fb4cf" strokeWidth="1.5" />
          {live && <g transform="rotate(22 50 57)"><rect className="apw-sweep" x="-10" y="-10" width="15" height="130" fill={`url(#${g('sweep')})`} /></g>}
        </g>
        <ellipse cx="32" cy="33" rx="9.5" ry="4.2" fill="#ffffff" opacity=".8" transform="rotate(-24 32 33)" />
        <circle cx="46.5" cy="31" r="1.7" fill="#ffffff" opacity=".85" />

        {/* the site's face: two slanted eyes looking where it points */}
        <g className={live ? 'apw-blink' : undefined} fill="#ffffff">
          <rect x="-4.6" y="-9.4" width="9.2" height="18.8" rx="4.6" transform="translate(43 52.5) rotate(-17)" />
          <rect x="-4.6" y="-9.4" width="9.2" height="18.8" rx="4.6" transform="translate(62.5 50) rotate(-17)" />
        </g>
        <ellipse cx="32" cy="63.5" rx="4" ry="2.3" fill="#ffb3d1" opacity=".75" />
        <ellipse cx="72" cy="61" rx="3.8" ry="2.2" fill="#ffb3d1" opacity=".75" />

        {/* the bow, tied on the ribbon at the stone's back corner */}
        <g transform="translate(-5.5 65.5) rotate(-6 31 15.5) scale(.98)"><g className={live ? 'apw-bow' : undefined} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M30 19 C27 26 22 30 15 32 L18 25.5 L11.5 24 C19 22.5 25 20 28 16 Z" fill="#7fdbe3" />
          <path d="M32 19 C35 26 40 30 48 31 L44.5 25 L51 23 C43 22 37 20 34 16 Z" fill="#7fdbe3" />
          <path d="M31 16 C22 3 8 4 9 12 C10 20 22 21 31 16 Z" fill={`url(#${g('loop')})`} />
          <path d="M31 16 C38 2 53 1 53 9.5 C53 18 41 21 31 16 Z" fill={`url(#${g('loop')})`} />
          <path d="M27 14.5 C21 10.5 16 10.5 14.5 12.5 M35.5 14 C40 9.5 46 8 48 10" fill="none" stroke="#4fb4cf" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="26" y="10.5" width="10" height="10" rx="4" fill="#e9fffb" transform="rotate(-8 31 15.5)" />
        </g></g>
      </g>

      {spark(84, 18, 5, '#ffffff', live ? 'evs-twinkle' : undefined)}
      {spark(95, 32, 2.8, '#a5efe9', live ? 'evs-twinkle' : undefined, '.8s')}
      {spark(90, 91, 3.6, '#9bd0ff', live ? 'evs-twinkle' : undefined, '1.5s')}
    </svg>
  );
}
