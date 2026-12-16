'use client';

import { useMemo, type ReactNode } from 'react';
import { NextIntlClientProvider, useLocale, useMessages, useTimeZone } from 'next-intl';
import type { AbstractIntlMessages } from 'next-intl';

/**
 * Adds message namespaces to the ones from the provider above (a nested provider alone would replace them).
 * The root provider sets no `now`, formats or error handlers, so locale and time zone are all there is to carry over.
 */
export default function MoreMessages({ messages, children }: { messages: AbstractIntlMessages; children: ReactNode }) {
  const parent = useMessages();
  const locale = useLocale();
  const timeZone = useTimeZone();
  const merged = useMemo(() => ({ ...parent, ...messages }), [parent, messages]);
  return <NextIntlClientProvider locale={locale} timeZone={timeZone} messages={merged}>{children}</NextIntlClientProvider>;
}
