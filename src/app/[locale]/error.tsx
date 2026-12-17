"use client";

import { useEffect } from 'react';
import { useLocale } from 'next-intl';

/**
 * A page that throws while rendering shows this inside the site layout (header, footer and the rest stay) instead of
 * vinext's bare "This page couldn't load" document. Retry renders the page again; Reload fetches it fresh.
 */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const ko = useLocale() !== 'en';
  useEffect(() => { console.error('[route error]', error); }, [error]);
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
      <h1 className="text-xl font-black tracking-[-0.03em]">{ko ? '이 화면을 불러오지 못했어요' : 'This part of the page didn’t load'}</h1>
      <p className="mt-2 text-sm text-black/60">{ko ? '연결이 잠시 불안정했을 수 있어요. 다시 시도해 주세요.' : 'The connection may have dropped for a moment. Please try again.'}</p>
      <div className="mt-6 flex gap-2">
        <button type="button" onClick={reset} className="rounded-md border border-black/15 bg-white px-4 py-2.5 text-sm font-bold">{ko ? '다시 시도' : 'Try again'}</button>
        <button type="button" onClick={() => window.location.reload()} className="rounded-md bg-[#17201e] px-4 py-2.5 text-sm font-bold text-white">{ko ? '새로고침' : 'Reload'}</button>
      </div>
    </main>
  );
}
