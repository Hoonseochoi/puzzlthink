// 취업띵크: counts how many people sign in because of the section, by button and step (job_login_count in
// supabase/migrations/20280101002900_job_login_funnel.sql). Counts only, once per browser tab for each step of a button;
// never blocks anything and fails quietly.
import { getSupabase } from './supabase';

/** The section's sign-in buttons, also kept as profiles.signup_source. */
export type JobLoginSource = 'job_print' | 'job_pdf' | 'job_mock_start' | 'job_mock_result' | 'job_records' | 'job_other';
/** signed_in: the server tells a new member from a returning one. job_member: signed in already, no button used. */
export type JobLoginStep = 'shown' | 'tapped' | 'signed_in' | 'printed' | 'downloaded';

const KEY = 'puzzlthink_job_login';
const here = new Set<string>();
/** `what`: the mock printed or downloaded, so that two mocks count as two. */
export function countJobLogin(step: JobLoginStep, source: JobLoginSource | 'job_member', what = '') {
  const id = `${step}:${source}:${what}`;
  if (here.has(id)) return;
  here.add(id);
  try {
    const done: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    if (done.includes(id)) return;
    sessionStorage.setItem(KEY, JSON.stringify([...done, id]));
  } catch { /* storage optional: counted once per page load */ }
  try { getSupabase()?.rpc('job_login_count', { p_event: step, p_source: source }).then(() => {}, () => {}); } catch { /* optional */ }
}

// What a guest asked for when the sign-in sheet opened, so that it goes on after signing in. Google may answer in a
// pop-up (the page is still there) or by leaving the page and coming back to it.
export type PaperAct = 'print' | 'pdf';
const WANT = 'puzzlthink_job_want', VIA = 'puzzlthink_job_via';
const FRESH = 30 * 60 * 1000;
const put = (key: string, v: object) => { try { sessionStorage.setItem(key, JSON.stringify({ ...v, at: Date.now() })); } catch { /* optional */ } };
const get = (key: string) => { try { const v = JSON.parse(sessionStorage.getItem(key) ?? 'null'); return v && Date.now() - v.at < FRESH ? v : null; } catch { return null; } };
const drop = (key: string) => { try { sessionStorage.removeItem(key); } catch { /* optional */ } };

export const wantPaper = (act: PaperAct, mock: string) => put(WANT, { act, mock });
export const forgetPaper = () => drop(WANT);
/** The mock whose paper was asked for, without taking it. */
export const wantedMock = (): string | null => get(WANT)?.mock ?? null;
/** The paper of this mock that was asked for before signing in, once. */
export function takeWantedPaper(mock: string): PaperAct | null {
  const v = get(WANT);
  if (v?.mock !== mock) return null;
  drop(WANT);
  return v.act;
}
/** The print page was reached through the sign-in sheet: read there, once. */
export const markPrintVia = () => put(VIA, {});
export function takePrintVia(): boolean { const v = get(VIA); drop(VIA); return !!v; }
