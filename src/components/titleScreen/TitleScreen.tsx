import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Gauge, Timer, Users, type LucideIcon } from 'lucide-react';
import { isOriginal, type GameId } from '@/lib/gameCatalog';
import { GENRE, GENRE_LABEL } from '@/lib/gameGenre';
import { gameTheme } from '@/lib/gameTheme';
import { hasGameUpdates } from '@/lib/gameUpdates';
import { hasRankCard } from '@/lib/rankings';
import { anyGuidePath } from '@/content/guides';
import type { ReplayGame } from '@/lib/logicReplay';
import LogicReplayButton from '@/components/logic/LogicReplay';
import GameRankCard from '@/components/GameRankCard';
import AdBand from '@/components/AdBand';
import { showsAds } from '@/lib/adFree';
import BlockStackModeIntro from '@/components/logic/BlockStackModeIntro';
import PropRankCard from '@/components/propositionGo/PropRankCard';
import { GameUpdatesSection } from '@/components/GameUpdates';
import { OriginalMark } from '@/components/propositionGo/PropParts';
import Island from '@/components/Island';
import PuzzlePieceNote from '@/components/PuzzlePieceNote';
import KeyArtStage from './KeyArtStage';
import TitleActions from './TitleActions';
import { ANIMATED_ART, KeyArt } from './KeyArt';
import { StillArt } from './StillArt';

const LOGO = {
  glow: 'text-white [text-shadow:0_0_34px_color-mix(in_srgb,var(--accent)_60%,transparent)]',
  lamp: 'text-[#fff1c9] [text-shadow:0_0_26px_rgba(255,181,71,.6),0_0_2px_rgba(255,241,201,.6)]',
  steel: 'bg-[linear-gradient(180deg,#fff_0%,#e6e8ee_45%,#8a909e_100%)] bg-clip-text text-transparent drop-shadow-[0_2px_14px_color-mix(in_srgb,var(--accent)_35%,transparent)]',
  block: 'text-(--accent) [--s:color-mix(in_srgb,var(--accent)_58%,#000)] [text-shadow:0_1px_0_var(--s),0_2px_0_var(--s),0_3px_0_var(--s),0_4px_0_var(--s),0_5px_0_var(--s),0_10px_12px_rgba(0,0,0,.18)]',
};

/**
 * A game page's first screen as the game's own title screen (src/lib/gameTheme.ts switches it on per game):
 * key art from its board, the name as the page's H1, a one-line hook, one big start button with the modes as chips,
 * two smaller ways in, and the key facts. Below, apart from every button: the intro ad, the ranking, the intro
 * paragraph, update notes and the rules, all in the server HTML for search engines.
 */
export default async function TitleScreen({ locale, id, tone = 'dark', art, extra, replay }: {
  locale: string; id: GameId; tone?: 'dark' | 'light';
  /** Key art when the game has none in KeyArt (a still picture, e.g. its home-card art). */
  art?: ReactNode;
  /** Links under the intro paragraph (sister games, for example). */
  extra?: ReactNode;
  replay?: ReplayGame;
}) {
  const t = await getTranslations({ locale, namespace: 'Games' });
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tEn = locale === 'en' ? null : await getTranslations({ locale: 'en', namespace: 'Common' });
  const key = `games.${id}` as const;
  const rules = t.raw(`${key}.rules`) as string[];
  const dark = tone === 'dark';
  const theme = gameTheme(id), bare = theme.stage === 'transparent'; // the art stands on the page itself
  const guide = anyGuidePath(id);
  const en = locale === 'en';
  const card = dark ? 'border-white/10 bg-white/[0.035]' : 'border-black/[0.07] bg-white/60';
  const line = dark ? 'divide-white/10' : 'divide-black/[0.07]';
  const facts: [LucideIcon, string, string][] = [
    [Users, t('players'), t(`${key}.players`)],
    [Timer, t('pace'), t(`${key}.pace`)],
    [Gauge, t('level'), t(`${key}.level`)],
  ];
  const chip = 'inline-flex h-[22px] items-center rounded-full border px-2.5 text-[11px] font-black tracking-[0.02em]';

  return (
    <div className="@container">
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-10">
        {/* The stage: the board playing a short scene. Full width on a phone, the right half from md. */}
        <div className={`relative -mx-4 -mt-[66px] grid h-[366px] place-items-center overflow-hidden pt-[54px] sm:-mx-5 md:order-2 md:mx-0 md:mt-0 md:h-[460px] md:pt-0 ${bare ? '' : 'md:rounded-[32px] md:border md:border-white/10 md:shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)]'}`}
          style={{ background: theme.stage ?? (dark ? 'radial-gradient(ellipse 60% 70% at 50% 45%, color-mix(in srgb, var(--accent) 30%, #0b0b0e) 0%, color-mix(in srgb, var(--accent) 10%, #0b0b0e) 55%, transparent 100%)' : 'radial-gradient(ellipse 60% 70% at 50% 45%, color-mix(in srgb, var(--accent) 22%, #fff) 0%, transparent 100%)') }}>
          {/* The art and the buttons are separate client parts: art that fails to load must not stop the buttons. */}
          <Island name="key-art"><KeyArtStage loop={!art && ANIMATED_ART.has(id) ? theme.loop : undefined} className="h-[236px] w-[236px] md:h-[380px] md:w-[380px]">
            {art ?? (ANIMATED_ART.has(id) ? <KeyArt id={id} /> : <StillArt id={id} />)}
          </KeyArtStage></Island>
          {replay && <div className="absolute right-4 top-[14px] z-10 md:right-5 md:top-5"><LogicReplayButton game={replay} variant="chip" /></div>}
          {!bare && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-(--title-bg) md:hidden" />}
        </div>

        <div className="relative mt-1 text-center md:mt-0 md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-1.5 md:justify-start">
            {isOriginal(id) ? <OriginalMark size="sm" /> : <span className={`${chip} border-(--accent)/45 bg-(--accent)/15 text-(--accent)`}>{GENRE_LABEL[GENRE[id]][en ? 'en' : 'ko']}</span>}
            {t.has(`${key}.series`) && <span className={`${chip} ${dark ? 'border-white/12 bg-white/5 text-white/60' : 'border-black/10 bg-white/70 text-black/55'}`}>{t(`${key}.series`)}</span>}
          </div>
          <h1 className={`mt-2.5 break-keep text-[2.75rem] font-black leading-[1.04] tracking-[-0.055em] md:text-[4.25rem] ${dark || theme.logo === 'block' ? LOGO[theme.logo ?? 'glow'] : 'text-[#17201e]'}`}>{tc(id)}{t.has(`${key}.nameNote`) && <>{' '}<span className={`mt-1.5 block text-[15px] font-extrabold leading-[1.3] tracking-[-0.02em] [text-shadow:none] md:text-[19px] ${dark ? 'text-white/80' : 'text-black/65'}`}>{t(`${key}.nameNote`)}</span></>}</h1>
          {tEn && tEn(id) !== tc(id) && <p aria-hidden className="mt-1.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.42em] text-(--accent) opacity-85 md:text-[13px]">{tEn(id)}</p>}
          {t.has(`${key}.hook`) && <p className={`mx-auto mt-2.5 max-w-[340px] break-keep text-[15px] leading-[1.55] md:mx-0 md:max-w-[460px] md:text-[17px] ${dark ? 'text-white/65 [&_b]:text-white' : 'text-black/60 [&_b]:text-black'}`}>{t.rich(`${key}.hook`, { b: (s) => <b className="font-extrabold">{s}</b> })}</p>}
          {/* A one-line way in under the hook (English logic puzzles): what it is called elsewhere, free, no sign-up. */}
          {t.has(`${key}.lede`) && <p className={`mx-auto mt-1.5 max-w-[340px] break-keep text-[12.5px] font-semibold leading-[1.5] md:mx-0 md:max-w-[460px] md:text-[14px] ${dark ? 'text-white/45' : 'text-black/45'}`}>{t(`${key}.lede`)}</p>}
          <Island name="title-actions"><TitleActions guide={guide} dark={dark} /></Island>
          {/* What a clear pays (퍼즐피스), on every puzzle. */}
          <Island name="puzzle-piece"><PuzzlePieceNote game={id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)} tone={tone} className="mx-auto mt-4 max-w-[380px] md:mx-0 md:max-w-[460px]" /></Island>
          {/* Key facts: one row of three under the buttons. */}
          <dl className={`mt-4 grid grid-cols-3 divide-x border-t pt-3 md:max-w-[460px] ${line} ${dark ? 'border-white/10' : 'border-black/10'}`}>
            {facts.map(([Icon, label, value]) => (
              <div key={label} className="min-w-0 px-1.5 first:pl-0 last:pr-0 md:px-3 md:first:pl-0">
                <dt className={`flex items-center justify-center gap-1 text-[10.5px] font-black tracking-[0.04em] md:justify-start ${dark ? 'text-white/45' : 'text-black/45'}`}><Icon size={13} className="shrink-0 text-(--accent)" />{label}</dt>
                <dd className="mt-0.5 break-keep text-[12.5px] font-extrabold leading-[1.35]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Who is on top (블록쌓기: its 기본 / 유리 블록 switch carries the ranking and what the mode is). */}
      {id === 'blockstack' ? <div className="mt-5"><BlockStackModeIntro /></div> : <>
        {hasRankCard(id) && <div className="mt-5"><GameRankCard game={id} tone={tone} /></div>}
        {id === 'propositionGo' && <div className="mt-5"><PropRankCard /></div>}
      </>}

      {/* The intro ad: its own zone between two rules, under the ranking card (its rows hold no control) and above the
          description, so the start buttons, the ranking's 전체 보기 and the update notes all stay ~150px away (블록쌓기 has no
          description there, so a taller band). */}
      {showsAds(id) && <AdBand placement="intro" tone={tone} className={`mt-6 border-y pt-8 ${id === 'blockstack' ? 'pb-32' : 'pb-20'} ${dark ? 'border-white/10' : 'border-black/10'}`} />}

      {/* What the game is. */}
      {id !== 'blockstack' && <>
        {/* English only: a question heading over an answer that stands on its own (what it is, players, how to win, where
            it is free), for search snippets and AI assistants. Games without one keep the plain tagline. */}
        {t.has(`${key}.answer`) && <h2 className="mt-5 text-[17px] font-black tracking-[-0.02em] sm:text-lg">{t('whatIs', { game: tc(id) })}</h2>}
        <p className={`${t.has(`${key}.answer`) ? 'mt-1.5' : 'mt-5'} max-w-2xl break-keep text-[15px] leading-[1.78] sm:text-base ${dark ? 'text-white/65' : 'text-black/60'}`}>{t(t.has(`${key}.answer`) ? `${key}.answer` : `${key}.tagline`)}</p>
      </>}
      {extra && <div className="mt-3">{extra}</div>}

      {hasGameUpdates(id) && <div className="mt-4"><GameUpdatesSection game={id} tone={tone} /></div>}

      <div className={`mt-3 rounded-2xl border p-4 backdrop-blur sm:p-5 ${card}`}>
        <h2 className="flex items-center gap-2 text-[15px] font-black"><span className="h-3.5 w-1 rounded-full bg-(--accent)" />{t('rules')}</h2>
        <ol className={`mt-2 divide-y ${line}`}>
          {rules.map((rule, i) => (
            <li key={rule} className={`flex gap-3 py-3 text-[14px] leading-[1.7] ${dark ? 'text-white/80' : 'text-black/75'}`}>
              <span className="mt-[3px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] bg-(--accent)/15 font-mono text-[11px] font-black text-(--accent)">{i + 1}</span>
              <span className="break-keep">{rule}</span>
            </li>
          ))}
        </ol>
        <p className={`border-t pt-3 text-xs leading-6 ${dark ? 'border-white/10 text-white/50' : 'border-black/10 text-black/50'}`}><b className="font-black">{t('origin')}</b> · {t(`${key}.origin`)}</p>
        <p className={`mt-1 text-[10px] leading-5 ${dark ? 'text-white/30' : 'text-black/35'}`}>{tc('unofficialNotice')}</p>
      </div>

      {/* Phones: a second ad under the rules card (no control in it), 150px above whatever button comes next (owner, 12/27). */}
      {showsAds(id) && <AdBand placement="list" tone={tone} className="pb-36 pt-14 lg:hidden" />}
    </div>
  );
}
