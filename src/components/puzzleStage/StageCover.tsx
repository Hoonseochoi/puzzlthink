import { coverUrl, type Song } from '@/lib/stage/songs';

/** 자켓. 그림이 아직 없는 음반은 음반 색과 동그라미로만 채워 둬요. size: m 상세·결과, s 선반 격자, bg 무대 바닥 (미리 흐리고 어둡게 구운 것) */
export default function StageCover({ song, size = 'm', className, lazy }: { song: Song; size?: 'm' | 's' | 'bg'; className?: string; /** 아직 안 보이는 자켓: 가까워질 때 받아요 */ lazy?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 뽑아 둔 정사각 그림이에요
  if (song.cover) return <img src={coverUrl(song, size)} alt="" loading={lazy ? 'lazy' : undefined} width={size === 's' ? 240 : 640} height={size === 's' ? 240 : 640} draggable={false} className={`aspect-square object-cover ${className ?? ''}`} />;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <rect width="200" height="200" fill={size === 'bg' ? song.art.stage : song.art.sky} />
      <circle cx="100" cy="100" r="58" fill={song.art.main} opacity={size === 'bg' ? 0.25 : 1} />
      <circle cx="100" cy="100" r="14" fill={song.art.ink} />
    </svg>
  );
}

/** 곡을 보내 주신 분: 자켓 왼쪽 아래, 자켓에 인쇄된 이름 줄 위에 얹어요. 부모가 relative 여야 해요. */
export function StageBy({ song, small = false }: { song: Song; small?: boolean }) {
  return song.by ? <span className={`absolute truncate rounded-full bg-black/65 font-black text-white backdrop-blur-sm ${small ? 'bottom-1 left-1 max-w-[calc(100%-8px)] px-1.5 py-0.5 text-[10px]' : 'bottom-7 left-3 max-w-[calc(100%-84px)] px-2.5 py-1 text-xs'}`}>{song.by}</span> : null;
}
