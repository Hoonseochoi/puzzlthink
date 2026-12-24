// Web Push from the Worker with WebCrypto only: the VAPID header (RFC 8292) and the aes128gcm body (RFC 8291 / 8188).
// Checked against the RFC 8291 example in scripts/push/push.test.ts. No imports, nothing at module top level but constants.

/** The Worker secret PUSH_KEYS (scripts/push/push.sh keys): the VAPID pair as base64url, and the token of /api/push/run. */
export type PushKeys = { pub: string; priv: string; token: string };
export type PushDevice = { id: string; e: string; p: string; a: string; l: string };
type Bytes = Uint8Array<ArrayBuffer>;

const SUBJECT = 'https://www.puzzlthink.com/contact';
const JWT_SECONDS = 12 * 3600; // push services refuse more than 24 h
const RECORD = 4096;
/** The push services browsers use (push_endpoint_ok in the database says the same). */
const SERVICE = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9.-]+\.)?push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

const text = (s: string) => new TextEncoder().encode(s) as Bytes;
export function fromB64(s: string): Bytes {
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
export function toB64(b: Uint8Array | ArrayBuffer): string {
  let s = '';
  for (const x of b instanceof Uint8Array ? b : new Uint8Array(b)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function join(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** The private key as WebCrypto wants it: x and y come from the public key (0x04 | x | y). */
const jwk = (pub: string, priv: string): JsonWebKey => {
  const p = fromB64(pub);
  return { kty: 'EC', crv: 'P-256', x: toB64(p.slice(1, 33)), y: toB64(p.slice(33, 65)), d: priv, ext: true };
};

/** `Authorization` for one push service (`origin`), good for twelve hours. */
export async function vapid(keys: PushKeys, origin: string, now: number): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', jwk(keys.pub, keys.priv), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (o: object) => toB64(text(JSON.stringify(o)));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: origin, exp: Math.floor(now / 1000) + JWT_SECONDS, sub: SUBJECT })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text(head));
  return `vapid t=${head}.${toB64(sig)}, k=${keys.pub}`;
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, bytes: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/** The body for one device. `fixed` is for the test vector only: every real message gets its own key pair and salt. */
export async function encrypt(plain: string, p256dh: string, auth: string, fixed?: { pub: string; priv: string; salt: string }): Promise<Bytes> {
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const theirs = fromB64(p256dh);
  const theirKey = await crypto.subtle.importKey('raw', theirs, curve, false, []);
  let mine: CryptoKey; let minePub: Bytes;
  if (fixed) {
    mine = await crypto.subtle.importKey('jwk', jwk(fixed.pub, fixed.priv), curve, false, ['deriveBits']);
    minePub = fromB64(fixed.pub);
  } else {
    const pair = await crypto.subtle.generateKey(curve, true, ['deriveBits']) as CryptoKeyPair;
    mine = pair.privateKey;
    minePub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer);
  }
  const salt = fixed ? fromB64(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey } as EcdhKeyDeriveParams, mine, 256));
  const ikm = await hkdf(fromB64(auth), shared, join(text('WebPush: info\0'), theirs, minePub), 32);
  const cek = await hkdf(salt, ikm, text('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, text('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(text(plain), new Uint8Array([2]))));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, RECORD);
  return join(salt, size, new Uint8Array([minePub.length]), minePub, sealed);
}

/** ok: taken by the push service · gone: this device no longer exists (404/410) · fail: anything else. */
export type Sent = 'ok' | 'gone' | 'fail';
export async function sendPush(device: PushDevice, payload: string, o: { id: string; ttl: number; auth: (origin: string) => Promise<string>; fetch?: typeof fetch }): Promise<Sent> {
  if (!SERVICE.test(device.e)) return 'gone';
  try {
    const res = await (o.fetch ?? fetch)(device.e, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: await o.auth(new URL(device.e).origin), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
        // a second try of the same message replaces the first one if the device has not fetched it yet
        TTL: String(o.ttl), Urgency: 'normal', Topic: o.id.replace(/-/g, '').slice(0, 32),
      },
      body: await encrypt(payload, device.p, device.a),
    });
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) return 'gone';
    if (res.status >= 200 && res.status < 300) return 'ok';
    console.warn(`push: ${new URL(device.e).host} answered ${res.status}`);
    return 'fail';
  } catch (e) {
    console.warn(`push: ${e instanceof Error ? e.name : 'error'}`);
    return 'fail';
  }
}
