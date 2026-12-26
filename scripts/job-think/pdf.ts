// Makes the downloadable mock exams from their print pages, and prints what mocks.ts must say about them. The files are
// for members only, so they go to a folder that is not in git (OUT, default reports/job-think/pdf) and from there to the
// private bucket job-pdf: scripts/job-think/upload-pdf.sh.
// Run it with a dev server up, after any change to a mock (check.ts fails until then):
//   PW=<playwright/index.mjs> PW_EXE=<chrome-headless-shell> BASE=http://localhost:3633 node scripts/job-think/pdf.ts
// The print page is shown to members, so this browser is given a made-up session; nothing outside localhost is called.
// Needs python3 with PyMuPDF (fitz) for the document's title and subject and for packing the file.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mockHash } from './lib.ts';

const { MOCKS } = await import('../../src/content/job/mocks');
const { chromium } = await import(process.env.PW ?? 'playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const PACK = `
import sys, fitz
src, out, title, subject, keywords = sys.argv[1:]
d = fitz.open(src)
d.set_metadata({'title': title, 'subject': subject, 'keywords': keywords, 'author': 'PUZZLTHINK 취업띵크 (www.puzzlthink.com/ko/job)', 'creator': 'PUZZLTHINK'})
d.subset_fonts()
d.save(out, garbage=4, deflate=True, deflate_images=True, deflate_fonts=True, use_objstms=1)
print(d.page_count)
`;
const OUT = process.env.OUT ?? 'reports/job-think/pdf';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
const ctx = await browser.newContext();
await ctx.addInitScript(() => {
  const b64 = (v: object) => btoa(JSON.stringify(v)).replace(/=+$/, ''), exp = Math.floor(Date.now() / 1000) + 36000, id = '00000000-0000-4000-8000-000000000000';
  localStorage.setItem('puzzlthink-auth-v2', JSON.stringify({ access_token: `${b64({ alg: 'none' })}.${b64({ sub: id, exp })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 36000, expires_at: exp, user: { id, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } }));
});
await ctx.route((u: URL) => u.hostname !== 'localhost', (r: { abort(): void }) => r.abort());
const make = async (m: (typeof MOCKS)[number]) => {
  const page = await ctx.newPage(), raw = join(tmpdir(), `${m.id}.pdf`), out = join(OUT, m.pdf.file);
  await page.goto(`${BASE}/ko/job/mock/${m.id}/print`, { waitUntil: 'load', timeout: 120000 });
  await page.locator('.jp-key').waitFor({ timeout: 60000 });
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: raw, preferCSSPageSize: true, printBackground: true });
  const n = m.sections.reduce((k, s) => k + s.questions.length, 0), min = m.sections.reduce((k, s) => k + s.minutes, 0);
  const pages = execFileSync('python3', ['-c', PACK, raw, out, `${m.title} — 문제지, OMR 답안지, 정답과 해설 | 취업띵크`, `${n}문항 ${min}분. 기출 유형을 본뜬 창작 문제로 만든 비공식 무료 모의고사`, m.meta.keywords.join(', ')]).toString().trim();
  console.log(`${m.id}: pages: ${pages}, kb: ${Math.round(statSync(out).size / 1000)}, of: '${mockHash(m)}'`);
  await page.close();
};
// ONLY=gsat-2,ncs-3 makes just those. Two at a time: more would crowd the dev server.
const todo = MOCKS.filter((m) => !process.env.ONLY || process.env.ONLY.split(',').includes(m.id));
await Promise.all([0, 1].map(async () => { for (let m = todo.shift(); m; m = todo.shift()) await make(m); }));
await browser.close();
