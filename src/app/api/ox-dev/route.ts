// STAGE 1 ONLY: a stand-in for the database functions of OX:실력과운, so the prototype already plays against a server that
// owns the clock and the answers. Runs in `next dev` and nowhere else, reads its questions from a private file outside the
// repository (OX_SAMPLE) and forgets everything on restart. Removed in stage 2.
// The other players are made up here; the page says so (`sample`).
import { readFile } from 'node:fs/promises';
import { ANSWER_MS, AWAY_GRACE_MS, HERE, LEAD_MS, TOTAL, awayMs, comeBack, goAway, picksOf, stageOf, type Away, type Beat, type Pick } from '@/lib/ox/rules';

type Row = { topic: { ko: string; en: string }; text: { ko: string; en: string }; choices?: { ko: string; en: string }[]; answer: Pick; note: { ko: string; en: string }; counts: number[] };
type Mark = { idx: number; pick: Pick | null; ok: boolean; ms: number };
type Run = { id: string; void: boolean; marks: Mark[]; idx: number; opened: number; pick: Pick | null; away: Away; answers: Record<number, unknown> };
/** A late answer is taken for this long: the way over the network. */
const NETWORK_MS = 1500;
const store = globalThis as unknown as { oxDev?: { runs: Map<string, Run>; last: string | null } };
const db = (store.oxDev ??= { runs: new Map(), last: null });

const sample = async (): Promise<Row[]> => JSON.parse(await readFile(process.env.OX_SAMPLE ?? '', 'utf8'));
/** Made-up others: how many each got right before going out, and the time at every question; the same every time. */
const others = (() => {
  const chance = [0.95, 0.87, 0.78, 0.68, 0.6];
  return Array.from({ length: Number(process.env.OX_OTHERS ?? 214) }, (_, p) => {
    let x = (p * 7919 + 13) % 233280, right = 0, ms = 0; const at = [0], rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 5; i++) rnd();
    for (let i = 1; i <= TOTAL; i++) { ms += 2200 + rnd() * 6200; at[i] = ms; if (rnd() > chance[stageOf(i) - 1] - (i === TOTAL ? 0.3 : 0) + ((p % 10) - 5) * 0.012) break; right = i; }
    return { right, at };
  });
})();
const beatOf = (marks: Mark[]): Beat => {
  const right = marks.filter((m) => m.ok).length, out = right < marks.length, ms = marks.reduce((a, m) => a + m.ms, 0);
  // a run that is out is timed to its last question, the one it fell at; one still going to the question it has just passed
  return { beaten: others.filter((p) => p.right < right || (out ? p.right === right && p.at[right + 1] > ms : p.at[right] > ms)).length, players: others.length, past: others.filter((p) => p.right >= marks.length).length };
};
const no = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production') return no('not_found', 404);
  const { name, args } = JSON.parse(await req.text()) as { name: string; args: Record<string, never> }, now = Date.now();
  const rows = await sample(), ended = (r: Run) => r.marks.length === TOTAL || r.marks.some((m) => !m.ok);
  const view = (r: Run, idx: number) => { const q = rows[idx - 1]; return { idx, stage: stageOf(idx), topic: q.topic, text: q.text, choices: q.choices ?? null, deadline: r.opened + LEAD_MS + ANSWER_MS, now: Date.now(), pick: r.pick, shares: r.pick === null ? null : { counts: q.counts } }; };
  const lock = (r: Run, given: Pick | null | undefined) => {
    const idx = r.idx, q = rows[idx - 1], elapsed = now - r.opened - LEAD_MS, late = elapsed > ANSWER_MS + NETWORK_MS;
    const pick = late || given === undefined || given === null ? r.pick : given; // past the allowance only what was chosen in time counts
    const ms = pick === null ? ANSWER_MS : Math.max(0, Math.min(ANSWER_MS, elapsed)), mark = { idx, pick, ok: pick === q.answer, ms };
    r.marks.push(mark); r.idx = 0; r.pick = null; r.away = HERE;
    const beat = beatOf(r.marks), score = r.marks.filter((m) => m.ok).length, time = r.marks.reduce((a, m) => a + m.ms, 0);
    const counts = [...q.counts], at = picksOf(idx).indexOf(pick as Pick); if (at >= 0) counts[at]++;
    const a = { ...mark, answer: q.answer, note: q.note, shares: { counts }, score, time, beat, outcome: ended(r) ? { rank: beat.players - beat.beaten + 1, players: beat.players + 1 } : null };
    r.answers[idx] = a; return a;
  };

  if (name === 'ox_start') {
    let r = args.fresh ? undefined : db.runs.get(db.last ?? '');
    if (!r) { r = { id: crypto.randomUUID(), void: false, marks: [], idx: 0, opened: 0, pick: null, away: HERE, answers: {} }; db.runs.set(r.id, r); db.last = r.id;
      for (let i = 1; i < Number(args.at ?? 1); i++) r.marks.push({ idx: i, pick: rows[i - 1].answer, ok: true, ms: 4000 + i * 37 }); }
    if (r.idx && !r.void) { // a question was running when the page went
      if (now > r.opened + LEAD_MS + ANSWER_MS + NETWORK_MS) lock(r, undefined);
    }
    const over = ended(r), beat = r.marks.length ? beatOf(r.marks) : null;
    return Response.json({ id: r.id, day: '2026-12-28', over, void: r.void, marks: r.marks, beat, open: r.idx && !r.void ? view(r, r.idx) : null, outcome: over && beat ? { rank: beat.players - beat.beaten + 1, players: beat.players + 1 } : null, sample: true });
  }
  const r = db.runs.get(String(args.run)), idx = Number(args.idx);
  if (!r) return no('not_found', 404);
  if (name === 'ox_report') return Response.json({ ok: true });
  if (name === 'ox_lock' && r.answers[idx]) return Response.json(r.answers[idx]); // the same answer sent twice
  if (r.void) return no('void');
  if (name === 'ox_void') { r.void = true; return Response.json({ ok: true }); }
  if (name === 'ox_open') {
    if (r.idx === idx) return Response.json(view(r, idx)); // the same clock goes on
    if (ended(r)) return no('closed'); // out is out
    if (r.idx || idx !== r.marks.length + 1) return no('order');
    r.idx = idx; r.opened = now; r.pick = null; r.away = HERE;
    return Response.json(view(r, idx));
  }
  if (r.idx !== idx) return no('order');
  if (name === 'ox_away') {
    r.away = args.away ? goAway(r.away, now) : comeBack(r.away, now);
    if (awayMs(r.away, now) > AWAY_GRACE_MS + NETWORK_MS) r.void = true;
    return Response.json({ ok: true });
  }
  if (name === 'ox_pick') {
    if (now > r.opened + LEAD_MS + ANSWER_MS + NETWORK_MS || !picksOf(idx).includes(args.pick)) return no('closed');
    r.pick = args.pick; return Response.json({ shares: { counts: rows[idx - 1].counts } });
  }
  if (name === 'ox_lock') { if (args.pick !== null && !picksOf(idx).includes(args.pick)) return no('closed'); return Response.json(lock(r, args.pick)); }
  return no('not_found', 404);
}
