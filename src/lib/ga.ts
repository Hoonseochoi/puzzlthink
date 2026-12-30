/** One GA4 event through the page's own tag (GoogleAnalyticsTag). Nothing personal goes in: no ids, names or records. */
export function gaEvent(name: string, params: Record<string, string>) {
  if (typeof window === 'undefined') return;
  const { gtag } = window as Window & { gtag?: (cmd: 'event', name: string, params: Record<string, string>) => void };
  try { gtag?.('event', name, params); } catch { /* analytics must never break a page */ }
}
