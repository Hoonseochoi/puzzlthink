// Who sent a room message. Realtime broadcast and presence carry whatever the sender writes, so every room message
// is signed: each browser keeps an ECDSA P-256 key, and its room id is a hash of the public key. A message proves its
// sender when the key hashes to the claimed id and the signature checks out, so nobody can act under another id.
//
// The key belongs to one account (or to nobody, signed out). Switching accounts makes a new key, so a room id never
// changes hands. A signed-in browser binds its key to its account on the server (`room_key_bind`), and the others
// read the account from there (`room_key_owner`), never from what a peer says about itself.
import { getSupabase } from './supabase';

const KEY = 'puzzlthink_room_key';
type Stored = { pub: string; priv: JsonWebKey; uid?: string; bound?: boolean };

export type RoomIdentity = { id: string; pk: string; uid?: string; sign: (text: string) => Promise<string> };

const enc = new TextEncoder();
const b64 = (bytes: ArrayBuffer | Uint8Array) => {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let text = '';
  for (const byte of view) text += String.fromCharCode(byte);
  return btoa(text);
};
const unb64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const ALG = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIG = { name: 'ECDSA', hash: 'SHA-256' } as const;

export const signingReady = () => typeof crypto !== 'undefined' && !!crypto.subtle;

const ids = new Map<string, Promise<string>>();
/** The room id of a public key: "k" + 22 base64url characters of its SHA-256 (132 bits). */
export function idOf(pk: string): Promise<string> {
  let id = ids.get(pk);
  if (!id) {
    id = crypto.subtle.digest('SHA-256', unb64(pk)).then((hash) => `k${b64(hash).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22)}`);
    ids.set(pk, id);
  }
  return id;
}

const publicKeys = new Map<string, Promise<CryptoKey>>();
/** Whether `sig` is the key `pk`'s signature of `text`. Never throws. */
export async function verify(pk: string, sig: string, text: string): Promise<boolean> {
  try {
    let key = publicKeys.get(pk);
    if (!key) {
      key = crypto.subtle.importKey('raw', unb64(pk), ALG, false, ['verify']);
      publicKeys.set(pk, key);
      if (publicKeys.size > 256) publicKeys.delete(publicKeys.keys().next().value!);
    }
    return await crypto.subtle.verify(SIG, await key, unb64(sig), enc.encode(text));
  } catch {
    return false;
  }
}

const read = (): Stored | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = (value: Stored) => { try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage optional: the key lives for this page */ } };

async function makeStored(uid?: string): Promise<Stored> {
  const pair = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), priv: await crypto.subtle.exportKey('jwk', pair.privateKey), ...(uid ? { uid } : {}) };
}

let current: { uid: string | undefined; identity: Promise<RoomIdentity> } | null = null;

/**
 * This browser's room identity for the signed-in account (`uid`), or for nobody when signed out.
 * A key made signed out is taken over by the first account that signs in; any other change of account makes a new key.
 */
export function roomIdentity(uid: string | undefined): Promise<RoomIdentity> {
  if (current && current.uid === uid) return current.identity;
  const identity = (async () => {
    let stored = read();
    const fits = stored && stored.pub && stored.priv && (stored.uid === uid || (!stored.uid && !!uid));
    if (!fits) stored = await makeStored(uid);
    else if (uid && !stored!.uid) stored = { ...stored!, uid, bound: false };
    write(stored!);
    const privateKey = await crypto.subtle.importKey('jwk', stored!.priv, ALG, false, ['sign']);
    const id = await idOf(stored!.pub);
    if (uid && !stored!.bound) {
      const supabase = getSupabase();
      supabase?.rpc('room_key_bind', { p_key: id }).then(({ data, error }) => {
        if (!error && data === true) { const now = read(); if (now?.pub === stored!.pub) write({ ...now, bound: true }); }
      });
    }
    return { id, pk: stored!.pub, uid, sign: async (text: string) => b64(await crypto.subtle.sign(SIG, privateKey, enc.encode(text))) };
  })();
  current = { uid, identity };
  identity.catch(() => { if (current?.identity === identity) current = null; });
  return identity;
}

/** The accounts that bound these room ids (ids bound by more than one account, or by none, are left out). */
export async function roomKeyOwners(keys: string[]): Promise<Map<string, string>> {
  const supabase = getSupabase();
  const owners = new Map<string, string>();
  if (!supabase || !keys.length) return owners;
  const { data, error } = await supabase.rpc('room_key_owner', { p_keys: keys.slice(0, 16) });
  if (error || !Array.isArray(data)) return owners;
  for (const row of data as { key: string; uid: string }[]) if (typeof row?.key === 'string' && typeof row.uid === 'string') owners.set(row.key, row.uid);
  return owners;
}

/** What a signature covers: the channel, the event, the sender, its sequence number and the body as sent. */
export const signedText = (topic: string, event: string, from: string, n: number, body: string) => `${topic}\n${event}\n${from}\n${n}\n${body}`;

export type Envelope = { from: string; pk: string; n: number; b: string; sig: string };

/** A signed message as it goes over the channel. `n` must grow with every message this browser sends. */
export async function sealEnvelope(identity: RoomIdentity, topic: string, event: string, n: number, body: unknown): Promise<Envelope> {
  const b = JSON.stringify(body ?? {});
  return { from: identity.id, pk: identity.pk, n, b, sig: await identity.sign(signedText(topic, event, identity.id, n, b)) };
}

/** The sender and body of a signed message, or null when it is unsigned, signed by another key, or altered. */
export async function openEnvelope<T>(topic: string, event: string, payload: unknown): Promise<{ from: string; n: number; body: T } | null> {
  const p = payload as Partial<Envelope> | null;
  if (!p || typeof p.from !== 'string' || typeof p.pk !== 'string' || typeof p.b !== 'string' || typeof p.sig !== 'string' || typeof p.n !== 'number') return null;
  if (p.b.length > 200_000 || (await idOf(p.pk).catch(() => '')) !== p.from) return null;
  if (!(await verify(p.pk, p.sig, signedText(topic, event, p.from, p.n, p.b)))) return null;
  try { return { from: p.from, n: p.n, body: JSON.parse(p.b) as T }; } catch { return null; }
}
