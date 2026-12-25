// 「왜 질까」 (category 'losing'): the shared shape of every column. Two or three ways people lose a game, each with the
// evidence labelled by where it comes from (play records, simulation, or reading the board), a checked board, why it
// happens and what to do instead; then a short checklist, what the data can't say, and links.
// Only shares and percentages: no counts of players, boards or visits, and nothing about any one player.
import type { ReactNode } from 'react';
import type { GuideBlock, GuideSection } from '@/content/guides/types';
import { Links, type Loc } from './masters-kit';

export type { Loc };
export const LOSING_HUB_SLUG = 'why-we-lose';
/** The day the records were read. */
export const RECORDS_AT = '2026-12-25';

/** rec: aggregated play records. sim: games our own programs played. read: worked out from the rules on the board shown. */
export type Basis = 'rec' | 'sim' | 'read';
export type Way = {
  id: string;
  title: string;
  lead: string;
  text: string[];
  basis: [Basis, string][];
  chart?: ReactNode;
  figure: ReactNode;
  caption?: string;
  why: string[];
  instead: string[];
};

const L = {
  ko: {
    rec: '기록으로 보면', sim: '모의 대국으로 보면', read: '판을 읽어 보면', why: '왜 그럴까요', instead: '이렇게 바꿔 보세요', board: '판으로 보기',
    check: '두기 전 체크리스트', limits: '이 글이 말하지 못하는 것', go: '바로 가기', hub: '왜 질까 — 여덟 게임 한눈에', hubSub: '게임이 달라도 겹치는 습관',
  },
  en: {
    rec: 'From the records', sim: 'From simulation', read: 'Reading the board', why: 'Why it happens', instead: 'Do this instead', board: 'On the board',
    check: 'Checklist before you move', limits: "What this column can't tell you", go: 'Go to', hub: 'Why we lose: eight games at a glance', hubSub: 'The habits they share',
  },
} as const;

export function waySection(loc: Loc, n: number, w: Way): GuideSection {
  const t = L[loc];
  const p = (text: string): GuideBlock => ({ type: 'p', text });
  return {
    id: w.id, title: `${n}. ${w.title}`, lead: w.lead,
    blocks: [
      ...w.text.map(p),
      ...w.basis.map(([k, text]): GuideBlock => ({ type: 'callout', tone: 'note', title: t[k], text })),
      ...(w.chart ? [{ type: 'figure', node: w.chart, wide: true } as GuideBlock] : []),
      { type: 'h3', text: t.board },
      { type: 'figure', node: w.figure, caption: w.caption, wide: true },
      { type: 'h3', text: t.why },
      ...w.why.map(p),
      { type: 'h3', text: t.instead },
      { type: 'list', items: w.instead },
    ],
  };
}

type LinkItem = { href: string; label: string; sub?: string };
export function checklist(loc: Loc, o: { items: string[]; limits: string; links: LinkItem[]; hub?: boolean }): GuideSection {
  const t = L[loc];
  const links = o.hub === false ? o.links : [...o.links, { href: `/devlog/${LOSING_HUB_SLUG}`, label: t.hub, sub: t.hubSub }];
  return {
    id: 'checklist', title: t.check,
    blocks: [
      { type: 'list', ordered: true, items: o.items },
      { type: 'callout', tone: 'warn', title: t.limits, text: o.limits },
      { type: 'h3', text: t.go },
      { type: 'figure', node: <Links items={links} />, wide: true },
    ],
  };
}

/** The lines every column's sources share. */
export function losingSources(loc: Loc, items: string[], o: { records?: boolean } = {}): string[] {
  const ko = loc === 'ko';
  return [
    ...items,
    ...(o.records === false ? [] : [ko
      ? `기록 숫자는 모두 ${RECORDS_AT} 기준 플레이 기록을 읽기 전용으로 집계한 비율이에요. 사이트에 정상으로 남은 기록만 썼고, 많이 한 사람이 결과를 좌우하지 않게 한 사람의 판 수를 제한했어요.`
      : `Every share from the records is a read-only aggregate as of ${RECORDS_AT}. Only records the site kept as valid were used, with a cap per person so heavy players don't decide the result.`]),
    ko
      ? '그림의 판은 이 글을 위해 새로 만든 연습판이거나 프로그램끼리 둔 판이에요. 다른 사람의 판이나 지금 열려 있는 맵은 쓰지 않았어요.'
      : "The boards shown were made for this column or come from programs playing each other. None is another player's game or a live map.",
  ];
}
