import type { AbstractIntlMessages } from 'next-intl';

const cache = new Map<string, WeakMap<AbstractIntlMessages, AbstractIntlMessages>>();

/**
 * Only the given namespaces of a locale's messages, for a NextIntlClientProvider: what a provider gets is serialized
 * into the page, so each one gets just what its part of the page reads (see src/i18n/routeNamespaces.ts).
 * Worked out once per locale and list.
 */
export function pickMessages(messages: AbstractIntlMessages, namespaces: readonly string[]): AbstractIntlMessages {
  const key = namespaces.join(',');
  let byMessages = cache.get(key);
  if (!byMessages) cache.set(key, (byMessages = new WeakMap()));
  let out = byMessages.get(messages);
  if (!out) {
    out = {};
    for (const ns of namespaces) if (ns in messages) out[ns] = messages[ns];
    byMessages.set(messages, out);
  }
  return out;
}
