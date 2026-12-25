import { getSupabase } from './supabase';
import type { GameId } from './stats';

const asked = new Map<string, Promise<boolean>>();

/**
 * Whether a clear took longer than the average clear of the same game and level (slower_than_average,
 * supabase/migrations/20280101002400_slower_than_average.sql, which lists the levels it knows). The averages stay on the
 * server. Anything unknown (offline, an error, too few clears) is false. A clear is asked about once per page.
 */
export function slowerThanAverage(game: GameId, level: string, ms: number): Promise<boolean> {
  const key = `${game}:${level}:${ms}`;
  let answer = asked.get(key);
  if (!answer) {
    answer = (async () => {
      const supabase = getSupabase();
      if (!supabase || !(ms > 0)) return false;
      try {
        const { data, error } = await supabase.rpc('slower_than_average', { p_game: game, p_level: level, p_ms: Math.round(ms) });
        return !error && data === true;
      } catch { return false; }
    })();
    asked.set(key, answer);
  }
  return answer;
}
