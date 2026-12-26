// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- playwright is loaded from PW at run time, so it has no types here
// @ts-nocheck
// 지역대전 2027 새해판: headless screenshots for the PR and the hand-over (kept outside the repository). Like shots.ts: runs
// against `next dev` started with NEXT_PUBLIC_SUPABASE_URL=http://mock-supabase.localhost, every request to it is answered
// here with made-up data, every other non-localhost request is blocked, so nothing reaches the live database. The map is a
// deal from a demo seed (never the season's own) and the boards come from a demo file of `pools.ts gen`.
// Usage: PW=<playwright/index.mjs> PW_EXE=<chrome-headless-shell> BASE=http://localhost:3125 DEMO=<boards.jsonl> OUT=<folder> [ONLY=m360|d1440] [PART=map,play,home,icons] node scripts/region-war/shots-newyear.ts
import { mkdirSync, readFileSync } from 'node:fs';
import { deal as dealMap } from './layout.ts';

const { chromium } = await import(process.env.PW ?? 'playwright');
const BASE = process.env.BASE ?? 'http://localhost:3125';
const OUT = process.env.OUT;
if (!OUT || !process.env.DEMO) throw new Error('OUT and DEMO are needed');
const PART = (process.env.PART ?? 'map,play,home').split(',');
const demo = Object.fromEntries(readFileSync(process.env.DEMO, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.game, r]));
mkdirSync(OUT, { recursive: true });

const USER = { id: '9f1a2b3c-0000-4000-8000-00000000abcd', aud: 'authenticated', role: 'authenticated', email: 'tester@example.test', app_metadata: { provider: 'google' }, user_metadata: { full_name: '테스터', nickname: '테스터' }, created_at: '2026-11-01T00:00:00Z' };
const SEASON = 20261228;
const NOW = Date.parse('2026-12-28T21:30:00+09:00');

// ── the map: a demo deal ──
const deal: Record<number, [string, number, number, boolean]> = {};
for (const c of dealMap('demo')) deal[c.idx] = [c.game, c.game === 'slither' || c.game === 'fog' ? c.n + 1 : c.n, c.score, c.hard];

const owners: Record<number, string> = {};
for (const i of [0, 1, 2, 3, 4, 22, 33]) owners[i] = 'seoul';
for (const i of [10, 20, 30, 40, 50, 21, 31]) owners[i] = 'busan';
for (const i of [110, 111, 99, 100]) owners[i] = 'incheon';
for (const i of [118, 119, 120, 108]) owners[i] = 'honam';
owners[60] = 'busan';
const rec = (g: string, idx: number) => g === 'td' ? 5 + (idx % 4) : g === 'fog' ? 70_000 + idx * 900 : 150_000 + idx * 1700;
const cells = Array.from({ length: 121 }, (_, idx) => {
  const [g, dots, sc, hard] = deal[idx], o = owners[idx] ?? null;
  return [idx, o, dots, sc, o ? rec(g, idx) : null, o ? (o === 'seoul' ? '테스터' : '로직러') : null, false, o === 'seoul' && idx < 3, false, false, g, hard];
});
const score = (team: string) => cells.filter((c) => c[1] === team).reduce((a, c) => a + c[3], 0);
const lines = { seoul: [[0, 0, 5]], busan: [[10, 3, 5]] };
const teams = ['seoul', 'busan', 'incheon', 'honam'].map((team) => {
  const cs = score(team), bonus = (lines[team]?.length ?? 0) * 5;
  return { team, score: cs + bonus, cell_score: cs, bonus, lines: lines[team] ?? [], cells: cells.filter((c) => c[1] === team).length, captures: 2, members: 14 };
}).sort((a, b) => b.score - a.score);
const iso = (ms: number) => new Date(ms).toISOString();
const state = () => ({
  season: { id: SEASON, starts_at: '2026-12-27T15:00:00Z', ends_at: '2027-01-03T15:00:00Z', fog: false, mode: 'pt', eight: true, edition: 'ny27', over: false },
  now: iso(NOW), cells, teams,
  mvp: [{ team: 'seoul', name: '테스터', n: 4, me: true }, { team: 'busan', name: '로직러', n: 5, me: false }],
  news: [
    { at: iso(NOW - 60_000), kind: 'claim', team: 'seoul', prev_team: null, name: '테스터', idx: 4, ms: rec(deal[4][0], 4), prev_ms: null, game: deal[4][0] },
    { at: iso(NOW - 300_000), kind: 'capture', team: 'busan', prev_team: 'seoul', name: '로직러', idx: 50, ms: rec(deal[50][0], 50), prev_ms: null, game: deal[50][0] },
    { at: iso(NOW - 900_000), kind: 'claim', team: 'busan', prev_team: null, name: '로직러', idx: 60, ms: rec(deal[60][0], 60), prev_ms: null, game: deal[60][0] },
  ],
  me: { signed_in: true, team: 'seoul', region: 'seoul', captures: 4 },
  last: { season: 20261220, mode: null, winner: 'busan', throne: '로직러', throne_team: 'busan', kings: [{ team: 'busan', name: '로직러', n: 9 }], champs: [{ place: 1, name: '로직러', n: 9 }, { place: 2, name: '부산갈매기', n: 6 }, { place: 3, name: '해운대', n: 4 }] },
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

const finished: Record<string, number> = {};
const playIdx = (g: string) => cells.findIndex((c) => c[10] === g && !c[1] && !c[11]);
function rpc(name: string, body: Record<string, unknown>) {
  switch (name) {
    case 'rw_state': return state();
    case 'rw_glance': return { season: SEASON, ends_at: '2027-01-03T15:00:00Z', owners: cells.map((c) => c[1]), leader: { team: teams[0].team, score: teams[0].score }, mode: 'pt', eight: true, edition: 'ny27' };
    case 'rw_history': return [];
    case 'rw_cell': return [];
    case 'rw_start': {
      const idx = Number(body.p_idx);
      const [g, n] = deal[idx];
      if (g === 'fog') return { fog: true, run: 'fog-run-1', dots: n + 1, idx, season: SEASON, owner: null, target_ms: null, holder: null, retry: false, view: fogView };
      if (g === 'td') { tdRooms = 0; return { td: true, run: 'td-run-1', idx, season: SEASON, team: 'seoul', owner: null, target: null, need: 5, holder: null, view: tdRun() }; }
      if (demo[g]) return { rb: true, run: `rb-${g}`, game: g, dots: n, hard: deal[idx][3], idx, season: SEASON, score: deal[idx][2], owner: null, target_ms: null, holder: null, retry: false, elapsed: 0, puzzle: demo[g].puzzle, steps: [] };
      return { run: 'sl-run-1', challenge: `rw${SEASON}-${idx}`, dots: n + 1, idx, owner: null, target_ms: null, holder: null, retry: false };
    }
    case 'rw_td_pick': {
      tdRooms += 1;
      const door = Number(body.p_door);
      const out = { ...tdRun(), pass: true, door, hell: (door + 1) % 3 };
      if (tdRooms >= 5) out.region = { result: tdRooms === 5 ? 'claim' : 'raise', idx: 13, team: 'seoul', rooms: tdRooms, need: 5, prev_team: null, prev_rooms: null, prev_name: null };
      return out;
    }
    case 'rw_board_save': return true;
    case 'rw_board_away': return { over: false, left: false };
    case 'rw_board_finish': { const g = String(body.p_run).slice(3), idx = playIdx(g); finished[g] = (body.p_steps as unknown[]).length; return { over: true, left: false, ended: 'clear', result: 'clear', ms: 184_300, flag: null, region: { result: 'claim', idx, team: 'seoul', prev_team: null, ms: 184_300, prev_ms: null } }; }
    case 'my_wallet': return { pieces: 3, tokens: 0, black_pieces: 0 };
    default: return null;
  }
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(NOW / 1000) + 3600 * 20;
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, role: 'authenticated', aud: 'authenticated', exp, email: USER.email })}.sig`;
const SESSION = { access_token: token, refresh_token: 'mock-refresh', token_type: 'bearer', expires_in: 21600, expires_at: exp, user: USER };

const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
const log: string[] = [];
async function context(width: number, height: number) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: mobile, isMobile: mobile });
  await ctx.clock.install({ time: NOW });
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
    localStorage.setItem('rw-howto-seen', 'fog,slither,td,lightup,nonogram,snug,colorlink,hexslither');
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
const settle = async (page) => { await page.addStyleTag({ content: 'nextjs-portal{display:none}' }).catch(() => {}); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1200); await dismiss(page); };
const shot = async (page, name, opts = {}) => { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${name}.png`, ...opts }); log.push(`shot ${name}.png`); };
const GAMES = ['lightup', 'nonogram', 'snug', 'colorlink', 'hexslither'];
for (const [w, h, tag] of [[360, 780, 'm360'], [1440, 900, 'd1440']] as const) {
  if (process.env.ONLY && process.env.ONLY !== tag) continue;
  const ctx = await context(w, h);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`PAGE ERROR ${tag} ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|WebSocket/.test(m.text())) log.push(`console ${tag} ${m.text().slice(0, 1600)}`); });
  if (PART.includes('map')) {
    await page.goto(`${BASE}/ko/region-war`); await settle(page);
    await shot(page, `${tag}-01-머리그림`);
    await page.locator('[role="grid"]').scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('[role="grid"]')?.scrollIntoView({ block: 'center' }));
    await shot(page, `${tag}-02-지도`);
    const hard = cells.findIndex((c) => c[11] && !c[1]);
    await page.locator('[role="grid"] button').nth(hard).click(); await page.waitForTimeout(500);
    await page.locator('[data-testid="rw-cell"]').scrollIntoViewIfNeeded(); await shot(page, `${tag}-03-3점칸-카드`);
    await page.locator('#rw-rules').scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById('rw-rules')?.scrollIntoView()); await shot(page, `${tag}-04-규칙`);
    await page.screenshot({ path: `${OUT}/${tag}-05-전체.png`, fullPage: true });
    await page.goto(`${BASE}/en/region-war`); await settle(page); await shot(page, `${tag}-06-영어`);
  }
  if (PART.includes('play')) for (const g of GAMES) {
    await page.goto(`${BASE}/ko/region-war`); await settle(page);
    if (tag === 'm360') await page.evaluate(() => localStorage.setItem('rw-howto-seen', ''));
    const idx = playIdx(g);
    await page.locator('[role="grid"] button').nth(idx).click(); await page.waitForTimeout(400);
    await page.locator('[data-testid="rw-cell"] button').filter({ has: page.locator('svg.lucide-swords') }).first().click(); await page.waitForTimeout(900);
    if (tag === 'm360') {
      await shot(page, `${tag}-10-${g}-하는법`);
      await page.locator('[data-testid="rw-howto"] button').filter({ has: page.locator('svg.lucide-swords') }).first().click();
    }
    await page.waitForTimeout(1600); await dismiss(page);
    if (await page.locator('[data-testid="rw-board-play"]').count() === 0) { log.push(`NO BOARD ${tag} ${g}`); continue; }
    await shot(page, `${tag}-11-${g}-시작`);
  }
  if (PART.includes('home')) {
    await page.goto(`${BASE}/ko`); await settle(page);
    await page.evaluate(() => { const a = document.querySelector('a[href*="region-war"]')?.closest('[class*="snap-x"]') as HTMLElement | null; const c = a?.querySelector('a[href*="region-war"]') as HTMLElement | null; if (a && c) a.scrollLeft = c.offsetLeft - a.offsetLeft; });
    await page.waitForTimeout(900); await shot(page, `${tag}-20-홈-배너`);
    await page.goto(`${BASE}/ko/games`); await settle(page);
    const card = page.locator('[data-testid="pt-region-banner"]').first();
    if (await card.count()) { await card.scrollIntoViewIfNeeded(); await shot(page, `${tag}-21-게임목록-배너`); }
  }
  if (PART.includes('icons') && tag === 'd1440') {
    await page.goto(`${BASE}/ko/rw-icon-sheet-tmp`); await settle(page);
    await page.locator('#sheet').screenshot({ path: `${OUT}/30-아이콘-비교.png` }); log.push('shot icons');
    for (const l of ['ny27-ko', 'ny27-en', 'ko', 'en']) await page.locator(`#og-${l}`).screenshot({ path: `${OUT}/og-${l}.jpg`, type: 'jpeg', quality: 88 });
  }
  await ctx.close();
}
await browser.close();
console.log(log.filter((l) => !l.startsWith('rpc ')).join('\n'));
console.log('rpcs:', [...new Set(log.filter((l) => l.startsWith('rpc ')).map((l) => l.slice(4)))].join(', '));
