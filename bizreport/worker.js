/* Serves the 사업보고서 files to people Cloudflare Access has let in, and to nobody else.
 * Access in front of the hostname is the real lock. This Worker checks its signed token again, so a missing or
 * broken Access rule shows a 403 page instead of the numbers. vars: TEAM (team name), AUD (application audience tag). */
let keys = null;
let keysAt = 0;

const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(bytes(s)));

async function signingKeys(team, fresh) {
  if (!keys || fresh || Date.now() - keysAt > 3600e3) {
    const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
    if (!r.ok) throw new Error('certs');
    keys = (await r.json()).keys;
    keysAt = Date.now();
  }
  return keys;
}

async function allowed(request, env) {
  if (!env.TEAM || !env.AUD) return false;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  const parts = token ? token.split('.') : [];
  if (parts.length !== 3) return false;
  const head = json(parts[0]);
  const body = json(parts[1]);
  const now = Date.now() / 1000;
  if (head.alg !== 'RS256' || body.iss !== `https://${env.TEAM}.cloudflareaccess.com`) return false;
  if (![].concat(body.aud).includes(env.AUD) || !(body.exp > now) || (body.nbf && body.nbf > now + 60)) return false;
  let jwk = (await signingKeys(env.TEAM)).find(k => k.kid === head.kid);
  if (!jwk && Date.now() - keysAt > 60e3) jwk = (await signingKeys(env.TEAM, true)).find(k => k.kid === head.kid);
  if (!jwk) return false;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
}

const HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
};

const worker = {
  async fetch(request, env) {
    const ok = await allowed(request, env).catch(() => false);
    if (!ok) return new Response('403', { status: 403, headers: { ...HEADERS, 'Content-Type': 'text/plain' } });
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};

export default worker;
