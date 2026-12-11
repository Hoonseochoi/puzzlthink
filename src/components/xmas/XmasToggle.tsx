"use client";

import { TreePine } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Header switch for the Christmas look of a logic puzzle (useXmas). */
export default function XmasToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useTranslations('Xmas');
  const label = t(on ? 'turnOff' : 'turnOn');
  return (
    <button type="button" onClick={() => onChange(!on)} aria-pressed={on} aria-label={label} title={label} data-testid="xmas-toggle"
      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-extrabold transition ${on ? 'border-[#ffd66b]/60 bg-[#1f6b47] text-white' : 'border-white/15 bg-white/[0.04] text-white/55 hover:text-white'}`}>
      <TreePine size={14} /><span className="hidden sm:inline">{t('name')}</span>
    </button>
  );
}
