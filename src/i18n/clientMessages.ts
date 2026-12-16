import type { AbstractIntlMessages } from 'next-intl';
import { SERVER_ONLY_NAMESPACES } from './serverOnlyNamespaces';

const cache = new WeakMap<AbstractIntlMessages, AbstractIntlMessages>();

/**
 * The messages for NextIntlClientProvider: everything but the namespaces only the server reads. What the provider gets
 * is serialized into every page, so the guides and page copy that getTranslations renders on the server stay out
 * (about half the dictionary). Worked out once per locale.
 */
export function clientMessages(messages: AbstractIntlMessages): AbstractIntlMessages {
  let out = cache.get(messages);
  if (!out) {
    out = { ...messages };
    for (const ns of SERVER_ONLY_NAMESPACES) delete out[ns];
    cache.set(messages, out);
  }
  return out;
}
