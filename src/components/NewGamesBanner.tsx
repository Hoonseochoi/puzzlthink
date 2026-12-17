"use client";

import type { ComponentType } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame, GameId } from '@/lib/gameCatalog';
import SkinDecor, { alpha, useBannerSkin } from './BannerSkin';
import { FitTile } from './OpenMatchCard';

/**
 * 「✨ 새로 나온 게임」 (owner 12/17: "새로 만든 게임들 추천으로 보여줘 배너 만들어서"): the newest games under today's pick,
 * in the weekly banner skins (kind 'fresh'). `games` comes newest first (the home's NEW list), already without the games
 * the Google Play app hides. Phone: a swipeable row of mini cards; web: picture cards two by two, four across on desktop.
 */
export default function NewGamesBanner({ games, Preview, onOpen, onMore, web = false, className = '' }: {
  games: CatalogGame[]; Preview: ComponentType<{ id: GameId }>; onOpen?: (href: string) => void; onMore?: () => void; web?: boolean; className?: string;
}) {
  const th = useTranslations('HomeApp');
  const t = useTranslations('Home');
  const tc = useTranslations('Common');
  const skin = useBannerSkin('fresh');
  const shown = games.slice(0, 4);
  if (!shown.length) return null;
  const hook = (id: GameId) => (th.has(`newHook_${id}`) ? th(`newHook_${id}`) : t.has(`${id}Description`) ? t(`${id}Description`) : '');
  const thumb = (g: CatalogGame, cls: string) => (
    <span className={`relative block shrink-0 overflow-hidden rounded-[12px] ${cls}`} style={{ background: `linear-gradient(160deg, ${alpha(g.color, 0.55)} 0%, ${alpha(g.color, 0.2)} 100%)`, boxShadow: `inset 0 0 0 1px ${alpha(g.color, 0.45)}` }}>
      <span className="absolute inset-[8%] overflow-hidden rounded-[9px] bg-[#17201e]/90"><FitTile title={tc(g.id)} className="h-full w-full"><Preview id={g.id} /></FitTile></span>
    </span>
  );
  return (
    <section data-testid="new-games-banner" className={`relative overflow-hidden rounded-[22px] text-white ${web ? 'flex flex-col p-3.5 lg:rounded-[26px] lg:p-5' : 'p-3'} ${className}`} style={{ background: skin.bg }}>
      <SkinDecor skin={skin} />
      <div className="relative flex items-center gap-1.5">
        <h2 className={`flex items-center gap-1 font-black tracking-[-0.03em] ${web ? 'text-[15px] lg:text-[19px]' : 'text-[15px]'}`}><span aria-hidden>✨</span>{th('newGamesTitle')}</h2>
        <span className="rounded-full bg-[#ff4d5e] px-1.5 py-0.5 text-[9px] font-black tracking-[0.08em] text-white shadow-[0_0_10px_rgba(255,77,94,.5)]">NEW</span>
        {onMore && (
          <button type="button" onClick={onMore} className="ml-auto flex items-center text-[11px] font-black transition hover:opacity-80" style={{ color: skin.accent }}>
            {th('newGamesMore')}<ChevronRight size={13} />
          </button>
        )}
      </div>
      {web ? (
        <ul className="relative mt-2.5 grid flex-1 grid-cols-2 gap-2 lg:mt-3.5 lg:grid-cols-4 lg:content-center lg:gap-3">
          {shown.map((g) => (
            <li key={g.id} className="min-w-0">
              <Link href={g.href} onClick={() => onOpen?.(g.href)}
                className="group flex h-full flex-col justify-center rounded-2xl bg-white/[0.08] p-2 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/[0.14]">
                {thumb(g, 'aspect-square w-full rounded-[16px]')}
                <span className="mt-2 min-w-0 px-0.5">
                  <b className="block truncate text-[12.5px] font-black tracking-[-0.02em] lg:text-[14px]">{tc(g.id)}</b>
                  <span className="mt-0.5 line-clamp-2 block break-keep text-[10px] font-bold leading-[13px] text-white/75 lg:text-[11px] lg:leading-[14px]">{hook(g.id)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="relative -mx-3 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 [scrollbar-width:none]">
          {shown.map((g) => (
            <li key={g.id} className="w-[148px] shrink-0 snap-start">
              <Link href={g.href} onClick={() => onOpen?.(g.href)} className="flex items-center gap-2 rounded-2xl bg-white/[0.08] p-1.5 ring-1 ring-white/10 active:scale-[.97]">
                {thumb(g, 'h-12 w-12')}
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[12.5px] font-black tracking-[-0.02em]">{tc(g.id)}</b>
                  <span className="mt-0.5 line-clamp-2 block break-keep text-[10px] font-bold leading-[13px] text-white/75">{hook(g.id)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
