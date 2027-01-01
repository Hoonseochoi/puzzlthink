import { countJobLogin, type JobLoginSource } from './jobLogin';

// Which sign-in button brought a new member (header, result screen, open room, …), kept for the first sign-in only.
const KEY = 'puzzlthink_signup_source';
const FRESH_MS = 30 * 60 * 1000;
const JOB = /^\/job(\/|$)/;

export type SignupSource = 'recap' | 'ox_quiz' | 'puzzle_stage' | 'puzzle_half' | 'paint_it' | 'ice_delivery' | 'puzzle_cube' | 'hidden_word_liar' | 'hidden_word_plus' | 'header' | 'header_menu' | 'result' | 'guest_piece' | 'guest_piece_map' | 'open_room' | 'game_open' | 'home_open' | 'hard_clear' | 'hell' | 'hell_clear' | 'records' | 'slitherlink' | 'masyu_challenge' | 'masyu_beat' | 'nonogram_challenge' | 'nonogram_beat' | 'starbattle_challenge' | 'starbattle_beat' | 'nurikabe_challenge' | 'nurikabe_beat' | 'hitori_challenge' | 'hitori_beat' | 'kenken_challenge' | 'kenken_beat' | 'hexslither_challenge' | 'hexslither_beat' | 'lightup_challenge' | 'lightup_beat' | 'kakuro_challenge' | 'kakuro_beat' | 'binairo_challenge' | 'binairo_beat' | 'onestroke_challenge' | 'onestroke_beat' | 'colorlink_challenge' | 'colorlink_beat' | 'magicswap_challenge' | 'magicswap_beat' | 'blockstack_challenge' | 'blockstack_beat' | 'blockglass_challenge' | 'blockglass_beat' | 'mine_oblivion' | 'gold_silver_bronze' | 'fog_slither' | 'parking' | 'puzzle_snug' | JobLoginSource | 'other';

const pathHere = () => window.location.pathname.replace(/^\/(ko|en)(?=\/|$)/, '') || '/';
const isJob = (s: string): s is JobLoginSource => s.startsWith('job_');

/**
 * Remembers the button the player is about to sign in with (survives the Google redirect). On a 취업띵크 page a button
 * that is not the section's own (header, menu, comments) is job_other, and the tap is counted. `tapped: false`: the
 * button is only on the screen (Google's own button does not always tell us about the tap).
 */
export function markSignupSource(source: SignupSource, tapped = true) {
  try {
    const path = pathHere(), s = JOB.test(path) && !isJob(source) ? 'job_other' : source;
    sessionStorage.setItem(KEY, JSON.stringify({ source: s, path, at: Date.now() }));
    if (tapped && isJob(s)) countJobLogin('tapped', s);
  } catch { /* storage optional */ }
}
/** For sign-in buttons that do not say which one they are: on a 취업띵크 page they count as job_other. */
export function markUnnamedSignup() {
  try {
    if (!JOB.test(pathHere())) return;
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (!v || Date.now() - v.at > 3000) markSignupSource('other');
  } catch { /* storage optional */ }
}
/** Signed in through a 취업띵크 button: the funnel's third step. A sign-in always had a tap, seen or not. */
export function countJobSignIn(source: string | undefined) {
  if (!source || !isJob(source)) return;
  countJobLogin('tapped', source);
  countJobLogin('signed_in', source);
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
