// Service worker: makes the site installable as an app (some Android browsers still require one) and shows push
// notifications. It deliberately caches nothing — every request goes to the network, so deploys show up immediately.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

// ── push ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The words come ready in the device's language (src/lib/push/text.ts): i message id · k kind · t title · b body ·
// u address · l language · a buttons. /api/push/* passes the taps on (src/app/api/push/[act]/route.ts).
const post = (act, body) => fetch(`/api/push/${act}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
const LOOK = { icon: '/icons/icon-192.png', badge: '/icons/badge-96.png' };

self.addEventListener('push', (event) => {
  let m = null;
  try { m = event.data ? event.data.json() : null; } catch { /* not ours: say something plain, a push must show one */ }
  if (!m || typeof m.t !== 'string') m = { i: '', k: '', t: 'PUZZLTHINK', b: '새 소식이 있어요.', u: '/ko', l: 'ko', a: [] };
  event.waitUntil(self.registration.showNotification(m.t, {
    ...LOOK, body: m.b, lang: m.l, tag: m.i || 'puzzlthink', actions: Array.isArray(m.a) ? m.a : [], data: { i: m.i, k: m.k, u: m.u, l: m.l },
  }));
});

/** Brings the page forward if it is open already; never moves an open tab somewhere else (a game may be running in it). */
async function open(path) {
  const url = new URL(path || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  const at = (href) => { const u = new URL(href); return u.pathname + u.search; };
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
    if (at(c.url) === url.pathname + url.search) { try { await c.focus(); return; } catch { break; } }
  }
  await self.clients.openWindow(url.href);
}

/** 「광고성 정보 수신거부」: stops both ad kinds (new games, next episodes); works without opening the site or signing in, and answers with who, when and the result. */
async function refuse(d) {
  const en = d.l === 'en'; let at = null;
  try { const r = await post('stop', { key: d.i, kind: 'ads', locale: d.l }).then((x) => x.json()); if (r && r.ok) at = new Date(r.at); } catch { /* told below */ }
  const day = at && at.toLocaleDateString(en ? 'en-US' : 'ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
  await self.registration.showNotification(
    at ? (en ? 'Advertising messages stopped' : '광고성 정보 수신거부 처리 결과') : (en ? 'That did not go through' : '수신거부를 처리하지 못했어요'),
    { ...LOOK, lang: d.l, tag: 'push-refused', data: { i: '', k: '', u: `/${en ? 'en' : 'ko'}/notifications?m=${encodeURIComponent(d.i || '')}`, l: d.l },
      body: at ? (en ? `PUZZLTHINK: your refusal of advertising messages was processed on ${day}.` : `PUZZLTHINK: ${day}에 광고성 정보 수신거부가 처리됐어요.`)
        : (en ? 'Tap to turn it off on the settings page.' : '눌러서 알림 설정에서 꺼 주세요.') });
}

self.addEventListener('notificationclick', (event) => {
  const d = event.notification.data || {};
  event.notification.close();
  if (event.action === 'off') { event.waitUntil(refuse(d)); return; }
  const go = event.action === 'set' ? `/${d.l === 'en' ? 'en' : 'ko'}/notifications?m=${encodeURIComponent(d.i || '')}` : d.u;
  event.waitUntil(Promise.all([open(go), d.i && event.action !== 'set' ? post('opened', { m: d.i }).catch(() => {}) : null]));
});

// The browser renewed its push address: the member's settings move along with it.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const old = event.oldSubscription;
    if (!old) return; // the site registers this device again on the next visit
    const now = event.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: old.options.applicationServerKey });
    const j = now.toJSON();
    await post('swap', { old: old.endpoint, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  })().catch(() => {}));
});
