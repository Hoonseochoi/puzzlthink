// Web push: the encryption against the RFC 8291 example, the VAPID signature, the words and links, and the sending loop.
// Run: node --test scripts/push/push.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encrypt, fromB64, sendPush, toB64, vapid } from '../../src/lib/push/send.ts';
import { compose, PUSH_GAMES, type PushItem } from '../../src/lib/push/text.ts';
import { allowed, readKeys, runPush } from '../../src/lib/push/run.ts';

const ID = '11111111-2222-3333-4444-555555555555';
const UA = { pub: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };

test('aes128gcm body equals the RFC 8291 section 5 example', async () => {
  const body = await encrypt('When I grow up, I want to be a watermelon', UA.pub, UA.auth, {
    pub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
    priv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  });
  assert.equal(toB64(body), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('every message has its own key and salt', async () => {
  const [a, b] = await Promise.all([encrypt('x', UA.pub, UA.auth), encrypt('x', UA.pub, UA.auth)]);
  assert.notEqual(toB64(a.slice(0, 86)), toB64(b.slice(0, 86)));
});

const newKeys = async () => {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  return { pair: k, keys: { pub: toB64(raw), priv: (await crypto.subtle.exportKey('jwk', k.privateKey)).d!, token: 'x'.repeat(40) } };
};
test('the VAPID token is signed by the key it names and expires within a day', async () => {
  const { pair, keys } = await newKeys(); const now = Date.now();
  const h = await vapid(keys, 'https://fcm.googleapis.com', now);
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(h)!;
  const [head, claims, sig] = jwt.split('.');
  assert.equal(k, keys.pub);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, fromB64(sig), new TextEncoder().encode(`${head}.${claims}`)));
  const c = JSON.parse(new TextDecoder().decode(fromB64(claims)));
  assert.equal(c.aud, 'https://fcm.googleapis.com');
  assert.ok(c.exp * 1000 > now && c.exp * 1000 < now + 24 * 3600e3 && c.sub.startsWith('https://'));
});
test('answers of the push service', async () => {
  const dev = { id: 'd', e: 'https://fcm.googleapis.com/fcm/send/abc', p: UA.pub, a: UA.auth, l: 'ko' };
  let headers: Record<string, string> = {};
  const to = (status: number) => (async (_: string, init: RequestInit) => { headers = init.headers as Record<string, string>; return new Response(null, { status }); }) as unknown as typeof fetch;
  const o = { id: ID, ttl: 77, auth: async () => 'vapid t' };
  assert.equal(await sendPush(dev, '{}', { ...o, fetch: to(201) }), 'ok');
  assert.equal(headers.TTL, '77'); assert.ok(headers.Topic.length <= 32);
  for (const s of [404, 410]) assert.equal(await sendPush(dev, '{}', { ...o, fetch: to(s) }), 'gone');
  for (const s of [400, 403, 429, 500]) assert.equal(await sendPush(dev, '{}', { ...o, fetch: to(s) }), 'fail');
  assert.equal(await sendPush(dev, '{}', { ...o, fetch: (async () => { throw new Error('down'); }) as unknown as typeof fetch }), 'fail');
  let called = false;
  assert.equal(await sendPush({ ...dev, e: 'https://evil.example/x' }, '{}', { ...o, fetch: (async () => { called = true; return new Response(); }) as unknown as typeof fetch }), 'gone');
  assert.equal(called, false);
});

const steal = (game: string, map: string): PushItem => ({ t: 'steal', game, map });
test('words and links', () => {
  const one = compose(ID, [steal('masyu', 'ab12')], 'ko');
  assert.deepEqual([one.t, one.u, one.k], ['맵을 뺏겼어요', '/ko/masyu?mode=beat&board=ab12#play', 'steal']);
  assert.equal(compose(ID, [steal('masyu', 'ab12')], 'en').u, '/en/masyu?mode=beat&board=ab12#play');
  const many = compose(ID, [steal('kenken', 'k1'), steal('masyu', 'm1'), steal('masyu', 'm2'), steal('kakuro', 'x'), steal('hitori', 'h')], 'ko');
  assert.equal(many.t, '맵 5개를 뺏겼어요'); assert.match(many.b, /켄켄 1개, 마슈 2개, 카쿠로 1개 외 1개/); assert.match(many.u, /kenken/);
  const all = compose(ID, [{ t: 'daily', game: 'puzzle_cube' }, { t: 'closing', hour: 22 }, steal('parking', '31')], 'ko');
  assert.equal(all.u, '/ko/parking?lot=31#play'); assert.match(all.b, /지역대전이 오늘 밤 10시에 끝나요\.\n오늘의 큐브가 열렸어요\./);
  assert.equal(compose(ID, [{ t: 'closing', hour: 0 }], 'ko').t, '지역대전이 오늘 밤 12시에 끝나요');
  assert.match(compose(ID, [{ t: 'result', place: 2 }], 'en').b, /2nd/);
  assert.equal(compose(ID, [steal('masyu', '../../x?y')], 'ko').u, '/ko/records');
  for (const g of Object.keys(PUSH_GAMES)) for (const l of ['ko', 'en']) assert.match(compose(ID, [steal(g, '7')], l).u, new RegExp(`^/${l}/[a-z-]+\\?[^#]*7#play$`));
});
test('advertising: (광고) in title and body, sender, contact, and the refusal button', () => {
  for (const kind of ['news', 'episode'] as const) for (const locale of ['ko', 'en'] as const) {
    const r = compose(ID, [{ t: 'renew', kind, since: '2027-01-01' }], locale);
    assert.equal(r.k, kind); assert.equal(/퍼즐 크라임|Puzzle Crime/.test(r.b), kind === 'episode');
  }
  const item: PushItem = { t: 'news', ko: ['새 게임', '내용'], en: ['New game', 'Body'], path: '/puzzle-cube', contact: '02-000-0000' };
  for (const l of ['ko', 'en']) {
    const m = compose(ID, [item], l);
    assert.ok(m.t.startsWith('(광고) ') && m.b.startsWith('(광고) PUZZLTHINK 02-000-0000\n'));
    assert.deepEqual(m.a.map((x) => x.action), ['off']); assert.equal(m.k, 'news');
  }
  assert.equal(compose(ID, [item], 'ko').a[0].title, '광고성 정보 수신거부');
  const renew = compose(ID, [{ t: 'renew', since: '2026-12-25' }], 'ko');
  assert.match(renew.b, /2026년 12월 25일/); assert.ok(!renew.t.includes('(광고)')); assert.equal(renew.a[0].action, 'off');
  assert.ok(new TextEncoder().encode(JSON.stringify(compose(ID, Array.from({ length: 300 }, (_, i) => steal('masyu', String(i))), 'ko'))).length < 3000);
});

test('the loop reports every message and stops when nothing is left', async () => {
  const dev = (id: string) => ({ id, e: id, p: '', a: '', l: 'ko' });
  const batches = [[{ m: 'a', items: [], ttl: 1, devices: [dev('ok'), dev('gone')] }, { m: 'b', items: [], ttl: 1, devices: [dev('fail')] }, { m: 'c', items: [], ttl: 1, devices: [] }], []];
  const done: unknown[] = [];
  const n = await runPush({ claim: async () => batches.shift()!, done: async (r) => { done.push(...r); }, compose, now: () => 0,
    send: async (d) => { if (d.id === 'fail') throw new Error('x'); return d.id as 'ok' | 'gone'; } });
  assert.equal(n, 1);
  assert.deepEqual(done, [{ m: 'a', ok: true, gone: ['gone'] }, { m: 'b', ok: false, gone: [] }, { m: 'c', ok: false, gone: [] }]);
});
test('the wake-up call needs the token', async () => {
  const token = 'k'.repeat(43);
  assert.ok(await allowed(`Bearer ${token}`, token)); assert.ok(!(await allowed(null, token))); assert.ok(!(await allowed(`Bearer ${token}x`, token)));
  assert.equal(readKeys(undefined), null); assert.equal(readKeys('{"pub":"a"}'), null);
});
