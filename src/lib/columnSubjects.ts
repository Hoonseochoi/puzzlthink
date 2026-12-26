"use client";

// 고수 칼럼's players (supabase/migrations/20271231100000_column_subjects.sql). Which member a column is about stays in
// the database: the browser only gets nicknames and stones (column_subjects_public) and, for a signed-in subject, their
// own unseen columns (my_column_popups → mark_column_popup_seen), and each column's icon collection (column_subject_icons).
import { getSupabase } from '@/lib/supabase';

export type ColumnSubject = { slug: string; nickname: string; stone: string | null };

// Fetched once per page load and shared (the home banner).
let subjectsPromise: Promise<Map<string, ColumnSubject>> | null = null;
export function loadColumnSubjects(): Promise<Map<string, ColumnSubject>> {
  subjectsPromise ??= (async () => {
    const map = new Map<string, ColumnSubject>();
    const supabase = getSupabase();
    if (!supabase) return map;
    try {
      const { data } = await supabase.rpc('column_subjects_public');
      if (Array.isArray(data)) {
        for (const r of data as ColumnSubject[]) if (r && typeof r.slug === 'string' && typeof r.nickname === 'string') map.set(r.slug, { slug: r.slug, nickname: r.nickname, stone: r.stone ?? null });
      }
    } catch { /* the banner keeps its static list */ }
    return map;
  })();
  return subjectsPromise;
}

export type ColumnPopup = { slug: string; nickname: string | null };

/** My columns whose popup I have not seen yet (empty when signed out, not a subject, or offline). */
export async function myColumnPopups(): Promise<ColumnPopup[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.rpc('my_column_popups');
    if (error || !Array.isArray(data)) return [];
    return (data as ColumnPopup[]).filter((r) => r && typeof r.slug === 'string');
  } catch { return []; }
}

/** Records that I saw a column's popup (the server checks I am its subject). */
export async function markColumnPopupSeen(slug: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try { await supabase.rpc('mark_column_popup_seen', { p_slug: slug }); } catch { /* shown again next visit */ }
}

/** Whether this article ('<section>/<slug>') is about me (20280101003500_column_feats.sql). null: could not ask (try again on another page). */
export async function amColumnSubject(article: string): Promise<boolean | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('am_column_subject', { p_article: article });
    if (error) return error.code === 'PGRST202' ? false : null; // PGRST202: the migration is not applied yet
    return data === true;
  } catch { return null; }
}

export type ColumnIcon = { icon: string; equipped: boolean };

/** Every profile icon a column's player owns now, and which one they have on (column_subject_icons). null when offline. */
export async function loadColumnSubjectIcons(slug: string): Promise<ColumnIcon[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('column_subject_icons', { p_slug: slug });
    if (error || !Array.isArray(data)) return null;
    return (data as ColumnIcon[]).filter((r) => r && typeof r.icon === 'string').map((r) => ({ icon: r.icon, equipped: r.equipped === true }));
  } catch { return null; }
}
