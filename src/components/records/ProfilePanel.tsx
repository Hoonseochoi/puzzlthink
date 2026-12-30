"use client";

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { type Profile, NICKNAME_REFUSED, isNicknameRefused, isNicknameTaken, saveProfile } from '@/lib/stats';
import { AppTesterSettings } from '../AppTesterInvite';
import { useAuth } from '../AuthProvider';
import PushSettingsLink from '../push/PushSettingsLink';
import StonePicker from '../StonePicker';
import { NOTE, Skeleton } from './kit';

/** The icon, the nickname and the account's settings. Opened by its fold in 내 기록, or by /records#my-icon. */
export default function ProfilePanel({ profile, name }: { profile: Profile | null; name: string }) {
  const { user } = useAuth();
  if (!profile) return <Skeleton className="h-64" />;
  return (
    <>
      <StonePicker name={name} form={<NameForm profile={profile} />} />
      <Notes />
      <p className="mt-3 truncate text-[12px] font-bold text-black/60">{user?.email}</p>
      <AppTesterSettings className="mt-3" />
      <PushSettingsLink look="row" className="mt-3" />
    </>
  );
}

function Notes() {
  const t = useTranslations('Records');
  return <p className={`mt-3 ${NOTE}`}>{t('nicknameNote')} {t('privacyNote')}</p>;
}

function NameForm({ profile }: { profile: Profile }) {
  const t = useTranslations('Records');
  const en = useLocale() === 'en';
  const { saveNickname } = useAuth();
  const [nickname, setNickname] = useState(profile.nickname ?? '');
  const [shown, setShown] = useState(profile.show_in_hall);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'taken' | 'refused'>('idle');
  const onSave = async () => {
    setState('saving');
    const error = await saveProfile(nickname, shown);
    if (error) { setState(isNicknameTaken(error) ? 'taken' : isNicknameRefused(error) ? 'refused' : 'idle'); return; }
    const trimmed = nickname.trim();
    if (trimmed.length >= 2) { await saveNickname(trimmed); setNickname(trimmed); } // rooms and rankings use it from now on
    setState('saved');
    window.setTimeout(() => setState((s) => (s === 'saved' ? 'idle' : s)), 1800);
  };
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="min-w-0 flex-1">
        <span className="text-[12px] font-bold text-white/70">{t('nickname')}</span>
        <input value={nickname} onChange={(e) => { setNickname(e.target.value); setState('idle'); }} maxLength={16} className="mt-1 min-h-11 w-full rounded-[14px] border border-white/20 bg-white/10 px-3.5 text-[16px] font-bold text-white outline-none focus:border-[#ffd36e]/70" />
        {(state === 'taken' || state === 'refused') && <span role="alert" className="mt-1.5 block text-[12px] font-bold text-[#ffb4a0]">{state === 'taken' ? t('nicknameTaken') : NICKNAME_REFUSED[en ? 'en' : 'ko']}</span>}
      </label>
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-h-11 items-center gap-2 text-[13px] font-bold text-white/80"><input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} className="h-5 w-5 accent-[#ffd36e]" />{t('showInHall')}</label>
        <button type="button" onClick={onSave} disabled={state === 'saving'} className="min-h-11 rounded-full bg-[#ffd36e] px-5 text-[13.5px] font-black text-[#17201e] transition active:scale-95 disabled:opacity-60">{t(state === 'saved' ? 'saved' : 'save')}</button>
      </div>
    </div>
  );
}
