// 슬리더링크 challenge clear check. The browser sends every move it made; this function rebuilds the board from
// the run's seed, replays the moves (replay.ts) and only then records the clear through slither_finish_checked (service role only).
// A replay that does not end on the answer is not a clear. Leaving a 새로운 맵 / 맵 뺏기 board pauses the run
// (slither_pause), so it voids nothing. A clear faster than any person (flag 'fast') or whose moves were not played out
// over the run the way a person plays (flag 'pace': challenge run validation, see replay.ts), and a 대항전 clear whose
// answer was drawn out rather than worked out (flag 'trace', replay.ts) or that left the board for 5 s or more
// (flag 'left_board'), are not counted. Suspicions (10 or fewer erases, no ✕, under 2 minutes, ✕ bursts, clean streaks)
// only go into the run's signals for review: the clear counts.
// Deployed with verify_jwt = false: the gateway check only knows the legacy keys, so the user is checked here (auth.getUser).
//
// `{ run, board: true }` (12/02): the board of my unfinished run, as numbers only (`dots`, `clues`). 대항전 runs get no seed
// (rw_start, slither_run_state), so the answer never reaches the browser: it builds its board from this.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { checkRun } from './replay.ts';
import { generatePuzzle } from './slitherlink.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
/** The new secret key (SUPABASE_SECRET_KEYS), or the legacy service_role key while it still works. */
const secretKey = () => {
  try { const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); if (keys.default) return keys.default as string; } catch { /* fall back */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
};
/** 대항전: a leave this long voids the run (as rw_away). */
const AWAY_LIMIT_MS = 5000;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), { auth: { persistSession: false } });
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (!user) return json({ error: 'sign_in' }, 401);

  let body: { run?: unknown; steps?: unknown; board?: unknown; clock?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'bad_body' }, 400); }
  const runId = typeof body.run === 'string' ? body.run : '';
  const wantsBoard = body.board === true;
  if (!runId || (!wantsBoard && !Array.isArray(body.steps))) return json({ error: 'bad_body' }, 400);

  const { data: run } = await admin.from('slither_runs').select('user_id, finished_at, started_at, challenge_id, paused_at, paused_ms, kind, away_at, away_n, away_max_ms').eq('id', runId).maybeSingle();
  let pauses: unknown = null;
  if (!run || run.user_id !== user.id || run.finished_at) return json({ error: 'not_found' }, 404);
  const { data: board } = await admin.from('slither_challenges').select('seed, dots').eq('id', run.challenge_id).single();
  if (!board) return json({ error: 'not_found' }, 404);
  if (wantsBoard) {
    const puzzle = generatePuzzle(board.dots, Number(board.seed));
    return json({ dots: puzzle.dots, clues: puzzle.clues });
  }
  if (!Array.isArray(body.steps)) return json({ error: 'bad_body' }, 400);

  // Settle the time with the page's board clock first (slither_contact, 20271219810000): a clear that reached us late
  // (the phone slept right after the last line) or a pause that never arrived does not count time away from the board.
  // The page's clock is never earlier than its own last move. Older pages send no clock: settled the old way.
  let clock: number | null = null;
  if (typeof body.clock === 'number' && Number.isFinite(body.clock) && run.kind !== 'region') {
    const lastT = body.steps.reduce((m: number, st) => { const t = (st as { t?: unknown })?.t; return typeof t === 'number' && Number.isFinite(t) ? Math.max(m, t) : m; }, 0);
    clock = Math.min(2_000_000_000, Math.max(Math.round(body.clock), Math.round(lastT)));
    const { data: settled, error: settleErr } = await admin.rpc('slither_contact_as', { p_run: runId, p_user: user.id, p_clock: clock });
    // Never in the way of a clear: without it (an older database) the time is the old one.
    if (!settleErr && settled) {
      Object.assign(run, { started_at: settled.started_at, paused_at: settled.paused_at, paused_ms: settled.paused_ms });
      pauses = settled.pauses ?? null;
    }
  }

  // The time the board was open (as slither_active_ms): pauses are left out, like the moves' `t`.
  const now = Date.now();
  const tookMs = (run.paused_at ? new Date(run.paused_at).getTime() : now) - new Date(run.started_at).getTime() - (run.paused_ms ?? 0);
  // Real time since the start, pauses included: no honest move can be stamped later than this.
  const wallMs = (run.paused_at ? new Date(run.paused_at).getTime() : now) - new Date(run.started_at).getTime();
  const check = checkRun(board.dots, Number(board.seed), body.steps, Math.max(0, tookMs), Math.max(0, wallMs), { trace: run.kind === 'region' });
  // 대항전: a leave of 5 s or more, or one whose return was never reported, voids the run (20271219300000; rw_away).
  const left = run.kind === 'region' && (run.away_at !== null || (run.away_max_ms ?? 0) >= AWAY_LIMIT_MS);
  const flag = left ? 'left_board' : check.flag;
  const signals = { ...check.signals, away: { n: run.away_n ?? 0, maxMs: run.away_max_ms ?? 0, open: run.away_at !== null }, pausedMs: run.paused_ms ?? 0, pauses, clock: typeof body.clock === 'number' ? body.clock : null };
  // `p_clock` (20271219900000): the run's time is the page's board clock when it is just below the server's measure (the
  // clear's trip here), as in logic_finish. A database without it yet: sent again without the clock.
  const args = { p_run: runId, p_user: user.id, p_cleared: check.cleared, p_hints: check.hints, p_flag: flag, p_marks: check.markMoves, p_erases: check.eraseMoves };
  let { data, error } = await admin.rpc('slither_finish_checked', clock === null ? args : { ...args, p_clock: clock });
  if (error && clock !== null && /p_clock|function|schema cache/i.test(error.message)) ({ data, error } = await admin.rpc('slither_finish_checked', args));
  if (error) return json({ error: error.message }, 400);
  // Keep the moves and the suspicion signals with the run, for review (never fails the request).
  await admin.from('slither_runs').update({ signals, steps: body.steps }).eq('id', runId).then(() => {}, () => {});
  return json(data);
});
