"use client";

import { useTranslations } from 'next-intl';
import { Check, Palette, Sparkles } from 'lucide-react';
import { type SlitherTheme, useSlitherPrefs } from '@/lib/slitherTheme';
import HeaderPopover, { PopoverOption } from '@/components/ui/HeaderPopover';
import { accentVars } from '@/components/ui/gameUi';
import { CUTE_DIGITS, DIGIT_PEN, DIGIT_STRIPE, DIGIT_STRIPE_DASH, bulbIndex } from '@/lib/slitherGlyphs';
import { StarBead } from '@/components/galaxy/GalaxyPieces';

/** A 2×2-cell corner of the board in a theme: a "3" with the loop round it. */
function Swatch({ theme }: { theme: SlitherTheme }) {
  const b = theme.board;
  const loop: [boolean, number, number][] = [[true, 0, 0], [true, 0, 1], [false, 0, 2], [true, 1, 0], [true, 1, 1], [false, 0, 0]];
  const garland = theme.line === 'garland';
  const stars = theme.line === 'stars';
  return (
    <svg viewBox="0 0 3 3" className="h-14 w-14 shrink-0 rounded-md" style={{ background: b.css ?? b.bg }} aria-hidden>
      {theme.numerals === 'cute'
        ? <g transform="translate(1 1)"><path d={CUTE_DIGITS[3]} fill="none" stroke={b.num} strokeWidth={DIGIT_PEN} strokeLinecap="round" strokeLinejoin="round" /><path d={CUTE_DIGITS[3]} fill="none" stroke="#fff" strokeWidth={DIGIT_STRIPE} strokeLinecap="round" strokeDasharray={theme.digits === 'neon' ? undefined : DIGIT_STRIPE_DASH} opacity={0.75} /></g>
        : <text x={1} y={1.03} textAnchor="middle" dominantBaseline="middle" fontSize={0.56} fontFamily="Georgia, 'Times New Roman', serif" fontWeight={600} fill={b.num}>3</text>}
      {stars && <path d="M.5 .5H2.5V1.5M.5 .5V1.5H2.5" fill="none" stroke={b.glow} strokeWidth={0.26} strokeLinecap="round" strokeLinejoin="round" opacity={0.3} />}
      {loop.map(([h, r, c]) => <line key={`${h}${r}${c}`} x1={c + 0.5} y1={r + 0.5} x2={h ? c + 1.5 : c + 0.5} y2={h ? r + 0.5 : r + 1.5} stroke={b.line} strokeWidth={0.1} strokeLinecap="round" />)}
      {garland && loop.map(([h, r, c]) => <circle key={`b${h}${r}${c}`} cx={h ? c + 1 : c + 0.5} cy={h ? r + 0.5 : r + 1} r={0.09} fill={b.bulbs![bulbIndex(h, r, c, b.bulbs!.length)]} stroke="#fff" strokeWidth={0.02} />)}
      {stars && loop.map(([h, r, c]) => <StarBead key={`b${h}${r}${c}`} x={h ? c + 1 : c + 0.5} y={h ? r + 0.5 : r + 1} k={bulbIndex(h, r, c, b.bulbs!.length)} lit={false} motion={false} />)}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={(i % 3) + 0.5} cy={Math.floor(i / 3) + 0.5} r={0.075} fill={b.dot} />)}
    </svg>
  );
}

/** Header button + popover: pick the board theme and switch the festive effects on or off. Saved per browser. */
export default function SlitherThemePicker({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const t = useTranslations('Slitherlink');
  const { theme, themes, setTheme, effects, setEffects, reducedMotion } = useSlitherPrefs();
  const hasFx = !!(theme.effects.sky || theme.effects.celebrate);
  return (
    <HeaderPopover label={t('themeButton')} title={t('themeTitle')} icon={<Palette size={14} />} className={className} showLabel={withLabel} testId="slither-theme" style={accentVars(theme.accent, theme.ink)}
      buttonClass="inline-flex items-center gap-1.5 rounded-md border border-(--accent)/50 bg-(--accent)/15 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-(--accent)/25">
      <div className="mt-2 space-y-1.5">
        {themes.map((th) => (
          <PopoverOption key={th.id} on={th.id === theme.id} onClick={() => setTheme(th.id)} swatch={<Swatch theme={th} />} name={t(`theme_${th.id}`)} desc={t(`themeDesc_${th.id}`)}
            check={<Check size={16} className="shrink-0 text-(--accent)" />} data-theme-option={th.id} />
        ))}
      </div>
      {hasFx && (
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <Sparkles size={15} className="shrink-0 text-[#ffc23d]" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-black text-white">{t('themeEffects')}</span>
            <span className="block break-keep text-[10px] leading-4 text-white/45">{reducedMotion ? t('themeEffectsReduced') : t('themeEffectsDesc')}</span>
          </span>
          <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} className="h-4 w-4 shrink-0 accent-(--accent)" data-testid="slither-fx" />
        </label>
      )}
    </HeaderPopover>
  );
}
