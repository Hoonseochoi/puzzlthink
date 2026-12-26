// The pieces of /shows (server components): the lettering, a game's picture card, the rule list, an article card.
import type { ReactNode } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GamePreview } from '@/components/HomeClient';
import { FitTile } from '@/components/OpenMatchCard';
import type { LabArticle } from '@/content/lab';
import { gamePath } from '@/content/shows';
import type { Show, ShowGame, ShowLocale } from '@/content/shows/types';
import { airName, airWhen, type PlayCard } from '@/content/showHub';
import type { GameId } from '@/lib/gameCatalog';
import { Emblem } from './Emblems';
import type { WorldId } from './worlds';

/** A headline in a show's lettering. 소사이어티 게임 is set like a poster: each word on its own tilted block. */
export function Lettering({ world, text, className = '', stack = false }: { world: WorldId; text: string; className?: string; stack?: boolean }) {
  const words = text.split(' ');
  if (world === 'society') {
    // 'The Society Game' keeps its article with the next word, so there are two blocks in both languages
    const blocks = words.length > 2 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : words;
    return (
      <span className={`sh-let f-society ${stack ? 'flex flex-col items-center' : 'inline-flex flex-wrap items-center justify-center gap-x-1'} ${className}`}>
        {blocks.map((w, i) => (
          <span key={i} className={`inline-block border-[.06em] border-[#16130f] px-[.22em] pb-[.1em] pt-[.12em] leading-none ${i % 2 ? 'rotate-2 bg-[#19a58f] text-white' : '-rotate-2 bg-[#f2592a] text-white'} ${stack && i ? '-mt-[.06em]' : ''}`}>{w}</span>
        ))}
      </span>
    );
  }
  return (
    <span className={`sh-let f-${world} sh-ink-${world} ${stack ? 'block text-center' : ''} ${className}`}>
      {stack ? words.map((w, i) => <span key={i} className="block">{w}</span>) : text}
    </span>
  );
}

export const Tile = ({ id, title }: { id: GameId; title: string }) => <FitTile title={title} className="h-full w-full"><GamePreview id={id} /></FitTile>;

/** One playable game: the whole card opens the game; the small link beside 플레이 opens its rules as aired. */
export function GameCard({ card, show, loc, siteName, desc, big = false, className = '' }: {
  card: PlayCard; show?: Show; loc: ShowLocale; siteName: string; desc?: string; big?: boolean; className?: string;
}) {
  const ko = loc === 'ko';
  return (
    <li data-play-game={card.id} className={`sh-card ${className}`}>
      <div className={`sh-pic ${big ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[250px] lg:flex-1' : 'aspect-[5/4] lg:aspect-auto lg:min-h-[205px] lg:flex-1'}`}><Tile id={card.id} title={siteName} /></div>
      <div className={`sh-body flex flex-col ${big ? 'p-3.5 sm:p-4' : 'flex-1 p-2.5 sm:p-3.5 lg:flex-none'}`}>
        <p className={`truncate font-extrabold text-[color:var(--sub)] ${big ? 'text-[12px]' : 'text-[10.5px] sm:text-[11.5px]'}`}>{card.when}</p>
        <h4 className={`mt-0.5 break-keep font-black leading-tight tracking-[-0.04em] ${big ? 'text-[22px] sm:text-[24px]' : 'text-[15.5px] sm:text-[17px]'}`}>
          <Link href={card.href} className="sh-cover outline-none">{card.name}</Link>
        </h4>
        {desc && <p className="mt-1 line-clamp-2 break-keep text-[12.5px] font-medium leading-[18px] text-[color:var(--sub)]">{desc}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <span aria-hidden className={`sh-play ${big ? 'px-4 py-2 text-[13.5px]' : 'px-2.5 py-1.5 text-[11.5px]'}`}><Play size={big ? 13 : 10} className="fill-current" />{ko ? '플레이' : 'Play'}</span>
          {show && <Link href={gamePath(show, card.game)} aria-label={ko ? `${card.name} 방송 규칙` : `${card.name}: rules on the show`} className="relative z-[2] -my-2 flex min-h-11 items-center whitespace-nowrap px-1 text-[11.5px] font-extrabold text-[color:var(--sub)] underline-offset-4 hover:underline">{ko ? '방송 규칙' : 'TV rules'}</Link>}
        </div>
      </div>
    </li>
  );
}

/** Playable games as slim rows, still one tap to play: those a season shares with a newer one, and the other shows'. */
export function AgainRow({ cards, title, names }: { cards: PlayCard[]; title?: string; names: (id: GameId) => string }) {
  return (
    <div className={title ? 'mt-4' : ''}>
      {title && <h4 className="mb-2 text-[12.5px] font-black text-[color:var(--sub)]">{title}</h4>}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {cards.map((c) => (
          <li key={c.id} data-play-game={c.id}>
            <Link href={c.href} className="flex min-h-[58px] items-center gap-2.5 rounded-[10px] border border-[color:var(--line)] bg-[color:var(--card)] p-1.5 pr-2 transition active:scale-[.98]">
              <span className="h-[46px] w-[46px] shrink-0 overflow-hidden rounded-[7px] bg-[color:var(--pic)]"><Tile id={c.id} title={names(c.id)} /></span>
              <span className="min-w-0 flex-1"><b className="block break-keep text-[13px] font-black leading-[16px] tracking-[-0.03em]">{c.name}</b><span className="block truncate text-[10.5px] font-bold text-[color:var(--sub)]">{c.when}</span></span>
              <Play size={12} className="shrink-0 fill-current text-[color:var(--hot)]" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RuleRow({ show, game, loc }: { show: Show; game: ShowGame; loc: ShowLocale }) {
  return (
    <li>
      <Link href={gamePath(show, game)} prefetch={false} className="sh-rule-row group">
        <BookOpen size={13} className="shrink-0 text-[color:var(--sub)]" />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold group-hover:underline">{airName(game, loc)}</span>
        <span className="max-w-[46%] shrink-0 truncate text-[11px] font-medium text-[color:var(--sub)]">{airWhen(game, loc)}</span>
        <ChevronRight size={13} className="shrink-0 text-[color:var(--sub)]" />
      </Link>
    </li>
  );
}

/** Games with rules but no playable version: a plain list, nothing like the picture cards. The first few show, the rest open. */
export function RuleList({ show, games, loc, title, note, head = 3 }: { show: Show; games: ShowGame[]; loc: ShowLocale; title: string; note: string; head?: number }) {
  if (!games.length) return null;
  // never a button for a single row
  const ko = loc === 'ko', cut = games.length <= head + 1 ? games.length : head, first = games.slice(0, cut), rest = games.slice(cut);
  return (
    <div className="mt-7" data-play-hide="articles">
      <h4 className="flex items-baseline gap-2 text-[15px] font-black tracking-[-0.03em]">{title}<span className="text-[11.5px] font-bold text-[color:var(--sub)]">{note}</span></h4>
      <ul className="mt-1.5 sm:columns-2 sm:gap-8 [&>li]:break-inside-avoid">{first.map((g) => <RuleRow key={g.slug} show={show} game={g} loc={loc} />)}</ul>
      {rest.length > 0 && (
        <details className="sh-rules flex flex-col">
          <summary className="flex min-h-11 items-center justify-center gap-1 text-[13px] font-black text-[color:var(--sub)]">
            <span className="sh-sum-more">{ko ? `규칙 ${rest.length}개 더 보기` : `${rest.length} more rule pages`}</span><span className="sh-sum-less">{ko ? '접기' : 'Show fewer'}</span><ChevronDown size={15} className="sh-chev transition" />
          </summary>
          <ul className="sm:columns-2 sm:gap-8 [&>li]:break-inside-avoid">{rest.map((g) => <RuleRow key={g.slug} show={show} game={g} loc={loc} />)}</ul>
        </details>
      )}
    </div>
  );
}

const CATEGORY = {
  ko: { shows: '시즌 총정리', guides: '공략', gameTheory: '게임 이론', devlog: '개발 노트', boardGames: '보드게임 백과', sudoku: '스도쿠', job: '취업띵크' },
  en: { shows: 'Season guide', guides: 'Strategy guide', gameTheory: 'Game theory', devlog: 'Dev notes', boardGames: 'Encyclopedia', sudoku: 'Sudoku', job: 'Job tests' },
} as const;

/** An article beside the games: picture, section, title and one line. A season round-up carries the show's emblem. */
export function ReadCard({ a, loc, world, uid, className = '' }: { a: LabArticle; loc: ShowLocale; world: WorldId; uid: string; className?: string }) {
  const min = a.minutes ? (loc === 'ko' ? ` · ${a.minutes}분` : ` · ${a.minutes} min`) : '';
  return (
    <li className={`sh-read p-2.5 ${className}`}>
      <span className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[8px] bg-[color:var(--pic)]">
        {a.category === 'shows' || !a.games[0] ? <Emblem world={world} uid={uid} className="h-full w-full p-1" /> : <Tile id={a.games[0]} title="" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-black text-[color:var(--cat)]">{CATEGORY[loc][a.category]}{min}</span>
        <Link href={a.path} className="sh-cover mt-0.5 line-clamp-2 break-keep text-[14.5px] font-black leading-[19px] tracking-[-0.03em] outline-none hover:underline">{a.title}</Link>
        <span className="mt-0.5 block truncate text-[12px] font-medium text-[color:var(--sub)]">{a.lead}</span>
      </span>
    </li>
  );
}

export function ReadRow({ articles, title, loc, world, uid }: { articles: LabArticle[]; title: string; loc: ShowLocale; world: WorldId; uid: string }) {
  if (!articles.length) return null;
  return (
    <div className="mt-8" data-play-hide="articles">
      <h4 className="text-[15px] font-black tracking-[-0.03em]">{title}</h4>
      <ul className={`mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2 ${articles.length === 3 ? 'lg:grid-cols-3' : ''}`}>{articles.map((a, i) => <ReadCard key={a.key} a={a} loc={loc} world={world} uid={`${uid}-r${i}`} />)}</ul>
    </div>
  );
}

/** One mark per game of a season, lit when it can be played here. */
export function Pips({ on, total, label }: { on: number; total: number; label: ReactNode }) {
  return (
    <div>
      <p className="break-keep text-[13px] font-extrabold">{label}</p>
      <div aria-hidden className="mt-2 flex max-w-[420px] flex-wrap gap-[4px]">{Array.from({ length: total }, (_, i) => <span key={i} className={`sh-pip ${i < on ? 'on' : ''}`} />)}</div>
    </div>
  );
}
