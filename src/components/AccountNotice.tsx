"use client";

import { useTranslations } from 'next-intl';
import { UserX } from 'lucide-react';
import { useAuth } from './AuthProvider';

const EMAIL = 'contact@puzzlthink.com';

/**
 * Over any page: right after 회원탈퇴 (the home, signed out), and when a withdrawn account tries to sign in again.
 * Not in the sign-in button's own error box: after the redirect sign-in on a phone no sign-in button may be on screen.
 */
export default function AccountNotice() {
  const t = useTranslations('Auth');
  const { notice, clearNotice } = useAuth();
  if (!notice) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 px-5" role="alertdialog" aria-modal="true" aria-labelledby="account-notice-title" aria-describedby="account-notice-body"
      onKeyDown={(e) => { if (e.key === 'Escape') clearNotice(); }}>
      <div className="w-full max-w-sm rounded-[28px] bg-[#f9f7f1] p-6 text-[#17201e] shadow-2xl">
        <UserX size={22} className="text-black/45" />
        <h2 id="account-notice-title" className="mt-3 break-keep text-lg font-black">{t(notice === 'blocked' ? 'blockedTitle' : 'withdrawnTitle')}</h2>
        <p id="account-notice-body" className="mt-2 break-keep text-sm leading-6 text-black/65">{t(notice === 'blocked' ? 'blockedBody' : 'withdrawnBody')}</p>
        {notice === 'blocked' && <a href={`mailto:${EMAIL}`} className="mt-3 inline-block text-sm font-bold underline underline-offset-4">{EMAIL}</a>}
        <button type="button" autoFocus onClick={clearNotice} className="mt-5 block w-full rounded-full bg-[#17201e] py-3 text-sm font-black text-white hover:bg-black">{t('ok')}</button>
      </div>
    </div>
  );
}
