"use client";

// One quiet way to 알림 설정. Nothing until notifications are really offered here (push_config.asks, a browser that can).
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Bell, ChevronRight } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Link } from '@/i18n/routing';
import { anyOn } from '@/lib/push/askRules';
import { pushMe, pushOffered, pushSupport } from '@/lib/push/device';

/** row: under the account in 기록실 · line: a small link in the update notes. */
export default function PushSettingsLink({ look, className = '' }: { look: 'row' | 'line'; className?: string }) {
  const en = useLocale() === 'en';
  const uid = useAuth().user?.id ?? null;
  const [show, setShow] = useState<{ any: boolean } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let live = true;
    void pushMe(uid).then((m) => {
      if (!live || !m) return;
      const any = anyOn(m);
      if (any || (pushOffered(m) && pushSupport() !== 'none')) setShow({ any });
    });
    return () => { live = false; };
  }, [uid]);
  if (!show || !uid) return null;
  if (look === 'line') return <Link href="/notifications" className={`inline-flex items-center gap-1 text-[11.5px] font-bold text-black/60 underline decoration-black/25 underline-offset-2 hover:text-black ${className}`}><Bell size={11} />{en ? 'Notifications' : '알림 설정'}</Link>;
  return (
    <Link href="/notifications" className={`flex items-center gap-3 rounded-[24px] border border-black/10 bg-white px-5 py-4 hover:bg-[#fffdf8] ${className}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17201e]/[0.07]"><Bell size={17} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black">{en ? 'Notification settings' : '알림 설정'}</span>
        <span className="mt-0.5 block break-keep text-xs leading-5 text-black/60">{show.any ? (en ? 'Choose what you are told about.' : '받는 알림을 고르거나 끌 수 있어요.') : (en ? 'We can tell you when a map of yours is taken.' : '내 맵을 뺏겼을 때 알려 드릴 수 있어요.')}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-black/40" />
    </Link>
  );
}
