// Which sign-in button brought a new member (header, result screen, open room, …), kept for the first sign-in only.
const KEY = 'puzzlthink_signup_source';
const FRESH_MS = 30 * 60 * 1000;

export type SignupSource = 'ice_delivery' | 'puzzle_cube' | 'hidden_word_liar' | 'hidden_word_plus' | 'header' | 'header_menu' | 'result' | 'open_room' | 'game_open' | 'home_open' | 'hard_clear' | 'hell' | 'hell_clear' | 'records' | 'slitherlink' | 'masyu_challenge' | 'masyu_beat' | 'nonogram_challenge' | 'nonogram_beat' | 'starbattle_challenge' | 'starbattle_beat' | 'nurikabe_challenge' | 'nurikabe_beat' | 'hitori_challenge' | 'hitori_beat' | 'kenken_challenge' | 'kenken_beat' | 'hexslither_challenge' | 'hexslither_beat' | 'lightup_challenge' | 'lightup_beat' | 'kakuro_challenge' | 'kakuro_beat' | 'binairo_challenge' | 'binairo_beat' | 'onestroke_challenge' | 'onestroke_beat' | 'colorlink_challenge' | 'colorlink_beat' | 'magicswap_challenge' | 'magicswap_beat' | 'blockstack_challenge' | 'blockstack_beat' | 'blockglass_challenge' | 'blockglass_beat' | 'lounge' | 'mine_oblivion' | 'gold_silver_bronze' | 'fog_slither' | 'parking' | 'puzzle_snug' | 'other';

/** Remembers the button the player is about to sign in with (survives the Google redirect). */
export function markSignupSource(source: SignupSource) {
  try {
    const path = window.location.pathname.replace(/^\/(ko|en)(?=\/|$)/, '') || '/';
    sessionStorage.setItem(KEY, JSON.stringify({ source, path, at: Date.now() }));
  } catch { /* storage optional */ }
}

/** The remembered button, once (null if none or stale). */
export function takeSignupSource(): { source: string; path: string } | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && Date.now() - v.at < FRESH_MS ? { source: String(v.source), path: String(v.path) } : null;
  } catch { return null; }
}
