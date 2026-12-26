"use client";

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Loader2, UserX } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { useAuth } from './AuthProvider';
import AuthButton from './AuthButton';

const COPY = {
  ko: {
    signedOut: '로그인하면 이 화면에서 바로 탈퇴할 수 있어요. 로그인할 수 없다면 아래 메일로 요청해 주세요.',
    lead: '탈퇴하면 바로 로그아웃되고, 이 계정으로 다시 로그인할 수 없어요.',
    lost: ['게임 기록과 랭킹, 명예의 전당', '아이콘, 왕관, 말 모양, 인증서', '모은 피스와 징표', '닉네임, 댓글과 후기'],
    lostTitle: '7일 안에 모두 삭제돼요',
    final: '삭제한 뒤에는 되돌릴 수 없어요.',
    type: '계속하려면 아래 칸에 탈퇴라고 입력해 주세요.', word: '탈퇴', button: '회원탈퇴',
    failed: '탈퇴를 처리하지 못했어요. 잠시 뒤 다시 시도하거나 메일로 요청해 주세요.',
  },
  en: {
    signedOut: 'Sign in to delete your account right here. If you cannot sign in, ask by email below.',
    lead: 'You are signed out at once, and this account can no longer sign in.',
    lost: ['Game records, rankings and hall of fame', 'Icons, crowns, piece looks and certificates', 'Pieces and tokens you collected', 'Nickname, comments and reviews'],
    lostTitle: 'All of this is deleted within 7 days',
    final: 'Once deleted, it cannot be brought back.',
    type: 'To continue, type DELETE below.', word: 'DELETE', button: 'Delete my account',
    failed: 'We could not close the account. Try again later, or ask by email.',
  },
} as const;

/**
 * 회원탈퇴 on /account-deletion (website and Google Play app). Takes effect at once: withdraw_my_account
 * (supabase/migrations/20280101002500_instant_withdrawal.sql) blocks sign-in and ends every session; the data is
 * deleted by the operator afterwards. Then the home, signed out, with AccountNotice.
 */
export default function AccountDeletion() {
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const router = useRouter();
  const { user, ready, configured, withdraw } = useAuth();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  if (!ready || !configured) return null;
  if (!user) {
    return (
      <div className="mt-8 rounded-2xl border border-black/10 bg-white p-5">
        <p className="break-keep text-sm leading-6 text-black/60">{c.signedOut}</p>
        <div className="mt-3"><AuthButton source="other" /></div>
      </div>
    );
  }

  const leave = async () => {
    setState('busy');
    if (await withdraw().catch(() => false)) router.push('/');
    else setState('failed');
  };

  return (
    <div className="mt-8 rounded-2xl border border-[#e5484d]/30 bg-white p-5">
      <p className="break-keep text-sm font-bold leading-6">{c.lead}</p>
      <p className="mt-4 text-xs font-bold text-black/55">{c.lostTitle}</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6 text-black/65">{c.lost.map((x) => <li key={x} className="break-keep">{x}</li>)}</ul>
      <p className="mt-3 break-keep text-sm font-bold leading-6 text-[#c2363b]">{c.final}</p>
      <label className="mt-4 block text-xs font-bold text-black/55">{c.type}
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={c.word} autoComplete="off"
          className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#e5484d]" />
      </label>
      <button type="button" disabled={typed.trim() !== c.word || state === 'busy'} onClick={leave}
        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e5484d] px-5 py-2.5 text-sm font-black text-white disabled:opacity-35">
        {state === 'busy' ? <Loader2 size={14} className="animate-spin" /> : <UserX size={14} />}{c.button}
      </button>
      {state === 'failed' && <p className="mt-3 text-xs font-bold text-[#e5484d]">{c.failed}</p>}
    </div>
  );
}
