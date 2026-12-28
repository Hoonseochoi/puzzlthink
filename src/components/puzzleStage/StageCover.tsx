import type { Song } from '@/lib/stage/songs';

/** 자켓: 음반 색으로 그린 시계판 LP. 초침 끝에 바둑알이 얹혀 있어요. 선반에서도, 무대 바닥에 연하게 깔릴 때도 써요. */
export default function StageCover({ song, className }: { song: Song; className?: string }) {
  const { deep, mid, glow, ink } = song.art, u = `cv-${song.id}`;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}-b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={glow} /><stop offset=".55" stopColor={mid} /><stop offset="1" stopColor={deep} /></linearGradient>
        <radialGradient id={`${u}-s`} cx="38%" cy="32%"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#efeaff" /><stop offset="1" stopColor="#a99fcb" /></radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${u}-b)`} />
      <path d="M0 150 L200 60 V104 L0 194 Z" fill={ink} opacity=".16" />
      <circle cx="100" cy="100" r="74" fill={deep} />
      {[64, 55, 46].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={ink} strokeOpacity=".13" strokeWidth="1.4" />)}
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i % 3 ? 99 : 98} y="31" width={i % 3 ? 2 : 4} height={i % 3 ? 6 : 10} rx="1" fill={ink} opacity={i % 3 ? 0.45 : 0.95} transform={`rotate(${i * 30} 100 100)`} />)}
      <path d="M100 100 V66" stroke={ink} strokeWidth="6" strokeLinecap="round" transform="rotate(-52 100 100)" />
      <path d="M100 112 V44" stroke={glow} strokeWidth="3.4" strokeLinecap="round" transform="rotate(38 100 100)" />
      <g transform="rotate(38 100 100)"><circle cx="100" cy="44" r="13" fill={`url(#${u}-s)`} stroke={deep} strokeWidth="2.4" /></g>
      <circle cx="100" cy="100" r="7" fill={glow} stroke={deep} strokeWidth="2" />
    </svg>
  );
}
