// 「고수들의 비법」 columns: the shared building blocks. Every column is a guide built the same way:
//   a hook intro with numbers → 3–5 KEYs (what, the evidence from the player's own records, a diagram or replay moment,
//   「따라 해 보기」, the mistake it saves you from) → play by phase → growth (where the data shows it) → 「이 KEY 하나만
//   기억하세요」 + links + the contact line.
// Numbers come from aggregates of the player's own clears or games (taken 2026-12-20). No ids of any kind.
import type { ReactNode } from 'react';
import type { GuideBlock, GuideSection } from '@/content/guides/types';
import { Link } from '@/i18n/routing';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import LogicDiagram from '@/components/logic/LogicDiagram';
import { FIGURES } from '@/lib/logicGuide';
import { PLAYER_COLUMNS, MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT, type Loc } from './ranker-shared';

export type { Loc };
export const TAKEN_AT = '2026-12-20';

/** One KEY of a column. */
export type KeySpec = {
  id: string;
  title: string;
  lead: string;
  /** What the KEY is and why it works, a paragraph each. */
  explain: string[];
  /** The evidence from the player's records (one paragraph, numbers). */
  evidence: string;
  figure?: ReactNode;
  caption?: string;
  /** 「따라 해 보기」: short concrete steps. */
  drill: string[];
  /** The common mistake this KEY avoids. */
  mistake: string;
};

const L = {
  ko: { key: (n: number) => `KEY ${n}`, evidence: '기록으로 본 근거', drill: '따라 해 보기', mistake: '이걸로 피하는 흔한 실수' },
  en: { key: (n: number) => `KEY ${n}`, evidence: 'What the records show', drill: 'Try it', mistake: 'The common mistake it avoids' },
};

export function keySection(loc: Loc, n: number, k: KeySpec): GuideSection {
  const t = L[loc];
  const blocks: GuideBlock[] = [
    ...k.explain.map((text): GuideBlock => ({ type: 'p', text })),
    { type: 'callout', tone: 'note', title: t.evidence, text: k.evidence },
  ];
  if (k.figure) blocks.push({ type: 'figure', node: k.figure, caption: k.caption });
  blocks.push(
    { type: 'h3', text: t.drill },
    { type: 'list', ordered: true, items: k.drill },
    { type: 'callout', tone: 'warn', title: t.mistake, text: k.mistake },
  );
  return { id: k.id, title: `${t.key(n)} · ${k.title}`, lead: k.lead, level: 'intermediate', blocks };
}

/** One 「결정적 장면」: a real moment of the player's game, the evidence the move is read from, the reasoning in plain
 *  steps, the check with the site's own solver or AI engine, the pattern to take away, and a drill board. */
export type MomentSpec = {
  id: string;
  title: string;
  lead: string;
  /** What was happening just before (a paragraph each). */
  situation: string[];
  /** The board (KeyMoment). */
  figure: ReactNode;
  caption?: string;
  /** The reasoning, step by step. */
  why: string[];
  /** What the site's solver / AI engine says about the move (honest if it was not forced or not the best). */
  engine: string;
  /** 「이 모양이 보이면 → 이렇게」 */
  pattern: { see: string; act: string };
  /** 「따라 해 보기」 (MomentQuiz). */
  drill?: ReactNode;
  /** An extra remark, e.g. an inference marked as such. */
  note?: string;
};

const ML = {
  ko: { head: (n: number) => `결정적 장면 ${n}`, why: '왜 이 수인가요', engine: '엔진으로 확인', pattern: '이 모양이 보이면', see: '보이면', act: '이렇게', drill: '따라 해 보기' },
  en: { head: (n: number) => `Key moment ${n}`, why: 'Why this move', engine: 'Checked with the engine', pattern: 'When you see this', see: 'See', act: 'Do', drill: 'Try it' },
};

export function momentSection(loc: Loc, n: number, m: MomentSpec): GuideSection {
  const t = ML[loc];
  const blocks: GuideBlock[] = [
    ...m.situation.map((text): GuideBlock => ({ type: 'p', text })),
    { type: 'figure', node: m.figure, caption: m.caption, wide: true },
    { type: 'h3', text: t.why },
    { type: 'list', ordered: true, items: m.why },
    { type: 'callout', tone: 'note', title: t.engine, text: m.engine },
  ];
  if (m.note) blocks.push({ type: 'p', text: m.note });
  if (m.drill) blocks.push({ type: 'h3', text: t.drill }, { type: 'figure', node: m.drill, wide: true });
  // the takeaway closes the section, so a drill's buttons never sit right above the next section's ad
  blocks.push({ type: 'callout', tone: 'tip', title: t.pattern, text: `**${t.see}** ${m.pattern.see} → **${t.act}** ${m.pattern.act}` });
  return { id: m.id, title: `${t.head(n)} · ${m.title}`, lead: m.lead, level: 'intermediate', blocks };
}

/** A play-by-phase section: one h3 + paragraphs per phase. */
export function phaseSection(id: string, title: string, lead: string, phases: { name: string; text: string[]; figure?: ReactNode; caption?: string }[]): GuideSection {
  const blocks: GuideBlock[] = [];
  for (const p of phases) {
    blocks.push({ type: 'h3', text: p.name }, ...p.text.map((text): GuideBlock => ({ type: 'p', text })));
    if (p.figure) blocks.push({ type: 'figure', node: p.figure, caption: p.caption });
  }
  return { id, title, lead, blocks };
}

/** A small weekly chart (aggregates only: one value per week of play, counted from the player's first week). */
export function weekly(loc: Loc, label: string, values: number[], opts: { unit?: string; decimals?: number; series?: string; x?: string } = {}): ReactNode {
  return (
    <GTBarChart
      label={label}
      categories={values.map((_, i) => (loc === 'ko' ? `${i + 1}주째` : `Week ${i + 1}`))}
      series={[{ name: opts.series ?? (loc === 'ko' ? '중앙값' : 'median'), values }]}
      unit={opts.unit ?? ''}
      decimals={opts.decimals ?? 0}
      xLabel={opts.x ?? (loc === 'ko' ? '처음 기록이 있는 주부터 차례로' : 'from the first week with records, in order')}
    />
  );
}

/** A technique diagram from the logic guides (FIGURES in src/lib/logicGuide.ts), boxed like the other figures. */
export function tech(name: keyof typeof FIGURES, label: string): ReactNode {
  return (
    <div className="mx-auto max-w-[300px] rounded-xl border border-white/10 bg-white/[0.035] p-3">
      <LogicDiagram fig={FIGURES[name]} label={label} id={`mk-${name}`} />
    </div>
  );
}

/** Several technique diagrams side by side, each with its caption. */
export function techs(items: [keyof typeof FIGURES, string][]): ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(([name, cap]) => (
        <figure key={name} className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
          <div className="mx-auto max-w-[170px]"><LogicDiagram fig={FIGURES[name]} label={cap} id={`mk-${name}`} /></div>
          <figcaption className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{cap}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Two numbers side by side (the player vs everyone else), for a quick "how far ahead" read. */
export function versus(items: { label: string; me: string; all: string }[], heads: [string, string]): ReactNode {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
          <p className="break-keep text-[12px] font-bold text-white/50">{it.label}</p>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="text-2xl font-black text-(--accent)">{it.me}</span>
            <span className="text-[12px] font-bold text-white/45">{heads[0]}</span>
            <span className="ml-auto text-lg font-black text-white/70">{it.all}</span>
            <span className="text-[12px] font-bold text-white/45">{heads[1]}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

type LinkItem = { href: string; label: string; sub?: string };
function Links({ items }: { items: LinkItem[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it.href}>
          <Link href={it.href} className="block h-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 transition hover:border-(--accent)/60">
            <span className="block break-keep text-[14px] font-black text-white/90">{it.label} →</span>
            {it.sub && <span className="mt-0.5 block break-keep text-[12px] leading-5 text-white/50">{it.sub}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The closing section: the one KEY to remember, links (the game, its guide, related columns, the hub) and the line for
 * the player in the post.
 */
export function closing(loc: Loc, o: { slug: string; key: string; why: string; games: LinkItem[]; related: string[] }): GuideSection {
  const ko = loc === 'ko';
  const cols: LinkItem[] = o.related.map((s) => PLAYER_COLUMNS.find((c) => c.slug === s)).filter((c) => c !== undefined)
    .map((c) => ({ href: `/devlog/${c.slug}`, label: c[loc].title, sub: c[loc].game }));
  if (o.slug !== MASTERS_HUB_SLUG) cols.push({ href: `/devlog/${MASTERS_HUB_SLUG}`, label: ko ? '고수들의 비법 — 9명 한눈에 보기' : "Masters' secrets: all nine at a glance", sub: ko ? '공통 원칙과 게임별 목록' : 'Shared principles and an index by game' });
  return {
    id: 'remember',
    title: ko ? '이 KEY 하나만 기억하세요' : 'If you remember one KEY',
    blocks: [
      { type: 'callout', tone: 'tip', title: o.key, text: o.why },
      { type: 'h3', text: ko ? '바로 해 보기' : 'Go try it' },
      { type: 'figure', node: <Links items={o.games} /> },
      { type: 'h3', text: ko ? '함께 읽으면 좋은 글' : 'Read next' },
      { type: 'figure', node: <Links items={cols} /> },
      CONTACT[loc],
    ],
  };
}

/** The sources every column lists (what was read and how). */
export function baseSources(loc: Loc, what: string[]): string[] {
  const ko = loc === 'ko';
  return [
    ...what,
    ko
      ? `모든 숫자는 ${TAKEN_AT} 기준 플레이 기록의 읽기 전용 집계예요. 기록 미인정 이력이 있는 플레이어와 판은 비교 표본에서 뺐어요.`
      : `Every number is a read-only aggregate of the play records as of ${TAKEN_AT}. Players and runs with a flagged record are left out of the comparison samples.`,
    ko
      ? '기록에는 수와 시간만 남고 생각은 남지 않아요. "왜 그렇게 뒀는지"는 기록으로 보이는 데까지만 짐작했고, 짐작인 곳은 "짐작이에요"라고 적었어요.'
      : 'The records hold moves and times, not thoughts. Any "why" is an inference from the record, and is marked as one.',
  ];
}

/** Ad-free spacer note for the replay (kept out of ad zones: the page places ads between sections only). */
export const REPLAY_NOTE = {
  ko: '▶을 누르면 실제 기록 그대로 다시 둬요. 장면 버튼으로 중요한 순간에 바로 갈 수 있어요.',
  en: 'Press ▶ to play the real record back. The chips jump to the key moments.',
};
