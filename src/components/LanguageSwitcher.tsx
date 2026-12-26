"use client";

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { closeLanguageHint } from '@/components/LanguageHint';

export default function LanguageSwitcher({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  const locale = useLocale();
  const t = useTranslations('Common');
  const pathname = usePathname();
  const router = useRouter();
  const nextLocale = locale === 'ko' ? 'en' : 'ko';

  return (
    <button
      type="button"
      aria-label={t('language')}
      onClick={() => { closeLanguageHint(); router.replace(pathname, { locale: nextLocale }); }}
      className={dark ? 'inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-xs font-extrabold uppercase text-white/80 transition hover:bg-white/10' : 'inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-3 py-2 text-xs font-extrabold uppercase text-[#17201e] shadow-sm transition hover:bg-white'}
    >
      <Languages size={14} className={compact && dark ? 'hidden sm:block' : undefined} />
      {compact ? nextLocale : `${locale} · ${nextLocale}`}
    </button>
  );
}
