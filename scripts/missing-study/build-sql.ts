// Writes an episode's server part (its private episode<N>.secret.ts + the lock list of its public episode file) as
// seed SQL into the private folder (see ./secret.ts): <private>/<episode>-seed.sql. Never into supabase/migrations:
// the repo is public and the seed holds every answer, reveal and ending. It is applied to the live DB by hand.
//   node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/build-sql.ts              (EP.1)
//   MS_EPISODE=ep2 node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/build-sql.ts
//   MS_EPISODE=ep3 … (EP.3's draft)
//   MS_SEED_OUT=/some/file.sql writes there instead (to compare a rebuild without touching the seed).
import fs from 'node:fs';
import path from 'node:path';
import type { LockSpec } from '../../src/lib/missingStudy/types';
import { episodeId, loadEpisode, loadSecret, sealedCombos } from './secret';

const EP = episodeId();
const EPISODE = await loadEpisode(EP);
const { SECRET, dir } = await loadSecret(EP);
if (SECRET.id !== EPISODE.id) { console.error(`secret id ${SECRET.id} is not episode id ${EPISODE.id}`); process.exit(2); }
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const j = (v: unknown) => `$ms$${JSON.stringify(v)}$ms$::jsonb`;
const arr = (a: string[]) => `array[${a.map(q).join(', ')}]::text[]`;
// ms_locks.kind picks the server's normaliser (ms_norm): a filled 비나이로 board is digits (1/2 per cell) and a
// 스타배틀 board is a 0/1 string like the phone's slither loop. EP.2: a 3×3 pattern is digits (the dots in order), the
// phone box's owners and the 시간 보정 slider are words, and a place to look is 'look' (no code). The browser's kind only
// picks the UI.
// 1막's logic boards send their filled board as 0/1 (like 스타배틀), the knife block its slots as words.
// EP.3: the 시간선 보드, a matching sheet, a pick, a question sheet and a slid row all send one word (its pattern, digits).
// EP.3 v8: 켄켄 sends its filled board as digits; 라이트업 and the two laid-over sheets send 0/1 per cell, like 스타배틀.
// an EP.3 pair (two cards put together) is a hint-only row: ms_try never takes a code for it, only ms_pair opens it
const serverKind = (k: LockSpec['kind']) => (k === 'pair' ? 'report' : ['binairo', 'pattern', 'sudoku', 'gyulhap', 'bells', 'propgo', 'magic', 'blocks', 'kenken'].includes(k) ? 'digits' : k === 'stars' || k === 'logic' || k === 'lightup' || k === 'grid' ? 'slither' : k === 'owners' || k === 'timefix' || k === 'cipher' || k === 'spotdiff' || k === 'hidden' || k === 'slots' || k === 'camera' || k === 'board' || k === 'match' || k === 'choice' || k === 'form' || k === 'slide' || k === 'zoom' || k === 'filter' ? 'word' : k);
const answers = SECRET.answers as Record<string, string[]>;
const reveals = SECRET.reveals as Record<string, unknown>;
const hints = SECRET.hints as Record<string, [string, string, string] | undefined>;

// Sealed ??? cards: the sum of each pair's card numbers, the locks that open its listing, the numbered deduction card.
const combos = sealedCombos(EPISODE, SECRET);

// a lock's wrong-code cost: only an episode that sets one carries the column (EP.1's seed stays as it was)
const wcol = EPISODE.locks.some((l) => l.wrongMs !== undefined);
// free wrong codes and a word slot's scores (20271216700000): likewise only an episode that has them
const scores = (SECRET as { scores?: Record<string, unknown> }).scores ?? {};
const fcol = EPISODE.locks.some((l) => l.freeWrongs !== undefined) || Object.keys(scores).length > 0;
const rows = EPISODE.locks.map((l) => `  (${q(SECRET.id)}, ${q(l.id)}, ${q(serverKind(l.kind))}, ${arr(answers[l.id])}, ${arr(l.requires)}, ${j(reveals[l.id])}, ${j(hints[l.id] ?? [])}, ${l.freeHints ?? 0}${wcol ? `, ${l.wrongMs ?? 30000}` : ''}${fcol ? `, ${l.freeWrongs ?? 0}, ${scores[l.id] ? j(scores[l.id]) : 'null'}` : ''})`);
// Hint-only rows (kind 'report': ms_try never takes a code for them), each shown once its locks are open. EP.1's:
// the report (after the phone), the 결정적 증거 deduction (after the forgery stage) and the 진술 (after the door).
// Their free first tiers come from the public episode's hintFree (a lock's from its LockSpec.freeHints).
const gates: Record<string, string[]> = SECRET.hintGates ?? { report: ['phone'], decisive: ['forgery'], testimony: ['door'] };
for (const [id, after] of Object.entries(gates)) {
  if (!hints[id]) { console.error(`hint row ${id} has no hints`); process.exit(2); }
  rows.push(`  (${q(SECRET.id)}, ${q(id)}, 'report', array[]::text[], ${arr(after)}, '{}'::jsonb, ${j(hints[id])}, ${EPISODE.hintFree?.[id] ?? 0}${wcol ? ', 30000' : ''}${fcol ? ', 0, null' : ''})`);
}
const ids = [...EPISODE.locks.map((l) => l.id), ...Object.keys(gates)];
// a later episode's report is judged by rules (ms_report2): only its seed carries the column
const judge = (SECRET as { judge?: unknown }).judge;
const jcol = judge ? ', judge' : '', jval = judge ? `, ${j(judge)}` : '', jset = judge ? ', judge = excluded.judge' : '';
// the 관계도 lines (20271216700000): only an episode that has them
const links = (SECRET as { links?: unknown[] }).links;
const lcol = links ? ', links' : '', lval = links ? `, ${j(links)}` : '', lset = links ? ', links = excluded.links' : '';
// the 목표 line's steps (20271217100000): only an episode that has them
const goals = (SECRET as { goals?: unknown }).goals;
const gcol = goals ? ', goals' : '', gval = goals ? `, ${j(goals)}` : '', gset = goals ? ', goals = excluded.goals' : '';
// pictures shown only once their card is held (20271216800000): card id → a file in the private folder
const art = (SECRET as { art?: Record<string, string> }).art;
// the 신고 screen's per-field choices (20271216900000): accepted evidence + decoys, only for an episode that has decoys.
// A guarded update, so this seed still applies on a database without the column (it is filled once the column exists).
const decoys = (SECRET as { decoys?: Record<string, string[]> }).decoys;
const ev = SECRET.evidence as Record<string, string[] | Record<string, string[]>>;
const picks = decoys ? Object.fromEntries(Object.entries(decoys).map(([f, d]) => {
  const accepted = Array.isArray(ev[f]) ? (ev[f] as string[]) : Object.values((ev[f] ?? {}) as Record<string, string[]>).flat();
  return [f, [...new Set([...accepted, ...d])].sort()];
})) : null;
const artRows = art ? Object.entries(art).map(([card, file]) => {
  const data = fs.readFileSync(path.join(dir, file));
  return `  (${q(SECRET.id)}, ${q(card)}, 'image/${path.extname(file).slice(1) === 'jpg' ? 'jpeg' : path.extname(file).slice(1)}', decode('${data.toString('base64')}', 'base64'))`;
}) : [];

const sql = [
  `-- 퍼즐 크라임 EP.${EP.slice(2)} seed. PRIVATE: it holds every answer. Generated by scripts/missing-study/build-sql.ts.`,
  `-- Idempotent (upserts). Needs the ms_* tables and functions (supabase/migrations/2027121*_missing_study*.sql).`,
  `begin;`,
  `insert into public.ms_episodes (id, start_tokens, key, endings, bonus_clues, public_clues, evidence, combos, statements, watch${jcol}${lcol}${gcol}) values`,
  `  (${q(SECRET.id)}, ${EPISODE.startTokens}, ${j(SECRET.key)}, ${j(SECRET.endings)}, ${arr(SECRET.bonusClues)}, ${arr(EPISODE.clues.filter((c) => !c.bonus).map((c) => c.id))}, ${j(SECRET.evidence)}, ${j(combos)}, ${j(SECRET.statements)}, ${j(SECRET.watch)}${jval}${lval}${gval})`,
  `on conflict (id) do update set start_tokens = excluded.start_tokens, key = excluded.key, endings = excluded.endings, bonus_clues = excluded.bonus_clues, public_clues = excluded.public_clues, evidence = excluded.evidence, combos = excluded.combos, statements = excluded.statements, watch = excluded.watch${jset}${lset}${gset};`,
  `insert into public.ms_locks (episode, id, kind, answers, requires, reveal, hints, free_tiers${wcol ? ', wrong_ms' : ''}${fcol ? ', free_wrongs, scores' : ''}) values`,
  rows.join(',\n'),
  `on conflict (episode, id) do update set kind = excluded.kind, answers = excluded.answers, requires = excluded.requires, reveal = excluded.reveal, hints = excluded.hints, free_tiers = excluded.free_tiers${wcol ? ', wrong_ms = excluded.wrong_ms' : ''}${fcol ? ', free_wrongs = excluded.free_wrongs, scores = excluded.scores' : ''};`,
  `-- rows for locks the episode no longer has`,
  `delete from public.ms_locks where episode = ${q(SECRET.id)} and not (id = any (${arr(ids)}));`,
  ...(art ? [
    `-- pictures shown once their card is held`,
    `insert into public.ms_art (episode, card, mime, data) values`,
    artRows.join(',\n'),
    `on conflict (episode, card) do update set mime = excluded.mime, data = excluded.data;`,
    `delete from public.ms_art where episode = ${q(SECRET.id)} and not (card = any (${arr(Object.keys(art))}));`,
  ] : []),
  ...(picks ? [
    `-- the 신고 screen's choices per field (ms_episodes.picks, once 20271216900000 is in)`,
    `do $do$ begin if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ms_episodes' and column_name = 'picks') then`,
    `  execute 'update public.ms_episodes set picks = $1 where id = $2' using ${j(picks)}, ${q(SECRET.id)}; end if; end $do$;`,
  ] : []),
  `commit;`,
  `notify pgrst, 'reload schema';`,
  ``,
].join('\n');

const out = process.env.MS_SEED_OUT ? path.resolve(process.env.MS_SEED_OUT) : path.join(dir, `${EP}-seed.sql`);
fs.writeFileSync(out, sql);
console.log(`wrote ${rows.length} lock rows to ${out}`);
