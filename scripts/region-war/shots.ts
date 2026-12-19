// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- playwright is loaded from PW at run time, so it has no types here
// @ts-nocheck
// 퍼즐띵크 지역대전: headless screenshots for the PR (reports/pt-region-war/shots/, git-ignored). Runs against `next dev`
// started with a fake Supabase URL (NEXT_PUBLIC_SUPABASE_URL=http://mock-supabase.localhost): every request to it is
// answered here with made-up data (no real board, seed or answer), every other non-localhost request is blocked, so
// nothing reaches the live database. The icon sheet needs a temporary page src/app/[locale]/rw-icon-sheet-tmp (never committed).
// Usage: PW=<playwright/index.mjs> PW_EXE=<chrome-headless-shell> BASE=http://localhost:3125 node scripts/region-war/shots.ts
import { mkdirSync } from 'node:fs';

const { chromium } = await import(process.env.PW ?? 'playwright');
const BASE = process.env.BASE ?? 'http://localhost:3125';
const OUT = 'reports/pt-region-war/shots';
mkdirSync(OUT, { recursive: true });

const USER = { id: '9f1a2b3c-0000-4000-8000-00000000abcd', aud: 'authenticated', role: 'authenticated', email: 'tester@example.test', app_metadata: { provider: 'google' }, user_metadata: { full_name: '테스터', nickname: '테스터' }, created_at: '2026-11-01T00:00:00Z' };
const SEASON = 20261220;
const NOW = Date.now();

// ── the map: the PT mix dealt with a fixed shuffle; a few cells pinned for the play screens ──
const MIX = [['fog', 8, 44, 1], ['fog', 9, 11, 2], ['fog', 10, 7, 3], ['fog', 11, 4, 4], ['slither', 11, 18, 2], ['slither', 12, 8, 3], ['slither', 13, 4, 4], ['td', 0, 24, 1]];
const deck: [string, number, number][] = [];
for (const [g, n, k, s] of MIX) for (let i = 0; i < k; i++) deck.push([g, n, s]);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
const deal: Record<number, [string, number, number]> = {};
let d = 0;
for (let idx = 0; idx < 121; idx++) deal[idx] = idx === 60 ? ['slither', 13, 5] : deck[d++];
const pin = (idx: number, g: [string, number, number]) => { const j = Object.keys(deal).find((k) => Number(k) !== idx && Number(k) !== 60 && deal[k][0] === g[0] && deal[k][1] === g[1] && deal[k][2] === g[2]); if (j) deal[j] = deal[idx]; deal[idx] = g; };
pin(11, ['fog', 8, 1]); pin(12, ['slither', 11, 2]); pin(13, ['td', 0, 1]); pin(15, ['fog', 10, 3]);

const owners: Record<number, string> = {};
for (const i of [0, 1, 2, 3, 4, 22, 33]) owners[i] = 'seoul';
for (const i of [10, 20, 30, 40, 50, 21, 31]) owners[i] = 'busan';
for (const i of [110, 111, 99, 100]) owners[i] = 'incheon';
for (const i of [118, 119, 120, 108]) owners[i] = 'honam';
owners[60] = 'busan';
const rec = (g: string, idx: number) => g === 'td' ? 5 + (idx % 4) : g === 'fog' ? 70_000 + idx * 900 : 150_000 + idx * 1700;
const cells = Array.from({ length: 121 }, (_, idx) => {
  const [g, n, s] = deal[idx];
  const o = owners[idx] ?? null;
  const dots = g === 'td' ? 0 : n + 1;
  return [idx, o, dots, s, o ? rec(g, idx) : null, o ? (o === 'seoul' ? '테스터' : '로직러') : null, false, o === 'seoul' && idx < 3, false, false, g];
});
const score = (team: string) => cells.filter((c) => c[1] === team).reduce((a, c) => a + c[3], 0);
const lines = { seoul: [[0, 0, 5]], busan: [[10, 3, 5]] };
const teams = ['seoul', 'busan', 'incheon', 'honam'].map((team) => {
  const cs = score(team), bonus = (lines[team]?.length ?? 0) * 5;
  return { team, score: cs + bonus, cell_score: cs, bonus, lines: lines[team] ?? [], cells: cells.filter((c) => c[1] === team).length, captures: 2, members: 14 };
}).sort((a, b) => b.score - a.score);
const iso = (ms: number) => new Date(ms).toISOString();
const state = () => ({
  season: { id: SEASON, starts_at: '2026-12-20T06:00:00Z', ends_at: '2026-12-27T15:00:00Z', fog: false, mode: 'pt', over: false },
  now: iso(NOW), cells, teams,
  mvp: [{ team: 'seoul', name: '테스터', n: 4, me: true }, { team: 'busan', name: '로직러', n: 5, me: false }],
  news: [
    { at: iso(NOW - 60_000), kind: 'claim', team: 'seoul', prev_team: null, name: '테스터', idx: 4, ms: rec(deal[4][0], 4), prev_ms: null, game: deal[4][0] },
    { at: iso(NOW - 300_000), kind: 'capture', team: 'busan', prev_team: 'seoul', name: '로직러', idx: 50, ms: rec(deal[50][0], 50), prev_ms: null, game: deal[50][0] },
    { at: iso(NOW - 900_000), kind: 'claim', team: 'busan', prev_team: null, name: '로직러', idx: 60, ms: rec('slither', 60), prev_ms: null, game: 'slither' },
  ],
  me: { signed_in: true, team: 'seoul', region: 'seoul', captures: 4 },
  last: { season: 20261214, mode: null, winner: 'busan', throne: '로직러', throne_team: 'busan', kings: [{ team: 'busan', name: '로직러', n: 9 }], champs: [{ place: 1, name: '로직러', n: 9 }, { place: 2, name: '부산갈매기', n: 6 }, { place: 3, name: '해운대', n: 4 }] },
});

// fog: an 8×8 board under fog, a few numbers in sight; nothing of the answer
const N = 8;
const fogShown = Array.from({ length: N * N }, (_, i) => ([9, 14, 20, 27, 35, 42, 50, 53].includes(i) ? String((i * 7) % 4) : '?')).join('');
const fogView = { id: 'fog-run-1', mode: 'region', kind: null, map: null, n: N, level: 'normal', limitMs: null, holder: null, shown: fogShown, known: '.'.repeat(2 * N * (N + 1)), lives: 3, maxLives: 3, mistakes: 0, hints: 0, maxHints: 0, startedAt: NOW - 14_000, now: NOW, over: false, result: null, ended: null, ms: 14_000, scoreMs: null, outcome: null, region: null, member: true, answer: null, scars: [] };
// slitherlink 11×11 (dots 12): numbers of a made-up loop, about half shown
const D = 12, S = D - 1;
const inside = (r: number, c: number) => r >= 2 && r <= 8 && c >= 1 && c <= 9 && !(r >= 4 && r <= 6 && c >= 4 && c <= 9);
const clues = Array.from({ length: S * S }, (_, i) => {
  const r = Math.floor(i / S), c = i % S, me = inside(r, c);
  const k = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => (y >= 0 && y < S && x >= 0 && x < S ? inside(y, x) : false) !== me).length;
  return (i * 37) % 5 < 2 ? -1 : k;
});
let tdRooms = 0;
const tdRun = () => ({ run: 'td-run-1', rooms: tdRooms, over: false, end: null, ranked: false, recorded: false, gap: 600, startedAt: NOW - 20_000, reachedAt: NOW - 5_000 });

function rpc(name: string, body: Record<string, unknown>) {
  switch (name) {
    case 'rw_state': return state();
    case 'rw_glance': return { season: SEASON, ends_at: '2026-12-27T15:00:00Z', owners: cells.map((c) => c[1]), leader: { team: teams[0].team, score: teams[0].score }, mode: 'pt' };
    case 'rw_history': return [];
    case 'rw_cell': return [];
    case 'rw_start': {
      const idx = Number(body.p_idx);
      const [g, n] = deal[idx];
      if (g === 'fog') return { fog: true, run: 'fog-run-1', dots: n + 1, idx, season: SEASON, owner: null, target_ms: null, holder: null, retry: false, view: fogView };
      if (g === 'td') { tdRooms = 0; return { td: true, run: 'td-run-1', idx, season: SEASON, team: 'seoul', owner: null, target: null, need: 5, holder: null, view: tdRun() }; }
      return { run: 'sl-run-1', challenge: `rw${SEASON}-${idx}`, dots: n + 1, idx, owner: null, target_ms: null, holder: null, retry: false };
    }
    case 'rw_td_pick': {
      tdRooms += 1;
      const door = Number(body.p_door);
      const out = { ...tdRun(), pass: true, door, hell: (door + 1) % 3 };
      if (tdRooms >= 5) out.region = { result: tdRooms === 5 ? 'claim' : 'raise', idx: 13, team: 'seoul', rooms: tdRooms, need: 5, prev_team: null, prev_rooms: null, prev_name: null };
      return out;
    }
    case 'my_wallet': return { pieces: 3, tokens: 0, black_pieces: 0 };
    default: return null;
  }
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 3600 * 6;
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, role: 'authenticated', aud: 'authenticated', exp, email: USER.email })}.sig`;
const SESSION = { access_token: token, refresh_token: 'mock-refresh', token_type: 'bearer', expires_in: 21600, expires_at: exp, user: USER };

const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
const log: string[] = [];
async function context(width: number, height: number) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, locale: 'ko-KR', hasTouch: mobile, isMobile: mobile });
  await ctx.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'mock-supabase.localhost') {
      if (url.pathname.startsWith('/rest/v1/rpc/')) {
        const name = url.pathname.split('/').pop()!;
        let body: Record<string, unknown> = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* none */ }
        log.push(`rpc ${name}`);
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rpc(name, body)) });
      }
      if (url.pathname === '/functions/v1/slither-finish') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dots: D, clues }) });
      if (url.pathname === '/auth/v1/user') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
      if (url.pathname === '/rest/v1/profiles') {
        const row = { id: USER.id, nickname: '테스터', nickname_set: true, full_name: '테스터', avatar_url: null, show_in_hall: true, created_at: '2026-11-01T00:00:00Z', last_seen_at: null, total_seconds: 3600 };
        const one = (route.request().headers().accept ?? '').includes('pgrst.object');
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(one ? row : [row]) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return route.continue();
    return route.abort();
  });
  await ctx.addInitScript(([s, season]) => { try {
    localStorage.setItem('puzzlthink-auth-v2', s); localStorage.setItem('puzzlthink:nickname-seen', '1'); localStorage.setItem('rw-fair-seen', season);
    localStorage.setItem('pc_open_popup_v1', '1'); localStorage.setItem('pt_member_popup_v1:9f1a2b3c-0000-4000-8000-00000000abcd', '1');
    localStorage.setItem('puzzlthink:app-tester-dismiss', JSON.stringify({ n: 9, at: Date.now() }));
  } catch { /* */ } }, [JSON.stringify(SESSION), String(SEASON)]);
  return ctx;
}
// site popups (an episode promo) and, in `next dev` only, the leave guard that React's double mount trips on a board
const dismiss = async (page) => {
  for (const name of ['나중에 할게요', '계속하기']) {
    const b = page.getByRole('button', { name, exact: true });
    if (await b.count() && await b.first().isVisible()) { await b.first().click(); await page.waitForTimeout(400); }
  }
};
const settle = async (page) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1200); await dismiss(page); };
const shot = async (page, name, opts = {}) => { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${name}.png`, ...opts }); log.push(`shot ${name}.png`); };
const startCell = async (page, idx: number) => {
  if ((await page.locator('[role="grid"] button').nth(idx).getAttribute('aria-pressed')) !== 'true') await page.locator('[role="grid"] button').nth(idx).click();
  await page.waitForTimeout(500);
  await page.locator('[data-testid="rw-cell"] button').filter({ has: page.locator('svg.lucide-swords') }).first().click();
  await page.waitForTimeout(1500);
  await dismiss(page);
};

for (const [w, h, tag] of [[375, 812, 'm375'], [1440, 900, 'd1440']] as const) {
  const ctx = await context(w, h);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`PAGE ERROR ${tag} ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') log.push(`console ${tag} ${m.text().slice(0, 160)}`); });

  // 1. the board: mixed cells, line glow, standings with the bonus
  await page.goto(`${BASE}/ko/region-war`); await settle(page);
  await shot(page, `${tag}-01-지도-섞인칸-줄보너스`);
  await shot(page, `${tag}-01b-전체페이지`, { fullPage: true });
  const rules = page.locator('#rw-rules');
  if (await rules.count()) { await rules.scrollIntoViewIfNeeded(); await shot(page, `${tag}-02-규칙-게임별-줄보너스`); }
  const bonus = page.locator('[data-testid="rw-bonus"]').first();
  if (await bonus.count()) { await bonus.scrollIntoViewIfNeeded(); await shot(page, `${tag}-03-순위-보너스칩`); }

  // 2. a fog cell: tap an edge → candidate + confirm bar
  await page.goto(`${BASE}/ko/region-war`); await settle(page);
  await page.locator('[role="grid"] button').nth(11).click(); await page.waitForTimeout(600);
  await shot(page, `${tag}-04-칸카드-안개8x8`);
  await startCell(page, 11);
  const box = await page.locator('.fog-board').first().boundingBox();
  if (box) {
    // the top edge of the second cell, then a drag along the left side
    const u = box.width / (N + 1);
    await page.mouse.click(box.x + u * 2, box.y + u * 0.5); await page.waitForTimeout(500);
    await shot(page, `${tag}-05-안개-한번누르면-후보`);
    await page.mouse.move(box.x + u * 0.5, box.y + u * 2); await page.mouse.down();
    await page.mouse.move(box.x + u * 0.5, box.y + u * 3.5, { steps: 6 }); await page.mouse.move(box.x + u * 0.5, box.y + u * 5, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(500);
    await shot(page, `${tag}-06-안개-끌기도-후보-확정바`);
  }

  // 3. a slitherlink 11×11 cell
  await page.goto(`${BASE}/ko/region-war`); await settle(page);
  await startCell(page, 12);
  await shot(page, `${tag}-07-슬리더링크11x11-칸`);

  // 4. a 3개의 문 cell: doors, then five rooms → taken
  await page.goto(`${BASE}/ko/region-war`); await settle(page);
  await page.locator('[role="grid"] button').nth(13).click(); await page.waitForTimeout(600);
  await shot(page, `${tag}-08-칸카드-3개의문`);
  await startCell(page, 13);
  await shot(page, `${tag}-09-3개의문-시작`);
  for (let k = 0; k < 5; k++) {
    await page.keyboard.press(String((k % 3) + 1)); await page.waitForTimeout(2600);
    if (k === 1) await shot(page, `${tag}-10-3개의문-2번째방`);
  }
  await shot(page, `${tag}-11-3개의문-5번째방-차지`);

  // 5. hubs: home hero, /games and /originals cards
  await page.goto(`${BASE}/ko`); await settle(page);
  const hero = page.locator('[data-testid="region-hero"]').first();
  if (await hero.count()) { await hero.scrollIntoViewIfNeeded(); await shot(page, `${tag}-12-홈-카드`); }
  await page.goto(`${BASE}/ko/games`); await settle(page);
  const card = page.locator('[data-testid="pt-region-banner"]').first();
  if (await card.count()) { await card.scrollIntoViewIfNeeded(); await shot(page, `${tag}-13-게임목록-배너`); }

  if (tag === 'd1440') {
    await page.goto(`${BASE}/ko/rw-icon-sheet-tmp`); await settle(page);
    await page.addStyleTag({ content: 'header, nav, [data-mobile-tab-bar] { display: none !important }' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#sheet').screenshot({ path: `${OUT}/14-아이콘-비교시트.png` }); log.push('shot 14-아이콘-비교시트.png');
  }
  await ctx.close();
}
await browser.close();
console.log(log.filter((l) => !l.startsWith('rpc ')).join('\n'));
console.log('rpcs:', [...new Set(log.filter((l) => l.startsWith('rpc ')).map((l) => l.slice(4)))].join(', '));
