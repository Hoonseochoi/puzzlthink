/* eslint-disable @next/next/no-img-element -- 미리 뽑아 둔 게임 아이콘이에요 */
// 게임 목록의 타일: 홈 배너와 같은 무대 (보라 바둑알, 무지갯빛 살, 노트가 내려오는 길). 목록에 함께 놓이니 움직이지 않아요.
const ROAD: [x: number, y: number, r: number, color: string][] = [[64, 168, 7, '#5ff0ff'], [90, 180, 9, '#ff5cae'], [113, 190, 10, '#ffe45c'], [140, 176, 8, '#8dff6a']];
const SPARKS: [number, number, number, string][] = [[26, 34, 6, '#fff'], [172, 28, 7, '#ffe45c'], [180, 96, 5, '#5ff0ff'], [18, 104, 5, '#ff9bd6'], [100, 14, 4, '#fff']];
export default function StagePreview() {
  return (
    <span aria-hidden className="relative block aspect-square w-full overflow-hidden rounded-xl shadow-xl sm:w-[70%] sm:rounded-[22px] sm:shadow-2xl bg-[radial-gradient(70%_60%_at_82%_20%,rgba(40,220,255,.5),transparent_72%),radial-gradient(70%_60%_at_16%_30%,rgba(255,64,196,.6),transparent_72%),radial-gradient(80%_50%_at_50%_104%,rgba(255,150,40,.7),transparent_74%),linear-gradient(160deg,#2a0a78,#7a12b4_60%,#1b0a5c)]">
      <span className="absolute left-1/2 top-[42%] block aspect-square w-[190%] -translate-x-1/2 -translate-y-1/2 opacity-60 mix-blend-screen [mask-image:radial-gradient(closest-side,#000_10%,transparent_78%)] bg-[repeating-conic-gradient(#ff3fa4_0_5deg,transparent_5deg_15deg,#ffcf3f_15deg_20deg,transparent_20deg_30deg,#37e6ff_30deg_35deg,transparent_35deg_45deg)]" />
      <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <path d="M78 118 H122 L176 206 H24 Z" fill="#14043a" fillOpacity=".72" />
        <path d="M78 118 L24 206 M89 118 L62 206 M100 118 V206 M111 118 L138 206 M122 118 L176 206" stroke="#ffb7f0" strokeOpacity=".55" strokeWidth="1.6" fill="none" />
        <path d="M78 118 L24 206" stroke="#37e6ff" strokeWidth="3" /><path d="M122 118 L176 206" stroke="#ff5cd0" strokeWidth="3" />
        {ROAD.map(([x, y, r, c]) => <g key={c}><ellipse cx={x} cy={y} rx={r * 1.7} ry={r * 1.25} fill={c} opacity=".35" /><ellipse cx={x} cy={y} rx={r * 1.15} ry={r * 0.8} fill={c} stroke="#fff" strokeWidth="1.6" /></g>)}
        {SPARKS.map(([x, y, r, c]) => <path key={`${x}`} d={`M${x} ${y - r}L${x + r * 0.25} ${y - r * 0.25}L${x + r} ${y}L${x + r * 0.25} ${y + r * 0.25}L${x} ${y + r}L${x - r * 0.25} ${y + r * 0.25}L${x - r} ${y}L${x - r * 0.25} ${y - r * 0.25}Z`} fill={c} />)}
      </svg>
      <span className="absolute left-1/2 top-[40%] block aspect-square w-[56%] -translate-x-1/2 -translate-y-1/2">
        <span className="absolute -inset-[9%] rounded-full bg-[conic-gradient(#ff3fa4,#ffb03a,#ffe45c,#8dff6a,#37e6ff,#8b6bff,#ff3fa4)] shadow-[0_0_22px_rgba(255,120,220,.7)]" />
        <img src="/puzzle-stage/mark.webp" alt="" loading="lazy" decoding="async" className="relative h-full w-full rounded-full" />
      </span>
    </span>
  );
}
