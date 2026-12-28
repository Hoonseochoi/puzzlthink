import { coverUrl, type Song } from '@/lib/stage/songs';

/** 자켓. 그림이 아직 없는 음반은 음반 색과 동그라미로만 채워 둬요. size: m 상세·결과, s 선반 격자, bg 무대 바닥 (미리 흐리고 어둡게 구운 것) */
export default function StageCover({ song, size = 'm', className }: { song: Song; size?: 'm' | 's' | 'bg'; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 뽑아 둔 정사각 그림이에요
  if (song.cover) return <img src={coverUrl(song, size)} alt="" width={size === 's' ? 240 : 640} height={size === 's' ? 240 : 640} draggable={false} className={`aspect-square object-cover ${className ?? ''}`} />;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <rect width="200" height="200" fill={size === 'bg' ? song.art.stage : song.art.sky} />
      <circle cx="100" cy="100" r="58" fill={song.art.main} opacity={size === 'bg' ? 0.25 : 1} />
      <circle cx="100" cy="100" r="14" fill={song.art.ink} />
    </svg>
  );
}
