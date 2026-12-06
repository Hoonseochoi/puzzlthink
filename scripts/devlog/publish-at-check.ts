// Checks the scheduled-publishing filter (src/lib/publishAt.ts) against a fake clock, and that every scheduled
// article in src/content/{devlog,game-theory} carries a well-formed publishAt (devlog: published = publishAt).
//
//   node scripts/devlog/publish-at-check.ts
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentNow, isPublished, publishTime } from '../../src/lib/publishAt.ts';

// ── the filter, with a fake clock ──────────────────────────────────────────────────────────────────────────────
const at = (iso: string) => Date.parse(iso);
const a = { publishAt: '2026-12-08' };
// 00:00 KST on 12-08 is 15:00 UTC on 12-07.
assert.equal(publishTime('2026-12-08'), at('2026-12-07T15:00:00Z'));
assert.equal(isPublished(a, at('2026-12-07T14:59:59.999Z')), false, 'one ms before KST midnight: hidden');
assert.equal(isPublished(a, at('2026-12-07T15:00:00Z')), true, 'KST midnight: live');
assert.equal(isPublished(a, at('2026-12-07T23:59:59+09:00')), false, '23:59 KST the day before: hidden');
assert.equal(isPublished(a, at('2026-12-08T09:00:00+09:00')), true, '09:00 KST that day: live');
assert.equal(isPublished({}, 0), true, 'no publishAt: always live');
assert.equal(isPublished({ publishAt: 'soon' }, at('2030-01-01T00:00:00Z')), false, 'malformed date: never live');

// PUBLISH_NOW moves the clock outside production only.
const env = process.env as Record<string, string | undefined>;
const saved = { node: env.NODE_ENV, now: env.PUBLISH_NOW };
env.NODE_ENV = 'development'; env.PUBLISH_NOW = '2026-12-10';
assert.equal(contentNow(), publishTime('2026-12-10'));
env.PUBLISH_NOW = '2026-12-09T23:00:00+09:00';
assert.equal(contentNow(), at('2026-12-09T14:00:00Z'));
env.NODE_ENV = 'production';
assert.ok(Math.abs(contentNow() - Date.now()) < 1000, 'production ignores PUBLISH_NOW');
env.NODE_ENV = saved.node; env.PUBLISH_NOW = saved.now;

// ── the registries ─────────────────────────────────────────────────────────────────────────────────────────────
const scheduled: { file: string; publishAt: string }[] = [];
for (const dir of ['src/content/devlog', 'src/content/game-theory/articles']) {
  for (const f of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) {
    const src = readFileSync(join(dir, f), 'utf8');
    const m = src.match(/^\s*publishAt: '([^']*)'/m);
    if (!m) continue;
    assert.match(m[1], /^\d{4}-\d{2}-\d{2}$/, `${f}: publishAt must be YYYY-MM-DD`);
    assert.ok(!Number.isNaN(publishTime(m[1])), `${f}: publishAt must be a real date`);
    if (dir.endsWith('devlog')) {
      const pub = src.match(/^\s*published: '([^']*)'/m)?.[1];
      assert.equal(pub, m[1], `${f}: published must equal publishAt`);
    }
    scheduled.push({ file: join(dir, f), publishAt: m[1] });
  }
}
scheduled.sort((x, y) => x.publishAt.localeCompare(y.publishAt));
// The schedule as seen on a few fake days.
for (const day of ['2026-12-07', '2026-12-08', '2026-12-13', '2026-12-18']) {
  const now = publishTime(day) + 12 * 3600e3; // noon KST
  console.log(`${day} 12:00 KST → live: ${scheduled.filter((s) => isPublished(s, now)).length}/${scheduled.length}`);
}
for (const s of scheduled) console.log(`  ${s.publishAt}  ${s.file}`);
console.log('publish-at-check: ok');
