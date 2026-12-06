// The cover-story visual of the 게임 연구소 magazine, drawn rather than photographed (articles carry no images):
// a go board in the article's colour, a few stones on it, and one big stone with the PUZZLTHINK mark's two tilted
// eyes (house style: icons are go-stone based). Plain SVG, no hooks; `uid` keeps the gradient ids unique.
export default function LabCoverArt({ color, uid, className = '' }: { color: string; uid: string; className?: string }) {
  const cells = Array.from({ length: 9 }, (_, i) => 40 + i * 40);
  // A few stones on intersections (fixed, so the server render never changes): [x, y, white?]
  const stones: [number, number, boolean][] = [[80, 80, false], [120, 120, true], [80, 200, true], [160, 240, false], [320, 80, true], [360, 240, false], [40, 160, false], [280, 40, false]];
  const eye = (x: number, y: number) => <rect x={x - 7} y={y - 13} width={14} height={26} rx={7} transform={`rotate(-24 ${x} ${y})`} fill="#fff" />;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor="#17201e" /></linearGradient>
        <radialGradient id={`${uid}-st`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor={color} /><stop offset="1" stopColor="#17201e" stopOpacity=".55" /></radialGradient>
        <radialGradient id={`${uid}-glow`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${uid}-bg)`} />
      <g stroke="#fff" strokeOpacity=".13" strokeWidth="1.2">
        {cells.map((v) => <line key={`v${v}`} x1={v} y1="0" x2={v} y2="300" />)}
        {cells.slice(0, 7).map((v) => <line key={`h${v}`} x1="0" y1={v} x2="400" y2={v} />)}
      </g>
      {stones.map(([x, y, w]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="15" fill={w ? '#f3f0e8' : '#0c100f'} fillOpacity={w ? '.85' : '.7'} />)}
      <circle cx="250" cy="165" r="120" fill={`url(#${uid}-glow)`} />
      <circle cx="250" cy="165" r="78" fill={`url(#${uid}-st)`} />
      <circle cx="250" cy="165" r="78" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      {eye(256, 142)}{eye(292, 138)}
    </svg>
  );
}
