// The guide tips shown beside a replay. Server-only (it reads the guides): the words live in src/content/guides/ alone,
// and this file only points at them. Checked by scripts/records-replay/review.test.ts.
import type { GameGuide } from '@/content/guides/types';
import blindGomoku from '@/content/guides/blind-gomoku';
import colorLinkDuel from '@/content/guides/color-link-duel';
import flipOmok from '@/content/guides/flip-omok';
import janggi from '@/content/guides/janggi';
import laserJanggi from '@/content/guides/laser-janggi';
import monorail from '@/content/guides/monorail';
import morris from '@/content/guides/nine-mens-morris';
import pointOmok from '@/content/guides/point-omok';
import russianJanggi from '@/content/guides/russian-janggi';
import threeStoryOmok from '@/content/guides/three-story-omok';
import wallgo from '@/content/guides/wallgo';
import wallgo2 from '@/content/guides/wallgo-2';
import type { GameId } from '@/lib/stats';

export type ReplayTip = { topic: string; title: string; body: string };
export type ReplayTips = Partial<Record<GameId, ReplayTip[]>>;

/** topic (as in review/games.ts) → [section id, block, item]; the first ones show when no advice asks for another. */
type Refs = Record<string, [string, number, number?]>;
export const TIP_REFS: Partial<Record<GameId, [GameGuide, Refs]>> = {
  janggi: [janggi, { king: ['beginner', 1, 0], hole: ['beginner', 1, 1], hand: ['beginner', 1, 3], block: ['intermediate', 4, 0], threat: ['intermediate', 4, 1] }],
  russian_janggi: [russianJanggi, { winNow: ['beginner', 1, 0], block: ['beginner', 1, 1], fork: ['intermediate', 2, 3], uncork: ['mistakes', 0, 0] }],
  wallgo: [wallgo, { door: ['intermediate', 2, 0], watch: ['mistakes', 1, 0], cut: ['advanced', 6, 1], body: ['beginner', 2, 2] }],
  wallgo2: [wallgo2, { watch: ['beginner', 1, 3], door: ['advanced', 2, 0], cut: ['advanced', 2, 1], count: ['intermediate', 1, 2] }],
  point_omok: [pointOmok, { big: ['beginner', 1, 1], tie: ['beginner', 1, 2], quiet: ['beginner', 1, 0] }],
  blind_gomoku: [blindGomoku, { unsure: ['beginner', 1, 3], twoWay: ['advanced', 0, 1], sure: ['advanced', 0, 3] }],
  flip_omok: [flipOmok, { back: ['beginner', 1, 1], fork: ['intermediate', 0, 0], reserve: ['when-to-flip', 2, 2] }],
  three_story_omok: [threeStoryOmok, { cover: ['covering', 1, 0], leave: ['covering', 1, 1], tower: ['covering', 1, 2] }],
  laser_janggi: [laserJanggi, { nextBeam: ['beginner', 1, 2], ownBeam: ['mistakes', 0, 0], mirror: ['beginner', 2, 2], twoStep: ['intermediate', 1, 0] }],
  nine_mens_morris: [morris, { blockTwo: ['beginner', 1, 1], fork: ['beginner', 1, 3], room: ['intermediate', 1, 0] }],
  monorail: [monorail, { three: ['beginner', 0, 3], check: ['mistakes', 0, 1], dead: ['mistakes', 0, 2], hasty: ['mistakes', 0, 4], detour: ['intermediate', 1, 1] }],
  color_link_duel: [colorLinkDuel, { feel: ['beginner', 1, 0], retrace: ['beginner', 1, 1], first: ['mistakes', 0, 0], narrow: ['advanced', 7, 0] }],
};

const plain = (s: string) => { const x = s.replaceAll('**', '').trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
/** A guide line as a tip: a list line written "**title**: body", or a card. Null when the guide moved on without us. */
export function readTip(guide: GameGuide, locale: 'ko' | 'en', [section, block, item = 0]: Refs[string]): Omit<ReplayTip, 'topic'> | null {
  const b = guide[locale].sections.find((s) => s.id === section)?.blocks[block];
  if (b?.type === 'cards') return b.items[item] ? { title: plain(b.items[item].title), body: plain(b.items[item].body) } : null;
  const line = b?.type === 'list' ? b.items[item] : undefined, m = line?.match(/^\*\*(.+?)\*\*[:.]?\s*(.+)$/);
  return m ? { title: plain(m[1].replace(/[:.]$/, '')), body: plain(m[2]) } : null;
}

export function replayTips(locale: string): ReplayTips {
  const lang = locale === 'en' ? 'en' : 'ko';
  return Object.fromEntries(Object.entries(TIP_REFS).map(([game, [guide, refs]]) => [game,
    Object.entries(refs).flatMap(([topic, ref]) => { const tip = readTip(guide, lang, ref); return tip ? [{ topic, ...tip }] : []; })]));
}
