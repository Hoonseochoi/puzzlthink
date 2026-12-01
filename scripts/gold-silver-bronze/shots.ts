// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- playwright is loaded from PW at run time, so it has no types here
// @ts-nocheck
// 금은동 375px screenshots of every phase, the tutorial, one-phone mode, rules and notes (reports/geumeundong/shots,
// not in git). Run against `next dev` with a fake Supabase URL; every request that is not localhost is blocked, so
// nothing reaches the live database.
//   PW=<playwright/index.mjs> PW_EXE=<chrome-headless-shell> BASE=http://localhost:3165 npx tsx scripts/gold-silver-bronze/shots.ts
import { mkdirSync } from 'node:fs';

const { chromium } = await import(process.env.PW ?? 'playwright');
const BASE = process.env.BASE ?? 'http://localhost:3165';
const OUT = process.env.OUT ?? 'reports/geumeundong/shots';
const ONLY = process.env.ONLY ?? ''; // 'local' re-shoots the one-phone screens only
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
const log: string[] = [];
let n = 0;
const shot = async (page, caption: string) => { n += 1; const f = `${OUT}/${String(n).padStart(2, '0')}-${caption}.png`; await page.screenshot({ path: f }); log.push(f); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? route.continue() : route.abort(); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`pageerror ${e.message}`));
  await page.addInitScript(() => { try { localStorage.setItem('puzzlthink_nickname', '테스터'); } catch { /* */ } });
  return page;
}

// ── Entry screen ──
if (!ONLY) {
  const page = await newPage();
  await page.goto(`${BASE}/ko/gold-silver-bronze`, { waitUntil: 'networkidle', timeout: 120000 });
  await wait(1500);
  await shot(page, '입구-화면');
  await page.evaluate(() => document.querySelector('#how-to-play')?.scrollIntoView());
  await wait(600);
  await shot(page, '입구-튜토리얼-카드');
  await page.close();
}

// ── Tutorial ──
if (!ONLY) {
  const page = await newPage();
  await page.goto(`${BASE}/ko/gold-silver-bronze?mode=tutorial#play`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector('[data-testid="gsb-tutorial"]', { timeout: 60000 });
  await wait(1200);
  const next = () => page.getByRole('button', { name: '다음', exact: true }).click();
  await shot(page, '튜토리얼-1-인사');
  await next(); await wait(900); await shot(page, '튜토리얼-2-바둑알');
  await next(); await wait(1600); await shot(page, '튜토리얼-3-선이-5g');
  await next(); await wait(900); await shot(page, '튜토리얼-4-내-차례');
  await page.getByRole('button', { name: '금 바둑알 +1' }).click(); await wait(300);
  await page.getByRole('button', { name: '동 바둑알 +1' }).click(); await wait(300);
  await page.getByRole('button', { name: '동 바둑알 +1' }).click(); await wait(900);
  await shot(page, '튜토리얼-5-금1-동2-고름');
  await page.getByRole('button', { name: /5g 올리기/ }).click(); await wait(1400);
  await shot(page, '튜토리얼-6-베팅');
  await page.getByRole('button', { name: /스테이/ }).click(); await wait(900);
  await shot(page, '튜토리얼-7-뚜껑-열림');
  await wait(3600); await shot(page, '튜토리얼-8-금은동-비교');
  await next(); await wait(1800); await shot(page, '튜토리얼-9-추리-노트');
  await next(); await wait(1500); await shot(page, '튜토리얼-10-킬웨이트');
  await next(); await wait(900); await shot(page, '튜토리얼-11-끝');
  await page.close();
}

// ── AI match: play through, a shot at each new phase ──
async function playMatch(query: string, label: string, maxShots = 26) {
  const page = await newPage();
  await page.goto(`${BASE}/ko/gold-silver-bronze?${query}#play`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector('[data-testid="gsb-table"]', { timeout: 60000 });
  const seen = new Set<string>();
  let shots = 0, notes = false, rules = false;
  for (let step = 0; step < 400; step++) {
    await wait(700);
    if (await page.locator('[data-testid="gsb-result"]').count()) { await wait(800); await shot(page, `${label}-결과`); break; }
    const msg = (await page.locator('[data-testid="gsb-message"]').innerText().catch(() => '')).trim();
    const picker = await page.getByRole('button', { name: /올리기|바둑알을 골라요/ }).count();
    const stay = await page.getByRole('button', { name: /^스테이/ }).count();
    const nextBtn = await page.getByRole('button', { name: '다음 라운드' }).count();
    const showdown = await page.locator('[data-testid="gsb-showdown"]').count();
    const kind = picker ? 'pick' : stay ? 'bet' : showdown ? 'showdown' : nextBtn ? 'roundEnd' : msg.includes('킬') ? 'kill' : `wait:${msg.slice(0, 14)}`;
    if (!seen.has(kind) && shots < maxShots) {
      seen.add(kind);
      if (kind === 'showdown') await wait(3400);
      await shot(page, `${label}-${kind.replace(/[^\p{L}\p{N}-]/gu, '')}`); shots += 1;
    }
    if (picker) {
      // A plausible hand: one gold if allowed, then bronze until the weight is in range.
      const range = await page.locator('text=/허용 \\d+~\\d+g/').first().innerText().catch(() => '');
      const m = range.match(/(\d+)~(\d+)g/);
      const lo = m ? Number(m[1]) : 3;
      const gold = page.getByRole('button', { name: '금 바둑알 +1' });
      if (lo >= 3 && await gold.isEnabled()) await gold.click();
      for (let i = 0; i < 14; i++) {
        const btn = page.getByRole('button', { name: /g 올리기/ });
        if (await btn.count() && await btn.isEnabled()) break;
        const bronze = page.getByRole('button', { name: '동 바둑알 +1' });
        if (!(await bronze.isEnabled())) break;
        await bronze.click(); await wait(120);
      }
      if (!seen.has('pick-ready')) { seen.add('pick-ready'); await shot(page, `${label}-바둑알-고른-뒤`); shots += 1; }
      await page.getByRole('button', { name: /g 올리기/ }).click().catch(() => {});
      await wait(400);
      if (!seen.has('placed')) { seen.add('placed'); await shot(page, `${label}-저울에-올림`); shots += 1; }
      continue;
    }
    if (stay) {
      if (!notes) { notes = true; await page.getByRole('button', { name: '추리 노트' }).click(); await wait(700); await shot(page, `${label}-추리-노트`); await page.getByRole('button', { name: '닫기' }).last().click(); await wait(300); }
      const hit = page.getByRole('button', { name: /^(힛|HIT)\s?\+3$/ });
      if (step % 3 === 0 && await hit.count() && await hit.isEnabled()) { await hit.click(); await wait(250); if (!seen.has('hit')) { seen.add('hit'); await shot(page, `${label}-힛-칩-날아감`); } }
      else await page.getByRole('button', { name: /^스테이/ }).click();
      continue;
    }
    if (nextBtn && showdown === 0) { await page.getByRole('button', { name: '다음 라운드' }).click().catch(() => {}); continue; }
    if (!rules && step > 6) { rules = true; await page.getByRole('button', { name: '규칙' }).first().click(); await wait(600); await shot(page, `${label}-규칙`); await page.keyboard.press('Escape'); await page.mouse.click(10, 10); await wait(300); }
  }
  await page.close();
}
if (!ONLY) await playMatch('difficulty=hard', 'AI어려움-1대1');
if (!ONLY) await playMatch('difficulty=hard&players=3', 'AI-3인전', 10);
if (ONLY) await playMatch('difficulty=normal', 'AI보통-1대1-수정후', 4);

// ── One phone ──
{
  const page = await newPage();
  await page.goto(`${BASE}/ko/gold-silver-bronze?mode=local#play`, { waitUntil: 'networkidle', timeout: 120000 });
  await wait(1200);
  await shot(page, '한기기-설정');
  await page.getByRole('button', { name: '시작' }).click();
  await wait(1500);
  await shot(page, '한기기-가림막');
  await page.getByRole('button', { name: '내 차례 보기' }).click();
  await wait(900);
  await shot(page, '한기기-내-차례');
  await page.close();
}

await browser.close();
console.log(log.join('\n'));
