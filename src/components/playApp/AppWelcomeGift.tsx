"use client";

/**
 * The Play app's welcome gift, 「반가운 바둑알」 (app-welcome), found inside the app: a member who opens the app signed in
 * gets it once, with the usual "새 아이콘" popup (IconUnlock). Signed-out visitors get it when they sign in there. It waits
 * while a game is open. Never mentioned next to an install button (Google Play policy: no reward for an install).
 * Also notes on this device that the app is here, so Chrome, which shares the app's storage, stops saying "get the app".
 * Server: app_welcome_claim (supabase/migrations/20280101001100_app_welcome.sql).
 */
import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useFocusState } from '@/components/focus/focusStore';
import { checkNewIcons } from '@/components/IconUnlock';
import { refreshStoneChoices } from '@/components/StoneAvatar';
import { usePathname } from '@/i18n/routing';
import { markInstalled } from '@/lib/appPitch';
import { isGamePath } from '@/lib/siteBus';
import { getSupabase } from '@/lib/supabase';
import { usePlayApp } from './usePlayApp';

const doneKey = (uid: string) => `ptk_app_welcome:${uid}`;

export default function AppWelcomeGift() {
  const app = usePlayApp();
  const { user, nicknameSet } = useAuth();
  const { stake } = useFocusState();
  const pathname = usePathname();
  const asked = useRef<string | null>(null); // one try per member and page load; a failed one comes back next visit
  const uid = user?.id ?? null;

  useEffect(() => { if (app) markInstalled(); }, [app]);

  const ready = app && !!uid && nicknameSet === true && !stake && !isGamePath(pathname);
  useEffect(() => {
    if (!ready || !uid || asked.current === uid) return;
    try { if (localStorage.getItem(doneKey(uid))) return; } catch { /* the server says once anyway */ }
    asked.current = uid;
    getSupabase()?.rpc('app_welcome_claim').then(({ data, error }) => {
      if (error) return;
      try { localStorage.setItem(doneKey(uid), '1'); } catch { /* optional */ }
      if (data !== true) return;
      refreshStoneChoices();
      checkNewIcons(900);
    }, () => {});
  }, [ready, uid]);

  return null;
}
