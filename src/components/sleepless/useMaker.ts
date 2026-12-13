"use client";

// Is the signed-in member the maker, and is this episode still a draft? null while asking. A draft shows nothing to
// anyone else: no card, no title, no cover (owner 12/13).
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { episodeMaker } from '@/lib/missingStudy/client';

export function useMaker(episode: string): boolean | null {
  const { user, ready } = useAuth();
  const [maker, setMaker] = useState<{ key: string; yes: boolean } | null>(null);
  const key = `${episode}:${user?.id ?? ''}`;
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    if (!user) { queueMicrotask(() => { if (alive) setMaker({ key, yes: false }); }); return () => { alive = false; }; }
    episodeMaker(episode).then((yes) => { if (alive) setMaker({ key, yes }); });
    return () => { alive = false; };
  }, [ready, user, episode, key]);
  return maker && maker.key === key ? maker.yes : null;
}
