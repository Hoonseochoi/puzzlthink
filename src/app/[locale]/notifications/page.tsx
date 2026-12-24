import type { Metadata } from 'next';
import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import PushSettings from '@/components/push/PushSettings';
import { pageMetadata } from '@/lib/seo';

// 알림 설정: where every kind of push notification is turned on and off. Linked from 기록실, the update notes, the ask
// cards, every notification's button and the privacy policy. Personal, so not for search.
const COPY = {
  ko: { eyebrow: 'NOTIFICATIONS', title: '알림 설정', subtitle: '받고 싶은 알림만 켜 주세요. 처음에는 모두 꺼져 있고, 언제든 바꿀 수 있어요.' },
  en: { eyebrow: 'NOTIFICATIONS', title: 'Notification settings', subtitle: 'Turn on only what you want. Everything starts off, and you can change it at any time.' },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: '/notifications', title: `${c.title} | PUZZLTHINK`, description: c.subtitle, noIndex: true });
}

export default async function NotificationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 py-10 sm:px-5 sm:py-16">
      <article className="mx-auto max-w-2xl rounded-[28px] border border-black/10 bg-[#f9f7f1] p-5 text-[#17201e] shadow-sm sm:rounded-[32px] sm:p-10">
        <span className="text-[10px] font-black tracking-[0.2em] text-[#b0432b]">{c.eyebrow}</span>
        <h1 className="mt-3 text-[30px] font-black leading-tight tracking-[-0.04em] sm:text-4xl">{c.title}</h1>
        <p className="mt-2 break-keep text-[13.5px] leading-6 text-black/65">{c.subtitle}</p>
        <Suspense><PushSettings /></Suspense>
      </article>
    </main>
  );
}
