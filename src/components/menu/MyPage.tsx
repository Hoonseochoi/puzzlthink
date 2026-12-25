"use client";

// The member's half of the phone menu: my games in the order I play them, my last results, my icons and the guides of my
// games. Everything comes from one my_menu_page() answer (useMyPage) and is about the signed-in player only.
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type CatalogGame, type GameId as CatalogId } from '@/lib/gameCatalog';
import { bestLine } from '@/lib/gameReviews';
import { STATS_ID } from '@/lib/openRooms';
import type { GameId } from '@/lib/stats';
import { useNow } from '@/lib/useNow';
import { PLAY_HOURS } from '../BadgeIcons';
import { Picture } from '../GamePicture';
import { Stone } from '../StoneAvatar';
import { RARITY_LOOK, rarityOf } from '../match/rarity';
import { useIconLabel } from '../useIconLabel';
import { CARD, FOCUS, MORE, Section } from './parts';
import type { MyGame, MyPage, MyResult } from './useMyPage';

/** Catalog game of a records id. 유리 블록 is 블록쌓기's other mode, with its own page. */
const BY_STATS = new Map<GameId, CatalogGame>(GAMES.flatMap((g) => (g.id === 'missingStudy' ? [] : [[STATS_ID[g.id], g] as const])));
const gameOf = (id: GameId) => BY_STATS.get(id === 'blockglass' ? 'blockstack' : id);
/** Kept as solo results, but played against the AI. */
const VS_AI: readonly GameId[] = ['hidden_word', 'hidden_word_plus'];

const NAME = 'block truncate text-[14px] font-black leading-[18px] tracking-[-0.05em]';
const SUB = 'block truncate text-[11.5px] font-bold leading-4 tracking-[-0.03em] text-black/60';
const useNumber = () => { const en = useLocale() === 'en'; return (n: number) => n.toLocaleString(en ? 'en-US' : 'ko-KR'); };

/** "1,204판 · 대전 승률 54% · 퍼즐 클리어 321": only the parts there is something to say about. */
export function useMyLine() {
  const t = useTranslations('Menu');
  const num = useNumber();
  return ({ total: a }: MyPage) => {
    const vs = a.w + a.l + a.d;
    return [t('played', { n: num(a.n) }), vs > 0 && t('vsRate', { r: Math.round((a.w / vs) * 100) }), a.clears > 0 && t('puzzleClears', { n: num(a.clears) })].filter(Boolean).join(' · ');
  };
}

/** What a game's row says on the right: a record against someone, or clears and the best for a puzzle. */
function useRecord() {
  const t = useTranslations('Menu');
  const tr = useTranslations('Records');
  const en = useLocale() === 'en';
  const num = useNumber();
  return (g: MyGame): [string, string] => {
    const best = g.best ? bestLine(g.game, g.best, en) : '';
    const { w, l, d } = g.v, vs = w + l + d;
    if (g.kind !== 'versus' && g.s.n > 0) {
      if (g.kind === 'clears') return [t('clears', { n: num(g.s.w) }), best || t('ofTries', { n: num(g.s.n) })];
      return best ? [best, ''] : [t('played', { n: num(g.n) }), ''];
    }
    return [
      g.game === 'heavy13' ? tr('heavyLine', { first: w, mid: d, out: l }) : g.game === 'russian_roulette' ? tr('rouletteLine', { s: w, h: l })
        : d ? tr('wldLine', { w, l, d }) : tr('wlLine', { w, l }),
      vs ? tr('winRate', { r: `${Math.round((w / vs) * 100)}%` }) : '',
    ];
  };
}

/** 내 주요 게임: the five played most, most first. A tap plays. */
export function MyGames({ page, onPick }: { page: MyPage; onPick: (g: CatalogGame) => void }) {
  const t = useTranslations('Menu');
  const tc = useTranslations('Common');
  const record = useRecord();
  const num = useNumber();
  return (
    <Section title={t('main')} note={t('mainNote')}>
      <ol className={`${CARD} divide-y divide-black/[.06] overflow-hidden`}>
        {page.top.map((g) => {
          const game = gameOf(g.game);
          if (!game) return null;
          const [line, more] = record(g);
          return (
            <li key={g.game} data-play-game={game.id}>
              <Link href={game.href} onClick={() => onPick(game)} className={`flex min-h-[62px] items-center gap-3 px-3 py-1.5 transition active:bg-black/[.03] ${FOCUS} focus-visible:ring-inset`}>
                <Picture game={game} radius="rounded-[14px]" className="w-[46px] shrink-0" />
                <span className="min-w-0 flex-1"><b className="line-clamp-2 break-keep text-[14px] font-black leading-[18px] tracking-[-0.05em]">{tc(game.id)}</b><span className={SUB}>{t('played', { n: num(g.n) })}</span></span>
                <span className="shrink-0 text-right">
                  <b className="block text-[14px] font-black leading-[18px] tracking-[-0.04em]">{line}</b>
                  {more && <span className="block text-[11.5px] font-bold leading-4 tracking-[-0.03em] text-black/60">{more}</span>}
                </span>
                <ChevronRight size={16} className="-ml-1 shrink-0 text-black/35" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function useAgo() {
  const locale = useLocale();
  const now = useNow();
  return (at: string) => {
    const min = Math.max(0, Math.round((now - Date.parse(at)) / 60_000));
    if (min >= 30 * 1440) return new Date(at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'short', day: 'numeric' });
    const f = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    return min < 60 ? f.format(-min, 'minute') : min < 1440 ? f.format(-Math.floor(min / 60), 'hour') : f.format(-Math.floor(min / 1440), 'day');
  };
}

const TONE = { good: 'bg-[#e2f6ea] text-[#0b6a41]', bad: 'bg-[#fdeae6] text-[#b3341d]', even: 'bg-black/[.06] text-black/65' };

/** 최근 게임: the last five results. The rows are for reading; the title's link opens every record. */
export function MyHistory({ page, onMore }: { page: MyPage; onMore: () => void }) {
  const t = useTranslations('Menu');
  const tc = useTranslations('Common');
  const ago = useAgo();
  const outcome = (r: MyResult): [string, string] => {
    const alone = r.mode === 'solo' && !VS_AI.includes(r.game);
    if (r.result === 'draw') return [t(r.game === 'heavy13' ? 'r_mid' : 'r_draw'), TONE.even];
    if (r.result === 'win') return [t(alone ? 'r_clear' : 'r_win'), TONE.good];
    return [t(alone ? 'r_fail' : 'r_loss'), TONE.bad];
  };
  if (!page.recent.length) return null;
  return (
    <Section title={t('history')} action={<Link href="/records" onClick={onMore} className={MORE}>{t('seeAll')}<ChevronRight size={14} /></Link>}>
      <ul className={`${CARD} divide-y divide-black/[.06] px-3 py-1`}>
        {page.recent.map((r, i) => {
          const game = gameOf(r.game);
          if (!game) return null;
          const [word, tone] = outcome(r);
          return (
            <li key={`${r.at}-${i}`} data-play-game={game.id} className="flex min-h-10 items-center gap-2.5">
              <span className={`w-[50px] shrink-0 rounded-lg py-1 text-center text-[11.5px] font-black leading-4 tracking-[-0.03em] ${tone}`}>{word}</span>
              <b className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold tracking-[-0.04em]">{r.game === 'blockglass' ? tc('blockglass') : tc(game.id)}</b>
              <span className="shrink-0 text-[11.5px] font-bold tracking-[-0.02em] text-black/60">{t(`m_${r.mode === 'solo' && VS_AI.includes(r.game) ? 'ai' : r.mode}`)} · {ago(r.at)}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

const RARE = Object.keys(RARITY_LOOK);
const rareness = (icon: string) => { const at = RARE.indexOf(rarityOf(icon) ?? ''); return at < 0 ? RARE.length : at; };
const SLOTS = 4;

/** 내 아이콘: the rarest four held (newest first among equals); empty places show the icons nearest to being earned. */
export function MyIcons({ page, onOpen }: { page: MyPage; onOpen: () => void }) {
  const t = useTranslations('Menu');
  const label = useIconLabel();
  const mine = [...page.icons].sort((a, b) => rareness(a) - rareness(b)).slice(0, SLOTS); // a stable sort: newest first stays
  const next: { icon: string; note: string }[] = [];
  const hours = PLAY_HOURS.find((h) => !page.icons.includes(`t${h}`) && page.play < h * 3600);
  if (hours) {
    const left = Math.ceil((hours * 3600 - page.play) / 60);
    next.push({ icon: `t${hours}`, note: left < 60 ? t('minutesLeft', { n: left }) : t('hoursLeft', { n: Math.ceil(left / 60) }) });
  }
  for (const icon of ['fw', 'ow']) if (!page.icons.includes(icon)) next.push({ icon, note: t('oneWin') });
  const near = next.slice(0, SLOTS - mine.length);
  return (
    <Section title={t('icons')} note={page.icons.length ? t('iconsOwned', { n: page.icons.length }) : null} action={<Link href="/icons" onClick={onOpen} className={MORE}>{t('toIcons')}<ChevronRight size={14} /></Link>}>
      <Link href="/icons" onClick={onOpen} className={`${CARD} grid auto-cols-fr grid-flow-col gap-1 px-1.5 py-3 transition active:scale-[.99] ${FOCUS}`}>
        {mine.map((icon) => (
          <span key={icon} className="flex min-w-0 flex-col items-center text-center">
            <Stone name="" size={50} icon={icon} />
            <span className="mt-1.5 line-clamp-2 break-keep px-0.5 text-[11px] font-extrabold leading-[14px] tracking-[-0.05em]">{label(icon)}</span>
          </span>
        ))}
        {near.map(({ icon, note }) => (
          <span key={icon} className="flex min-w-0 flex-col items-center text-center">
            <span className="opacity-40 grayscale"><Stone name="" size={50} icon={icon} /></span>
            <span className="mt-1.5 line-clamp-2 break-keep px-0.5 text-[11px] font-extrabold leading-[14px] tracking-[-0.05em] text-black/60">{label(icon)}</span>
            <span className="text-[11px] font-black leading-[14px] tracking-[-0.04em] text-[#b3341d]">{note}</span>
          </span>
        ))}
      </Link>
    </Section>
  );
}

type GuideIndex = Partial<Record<CatalogId, { path: string; ko: [string, string]; en: [string, string] }>>;
let index: Promise<GuideIndex> | null = null;
/** Titles and lines of every guide (the static /guide-index.json), once per page. A failed read is tried again next time. */
const guideIndex = () => (index ??= fetch('/guide-index.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<GuideIndex>; }).catch(() => { index = null; return {}; }));
const GUIDES = 3;

/** 내 게임 공략: guides of the games played most. */
export function MyGuides({ page, onOpen }: { page: MyPage; onOpen: (path: string) => void }) {
  const t = useTranslations('Menu');
  const lang = useLocale() === 'en' ? 'en' : 'ko';
  const [all, setAll] = useState<GuideIndex>();
  useEffect(() => { let alive = true; guideIndex().then((v) => { if (alive) setAll(v); }); return () => { alive = false; }; }, []);
  const games = page.top.map((g) => gameOf(g.game)).filter((g): g is CatalogGame => !!g);
  const list = all ? games.filter((g) => all[g.id]).slice(0, GUIDES) : games.slice(0, GUIDES);
  if (!list.length) return null;
  return (
    <Section title={t('guides')}>
      <ul className={`${CARD} divide-y divide-black/[.06] overflow-hidden`}>
        {list.map((g) => {
          const guide = all?.[g.id];
          return (
            <li key={g.id} data-play-game={g.id} className="min-h-[62px]">
              {guide && (
                <Link href={guide.path} onClick={() => onOpen(guide.path)} className={`flex min-h-[62px] items-center gap-3 px-3 py-1.5 transition active:bg-black/[.03] ${FOCUS} focus-visible:ring-inset`}>
                  <Picture game={g} radius="rounded-[12px]" className="w-[38px] shrink-0" />
                  <span className="min-w-0 flex-1"><b className={NAME}>{guide[lang][0]}</b><span className={SUB}>{guide[lang][1]}</span></span>
                  <ChevronRight size={16} className="shrink-0 text-black/35" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Holds 내 주요 게임's place while the answer is on its way. */
export function MyLoading() {
  const t = useTranslations('Menu');
  return (
    <Section title={t('main')} note={t('mainNote')}>
      <div aria-hidden className={`${CARD} divide-y divide-black/[.06]`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-[62px] items-center gap-3 px-3">
            <span className="h-[46px] w-[46px] rounded-[14px] bg-black/[.06] motion-safe:animate-pulse" /><span className="h-4 w-24 rounded bg-black/[.06] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </Section>
  );
}
