// Proof that 회원탈퇴 blocks sign-in on the real servers: throwaway Postgres, GoTrue and PostgREST containers of the
// same versions as the live stack, with a stand-in identity provider (the real one, Google, signs its own tokens).
//   node scripts/withdrawal/stack-proof.mjs          run the checks, then remove everything
//   node scripts/withdrawal/stack-proof.mjs --keep   leave the stack up on http://localhost:18400 for a browser check
// Never touches the live database: it reads the public schema (no rows) of ms_test and uses its own containers.
// The stand-in is registered as `keycloak`; `google` is rewritten to it on the way in, so the site can be pointed here.
import { execFileSync } from 'node:child_process';
import { createHash, createHmac, createSign, generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const KEEP = process.argv.includes('--keep');
const PORT = 18400, BASE = `http://localhost:${PORT}`, SITE = process.env.SITE ?? 'http://localhost:3177';
const DB = 'wd-proof-db', AUTH = 'wd-proof-auth', REST = 'wd-proof-rest', NET = 'wd-proof-net';
const IDP = `http://host.docker.internal:${PORT}/idp`, CLIENT = 'wd-proof-client';
const root = new URL('../../', import.meta.url).pathname;
const pass = randomBytes(12).toString('hex'), secret = randomBytes(32).toString('hex');
const docker = (args, input) => execFileSync('docker', args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const psql = (sql, user = 'postgres') => docker(['exec', '-i', DB, 'psql', '-U', user, '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'], sql).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn) => { for (let i = 0; i < 120; i++) { try { if (await fn()) return; } catch { /* not yet */ } await sleep(500); } throw new Error(`${what} did not come up`); };
const cleanup = () => { for (const c of [REST, AUTH, DB]) try { docker(['rm', '-f', c]); } catch { /* not there */ } try { docker(['network', 'rm', NET]); } catch { /* not there */ } };

// --- tokens and the stand-in identity provider
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const anonBody = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: 'anon', iss: 'wd-proof', exp: 4102444800 })}`;
const ANON = `${anonBody}.${createHmac('sha256', secret).update(anonBody).digest('base64url')}`;
const idToken = (email, nonce) => {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'RS256', kid: 'k1', typ: 'JWT' })}.${b64({ iss: IDP, aud: CLIENT, sub: `sub-${email}`, email, email_verified: true, name: 'Test Player', iat: now, exp: now + 600, ...(nonce ? { nonce } : {}) })}`;
  return `${body}.${createSign('RSA-SHA256').update(body).sign(privateKey, 'base64url')}`;
};
let redirectEmail = 'redirect@example.com';
const json = (res, body, status = 200) => { res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(JSON.stringify(body)); };
const targets = { '/auth/v1': 'http://localhost:18401', '/rest/v1': 'http://localhost:18402' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  const chunks = []; for await (const c of req) chunks.push(c);
  let body = Buffer.concat(chunks);
  if (url.pathname === '/idp/.well-known/openid-configuration') return json(res, { issuer: IDP, authorization_endpoint: `${IDP}/protocol/openid-connect/auth`, token_endpoint: `${IDP}/protocol/openid-connect/token`, jwks_uri: `${IDP}/jwks`, id_token_signing_alg_values_supported: ['RS256'] });
  if (url.pathname === '/idp/jwks') return json(res, { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', use: 'sig', alg: 'RS256' }] });
  if (url.pathname === '/idp/token-for') return json(res, { credential: idToken(url.searchParams.get('email'), url.searchParams.get('nonce')) });
  if (url.pathname === '/idp/next-redirect') { redirectEmail = url.searchParams.get('email'); return json(res, { ok: true }); }
  if (url.pathname.endsWith('/openid-connect/auth')) { res.writeHead(302, { location: `${url.searchParams.get('redirect_uri')}?code=c1&state=${encodeURIComponent(url.searchParams.get('state'))}` }); return res.end(); }
  if (url.pathname.endsWith('/openid-connect/token')) return json(res, { access_token: 'x', token_type: 'bearer', expires_in: 600, id_token: idToken(redirectEmail) });
  if (url.pathname.endsWith('/openid-connect/userinfo')) return json(res, { sub: `sub-${redirectEmail}`, email: redirectEmail, email_verified: true, name: 'Test Player' });
  if (url.pathname === '/auth/v1/settings') return json(res, { external: { google: true } });
  const prefix = Object.keys(targets).find((p) => url.pathname.startsWith(p));
  if (!prefix) return json(res, { error: 'not here' }, 404);
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (url.searchParams.get('provider') === 'google') url.searchParams.set('provider', 'keycloak');
  if (url.searchParams.get('grant_type') === 'id_token') body = Buffer.from(JSON.stringify({ ...JSON.parse(body), provider: 'keycloak' }));
  const headers = { ...req.headers }; delete headers.host; delete headers['content-length']; delete headers.connection; delete headers['accept-encoding']; delete headers.origin;
  if (prefix === '/rest/v1' && !headers.authorization) headers.authorization = `Bearer ${ANON}`;
  try {
    const r = await fetch(targets[prefix] + url.pathname.slice(prefix.length) + url.search, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body, redirect: 'manual' });
    const out = Object.fromEntries([...r.headers].filter(([k]) => !/^(access-control|content-encoding|content-length|transfer-encoding|connection)/.test(k)));
    if (out.location) out.location = out.location.replace('http://host.docker.internal:', 'http://localhost:'); // a browser follows it too
    res.writeHead(r.status, { ...out, ...cors }); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { json(res, { error: String(e) }, 502); }
});

// --- the stack
async function up() {
  cleanup();
  await new Promise((ok, no) => server.once('error', no).listen(PORT, ok));
  docker(['network', 'create', NET]);
  docker(['run', '-d', '--name', DB, '--network', NET, '-e', `POSTGRES_PASSWORD=${pass}`, 'supabase/postgres:17.6.1.136']);
  // The image restarts once while it sets itself up: ready means a query over TCP works.
  await until('postgres', () => docker(['exec', '-e', `PGPASSWORD=${pass}`, DB, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-Atc', 'select 1']).trim() === '1');
  psql(`alter role authenticator password '${pass}'; alter role supabase_auth_admin password '${pass}';`, 'supabase_admin');
  const env = { GOTRUE_API_HOST: '0.0.0.0', GOTRUE_API_PORT: '9999', API_EXTERNAL_URL: `${BASE}/auth/v1`, GOTRUE_DB_DRIVER: 'postgres', GOTRUE_DB_DATABASE_URL: `postgres://supabase_auth_admin:${pass}@${DB}:5432/postgres`, GOTRUE_SITE_URL: SITE, GOTRUE_URI_ALLOW_LIST: `${SITE}/**`, GOTRUE_JWT_SECRET: secret, GOTRUE_JWT_EXP: '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_DISABLE_SIGNUP: 'false', GOTRUE_EXTERNAL_EMAIL_ENABLED: 'false', GOTRUE_RATE_LIMIT_TOKEN_REFRESH: '1000', GOTRUE_EXTERNAL_KEYCLOAK_ENABLED: 'true', GOTRUE_EXTERNAL_KEYCLOAK_CLIENT_ID: CLIENT, GOTRUE_EXTERNAL_KEYCLOAK_SECRET: 's', GOTRUE_EXTERNAL_KEYCLOAK_URL: IDP, GOTRUE_EXTERNAL_KEYCLOAK_REDIRECT_URI: `${BASE}/auth/v1/callback` };
  docker(['run', '-d', '--name', AUTH, '--network', NET, '-p', '127.0.0.1:18401:9999', ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), 'supabase/gotrue:v2.197.0']);
  await until('gotrue', async () => (await fetch('http://localhost:18401/health')).ok);
  const schema = docker(['exec', 'supabase-db', 'pg_dump', '-U', 'postgres', '-d', 'ms_test', '-s', '-n', 'public', '--no-publications', '--no-subscriptions']);
  docker(['exec', '-i', DB, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-q'], `create extension if not exists pgcrypto with schema extensions; create extension if not exists pg_trgm with schema extensions; set check_function_bodies = off;\n${schema}`);
  psql('create or replace trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();');
  psql(readFileSync(`${root}supabase/migrations/20280101002500_instant_withdrawal.sql`, 'utf8'));
  docker(['run', '-d', '--name', REST, '--network', NET, '-p', '127.0.0.1:18402:3000', '-e', `PGRST_DB_URI=postgres://authenticator:${pass}@${DB}:5432/postgres`, '-e', 'PGRST_DB_SCHEMAS=public', '-e', 'PGRST_DB_ANON_ROLE=anon', '-e', `PGRST_JWT_SECRET=${secret}`, 'postgrest/postgrest:v14.18']);
  await until('postgrest', async () => (await rest('withdrawn_gate')).status < 300);
}

// --- calls, as the site makes them
const call = async (path, { token = ANON, body, method = 'POST' } = {}) => {
  const r = await fetch(BASE + path, { method, redirect: 'manual', headers: { apikey: ANON, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, data, location: r.headers.get('location') };
};
const rest = (fn, body = {}, token) => call(`/rest/v1/rpc/${fn}`, { body, token });
const signIn = (email) => call('/auth/v1/token?grant_type=id_token', { body: { provider: 'google', id_token: idToken(email) } });
const refresh = (t) => call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: t } });
const verifier = randomBytes(40).toString('hex'), challenge = createHash('sha256').update(verifier).digest('base64url');
/** The redirect sign-in as far as the address the browser is sent back to. */
const redirectSignIn = async (email) => {
  redirectEmail = email;
  let r = await call(`/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(`${SITE}/ko`)}&code_challenge=${challenge}&code_challenge_method=s256`, { method: 'GET' });
  for (let i = 0; i < 3 && r.location && !r.location.startsWith(SITE); i++) r = await call(r.location.replace(BASE, ''), { method: 'GET' });
  return r.location ?? `HTTP ${r.status} ${JSON.stringify(r.data)}`;
};
const exchange = (code) => call('/auth/v1/token?grant_type=pkce', { body: { auth_code: code, code_verifier: verifier } });

let good = 0, all = 0;
const check = (name, ok, seen = '') => { all++; if (ok) good++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${seen ? `  [${seen}]` : ''}`); };
const brief = (r) => `${r.status} ${r.data?.error_code ?? r.data?.code ?? ''} ${r.data?.msg ?? r.data?.message ?? ''}`.trim();

async function checks() {
  const a = (await signIn('a@example.com')).data, a2 = (await signIn('a@example.com')).data, b = (await signIn('b@example.com')).data;
  const uid = a.user?.id;
  check('A signs in on two devices, B on one', !!a.access_token && !!a2.access_token && !!b.access_token);
  await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, a.access_token);
  const code = new URL(await redirectSignIn('a@example.com')).searchParams.get('code'); // left half done
  check('A has a redirect sign-in half done', !!code);

  psql('grant execute on function public.delete_my_account(text) to authenticated;');
  check('the old button really failed through the API', (await rest('delete_my_account', { p_confirm: 'DELETE' }, b.access_token)).status >= 400, brief(await rest('delete_my_account', { p_confirm: 'DELETE' }, b.access_token)));
  psql('revoke execute on function public.delete_my_account(text) from authenticated;');

  check('a visitor cannot call withdraw_my_account', (await rest('withdraw_my_account', { p_confirm: 'WITHDRAW' })).status === 401);
  const w = await rest('withdraw_my_account', { p_confirm: 'WITHDRAW' }, a.access_token);
  check('A withdraws through the API', w.status === 200 && w.data === true, brief(w));
  check('pressing it again is harmless', (await rest('withdraw_my_account', { p_confirm: 'WITHDRAW' }, a.access_token)).data === true);

  let r = await signIn('a@example.com'); check('sign-in with an ID token (the Google button) is refused', r.status === 403 && r.data.error_code === 'user_banned', brief(r));
  const back = await redirectSignIn('a@example.com');
  check('sign-in by redirect comes back with user_banned', back.startsWith(SITE) && back.includes('error_code=user_banned') && !back.includes('code_challenge') && !/[?&]code=/.test(back), back.replace(SITE, ''));
  r = await exchange(code); check('the half-done sign-in gives no session', r.status >= 400 && !r.data.access_token, brief(r));
  r = await refresh(a.refresh_token); check('device 1 cannot renew its token', r.status === 400, brief(r));
  r = await refresh(a2.refresh_token); check('device 2 cannot renew its token', r.status === 400, brief(r));
  r = await call('/auth/v1/user', { method: 'GET', token: a.access_token }); check('the old token is refused by the sign-in server', r.status === 403, brief(r));
  r = await call('/auth/v1/logout', { token: a.access_token }); check('signing out afterwards gets an answer the browser client takes as signed out', [401, 403, 404].includes(r.status), brief(r));
  check('no session was made by any of this', psql(`select count(*) from auth.sessions where user_id = '${uid}'`) === '0');

  r = await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, a2.access_token);
  check('gate off: the old token still works on the data API (up to 1 hour)', r.status < 300, brief(r));
  psql(readFileSync(`${root}scripts/withdrawal/gate-on.sql`, 'utf8'));
  await until('the gate', async () => (await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, a2.access_token)).status === 403);
  r = await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, a2.access_token); check('gate on: the old token is refused in a function', r.status === 403 && r.data.message === 'account_withdrawn', brief(r));
  r = await call('/rest/v1/game_results', { token: a2.access_token, body: { id: crypto.randomUUID(), user_id: uid, game: 'janggi', mode: 'ai', result: 'win', detail: {} } }); check('gate on: and in a table insert', r.status === 403 && r.data.message === 'account_withdrawn', brief(r));
  r = await rest('withdraw_my_account', { p_confirm: 'WITHDRAW' }, a.access_token); check('gate on: a second press answers account_withdrawn, which the page takes as done', r.data?.message === 'account_withdrawn', brief(r));
  check('gate on: B and visitors are served', (await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, b.access_token)).status < 300 && (await rest('withdrawn_gate')).status < 300);
  psql(readFileSync(`${root}scripts/withdrawal/gate-off.sql`, 'utf8'));
  await until('the gate going off', async () => (await rest('touch_profile', { p_full_name: 'x', p_avatar_url: null }, a2.access_token)).status < 300);
  check('gate-off.sql switches it off', true);

  r = await refresh(b.refresh_token); check('B renews as usual', r.status === 200);
  psql(`select public.delete_account_data('${uid}')`);
  check('delete_account_data leaves no request behind', psql('select count(*) from public.account_withdrawals') === '0');
  r = await signIn('a@example.com'); check('the same account signs up again as a new member', r.status === 200 && r.data.user.id !== uid && !r.data.user.banned_until);
  console.log(`TOTAL ${good}/${all}`);
}

try {
  await up();
  if (KEEP) {
    console.log(`up: ${BASE}  anon key: ${ANON}`);
    await new Promise((r) => { process.once('SIGINT', r); process.once('SIGTERM', r); });
  } else await checks();
} catch (e) { console.error(String(e.stderr || e.stack || e).slice(0, 2000)); process.exitCode = 1; }
cleanup(); server.close(); server.closeAllConnections();
if (good !== all) process.exitCode = 1;
