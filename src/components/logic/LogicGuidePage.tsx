import { Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdSlot from '@/components/AdSlot';
import SideStickyAd from '@/components/SideStickyAd';
import SectionAd, { sectionAdSpots } from '@/components/article/SectionAd';
import ArticleEngage from '@/components/article/ArticleEngage';
import ArticleViews from '@/components/article/ArticleViews';
import JsonLd from '@/components/JsonLd';
import JobGuideLink from '@/components/job/JobGuideLink';
import { breadcrumbJsonLd, faqJsonLd, SITE_URL, thumbImages } from '@/lib/seo';
import { FIGURES, GUIDE_COPY, type LegacyLogicId } from '@/lib/logicGuide';
import { type LogicGameId, LOGIC, buildBoard } from '@/lib/logicPuzzles';
import { cageLabel } from '@/lib/kenken';
import { geometry as hexGeometry } from '@/lib/hexslither';
import { HEX_EXAMPLE, HITORI_EXAMPLE, KENKEN_EXAMPLE, LIGHTUP_EXAMPLE, NURIKABE_EXAMPLE, type ExampleStep } from '@/lib/logicGuideExamples';
import LogicDiagram, { type Figure, type HexSide, type Seg } from './LogicDiagram';
import MagicGuideFigure, { type MagicFigureId } from './MagicGuideFigure';
import LogicReplayButton from './LogicReplay';

const card = 'rounded-[18px] border border-white/10 bg-white/[0.035]';
/** A solved 6×6 마슈 board for the rules section (fixed seed, so the page never changes). */
function exampleMasyu(): Figure {
  const b = buildBoard('masyu', 6, 20270109);
  if (b.kind !== 'masyu') throw new Error('masyu');
  const n = 6, H = n * (n - 1);
  const lines: Seg[] = b.answer.flatMap((v, e) => {
    if (!v) return [];
    if (e < H) { const r = Math.floor(e / (n - 1)), c = e % (n - 1); return [[r, c, r, c + 1] as Seg]; }
    const i = e - H, r = Math.floor(i / n), c = i % n;
    return [[r, c, r + 1, c] as Seg];
  });
  const pearls = b.pearls.flatMap((p, cell) => (p ? [[Math.floor(cell / n), cell % n, p === 2 ? 'b' : 'w'] as [number, number, 'b' | 'w']] : []));
  return { kind: 'masyu', rows: n, cols: n, pearls, lines };
}

/** A solved 6×6 스타배틀 board for the rules section. */
function exampleStar(): Figure {
  const b = buildBoard('starbattle', 6, 20270109);
  if (b.kind !== 'starbattle') throw new Error('starbattle');
  const n = 6;
  const regions = Array.from({ length: n }, (_, r) => b.regions.slice(r * n, r * n + n).map((g) => String.fromCharCode(97 + g)).join(''));
  const stones = b.answer.flatMap((v, i) => (v ? [[Math.floor(i / n), i % n] as [number, number]] : []));
  return { kind: 'star', regions, stones };
}

/** A solved 6×6 누리카베 board for the rules section (the same board as the home card). */
function exampleNuri(): Figure {
  const b = buildBoard('nurikabe', 6, 20271211);
  if (b.kind !== 'nurikabe') throw new Error('nurikabe');
  const n = 6;
  const ch = (i: number) => (b.clues[i] ? (b.clues[i] < 10 ? String(b.clues[i]) : String.fromCharCode(87 + b.clues[i])) : b.answer[i] ? '#' : '.');
  return { kind: 'nuri', rows: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ch(r * n + c)).join('')) };
}

/** A solved 6×6 히토리 board for the rules section (the same board as the home card). */
function exampleHitori(): Figure {
  const b = buildBoard('hitori', 6, 20271216);
  if (b.kind !== 'hitori') throw new Error('hitori');
  const n = 6, rows = Array.from({ length: n }, (_, r) => r);
  return {
    kind: 'hitori',
    nums: rows.map((r) => b.grid.slice(r * n, r * n + n).join('')),
    marks: rows.map((r) => b.answer.slice(r * n, r * n + n).map((v) => (v ? '#' : 'o')).join('')),
  };
}

/** A solved 4×4 켄켄 board for the rules section (the same board as the home card). */
function exampleKen(): Figure {
  const b = buildBoard('kenken', 4, 20271221);
  if (b.kind !== 'kenken') throw new Error('kenken');
  const n = 4, at = (i: number) => [Math.floor(i / n), i % n] as [number, number];
  return {
    kind: 'ken', rows: n, cols: n,
    cages: b.cages.map((cage) => ({ cells: cage.cells.map(at), label: cageLabel(cage) })),
    values: Array.from({ length: n }, (_, r) => b.answer.slice(r * n, r * n + n).join('')),
  };
}

/** A solved ⬡4 육각 슬리더링크 board for the rules section (the same board as the home card). */
function exampleHex(): Figure {
  const b = buildBoard('hexslither', 4, 20271212);
  if (b.kind !== 'hexslither') throw new Error('hexslither');
  const g = hexGeometry(4);
  return {
    kind: 'hex',
    cells: g.cells.map((c, i) => [c.q, c.r, b.clues[i]] as [number, number, number]),
    lines: b.answer.flatMap((v, e) => (v ? [[g.edges[e].a, g.cellEdges[g.edges[e].a].indexOf(e)] as [number, number]] : [])),
  };
}

/** A solved 7×7 라이트업 board for the rules section (a 쉬움 board, fixed seed). */
function exampleLight(): Figure {
  const b = buildBoard('lightup', 7, 20271217);
  if (b.kind !== 'lightup') throw new Error('lightup');
  const n = 7;
  const ch = (i: number) => (b.cells[i] === -1 ? (b.answer[i] ? 'o' : '.') : b.cells[i] === -2 ? '#' : String(b.cells[i]));
  return { kind: 'light', rows: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ch(r * n + c)).join('')) };
}

// ── Worked examples: one picture per step of src/lib/logicGuideExamples.ts (everything so far, this step in gold) ──

/** Frame 0 is the bare puzzle; the copy's first step ("문제") describes it. */
const withStart = (steps: ExampleStep[]): ExampleStep[] => [{ marks: [] }, ...steps];

/** Grid games: the cells decided up to step i (as a row-major map), with step i's own cells. */
function upTo(steps: ExampleStep[], i: number) {
  const done = new Map<string, number>();
  steps.slice(0, i + 1).forEach((step) => step.marks.forEach(([r, c, v]) => done.set(`${r}-${c}`, v)));
  return { done, fresh: steps[i].marks.map(([r, c]) => [r, c] as [number, number]) };
}

function lightFrames(): Figure[] {
  const { rows, steps: given } = LIGHTUP_EXAMPLE;
  const steps = withStart(given);
  return steps.map((_, i) => {
    const { done, fresh } = upTo(steps, i);
    return { kind: 'light', fresh, rows: rows.map((line, r) => [...line].map((ch, c) => (ch !== '.' ? ch : done.get(`${r}-${c}`) === 1 ? 'o' : done.get(`${r}-${c}`) === 2 ? 'x' : '.')).join('')) };
  });
}

function nuriFrames(): Figure[] {
  const { rows, steps: given } = NURIKABE_EXAMPLE;
  const steps = withStart(given);
  return steps.map((_, i) => {
    const { done, fresh } = upTo(steps, i);
    return { kind: 'nuri', fresh, rows: rows.map((line, r) => [...line].map((ch, c) => (ch !== '_' ? ch : done.get(`${r}-${c}`) === 1 ? '#' : done.get(`${r}-${c}`) === 2 ? '.' : '_')).join('')) };
  });
}

function hitoriFrames(): Figure[] {
  const { nums, steps: given } = HITORI_EXAMPLE;
  const steps = withStart(given);
  return steps.map((_, i) => {
    const { done, fresh } = upTo(steps, i);
    return { kind: 'hitori', nums, fresh, marks: nums.map((line, r) => [...line].map((_, c) => (done.get(`${r}-${c}`) === 1 ? '#' : done.get(`${r}-${c}`) === 2 ? 'o' : '.')).join('')) };
  });
}

function kenFrames(): Figure[] {
  const { size: n, cages, steps: given } = KENKEN_EXAMPLE;
  const steps = withStart(given);
  const label = (c: (typeof cages)[number]) => (c.op === '=' ? String(c.target) : `${c.target}${c.op === '-' ? '−' : c.op}`);
  const notes = new Map<string, string>();
  return steps.map((step, i) => {
    const { done, fresh } = upTo(steps, i);
    step.notes?.forEach(([r, c, d]) => notes.set(`${r}-${c}`, d));
    return {
      kind: 'ken', rows: n, cols: n, fresh,
      cages: cages.map((c) => ({ cells: c.cells, label: label(c) })),
      values: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => String(done.get(`${r}-${c}`) ?? '.')).join('')),
      notes: [...notes].filter(([k]) => !done.has(k)).map(([k, d]) => { const [r, c] = k.split('-').map(Number); return [r, c, d] as [number, number, string]; }),
    };
  });
}

/** 육각 슬리더링크: cells shaded inside / outside, and the loop wherever two known cells (or the rim) differ. */
function hexFrames(): Figure[] {
  const g = hexGeometry(HEX_EXAMPLE.size);
  const cells = g.cells.map((c, i) => [c.q, c.r, HEX_EXAMPLE.clues[i]] as [number, number, number]);
  const rim: HexSide[] = g.cellNbrs.flatMap((nb, i) => nb.flatMap((d, k) => (d < 0 ? [[i, k] as HexSide] : [])));
  const col = new Int8Array(g.cells.length);
  const loop = () => {
    const out = new Set<string>();
    g.cellNbrs.forEach((nb, i) => nb.forEach((d, k) => {
      const a = col[i], b = d < 0 ? 2 : col[d];
      if (a && b && a !== b && (d < 0 || i < d)) out.add(`${i}:${k}`);
    }));
    return out;
  };
  let before = loop();
  return [[], ...HEX_EXAMPLE.steps].map((step) => {
    step.forEach(([cell, v]) => { col[cell] = v; });
    const now = loop();
    const side = (key: string) => key.split(':').map(Number) as HexSide;
    const fig: Figure = {
      kind: 'hex', cells, rim,
      ins: [...col.keys()].filter((i) => col[i] === 1), outs: [...col.keys()].filter((i) => col[i] === 2),
      freshCells: step.map(([cell]) => cell),
      lines: [...now].filter((k) => before.has(k)).map(side), fresh: [...now].filter((k) => !before.has(k)).map(side),
    };
    before = now;
    return fig;
  });
}

const EXAMPLE_FRAMES: Partial<Record<LegacyLogicId, () => Figure[]>> = { lightup: lightFrames, nurikabe: nuriFrames, hitori: hitoriFrames, kenken: kenFrames, hexslither: hexFrames };

/** A solved 6×6 board of the newer puzzles, for the rules section. */
function exampleOf(game: 'binairo' | 'onestroke' | 'colorlink' | 'magicswap'): Figure {
  const b = buildBoard(game, 6, 20270109);
  const n = 6;
  const segs = (answer: number[]) => answer.flatMap((v, e) => {
    if (!v) return [];
    const H = n * (n - 1);
    if (e < H) { const r = Math.floor(e / (n - 1)), c = e % (n - 1); return [[r, c, r, c + 1] as Seg]; }
    const i = e - H, r = Math.floor(i / n), c = i % n;
    return [[r, c, r + 1, c] as Seg];
  });
  if (b.kind === 'binairo') return { kind: 'bin', rows: Array.from({ length: n }, (_, r) => b.answer.slice(r * n, r * n + n).map((v) => (v === 1 ? 'b' : 'w')).join('')) };
  if (b.kind === 'onestroke') return { kind: 'path', rows: n, cols: n, numbers: b.numbers.flatMap((k, i) => (k ? [[Math.floor(i / n), i % n, k] as [number, number, number]] : [])), lines: segs(b.answer) };
  if (b.kind !== 'colorlink') throw new Error(game);
  // Colour each answer segment by walking the line from its stone.
  const adj: number[][] = Array.from({ length: n * n }, () => []);
  segs(b.answer).forEach(([r1, c1, r2, c2]) => { adj[r1 * n + c1].push(r2 * n + c2); adj[r2 * n + c2].push(r1 * n + c1); });
  const col = new Array<number>(n * n).fill(0);
  b.ends.forEach((k, s) => { if (!k || col[s]) return; let prev = -1, cur = s; col[s] = k; for (;;) { const nx = adj[cur].find((x) => x !== prev); if (nx === undefined || col[nx]) break; col[nx] = k; prev = cur; cur = nx; } });
  return { kind: 'link', rows: n, cols: n, ends: b.ends.flatMap((k, i) => (k ? [[Math.floor(i / n), i % n, k] as [number, number, number]] : [])), lines: segs(b.answer).map((s) => [s, col[s[0] * n + s[1]]] as [Seg, number]) };
}

/** The logic-puzzle 공략 pages: rules, techniques with pictures, a worked example (where written), mistakes, tips and FAQ. */
export default function LogicGuidePage({ game, locale }: { game: LegacyLogicId; locale: string }) {
  const spec = LOGIC[game];
  const c = GUIDE_COPY[game][locale === 'en' ? 'en' : 'ko'];
  const path = `${spec.path}/guide`;
  const frames = c.example ? EXAMPLE_FRAMES[game]?.() ?? [] : [];
  const toc = [
    { id: 'rules', title: c.rulesTitle }, ...c.sections.map((s) => ({ id: s.id, title: s.title })),
    ...(c.example && frames.length ? [{ id: 'example', title: c.example.title }] : []),
    { id: 'mistakes', title: c.mistakesTitle }, { id: 'faq', title: c.faqTitle },
  ];
  const magic = game === 'magicswap';
  const hero: Figure | null = magic ? null : game === 'masyu' ? exampleMasyu() : game === 'starbattle' ? exampleStar() : game === 'nurikabe' ? exampleNuri() : game === 'hitori' ? exampleHitori() : game === 'kenken' ? exampleKen() : game === 'hexslither' ? exampleHex() : game === 'lightup' ? exampleLight() : game === 'nonogram' ? FIGURES.overlap : exampleOf(game);
  // Board-shaped pictures sit beside the text; nonogram lines are wide and go above it.
  const square = game !== 'nonogram';
  const principleFigs: Partial<Record<LogicGameId, [string, string]>> = { masyu: ['ruleBlack', 'ruleWhite'], starbattle: ['ruleLines', 'ruleTouch'], nurikabe: ['nuriIsland', 'nuriBlock'], hitori: ['hitoriRepeat', 'hitoriTouch'], kenken: ['kenLatin', 'kenCage'], hexslither: ['hexCount', 'hexFork'], lightup: ['lightRule', 'lightClash'] };
  const accent = spec.accent;
  // A thin banner under the 목차, then one unit every 2 sections counting 규칙 as the first (SectionAd): the in-article
  // unit after the first technique section, thin banners after every 2nd one from there.
  const adAfter = sectionAdSpots(c.sections.length + 1).map((i) => i - 1);
  const hasExample = !!c.example && frames.length > 0;

  return (
    <main className="min-h-screen bg-[#0a0b10] px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: accent }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Article', headline: c.metaTitle, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}${path}`, image: thumbImages(locale, path), author: { '@type': 'Organization', name: 'PUZZLTHINK' }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK' } },
        faqJsonLd(c.faq),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.back.replace(/로 돌아가기|Back to /g, ''), path: spec.path }, { name: c.title, path }]),
      ] }} />
      <article className="relative mx-auto max-w-3xl">
        <SideStickyAd />
        <Link href={spec.path} className="text-xs font-bold text-white/45 hover:text-white">← {c.back}</Link>
        <p className="mt-6 font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">{c.eyebrow}</p>
        <h1 className="mt-2 text-4xl font-black tracking-[-0.05em] sm:text-5xl">{c.title}</h1>
        <p className="mt-2 text-lg font-black text-white/80 sm:text-xl">{c.lead}</p>
        <p className="mt-5 break-keep text-[15px] leading-8 text-white/60">{c.intro}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3"><LogicReplayButton game={game} variant="chip" /><ArticleViews section="guide" slug={spec.path.slice(1)} locale={locale} /></div>

        <nav className={`mt-8 p-5 ${card}`} aria-label={c.tocTitle}>
          <p className="text-[11px] font-black tracking-[0.14em] text-white/40">{c.tocTitle}</p>
          <ol className="mt-3 space-y-1.5 text-sm font-bold">
            {toc.map((item, i) => <li key={item.id}><a href={`#${item.id}`} className="text-white/70 hover:text-(--accent)"><span className="mr-2 font-mono text-(--accent)">{String(i + 1).padStart(2, '0')}</span>{item.title}</a></li>)}
          </ol>
        </nav>

        <SectionAd />

        <section id="rules" className="mt-14 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em]">{c.rulesTitle}</h2>
          <div className={`mt-5 grid items-center gap-6 ${square ? 'sm:grid-cols-[1fr_240px]' : ''}`}>
            <ol className="space-y-3">
              {c.rules.map((rule, i) => <li key={rule} className="flex gap-3 break-keep text-[15px] leading-7 text-white/75"><span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--accent) text-xs font-black text-black/80">{i + 1}</span>{rule}</li>)}
            </ol>
            <div className="mx-auto w-full max-w-[260px]">{hero ? <LogicDiagram fig={hero} label={c.title} id="hero" /> : <MagicGuideFigure id="hero" />}</div>
          </div>
          <h3 className="mt-10 text-lg font-black">{c.principleTitle}</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {c.principles.map((p, i) => (
              <div key={p.title} className={`p-5 ${card}`}>
                {principleFigs[game] && <div className="mb-4 max-w-[220px]"><LogicDiagram fig={FIGURES[principleFigs[game]![i]]} label={p.title} id={`pr${i}`} /></div>}
                {magic && <div className="mb-4 max-w-[220px]"><MagicGuideFigure id={i === 0 ? 'magicPair' : 'magicSame'} /></div>}
                <p className="font-black text-(--accent)">{p.title}</p>
                <p className="mt-2 break-keep text-sm leading-7 text-white/60">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        {c.sections.map((section, si) => (
          <div key={section.id}>
            <section id={section.id} className="mt-16 scroll-mt-20">
              <h2 className="text-2xl font-black tracking-[-0.03em]">{section.title}</h2>
              {section.intro && <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{section.intro}</p>}
              <div className="mt-6 space-y-4">
                {section.techs.map((tech) => (
                  <div key={tech.id} className={`grid items-center gap-5 p-5 ${square ? 'sm:grid-cols-[180px_1fr]' : ''} ${card}`}>
                    <div className={`mx-auto w-full ${square ? 'max-w-[200px]' : 'max-w-[420px]'}`}>{magic ? <MagicGuideFigure id={tech.id as MagicFigureId} /> : <LogicDiagram fig={FIGURES[tech.id]} label={tech.title} id={tech.id} />}</div>
                    <div><h3 className="text-base font-black">{tech.title}</h3><p className="mt-2 break-keep text-sm leading-7 text-white/60">{tech.body}</p></div>
                  </div>
                ))}
              </div>
            </section>
            {si === 0 ? <AdSlot placement="articleMid" tone="dark" className="mt-12" /> : adAfter.includes(si) && <SectionAd />}
            {/* No worked example (whose unit closes the techniques): a unit after the last technique section instead.
                Short guides otherwise ran ~4,000px from the in-article unit to the multiplex (12/20 audit). Text and
                the 실수/꿀팁 cards on both sides. */}
            {!hasExample && si > 0 && si === c.sections.length - 1 && !adAfter.includes(si - 1) && <AdSlot placement="inline" tone="dark" className="mt-12" />}
          </div>
        ))}

        {c.example && hasExample && (
          <section id="example" className="mt-16 scroll-mt-20">
            <h2 className="text-2xl font-black tracking-[-0.03em]">{c.example.title}</h2>
            <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{c.example.intro}</p>
            <ol className="mt-6 grid gap-4 sm:grid-cols-2">
              {c.example.steps.slice(0, frames.length).map((step, i) => (
                <li key={step.title} className={`p-4 ${card}`}>
                  <div className="mx-auto w-full max-w-[300px]"><LogicDiagram fig={frames[i]} label={step.title} id={`ex${i}`} /></div>
                  <p className="mt-4 font-black text-(--accent)">{step.title}</p>
                  <p className="mt-1.5 break-keep text-sm leading-7 text-white/65">{step.body}</p>
                </li>
              ))}
            </ol>
            <AdSlot placement="inline" tone="dark" className="mt-12" />
          </section>
        )}

        <section id="mistakes" className="mt-16 grid scroll-mt-20 gap-4 sm:grid-cols-2">
          <div className={`p-5 ${card}`}>
            <h2 className="text-lg font-black">{c.mistakesTitle}</h2>
            <ul className="mt-3 space-y-3">{c.mistakes.map((m) => <li key={m} className="break-keep text-sm leading-7 text-white/60">✕ {m}</li>)}</ul>
          </div>
          <div className={`p-5 ${card}`}>
            <h2 className="text-lg font-black">{c.tipsTitle}</h2>
            <ol className="mt-3 space-y-3">{c.tips.map((tip, i) => <li key={tip} className="break-keep text-sm leading-7 text-white/60"><span className="mr-1.5 font-mono font-black text-(--accent)">{i + 1}.</span>{tip}</li>)}</ol>
          </div>
        </section>

        <section className="mt-12 rounded-[22px] p-7 text-center" style={{ background: `linear-gradient(135deg, ${accent}, ${({ masyu: '#b8233a', starbattle: '#c9821a', nonogram: '#1f8a4c', binairo: '#1b56b8', onestroke: '#c4560a', colorlink: '#0f7d73', magicswap: '#8f1f86', nurikabe: '#3f8a1c', hitori: '#7a2fa8', kenken: '#a08a10', hexslither: '#2a6fb0', lightup: '#b8860b' } as const)[game]})` }}>
          <h2 className="text-2xl font-black text-white">{c.ctaTitle}</h2>
          <p className="mx-auto mt-2 max-w-md break-keep text-sm leading-7 text-white/90">{c.ctaBody}</p>
          <Link href={spec.path} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-black text-[#17201e] hover:brightness-95"><Play size={16} fill="currentColor" />{c.ctaPlay}</Link>
        </section>

        <section id="faq" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-black tracking-[-0.03em]">{c.faqTitle}</h2>
          <div className="mt-5 space-y-3">
            {c.faq.map((f) => <details key={f.q} className={`group p-5 ${card}`}><summary className="cursor-pointer list-none font-black">{f.q}</summary><p className="mt-2 break-keep text-sm leading-7 text-white/60">{f.a}</p></details>)}
          </div>
        </section>

        <JobGuideLink game={game} locale={locale} />
        <ArticleEngage section="guide" slug={spec.path.slice(1)} locale={locale} title={c.title} path={path} />
        {/* Multiplex at the very end, after the page's own lists, set apart by a rule so it never reads as our content. */}
        <AdSlot placement="multiplex" tone="dark" className="mt-16 border-t border-white/10 pt-6" />
      </article>
    </main>
  );
}
