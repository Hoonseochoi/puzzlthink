import { useId } from 'react';
import { RATING_MAX } from '@/lib/stage/level';

/** 난이도: 퍼즐띵 빨간 돌 다섯 개 가운데 몇 개. 숫자는 level.ts 가 채보에서 계산해요. */
export default function StageRating({ value, label, size = 18 }: { value: number; label: string; size?: number }) {
  const id = useId();
  return (
    <span role="img" aria-label={label} className="inline-flex gap-[3px]">
      {Array.from({ length: RATING_MAX }, (_, i) => (
        <svg key={i} viewBox="0 0 32 32" width={size} height={size} aria-hidden>
          <defs><linearGradient id={`${id}${i}`} x1="0" y1="0" x2=".4" y2="1"><stop stopColor="#ff3b4c" /><stop offset="1" stopColor="#c91a2b" /></linearGradient></defs>
          <circle cx="16" cy="16" r="15" fill={i < value ? `url(#${id}${i})` : 'rgba(60,40,30,.13)'} />
          {i < value && <g stroke="#fff" strokeWidth="4" strokeLinecap="round"><path d="M15.3 11.8l1.3 3.5M23.5 10.5l1.2 3.1" /></g>}
        </svg>
      ))}
    </span>
  );
}
