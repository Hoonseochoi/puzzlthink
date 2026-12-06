// Registry of 스도쿠 연구소 (Sudoku Lab): /[locale]/lab/sudoku and /[locale]/lab/sudoku/<variant>.
// Add a variant = one file in ./variants plus one line in VARIANTS (index order = recommended learning order, `step`).
// Server-only: never import from a client component.
//
// For the 게임 연구소 hub (/lab): import { SUDOKU_LAB } and use SUDOKU_LAB.path, SUDOKU_LAB[loc].title / .summary,
// and SUDOKU_LAB.entries(loc) for one { path, title, summary } per variant page.
import type { LabFamily, LabLocale, LabVariant } from './types';
import classic from './variants/classic';
import mini from './variants/mini';
import killer from './variants/killer';
import jigsaw from './variants/jigsaw';
import xSudoku from './variants/x-sudoku';
import windoku from './variants/windoku';
import sandwich from './variants/sandwich';
import thermo from './variants/thermo';
import arrow from './variants/arrow';
import kropki from './variants/kropki';
import consecutive from './variants/consecutive';
import oddEven from './variants/odd-even';
import samurai from './variants/samurai';
import greaterThan from './variants/greater-than';

export const SUDOKU_LAB_PATH = '/lab/sudoku';
export const labLocale = (locale: string): LabLocale => (locale === 'en' ? 'en' : 'ko');
export const variantPath = (slug: string) => `${SUDOKU_LAB_PATH}/${slug}`;

const VARIANTS: LabVariant[] = [classic, mini, xSudoku, windoku, jigsaw, oddEven, samurai, killer, thermo, arrow, sandwich, consecutive, kropki, greaterThan]
  .sort((a, b) => a.step - b.step);

export const labVariants = (): LabVariant[] => VARIANTS;
export const variantBySlug = (slug: string): LabVariant | null => VARIANTS.find((v) => v.slug === slug) ?? null;

export const FAMILIES: { id: LabFamily; ko: { title: string; lead: string }; en: { title: string; lead: string } }[] = [
  { id: 'classic',
    ko: { title: '기본형', lead: '행·열·박스, 세 가지 규칙만 있는 스도쿠. 크기만 바뀌어요.' },
    en: { title: 'The base game', lead: 'Rows, columns and boxes and nothing else; only the size changes.' } },
  { id: 'region',
    ko: { title: '영역을 더하거나 바꾸는 변형', lead: '"1~9가 한 번씩"이라는 규칙을 적용할 칸 묶음을 늘리거나 모양을 바꿔요. 새 기호가 없어서 기존 기술이 그대로 통해요.' },
    en: { title: 'Variants that add or reshape regions', lead: 'They change which groups of cells must hold each digit once. There are no new symbols, so the classic techniques carry over.' } },
  { id: 'sum',
    ko: { title: '합을 알려 주는 변형', lead: '칸 몇 개의 합이 주어져요. 어떤 숫자 조합이 그 합을 만드는지 따지는 산수가 핵심이에요.' },
    en: { title: 'Variants that give sums', lead: 'You are told what some cells add up to. The heart of it is working out which digit sets can make that sum.' } },
  { id: 'relation',
    ko: { title: '이웃한 두 칸의 관계를 알려 주는 변형', lead: '두 칸 사이의 점·막대·부등호가 "1 차이", "두 배", "더 크다"를 알려 줘요. 표시가 없다는 사실도 단서가 되곤 해요.' },
    en: { title: 'Variants that relate two neighbouring cells', lead: 'Dots, bars and signs between two cells say "differ by 1", "double" or "greater". Often the absence of a mark is a clue too.' } },
  { id: 'shape',
    ko: { title: '모양과 순서를 알려 주는 변형', lead: '칸 위에 그려진 선이 순서(커지는 방향)나 숫자의 성질(홀짝)을 알려 줘요.' },
    en: { title: 'Variants that give order or parity', lead: 'Lines and shading on the cells give an order (which way digits grow) or a property (odd or even).' } },
];

/** The 스도쿠 연구소 card for the 게임 연구소 hub (/lab). */
export const SUDOKU_LAB = {
  path: SUDOKU_LAB_PATH,
  ko: {
    title: '스도쿠 연구소',
    summary: '스도쿠 변형 14가지를 직접 만든 예제 퍼즐과 데이터로 정리했어요. 규칙, 변형만의 풀이 기술, 난이도까지.',
  },
  en: {
    title: 'Sudoku Lab',
    summary: 'Fourteen sudoku variants with our own example puzzles and data: the rules, the techniques each one adds, and how hard they are.',
  },
  entries: (locale: string) => {
    const loc = labLocale(locale);
    return VARIANTS.map((v) => ({ path: variantPath(v.slug), title: v[loc].title, name: v[loc].name, summary: v[loc].summary }));
  },
} as const;
