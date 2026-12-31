// 흑과 백 AI match at 어려움: plays the mix worked out in advance (src/lib/blackWhitePlan.ts), leaned a little by the
// match's persona. It is given the rounds, but reads only its own tiles, the other side's colours and the results.
// Until the table has loaded (or if it cannot be), and in spots too rare to be in it, chooseAiTile answers.
import { type PersonaId, type PersonaMatch } from './aiPersona';
import { type BWColor, type BWRound, type Side, chooseAiTile, handOf, other, scoresOf } from './blackWhite';
import { type BwPlan, decodeBwPlan, planWeights, spotOf } from './blackWhitePlan';

export const BW_PLAN_URL = '/ai/black-white-v1.bin';
/** How far a persona leans the mix (exported for the arena). */
export const BW_HARD = { lean: 0.45 };

let plan: BwPlan | null = null;
let loading: Promise<void> | null = null;
/** Fetches the table once, ahead of the first 어려움 move. Never throws; a failed load is tried again next time. */
export function loadBwPlan(): Promise<void> {
  if (plan) return Promise.resolve();
  loading ??= fetch(BW_PLAN_URL)
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
    .then((b) => { plan = decodeBwPlan(new Uint8Array(b)); })
    .catch(() => { loading = null; });
  return loading;
}
/** For scripts: puts a table in without fetching. */
export const setBwPlan = (p: BwPlan | null) => { plan = p; };

/** Which tiles a persona leans to, −1..1: x = the tile's rank in the hand (0 lowest, 1 highest). */
function lean(id: PersonaId, x: number, leading: boolean, round: number, diff: number, noise: number): number {
  switch (id) {
    case 'aggro': return leading ? 0.9 * x : 0.6 * x;
    case 'careful': return -x;
    case 'bluffer': return leading ? Math.abs(2 * x - 1) : 0;
    case 'trap': return leading ? 1 - x : 0;
    case 'chaser': return diff > 0 ? -x : diff < 0 ? 0.6 * noise : -0.2 * x;
    case 'whim': return noise;
    case 'grinder': return 1 - Math.abs(2 * x - 1);
    case 'opener': return round < 4 ? x : -0.6 * x;
    case 'closer': return round < 5 ? -x : x;
    default: return 0;
  }
}

/** The 어려움 AI's tile. `leadColor`: the colour the other side just laid when they lead, null when the AI leads. */
export function chooseHardTile(rounds: BWRound[], me: Side, first: Side, leadColor: BWColor | null, persona: PersonaMatch, rand: () => number = Math.random): number {
  const hand = handOf(rounds, me);
  if (hand.length === 1) return hand[0];
  const mix = plan && planWeights(plan, spotOf(rounds, me, leadColor));
  if (!mix) return chooseAiTile(rounds, me, first, leadColor, 'hard', rand, persona);
  const s = scoresOf(rounds);
  const strength = BW_HARD.lean * persona.vary('bwLean', 0.3);
  // Only tiles the plan mixes in are leaned: a persona changes how often, never plays a tile the plan rules out.
  const weights = mix.map(({ weight }, i) => weight * Math.exp(strength * lean(persona.id, i / (mix.length - 1), leadColor === null, rounds.length, s[me] - s[other(me)], rand() * 2 - 1)));
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < mix.length; i += 1) { r -= weights[i]; if (r <= 0 && weights[i] > 0) return mix[i].tile; }
  return mix.reduce((a, b) => (b.weight > a.weight ? b : a)).tile;
}
