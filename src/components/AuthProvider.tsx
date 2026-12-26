"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { dropPush } from '@/lib/push/device';
import { getSupabase } from '@/lib/supabase';
import { flushPendingGame } from '@/lib/stats';
import { countJobSignIn, markUnnamedSignup, takeSignupSource } from '@/lib/signupSource';

export type AccountNoticeKind = 'withdrawn' | 'blocked';
/** What GoTrue answers for a withdrawn account. Only 회원탈퇴 sets that ban (withdraw_my_account). */
export const USER_BANNED = 'user_banned';

type AuthState = {
  user: User | null;
  ready: boolean;
  configured: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  /** Shown over any page (AccountNotice): 'withdrawn' right after 회원탈퇴, 'blocked' when a withdrawn account tries to sign in. */
  notice: AccountNoticeKind | null;
  clearNotice: () => void;
  /** 회원탈퇴 for the signed-in member (withdraw_my_account), then signed out here. False: it did not go through. */
  withdraw: () => Promise<boolean>;
  setError: (message: string) => void;
  /** The player's nickname from their profile (null until loaded or signed out). */
  nickname: string | null;
  /** Whether they have chosen it (false: ask once after sign-in). Null while loading. */
  nicknameSet: boolean | null;
  /** Members who joined before nicknames existed see their current name filled in; new members start empty. */
  prefillNickname: string | null;
  saveNickname: (name: string) => Promise<string | null>;
};

const AuthContext = createContext<AuthState>({
  user: null, ready: false, configured: false, error: null,
  signIn: async () => {}, signOut: async () => {}, clearError: () => {}, setError: () => {},
  notice: null, clearNotice: () => {}, withdraw: async () => false,
  nickname: null, nicknameSet: null, prefillNickname: null, saveNickname: async () => null,
});

const NAME_KEY = 'puzzlthink_nickname';
/** The URL hash (e.g. #play) to restore after the Google sign-in redirect. */
const AUTH_HASH_KEY = 'puzzlthink_auth_hash';
/** When nickname choice launched: members who joined before keep their current name as the default. */
const NICKNAMES_LAUNCHED = Date.parse('2026-11-17T10:44:09Z');

export const displayName = (user: User | null) =>
  (user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || '') as string;
export const avatarUrl = (user: User | null) => (user?.user_metadata?.avatar_url || user?.user_metadata?.picture || '') as string;

/** Google sign-in through Supabase Auth (PKCE). The session survives reloads. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setErrorText] = useState<string | null>(null);
  const [notice, setNotice] = useState<AccountNoticeKind | null>(null);
  const setError = useCallback((message: string) => { if (message === USER_BANNED) setNotice('blocked'); else setErrorText(message); }, []);
  const [configured, setConfigured] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) { const t = window.setTimeout(() => setReady(true), 0); return () => window.clearTimeout(t); }
    let alive = true;
    const url = new URL(window.location.href);
    const oauthError = url.searchParams.get('error_description') || url.hash.match(/error_description=([^&]+)/)?.[1];
    // Show the login button only once Google is enabled in Supabase Auth (public settings endpoint).
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    fetch(`${base}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => r.json())
      .then((settings) => { if (alive) setConfigured(Boolean(settings?.external?.google)); })
      .catch(() => {});
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session) setConfigured(true);
      setUser(data.session?.user ?? null);
      setReady(true);
      if (oauthError) setError(url.searchParams.get('error_code') === USER_BANNED || url.hash.includes(`error_code=${USER_BANNED}`) ? USER_BANNED : decodeURIComponent(oauthError.replace(/\+/g, ' ')));
      // Drop the one-time OAuth parameters from the address bar.
      if (url.searchParams.has('code') || oauthError) {
        ['code', 'error', 'error_code', 'error_description', 'state'].forEach((k) => url.searchParams.delete(k));
        // The redirect cannot carry the hash (Supabase appends ?code=), so put back the one saved at sign-in:
        // a player who signed in from inside a game (#play) lands in the game again, not on its entry screen.
        let hash = '';
        try { hash = sessionStorage.getItem(AUTH_HASH_KEY) ?? ''; sessionStorage.removeItem(AUTH_HASH_KEY); } catch { /* no storage */ }
        window.history.replaceState(null, '', `${url.pathname}${url.search}${hash}`);
        if (hash) window.dispatchEvent(new Event('puzzlthink:url'));
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [setError]);

  // Keep the Supabase profile fresh and count online time while a tab is visible.
  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.rpc('touch_profile', { p_full_name: displayName(user) || null, p_avatar_url: avatarUrl(user) || null }).then(({ error: e }) => {
      // Withdrawn on another device, and withdrawn_gate() is on: this one signs out now, not when its token runs out.
      if (e?.message !== 'account_withdrawn') return;
      supabase.auth.signOut({ scope: 'local' });
      setNotice('blocked');
    });
    // A game finished while signed out (sign-in prompt on the result screen) is saved now.
    flushPendingGame().then((saved) => { if (saved) window.dispatchEvent(new Event('puzzlthink:game-saved')); });
    const beat = () => { if (document.visibilityState === 'visible') supabase.rpc('track_activity', { p_seconds: 120 }).then(() => {}); };
    const timer = window.setInterval(beat, 120_000); // the server credits at most 120 s per beat
    return () => window.clearInterval(timer);
  }, [user]);

  // Signed in: the profile nickname is the name in every room (waiting rooms, games, rankings).
  const [profileName, setProfileName] = useState<{ uid: string; nickname: string | null; set: boolean; existing?: boolean } | null>(null);
  const writeRoomName = (name: string) => { try { localStorage.setItem(NAME_KEY, name.slice(0, 16)); } catch { /* storage optional */ } };
  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    // touch_profile (above) creates the row on first sign-in, so retry once if it is not there yet.
    const load = (tries: number) => supabase.from('profiles').select('nickname, nickname_set, created_at').maybeSingle().then(({ data, error }) => {
      if (!alive) return;
      if (!data && tries > 0) { window.setTimeout(() => load(tries - 1), 1200); return; }
      // A brand-new member: note which sign-in button brought them (the server keeps only the first).
      const source = takeSignupSource();
      countJobSignIn(source?.source);
      if (data?.created_at && Date.now() - new Date(data.created_at as string).getTime() < 30 * 60 * 1000) {
        supabase.rpc('set_signup_source', { p_source: source?.source ?? 'other', p_path: source?.path ?? null }).then(() => {});
      }
      // Never the Google name: rooms and rankings show the profile nickname only (generated until the member picks one).
      const nickname = (data?.nickname as string | null) ?? null;
      // Before the nickname migration there is no nickname_set column: treat as chosen (no prompt).
      const existing = !!data?.created_at && new Date(data.created_at as string).getTime() < NICKNAMES_LAUNCHED;
      setProfileName({ uid: user.id, nickname, set: error ? true : !!data?.nickname_set, existing });
      if (nickname) writeRoomName(nickname);
    });
    load(2);
    return () => { alive = false; };
  }, [user]);
  const saveNickname = useCallback(async (name: string) => {
    const supabase = getSupabase();
    const trimmed = name.trim().slice(0, 16);
    if (!supabase || !user || trimmed.length < 2) return 'invalid';
    const { error: e } = await supabase.rpc('update_profile', { p_nickname: trimmed, p_show_in_hall: null });
    if (e) return e.message;
    setProfileName({ uid: user.id, nickname: trimmed, set: true });
    writeRoomName(trimmed);
    return null;
  }, [user]);
  const mine = profileName && user && profileName.uid === user.id ? profileName : null;

  const signIn = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    markUnnamedSignup();
    const back = window.location.href.split('#')[0];
    try { if (window.location.hash) sessionStorage.setItem(AUTH_HASH_KEY, window.location.hash); else sessionStorage.removeItem(AUTH_HASH_KEY); } catch { /* no storage */ }
    const { error: e } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back, queryParams: { prompt: 'select_account' } } });
    if (e) setError(e.message);
  }, [setError]);

  const signOut = useCallback(async () => {
    await dropPush(); // this device gets no more of the member's notifications
    await getSupabase()?.auth.signOut();
    setUser(null);
  }, []);

  const withdraw = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return false;
    const { error: e } = await supabase.rpc('withdraw_my_account', { p_confirm: 'WITHDRAW' });
    // Already withdrawn (the first answer was lost, or another tab was quicker): the same as done.
    if (e && e.message !== 'account_withdrawn') return false;
    await dropPush();
    await supabase.auth.signOut({ scope: 'local' }); // the server has ended every session already
    setUser(null);
    setNotice('withdrawn');
    return true;
  }, []);

  const value = useMemo(() => ({
    user, ready, configured, error, signIn, signOut, clearError: () => setErrorText(null), setError,
    notice, clearNotice: () => setNotice(null), withdraw,
    nickname: mine?.nickname ?? null, nicknameSet: mine ? mine.set : null, prefillNickname: mine?.existing ? mine.nickname : null, saveNickname,
  }), [user, ready, configured, error, signIn, signOut, setError, notice, withdraw, mine, saveNickname]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
