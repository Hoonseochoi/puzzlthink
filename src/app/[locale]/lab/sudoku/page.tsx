// /[locale]/lab/sudoku: the index of 스도쿠 연구소 — what makes the variants differ, a comparison table with data from
// scripts/sudoku-lab, a recommended learning order and every variant page (registry: src/content/sudoku-lab).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { BookOpen, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { ListViews } from '@/components/article/ArticleViews';
import AdSlot from '@/components/AdSlot';
import SectionAd from '@/components/article/SectionAd';
import JsonLd from '@/components/JsonLd';
import { card, prose } from '@/components/guide/GuideBlocks';
import { richText } from '@/components/game-theory/GTBlocks';
import SudokuGrid from '@/components/sudoku-lab/SudokuGrid';
import { LAB_ACCENT, effortDots } from '@/components/sudoku-lab/LabVariantPage';
import { FAMILIES, SUDOKU_LAB_PATH, labLocale, labVariants, variantPath } from '@/content/sudoku-lab';
import { EXAMPLES } from '@/content/sudoku-lab/data/puzzles';
import { STATS } from '@/content/sudoku-lab/data/stats';
import type { LabVariant } from '@/content/sudoku-lab/types';
import { SITE_URL, breadcrumbJsonLd, pageMetadata, thumbImages } from '@/lib/seo';

const fmt = (n: number) => n.toLocaleString('en-US');

/** Minimal-puzzle givens for a variant (the mini page uses the 6×6 sample). */
function givensOf(v: LabVariant) {
  if (v.example === 'mini') return { mean: STATS.mini6.mean, min: STATS.mini6.min, max: STATS.mini6.max, samples: STATS.mini6.puzzles };
  const g = STATS.variantGivens[v.example as keyof typeof STATS.variantGivens];
  return g ? { mean: g.mean, min: g.min, max: g.max, samples: g.samples } : null;
}

const COPY = {
  ko: {
    metaTitle: '스도쿠 연구소 — 킬러·직소·샌드위치·서모·크로프키까지 스도쿠 변형 14가지 총정리 | PUZZLTHINK',
    metaDescription: '킬러 스도쿠, 직소, X 스도쿠, 윈도쿠, 샌드위치, 서모, 화살표, 크로프키, 연속, 홀짝, 사무라이, 부등호 스도쿠까지. 변형마다 규칙, 직접 만든 예제 퍼즐, 고유한 풀이 기술과 데이터로 비교했어요.',
    keywords: ['스도쿠 연구소', '스도쿠 종류', '스도쿠 변형', '킬러 스도쿠', '직소 스도쿠', '샌드위치 스도쿠', '서모 스도쿠', '크로프키 스도쿠', '사무라이 스도쿠', '부등호 스도쿠', 'X 스도쿠', '윈도쿠'],
    eyebrow: 'PUZZLTHINK SUDOKU LAB', title: '스도쿠 연구소',
    lead: '같은 9×9 칸, 다른 규칙 하나. 스도쿠 변형 14가지를 직접 만들고 세어 보며 정리했어요.',
    intro: [
      '스도쿠의 규칙은 "행, 열, 3×3 박스마다 1부터 9까지 한 번씩"이 전부예요. 변형 스도쿠는 여기에 규칙을 하나 더하거나, 규칙이 적용되는 칸 묶음을 바꾼 퍼즐이에요. 규칙 한 줄이 바뀌면 처음 놓을 자리를 찾는 방법도, 필요한 단서의 수도 크게 달라져요.',
      '이 연구소의 모든 예제 퍼즐은 PUZZLTHINK가 직접 만든 거예요. 퍼즐을 만들고 푸는 프로그램을 따로 짜서, 예제마다 답이 정확히 하나이고 찍지 않고 논리만으로 끝까지 풀린다는 것을 확인했어요. 표에 나오는 숫자도 같은 프로그램으로 직접 세거나 계산한 값이에요.',
    ],
    count: (n: number) => `변형 ${n}가지`,
    diffTitle: '변형은 무엇이 다를까',
    diffLead: '변형이 더하는 규칙은 크게 다섯 가지 유형으로 나눌 수 있어요. 같은 유형끼리는 풀이 요령도 비슷해요.',
    tableTitle: '한눈에 비교',
    tableLead: '"최소 퍼즐의 단서"는 무작위로 만든 퍼즐에서 답이 하나로 유지되는 한 단서를 하나씩 지워, 더는 지울 수 없을 때 남은 숫자의 개수예요. 변형 규칙이 정보를 많이 품을수록 이 숫자가 작아져요. 체감 난이도는 규칙을 익히는 데 드는 부담을 기준으로 한 편집자 판단이에요(데이터가 아니에요).',
    head: ['변형', '더해진 규칙', '격자', '최소 퍼즐의 단서 (평균 · 범위)', '체감 난이도'],
    givensCell: (mean: number, min: number, max: number) => `${mean} · ${min}~${max}`,
    infoTitle: '규칙이 단서를 대신한다',
    info: [
      `클래식 스도쿠의 최소 퍼즐은 평균 **${STATS.variantGivens.classic.mean}개**의 숫자가 남았어요. 대각선 두 줄을 더한 X 스도쿠는 ${STATS.variantGivens.x.mean}개, 박스 네 개를 더한 윈도쿠는 ${STATS.variantGivens.windoku.mean}개로 줄어요. 칸 묶음이 늘어난 만큼 숫자를 덜 줘도 답이 하나로 정해지는 거예요.`,
      `이웃한 두 칸의 관계를 **모두** 표시하는 변형은 차원이 달라요. 크로프키는 ${STATS.variantGivens.kropki.samples}개 중 **${STATS.variantGivens.kropki.zero}개**가 숫자 없이 점만으로 답이 하나였어요. 반면 연속 스도쿠는 막대를 모두 그려도 항상 숫자가 최소 ${STATS.variantGivens.consecutive.min}개 필요했어요. 모든 숫자 d를 10−d로 바꿔도(1↔9, 2↔8 …) "1 차이"라는 관계가 그대로 유지되기 때문에, 숫자가 하나도 없으면 답이 반드시 두 개가 돼요. 크로프키의 "두 배" 관계는 이렇게 뒤집으면 깨지므로 이런 일이 없어요.`,
      `킬러 스도쿠도 우리 칸 합만으로 충분한 경우가 많아요. 최소 퍼즐 ${STATS.variantGivens.killer.samples}개의 단서는 평균 ${STATS.variantGivens.killer.mean}개였고, ${STATS.variantGivens.killer.zero}개는 숫자가 하나도 필요 없었어요. 사무라이는 칸이 369개라 숫자 자체는 많지만(평균 ${STATS.variantGivens.samurai.mean}개), 칸 수에 비하면 클래식과 비슷한 비율이에요.`,
    ],
    orderTitle: '추천 학습 순서',
    orderLead: '앞 단계의 기술이 다음 단계에 그대로 쓰이도록 짰어요. 각 변형의 체감 난이도와 처음 배울 때 막히기 쉬운 지점을 기준으로 했어요.',
    familiesTitle: '변형 전체 보기',
    playTitle: '직접 풀어 보기',
    play: '클래식 스도쿠 하기', guide: '스도쿠 공략 읽기',
    playNote: '지금 PUZZLTHINK에서 바로 풀 수 있는 건 클래식 9×9 스도쿠예요. 이 연구소에서 다룬 변형들은 나중에 플레이 모드로 추가될 수 있어요. 그전까지는 각 페이지의 예제 퍼즐을 종이에 옮기거나 화면을 보며 풀어 보세요. 정답 보기로 확인할 수 있어요.',
    methodTitle: '어떻게 만들었나',
    method: [
      '**퍼즐 생성**: 먼저 변형 규칙을 만족하는 완성된 격자를 무작위로 만들고, 그 격자에서 변형의 단서(우리 칸의 합, 온도계, 점 등)를 읽어 내요. 그다음 단서 숫자를 무작위 순서로 하나씩 지우면서, 지워도 답이 하나로 유지되면 지우고 아니면 되돌려요.',
      '**검증**: 해답 개수는 제약 전파와 탐색을 함께 쓰는 프로그램으로 셌어요. 예제는 여기에 더해 "찍기 없이" 풀리는지, 즉 한 칸에 후보가 하나 남거나 한 묶음에서 숫자가 갈 자리가 하나 남는 추론과 각 변형 규칙의 직접적인 추론만으로 끝까지 풀리는지 확인했어요.',
      `**난이도 분석**: 클래식 퍼즐 ${fmt(STATS.classic.puzzles)}개를 사람이 쓰는 기술 순서(싱글 → 박스-줄 → 짝 → 세 쌍 → X-윙)대로 풀게 하고, 가장 어려운 기술이 무엇이었는지 기록했어요. 자세한 결과는 [클래식 스도쿠](${variantPath('classic')}) 페이지에 있어요.`,
      '**재현**: 난수의 시드를 고정해서, 같은 스크립트를 다시 돌리면 같은 퍼즐과 같은 숫자가 나와요. 정확히 셀 수 있는 것(킬러 합의 조합, 샌드위치 합의 분포, 4×4·6×6 격자의 수)은 표본 없이 전부 셌어요.',
    ],
  },
  en: {
    metaTitle: 'Sudoku Lab — killer, jigsaw, sandwich, thermo, kropki and 9 more sudoku variants compared',
    metaDescription: 'Killer, jigsaw, X, windoku, sandwich, thermo, arrow, kropki, consecutive, odd-even, samurai and greater-than sudoku: the rules, original example puzzles, the techniques each variant adds, and data comparing them.',
    keywords: ['sudoku variants', 'types of sudoku', 'killer sudoku', 'jigsaw sudoku', 'sandwich sudoku', 'thermo sudoku', 'kropki sudoku', 'samurai sudoku', 'greater than sudoku', 'X sudoku', 'windoku', 'sudoku lab'],
    eyebrow: 'PUZZLTHINK SUDOKU LAB', title: 'Sudoku Lab',
    lead: 'The same 9×9 grid, one different rule. Fourteen sudoku variants, built and measured here.',
    intro: [
      'Sudoku has one rule: every row, column and 3×3 box holds 1 to 9 once each. A variant adds one more rule, or changes which groups of cells the rule applies to. Change one line of the rules and both the way you find a first placement and the number of clues a puzzle needs change dramatically.',
      'Every example puzzle in this lab was made by PUZZLTHINK. We wrote our own program to build and solve them, and checked that each example has exactly one solution and can be finished by logic alone, without guessing. The numbers in the tables were counted or computed with the same program.',
    ],
    count: (n: number) => `${n} variants`,
    diffTitle: 'What makes the variants different',
    diffLead: 'The rules the variants add fall into five kinds. Variants of the same kind are solved in similar ways.',
    tableTitle: 'At a glance',
    tableLead: '"Givens in a minimal puzzle" is what is left after taking a random puzzle and removing clue digits one at a time, as long as the solution stays unique, until none can go. The more information a variant rule carries, the smaller this number. Felt difficulty is an editorial judgement of how much the rule asks of a newcomer (not data).',
    head: ['Variant', 'What it adds', 'Grid', 'Givens in a minimal puzzle (mean · range)', 'Felt difficulty'],
    givensCell: (mean: number, min: number, max: number) => `${mean} · ${min}–${max}`,
    infoTitle: 'Rules stand in for clues',
    info: [
      `Minimal classic puzzles kept **${STATS.variantGivens.classic.mean} digits** on average. X sudoku, which adds two diagonals, needed ${STATS.variantGivens.x.mean}, and windoku, which adds four boxes, ${STATS.variantGivens.windoku.mean}. More groups of cells, fewer digits needed to pin the answer down.`,
      `Variants that mark **every** relation between neighbouring cells are in another league. In kropki, **${STATS.variantGivens.kropki.zero} of ${STATS.variantGivens.kropki.samples}** minimal puzzles had a unique answer from the dots alone, with no digits at all. Consecutive sudoku, with every bar drawn, always needed at least ${STATS.variantGivens.consecutive.min} digit. Replacing every digit d with 10−d (1↔9, 2↔8, …) keeps "differ by 1" intact, so without a digit there are always two answers. Kropki's "double" relation breaks under that swap, so it has no such problem.`,
      `Killer sudoku is also often fine with cage sums alone: ${STATS.variantGivens.killer.samples} minimal puzzles kept ${STATS.variantGivens.killer.mean} digits on average and ${STATS.variantGivens.killer.zero} needed none. Samurai has 369 cells, so it keeps many digits (${STATS.variantGivens.samurai.mean} on average), but per cell that is close to classic.`,
    ],
    orderTitle: 'Recommended learning order',
    orderLead: 'Each step reuses the techniques of the one before. It follows how demanding each variant feels and where newcomers tend to get stuck.',
    familiesTitle: 'All variants',
    playTitle: 'Solve one now',
    play: 'Play classic sudoku', guide: 'Read the sudoku guide',
    playNote: 'What you can play on PUZZLTHINK today is classic 9×9 sudoku. The variants in this lab may be added as playable modes later. Until then, try the example puzzle on each page on paper or on screen, and check it with "Show the answer".',
    methodTitle: 'How this was made',
    method: [
      '**Generating**: we first draw a random completed grid that satisfies the variant, then read the variant clues (cage sums, thermometers, dots, …) off that grid. Then the given digits are removed one at a time in random order; a removal is kept only if the answer stays unique.',
      '**Checking**: solutions were counted by a program that combines constraint propagation with search. For the examples we also checked that they can be finished "without guessing": only by placing a digit where a cell has one candidate left or a group has one place left for a digit, plus the direct deductions of each variant rule.',
      `**Difficulty**: ${fmt(STATS.classic.puzzles)} classic puzzles were solved in the order a person learns techniques (singles → box/line → pairs → triples → X-wing), recording the hardest technique each needed. The results are on the [classic sudoku](${variantPath('classic')}) page.`,
      '**Reproducing**: the random seeds are fixed, so rerunning the same scripts gives the same puzzles and numbers. What could be counted exactly (killer cage combinations, the sandwich sum distribution, the number of 4×4 and 6×6 grids) was counted in full, without sampling.',
    ],
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[labLocale(locale)];
  return pageMetadata({ locale, path: SUDOKU_LAB_PATH, title: c.metaTitle, description: c.metaDescription, keywords: [...c.keywords] });
}

export default async function SudokuLabIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = labLocale(locale);
  const c = COPY[loc];
  const variants = labVariants();
  const maxGivens = Math.max(...variants.map((v) => (v.slug === 'samurai' ? 0 : givensOf(v)?.mean ?? 0)));
  const h2 = 'text-2xl font-black tracking-[-0.03em] sm:text-[28px]';

  return (
    <main className="min-h-screen bg-[#0a0b10] px-5 pb-20 pt-10 text-[#eceff4] sm:pt-14" style={{ ['--accent' as string]: LAB_ACCENT }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.title, description: c.metaDescription, inLanguage: locale, url: `${SITE_URL}/${locale}${SUDOKU_LAB_PATH}`, image: thumbImages(locale, SUDOKU_LAB_PATH),
          mainEntity: { '@type': 'ItemList', itemListElement: variants.map((v, i) => ({ '@type': 'ListItem', position: i + 1, name: v[loc].title, url: `${SITE_URL}/${locale}${variantPath(v.slug)}` })) } },
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: c.title, path: SUDOKU_LAB_PATH }]),
      ] }} />
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-xs font-bold text-white/45 hover:text-white">← PUZZLTHINK</Link>
        <div className="mt-6 grid items-center gap-8 sm:grid-cols-[1fr_220px]">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-(--accent)">{c.eyebrow}</p>
            <h1 className="mt-2 text-4xl font-black tracking-[-0.05em] sm:text-5xl">{c.title}</h1>
            <p className="mt-3 break-keep text-lg font-black text-white/80">{c.lead}</p>
          </div>
          <div className="mx-auto w-full max-w-[220px] rounded-[14px] bg-white/[0.04] p-2" aria-hidden>
            <SudokuGrid fig={EXAMPLES.killer.fig} label="" />
          </div>
        </div>
        <div className="mt-5 max-w-3xl space-y-4">{c.intro.map((p) => <p key={p} className="break-keep text-[15px] leading-8 text-white/60">{p}</p>)}</div>
        <p className="mt-8 text-xs font-black tracking-[0.1em] text-white/40">{c.count(variants.length)}</p>

        {/* What makes them differ: the five kinds of rule */}
        <section id="kinds" className="mt-12 scroll-mt-20">
          <h2 className={h2}>{c.diffTitle}</h2>
          <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{c.diffLead}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {FAMILIES.map((f) => (
              <div key={f.id} className={`p-5 ${card}`}>
                <h3 className="text-base font-black">{f[loc].title}</h3>
                <p className="mt-1.5 break-keep text-sm leading-7 text-white/60">{f[loc].lead}</p>
                <p className="mt-3 flex flex-wrap gap-1.5">
                  {variants.filter((v) => v.family === f.id).map((v) => (
                    <Link key={v.slug} href={variantPath(v.slug)} className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs font-bold text-white/70 hover:border-(--accent) hover:text-(--accent)">{v[loc].name}</Link>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* A thin banner after the rule kinds (~2 phone screens in), clear of their variant chips above; the table's
            title and lead (text) follow. */}
        <SectionAd className="pt-36" />

        {/* Comparison table */}
        <section id="compare" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.tableTitle}</h2>
          <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{c.tableLead}</p>
          <div className={`mt-6 overflow-x-auto ${card}`}>
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead><tr>{c.head.map((h) => <th key={h} scope="col" className="border-b border-white/10 px-4 py-3 text-xs font-black tracking-[0.06em] text-(--accent)">{h}</th>)}</tr></thead>
              <tbody>
                {variants.map((v) => {
                  const g = givensOf(v);
                  return (
                    <tr key={v.slug} className="border-b border-white/[0.06] last:border-0">
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-white/85"><Link href={variantPath(v.slug)} className="hover:text-(--accent)">{v[loc].name}</Link></td>
                      <td className="break-keep px-4 py-3 leading-6 text-white/60">{v[loc].adds}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-white/60">{v[loc].grid}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-white/70">{g ? c.givensCell(g.mean, g.min, g.max) : '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 tracking-[0.1em] text-(--accent)" aria-label={`${v.effort}/5`}>{effortDots(v.effort)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Rules stand in for clues: bar chart of minimal givens (9×9 variants) */}
        <section id="information" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.infoTitle}</h2>
          <figure className={`mt-6 p-5 ${card}`}>
            <ul className="space-y-2">
              {variants.filter((v) => v.slug !== 'samurai' && v.slug !== 'mini').map((v) => ({ v, g: givensOf(v)! })).sort((a, b) => b.g.mean - a.g.mean).map(({ v, g }) => (
                <li key={v.slug} className="grid grid-cols-[96px_1fr_40px] items-center gap-3 text-xs sm:grid-cols-[140px_1fr_48px]">
                  <span className="truncate font-bold text-white/75">{v[loc].name}</span>
                  <span className="h-3 rounded-full bg-white/[0.06]"><span className="block h-3 rounded-full bg-(--accent)" style={{ width: `${Math.max(1.5, (g.mean / maxGivens) * 100)}%` }} /></span>
                  <span className="text-right font-mono text-white/60">{g.mean}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-4 break-keep text-xs leading-5 text-white/45">{loc === 'ko' ? '9×9 변형의 최소 퍼즐에 남은 단서 숫자 평균 (변형마다 무작위 퍼즐 12~40개, scripts/sudoku-lab/stats.ts)' : 'Mean given digits left in minimal 9×9 puzzles (12–40 random puzzles per variant, scripts/sudoku-lab/stats.ts)'}</figcaption>
          </figure>
          <div className="mt-6 space-y-4">{c.info.map((p) => <p key={p} className={prose}>{richText(p)}</p>)}</div>
        </section>

        <AdSlot placement="articleMid" tone="dark" className="mt-14" />

        {/* Learning order */}
        <section id="order" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.orderTitle}</h2>
          <p className="mt-3 break-keep text-[15px] leading-7 text-white/55">{c.orderLead}</p>
          <ol className="mt-6 space-y-2.5">
            {variants.map((v, i) => (
              <li key={v.slug} className="flex gap-3 break-keep text-[15px] leading-7 text-white/70">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--accent) text-xs font-black text-black/80">{i + 1}</span>
                <span><Link href={variantPath(v.slug)} className="font-black text-white/90 hover:text-(--accent)">{v[loc].name}</Link> — {v[loc].summary}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Every variant, grouped */}
        <section id="variants" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.familiesTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {variants.map((v) => (
              <li key={v.slug} className={`flex gap-4 p-4 ${card}`}>
                <Link href={variantPath(v.slug)} className="block w-20 shrink-0 self-start" aria-hidden tabIndex={-1}>
                  <SudokuGrid fig={EXAMPLES[v.example].fig} label="" />
                </Link>
                <div className="flex min-w-0 flex-col">
                  <h3 className="font-black"><Link href={variantPath(v.slug)} className="hover:text-(--accent)">{v[loc].name}</Link></h3>
                  <ListViews section="lab-sudoku" slug={v.slug} locale={locale} className="mt-0.5" />
                  <p className="mt-1 break-keep text-[13px] leading-6 text-white/55">{v[loc].summary}</p>
                  <Link href={variantPath(v.slug)} className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-black text-(--accent) hover:underline"><BookOpen size={13} />{loc === 'ko' ? '읽기' : 'Read'}</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* A unit after the variant cards (their 읽기 links ~150px above); the play section opens with a title and a
            note before its buttons. */}
        <AdSlot placement="inline" tone="dark" className="pt-36" />

        {/* Play */}
        <section id="play" data-play-game="sudoku" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.playTitle}</h2>
          <p className={`mt-4 ${prose}`}>{c.playNote}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/play" className="inline-flex items-center gap-1.5 rounded-full bg-(--accent) px-4 py-2 text-sm font-black text-black/85 hover:opacity-90"><Play size={14} fill="currentColor" />{c.play}</Link>
            <Link href="/play/guide" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-sm font-black text-white/80 hover:border-(--accent) hover:text-(--accent)"><BookOpen size={14} />{c.guide}</Link>
          </div>
        </section>

        {/* Method */}
        <section id="method" className="mt-16 scroll-mt-20">
          <h2 className={h2}>{c.methodTitle}</h2>
          <ul className="mt-6 space-y-3">
            {c.method.map((m) => <li key={m} className={`flex gap-3 ${prose}`}><span className="mt-[13px] h-1.5 w-1.5 shrink-0 rounded-full bg-(--accent)" /><span>{richText(m)}</span></li>)}
          </ul>
        </section>
      </div>
    </main>
  );
}
