"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { getSupabase } from '@/lib/supabase';
import { type TeamId, teamName, teamOf, teamShort } from '@/lib/regionWar';

// 슬리더링크 대항전: the region a member picked, shown as a small tag by their nickname (lounge, rankings, the war's own
// screens). Everyone's tag by nickname, fetched once per page load and shared by every tag (region_tags_public: only
// members who picked a region and show in the hall).
let tagsPromise: Promise<Map<string, TeamId>> | null = null;
const listeners = new Set<() => void>();
function loadTags() {
  tagsPromise ??= (async () => {
    const map = new Map<string, TeamId>();
    const supabase = getSupabase();
    if (!supabase) return map;
    const PAGE = 1000; // the API's row cap per request
    for (let from = 0; from < 20 * PAGE; from += PAGE) {
      const { data } = await supabase.rpc('region_tags_public').order('nickname').range(from, from + PAGE - 1);
      if (!Array.isArray(data)) break;
      for (const r of data as { nickname: string; region: TeamId }[]) map.set(r.nickname, r.region);
      if (data.length < PAGE) break;
    }
    return map;
  })();
  return tagsPromise;
}
/** Call after a member picks a region: every tag on the page looks again. */
export function refreshRegionTags() {
  tagsPromise = null;
  listeners.forEach((fn) => fn());
}

/** This nickname's region, or null. Pass `known` to skip the lookup. */
export function useRegionTag(name: string, known?: TeamId | null) {
  const [team, setTeam] = useState<TeamId | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    return () => { listeners.delete(bump); };
  }, []);
  useEffect(() => {
    if (known !== undefined || !name) return;
    let alive = true;
    loadTags().then((m) => { if (alive) setTeam(m.get(name) ?? null); });
    return () => { alive = false; };
  }, [name, known, version]);
  return known !== undefined ? known : team;
}

/** The tag itself: the region's colour and its short name (full name on hover). Nothing when the member has none. `light`: on a light card. */
export default function RegionTag({ name, team: known, light = false, className = '' }: { name: string; team?: TeamId | null; light?: boolean; className?: string }) {
  const locale = useLocale();
  const team = teamOf(useRegionTag(name, known));
  if (!team) return null;
  return (
    <span title={teamName(team.id, locale)} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-px align-middle text-[9.5px] font-black leading-[14px] ${className}`}
      style={light ? { background: `${team.color}33`, color: '#1d1b24', boxShadow: `inset 0 0 0 1px ${team.color}` } : { background: `${team.color}26`, color: team.color, boxShadow: `inset 0 0 0 1px ${team.color}55` }}>
      <i className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: team.color, boxShadow: light ? 'inset 0 0 0 .5px rgba(0,0,0,.35)' : undefined }} />{teamShort(team.id, locale)}
    </span>
  );
}
