// This device and web push: what it can do, turning it on, and letting go of it at sign-out. Browser only.
import { isPlayApp } from '@/lib/playApp';
import { getSupabase } from '@/lib/supabase';
import { anyOn, type AskNumbers, type PushKind } from './askRules';

/** push_me: the member's switches, whether this device is registered (`here`), and the numbers of push_config. */
export type PushMe = AskNumbers & Record<PushKind, boolean | null> & {
  asks: boolean; asksApp: boolean; key: string; cap: number; quietFrom: number; quietTo: number; dailyHour: number; newsAt: string | null; episodeAt: string | null; here: boolean; devices: number;
};

const IN_APP = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|FB_IAB|\bLine\/|DaumApps|everytimeApp|BAND\/|TikTok|musical_ly|Snapchat|Twitter|; wv\)/i;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
/** ok: works here · ios-install: an iPhone or iPad in Safari, where it works only from the home screen (16.4+) · none: say nothing. */
export function pushSupport(): 'ok' | 'ios-install' | 'none' {
  const ua = navigator.userAgent;
  if (IN_APP.test(ua)) return 'none';
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ok';
  if (!isIos() || !/Safari\//.test(ua) || /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return 'none';
  const v = /Version\/(\d+)\.(\d+)/.exec(ua);
  return v && Number(v[1]) * 100 + Number(v[2]) >= 1604 ? 'ios-install' : 'none';
}
export const pushDenied = () => 'Notification' in window && Notification.permission === 'denied';
const platform = () => (isPlayApp() ? 'app' : isIos() ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : 'desktop');
/** Whether notifications here can carry buttons: advertising needs its refusal button on it (Safari has none). */
export const pushButtons = () => 'Notification' in window && ((Notification as unknown as { maxActions?: number }).maxActions ?? 0) >= 1;

// Who this browser is registered for ("uid|day it was last confirmed|language"), and who it was when it was let go.
const HERE_KEY = 'puzzlthink:push-here';
const WAS_KEY = 'puzzlthink:push-was';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } };
const kstDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const within = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, new Promise<null>((done) => { window.setTimeout(() => done(null), ms); })]);

export async function currentSub(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'ok') return null;
  try { return (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) ?? null; } catch { return null; }
}

let me: { uid: string; at: number; got: Promise<PushMe | null> } | null = null;
/** The member's push state, kept for a minute. null: signed out, not reachable, or the database part is not there yet. */
export function pushMe(uid: string, fresh = false): Promise<PushMe | null> {
  if (!fresh && me && me.uid === uid && Date.now() - me.at < 60_000) return me.got;
  const got = (async () => {
    const { data, error } = await getSupabase()?.rpc('push_me', { p_endpoint: (await currentSub())?.endpoint ?? null }) ?? {};
    return error || !data ? null : data as PushMe;
  })().catch(() => null);
  me = { uid, at: Date.now(), got };
  return got;
}
/** Whether the site may speak of notifications at all here: the switches in push_config, and a browser that can. */
export const pushOffered = (m: PushMe | null): m is PushMe => !!m && m.asks && !!m.key && (!isPlayApp() || m.asksApp);

const bytes = (b64: string) => { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const sameKey = (sub: PushSubscription, key: Uint8Array) => { const k = sub.options.applicationServerKey; return !!k && k.byteLength === key.length && new Uint8Array(k).every((x, i) => x === key[i]); };

async function register(uid: string, key: string, locale: string): Promise<boolean> {
  const reg = await within(navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready), 8000);
  if (!reg) return false;
  const want = bytes(key);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub, want)) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  const j = sub.toJSON();
  const { error } = await getSupabase()?.rpc('push_on', {
    p_endpoint: sub.endpoint, p_p256dh: j.keys?.p256dh ?? '', p_auth: j.keys?.auth ?? '', p_locale: locale, p_platform: platform(), p_actions: pushButtons(),
  }) ?? { error: true };
  if (error) return false;
  write(HERE_KEY, `${uid}|${kstDay()}|${locale}`); write(WAS_KEY, null);
  return true;
}

export type Enabled = 'ok' | 'refused' | 'dismissed' | 'failed';
/** Straight from a tap only: the browser's own dialog comes from here and nowhere else. */
export async function enablePush(uid: string, key: string, locale: string): Promise<Enabled> {
  try {
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (p !== 'granted') return p === 'denied' ? 'refused' : 'dismissed';
    return await register(uid, key, locale) ? 'ok' : 'failed';
  } catch { return 'failed'; }
}

/** One switch, with the place it was turned at; the words shown go along for advertising consent. */
export async function setPush(uid: string, kind: PushKind, on: boolean, place: string, locale: string, wording?: string): Promise<boolean> {
  try {
    const { data, error } = await getSupabase()?.rpc('push_set', { p_kind: kind, p_on: on, p_place: place, p_locale: locale, p_wording: wording ?? null }) ?? { error: true, data: null };
    if (error || !data) return false;
    me = null;
    return true;
  } catch { return false; }
}

/** This device gets nothing more: at sign-out, or when somebody else signs in here. Never holds the sign-out up for long. */
export async function dropPush(): Promise<void> {
  const here = read(HERE_KEY);
  if (!here) return;
  write(HERE_KEY, null); write(WAS_KEY, here.split('|')[0]); me = null;
  await within((async () => {
    const sub = await currentSub();
    if (!sub) return;
    await Promise.allSettled([getSupabase()?.rpc('push_drop', { p_endpoint: sub.endpoint }), sub.unsubscribe()]);
  })().catch(() => {}), 2000);
}

/**
 * Once a day for a device that said yes: its address and language are confirmed (browsers renew addresses, a device not
 * seen for a year is removed). Signed out some other way, it is let go; the same member back on it is registered again.
 */
export async function touchPush(uid: string | null, locale: string): Promise<void> {
  const [who, day, lang] = (read(HERE_KEY) ?? '').split('|');
  if (who && who !== uid) await dropPush();
  if (!uid || pushSupport() !== 'ok' || Notification.permission !== 'granted') return;
  const back = who !== uid && read(WAS_KEY) === uid;
  if (who === uid ? day === kstDay() && lang === locale : !back) return;
  const m = await pushMe(uid, true);
  if (!m?.key) return;
  if (!anyOn(m)) { await dropPush(); write(WAS_KEY, null); return; } // everything is off
  try { await register(uid, m.key, locale); } catch { /* the next visit */ }
}

/** Whether a later 퍼즐 크라임 episode is open to this member already. Not reachable counts as yes: nothing is asked then. */
export async function laterEpisodeOpen(episode: string): Promise<boolean> {
  try { const { data, error } = await getSupabase()?.rpc('push_later_episode', { p_episode: episode }) ?? { error: true, data: null }; return !!error || data !== false; } catch { return true; }
}

export function countPush(event: string, place: string, kind: PushKind) {
  try { void getSupabase()?.rpc('push_count', { p_event: event, p_place: place, p_kind: kind }).then(() => {}); } catch { /* optional */ }
}
