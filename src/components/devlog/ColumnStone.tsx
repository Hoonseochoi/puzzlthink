"use client";

// The 고수 칼럼 player's stone beside the title (「[icon] ○○님의 … 공략법」): their current stone from
// column_subjects_public, or the nickname's default stone until it answers. Fixed size, so the title never moves.
import { useEffect, useState } from 'react';
import { loadColumnSubjects } from '@/lib/columnSubjects';
import { Stone } from '@/components/StoneAvatar';

export default function ColumnStone({ slug, nickname, size = 52 }: { slug: string; nickname: string; size?: number }) {
  const [stone, setStone] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadColumnSubjects().then((m) => { if (alive) setStone(m.get(slug)?.stone ?? null); });
    return () => { alive = false; };
  }, [slug]);
  return (
    <span className="inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden>
      <Stone name={nickname} size={size} stone={stone ?? null} icon={stone ?? undefined} cover={false} border={0} />
    </span>
  );
}
