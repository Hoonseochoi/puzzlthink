// What this browser remembers about the ask cards (rules: askRules.ts). Without storage nothing is ever asked.
import { type AskState, NEVER_ASKED } from './askRules';

const STATE_KEY = 'puzzlthink:push-ask';
const VISIT_KEY = 'puzzlthink:push-visit'; // one card a visit

export function readAsk(): AskState {
  try { return { ...NEVER_ASKED, ...(JSON.parse(localStorage.getItem(STATE_KEY) ?? '{}') as Partial<AskState>) }; } catch { return { ...NEVER_ASKED, off: true }; }
}
export function writeAsk(s: AskState) { try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch { /* read as off */ } }
export const askedThisVisit = () => { try { return !!sessionStorage.getItem(VISIT_KEY); } catch { return true; } };
export function markVisit() { try { sessionStorage.setItem(VISIT_KEY, '1'); } catch { /* read as asked */ } }
