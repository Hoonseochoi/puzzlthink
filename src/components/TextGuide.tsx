import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import AdSlot from '@/components/AdSlot';
import SectionAd from '@/components/article/SectionAd';
import FullGuideLink from '@/components/guide/FullGuideLink';
import { guidePathForNamespace } from '@/content/guides';
import type { GameId } from '@/lib/gameCatalog';
import { hasTitleScreen } from '@/lib/gameTheme';

type Item = { title: string; body: string; tag?: string };
type Faq = { q: string; a: string };
/** Optional longer parts (12/20): a first-game walkthrough, common mistakes and the puzzle's background. */
type Extra = { walkthroughTitle: string; walkthrough: Item[]; mistakesTitle: string; mistakes: Item[]; aboutTitle: string; about: string[] };

/**
 * Long-form game guide built from one message namespace: eyebrow, title, intro, rulesTitle/rules,
 * specialTitle/special, strategyTitle/strategyIntro/strategies, faqTitle/faq, disclaimer, and optionally `extra`
 * (walkthroughTitle/walkthrough, mistakesTitle/mistakes, aboutTitle/about) between the strategies and the FAQ.
 * `figure` goes between the rules and the special cases (a picture of the pieces, for example).
 * Colors follow the page's --accent (set by GameGate).
 */
export default async function TextGuide({ locale, namespace, figure, game }: {
  locale: string; namespace: string; figure?: ReactNode;
  /** The page's game: when it opens on a title screen (src/lib/gameTheme.ts), that carries the h1 and the title here is an h2. */
  game?: GameId;
}) {
  const t = await getTranslations({ locale, namespace });
  const rules = t.raw('rules') as string[];
  const special = t.raw('special') as Item[];
  const strategies = t.raw('strategies') as Item[];
  const faq = t.raw('faq') as Faq[];
  const extra = t.has('extra') ? (t.raw('extra') as Extra) : null;
  const card = 'rounded-[16px] border border-white/10 bg-white/[0.03] p-4';
  const fullGuide = guidePathForNamespace(namespace); // a dedicated /<game>/guide page, when one is written
  const Title = game && hasTitleScreen(game) ? 'h2' : 'h1';

  return (
    <section id="guide" className="relative z-10 border-t border-white/10 bg-[#0a0c10] px-5 py-16 text-[#eceff4]">
      <article className="mx-auto max-w-4xl">
        {/* A thin banner opening the guide. These pages (the logic puzzles) have no how-to section, so between the entry
            screen's ad and the mid-article one there were ~3 phone screens with none; lower down it came within a
            screen of the mid-article unit. The section's top padding and this unit's band keep the entry screen's
            last control above ~150px away. */}
        <SectionAd className="pb-12 pt-10" />
        <span className="text-[10px] font-black tracking-[0.2em] text-(--accent)">{t('eyebrow')}</span>
        <Title className="mt-3 text-3xl font-black tracking-[-0.04em] sm:text-4xl">{t('title')}</Title>
        <p className="mt-5 max-w-3xl text-sm leading-7 text-white/55">{t('intro')}</p>
        {fullGuide && <FullGuideLink locale={locale} path={fullGuide} />}

        <h2 className="mt-12 text-xl font-extrabold">{t('rulesTitle')}</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-7 text-white/55">{rules.map((rule) => <li key={rule}>{rule}</li>)}</ol>

        {figure && <div className="mt-8">{figure}</div>}

        <h2 className="mt-14 text-xl font-extrabold">{t('specialTitle')}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {special.map((item) => (
            <section key={item.title} className={card}>
              <h3 className="text-sm font-extrabold">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-white/55">{item.body}</p>
            </section>
          ))}
        </div>

        {/* Mid-article (before the strategies), not at the top: the top sat right under the how-to ad on phones. */}
        <AdSlot placement="articleMid" tone="dark" className="mx-auto mt-14 max-w-3xl" />

        <h2 className="mt-14 text-xl font-extrabold">{t('strategyTitle')}</h2>
        <p className="mt-2 text-sm leading-7 text-white/55">{t('strategyIntro')}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {strategies.map((item) => (
            <section key={item.title} className={card}>
              {item.tag && <span className="rounded border border-(--accent)/40 px-1.5 py-0.5 text-[9px] font-black tracking-[0.12em] text-(--accent)">{item.tag}</span>}
              <h3 className="mt-2 text-sm font-extrabold">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-white/55">{item.body}</p>
            </section>
          ))}
        </div>

        {extra && <>
          <h2 className="mt-14 text-xl font-extrabold">{extra.walkthroughTitle}</h2>
          <ol className="mt-5 space-y-4">
            {extra.walkthrough.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--accent) text-xs font-black text-(--accent-ink)">{i + 1}</span>
                <div><h3 className="text-sm font-extrabold">{step.title}</h3><p className="mt-1 text-[13px] leading-6 text-white/55">{step.body}</p></div>
              </li>
            ))}
          </ol>

          <h2 className="mt-14 text-xl font-extrabold">{extra.mistakesTitle}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {extra.mistakes.map((item) => (
              <section key={item.title} className={card}>
                <h3 className="text-sm font-extrabold">✕ {item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-white/55">{item.body}</p>
              </section>
            ))}
          </div>

          {/* Between the mistakes and the background: text on both sides, about two phone screens after the
              mid-article unit. */}
          <SectionAd />

          <h2 className="mt-14 text-xl font-extrabold">{extra.aboutTitle}</h2>
          <div className="mt-4 max-w-3xl space-y-4">{extra.about.map((para) => <p key={para.slice(0, 24)} className="text-sm leading-7 text-white/55">{para}</p>)}</div>
        </>}

        <h2 className="mt-14 text-xl font-extrabold">{t('faqTitle')}</h2>
        <dl className="mt-4 space-y-5">{faq.map((item) => <div key={item.q}><dt className="text-sm font-extrabold">{item.q}</dt><dd className="mt-1 text-sm leading-7 text-white/55">{item.a}</dd></div>)}</dl>
        <p className="mt-12 text-[11px] leading-5 text-white/30">{t('disclaimer')}</p>
        {/* Closing unit after the FAQ (text only above it). Its bottom band plus this section's padding keep the
            "다른 게임도 해 보세요" links below about 150px away. */}
        <AdSlot placement="inline" tone="dark" className="mt-14 pb-10" />
      </article>
    </section>
  );
}
