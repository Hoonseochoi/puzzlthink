// 기록 미인정 이의 (docs/flag-appeal.md): replays one 슬리더링크 challenge run from the live DB the way the
// slither-finish edge function did, and prints what it finds. Read-only: it changes nothing.
//
//   npx tsx scripts/flag-appeal/slither-replay.ts <run id>
//
// `cleared` false = the moves kept with the run do not solve the board (the edge function's verdict). `flag` = 'fast' or
// 'pace' (the away rule, 'left_board', was dropped on 11/29: older runs with it are restored on review). `suspects` are review signals only; they never block a record.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const run = process.argv[2] ?? '';
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(run)) {
  console.error('usage: npx tsx scripts/flag-appeal/slither-replay.ts <run id (uuid)>');
  process.exit(1);
}
const db = process.env.DB_CONTAINER || 'supabase-db';
const sql = `select json_build_object('dots', c.dots, 'seed', c.seed, 'ms', r.ms, 'kind', r.kind, 'result', r.result, 'flag', r.flag,
  'limit_ms', r.limit_ms, 'holder_ms', c.holder_ms, 'exits', coalesce((r.signals -> 'away' ->> 'n')::int, 0), 'steps', r.steps)
  from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id where r.id = :'run'`;
const out = execFileSync('docker', ['exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', db,
  'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-v', `run=${run}`], { input: sql, maxBuffer: 64 << 20 }).toString().trim();
if (!out) { console.error('no such run'); process.exit(1); }
const row = JSON.parse(out) as { dots: number; seed: number; ms: number | null; kind: string; result: string | null; flag: string | null; limit_ms: number | null; holder_ms: number | null; exits: number; steps: unknown };

// The edge function's own code (Deno-style .ts imports), loaded at run time so the type check of scripts/ skips it.
const replay = pathToFileURL(path.resolve('supabase/functions/slither-finish/replay.ts')).href;
const { checkRun } = (await import(replay)) as { checkRun: (dots: number, seed: number, steps: unknown, tookMs: number) => Record<string, unknown> };

const { steps: _steps, ...stored } = row;
void _steps;
console.log('stored :', JSON.stringify(stored));
if (!Array.isArray(row.steps)) { console.log('replay : no move log kept with this run (older run or the edge function failed before saving it)'); process.exit(0); }
const check = checkRun(row.dots, Number(row.seed), row.steps, row.ms ?? 0);
console.log('replay :', JSON.stringify(check, null, 1));
