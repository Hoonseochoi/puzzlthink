"use client";

// 「튜토리얼」 for the phone's logic puzzles: a small button on top of each board and a bottom sheet with two to four
// short steps, each one line of rules and a tiny made-up board drawn with the site's guide pictures
// (SlitherDiagram, LogicDiagram). Rules and moves only: what a finished board opens is the player's to work out.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { GraduationCap, X } from 'lucide-react';
import SlitherDiagram, { type EdgeSpec } from '@/components/slitherlink/SlitherDiagram';
import LogicDiagram, { type Figure, type Seg } from '@/components/logic/LogicDiagram';
import { useBackClose } from '@/hooks/useBackClose';
import { play } from '@/lib/missingStudy/sfx';

export type TutorialKind = 'slither' | 'nonogram' | 'colorlink' | 'stars' | 'binairo';

type L = { ko: string; en: string };
type Step = { text: L; fig: ReactNode };
/** The sheet's colours, after the app the puzzle sits in. */
type Look = { bg: string; ink: string; sub: string; accent: string; card: string; light?: boolean };
type Tutorial = { title: L; look: Look; steps: Step[]; note?: L };

// ── tiny example boards (made up for the tutorial, not from the episode) ──────────────────────────────────────

const fig = (f: Figure, label: string, wide = false) => <div className={wide ? 'w-full' : 'mx-auto w-full max-w-[96px]'}><LogicDiagram fig={f} label={label} id={`tut-${label}`} /></div>;
const sl = (clues: string[], lines: EdgeSpec[], extra: { crosses?: EdgeSpec[]; fresh?: EdgeSpec[] } = {}) =>
  <div className="mx-auto w-full max-w-[96px]"><SlitherDiagram rows={3} cols={3} clues={clues} lines={lines} cell={30} {...extra} /></div>;

// slitherlink 3×3: one L-shaped loop
const LOOP: EdgeSpec[] = [['h', 0, 0], ['h', 0, 1], ['v', 0, 2], ['h', 1, 1], ['v', 1, 1], ['h', 2, 0], ['v', 1, 0], ['v', 0, 0]];
const LOOP_CLUES = ['23.', '3..', '1..'];

// colour link 4×4: red goes round the edge, yellow's two stones sit side by side but take the long way
const RED: Seg[] = [[0, 0, 0, 1], [0, 1, 0, 2], [0, 2, 0, 3], [0, 3, 1, 3], [1, 3, 2, 3], [2, 3, 3, 3]];
const BLUE: Seg[] = [[1, 0, 1, 1], [1, 1, 1, 2], [1, 2, 2, 2], [2, 2, 3, 2]];
const YELLOW: Seg[] = [[3, 0, 2, 0], [2, 0, 2, 1], [2, 1, 3, 1]];
const ENDS: [number, number, number][] = [[0, 0, 1], [3, 3, 1], [1, 0, 2], [3, 2, 2], [3, 0, 3], [3, 1, 3]];
const tag = (segs: Seg[], k: number) => segs.map((s) => [s, k] as [Seg, number]);

// star battle 4×4: four regions, one star each
const SKY = ['aabb', 'aabb', 'ccdb', 'cddd'];
const SKY_STARS: [number, number][] = [[0, 1], [1, 3], [2, 0], [3, 2]];

// binairo 4×4
const BIN_DONE = ['bbww', 'wwbb', 'bwbw', 'wbwb'];

const DARK_LOOK = { ink: '#ffffff', sub: 'rgba(255,255,255,.62)', card: 'rgba(255,255,255,.06)' };

const TUTORIALS: Record<TutorialKind, Tutorial> = {
  slither: {
    title: { ko: '잠금 패턴 · 슬리더링크', en: 'Lock pattern · Slitherlink' },
    look: { bg: '#1b1730', accent: '#ffc24a', ...DARK_LOOK },
    steps: [
      { text: { ko: '숫자는 그 칸의 네 변 중 선이 지나는 변의 개수예요.', en: 'A number says how many of its cell’s four sides the line uses.' },
        fig: sl(['.3.', '...', '...'], [['h', 0, 1], ['v', 0, 2], ['h', 1, 1]], { fresh: [['h', 0, 1], ['v', 0, 2], ['h', 1, 1]], crosses: [['v', 0, 1]] }) },
      { text: { ko: '선은 끊기거나 갈라지지 않는 고리 하나로 닫혀야 해요.', en: 'The line is one closed loop that never breaks or branches.' },
        fig: sl(LOOP_CLUES, LOOP) },
      { text: { ko: '점에서 점으로 끌면 선. 변을 누르면 선 → ✕ → 빈칸, ✕는 ‘선 없음’ 표시예요.', en: 'Drag dot to dot to draw. Tap a side: line → ✕ → empty; ✕ marks “no line here”.' },
        fig: sl(LOOP_CLUES, [['h', 0, 0], ['v', 0, 0]], { crosses: [['v', 0, 1], ['h', 1, 0]], fresh: [['v', 0, 1], ['h', 1, 0]] }) },
    ],
    note: { ko: '모든 숫자에 맞는 고리가 완성되면 잠금이 저절로 풀려요.', en: 'When the loop fits every number, the phone unlocks by itself.' },
  },
  nonogram: {
    title: { ko: '그림 메모 · 노노그램', en: 'Drawing memo · Nonogram' },
    look: { bg: '#fbf6ec', ink: '#2b2118', sub: 'rgba(43,33,24,.62)', accent: '#2b2118', card: '#f1e7d3', light: true },
    steps: [
      { text: { ko: '줄 옆 숫자는 그 줄에 칠할 칸 덩어리의 길이예요. 적힌 순서 그대로.', en: 'The numbers by a line are the lengths of its painted runs, in order.' },
        fig: fig({ kind: 'nono', clue: [3, 1], cells: '###.#' }, 'nono-runs', true) },
      { text: { ko: '덩어리와 덩어리 사이에는 빈칸이 한 칸 이상 있어요.', en: 'Runs are kept apart by at least one empty cell.' },
        fig: fig({ kind: 'nono', clue: [1, 2], cells: '#x##.', fresh: [1] }, 'nono-gap', true) },
      { text: { ko: '아래 ■ 칠하기 / ✕ 표시로 고르고 칸을 눌러요. 끌면 한 줄이 쭉 칠해져요.', en: 'Pick ■ (paint) or ✕ (mark) with the buttons below, then tap cells; drag for a whole run.' },
        fig: fig({ kind: 'nono', clue: [2, 2], cells: '##x##', fresh: [2] }, 'nono-tools', true) },
      { text: { ko: '가로·세로 숫자가 모두 맞으면 완성. 다 맞은 줄은 숫자가 흐려져요.', en: 'It is done when every row and column fits; a finished line’s numbers fade.' },
        fig: fig({ kind: 'nono', clue: [1, 1, 1], cells: '#x#x#' }, 'nono-done', true) },
    ],
  },
  colorlink: {
    title: { ko: '보안 폴더 · 컬러 잇기', en: 'Secure folder · Color link' },
    look: { bg: '#1b1f2a', accent: '#8fb8ff', ...DARK_LOOK },
    steps: [
      { text: { ko: '같은 색 돌 두 개를 선 하나로 이어요. 선끼리 겹치거나 갈라지면 안 돼요.', en: 'Join the two stones of each colour with one line; lines never cross or branch.' },
        fig: fig({ kind: 'link', rows: 4, cols: 4, ends: ENDS, lines: tag(BLUE, 2) }, 'link-join') },
      { text: { ko: '빈칸 없이 모든 칸을 채워야 해요. 바로 옆 돌도 돌아서 이을 때가 있어요.', en: 'Every cell must be covered, so even side-by-side stones may go the long way.' },
        fig: fig({ kind: 'link', rows: 4, cols: 4, ends: ENDS, lines: [...tag(RED, 1), ...tag(BLUE, 2)], fresh: tag(YELLOW, 3) }, 'link-fill') },
      { text: { ko: '돌에서 칸으로 끌어 그려요. 선 중간을 누르면 거기서 끊기고, 돌을 누르면 새로 그려요.', en: 'Drag from a stone to draw. Press a line’s middle to cut it there, a stone to start over.' },
        fig: fig({ kind: 'link', rows: 4, cols: 4, ends: ENDS, lines: tag(RED.slice(0, 2), 1), fresh: tag(RED.slice(2, 3), 1) }, 'link-drag') },
    ],
    note: { ko: '보드를 다 채우면 아래 자물쇠가 밝아져요.', en: 'Once the board is full, the lock below lights up.' },
  },
  stars: {
    title: { ko: '밤하늘 · 스타배틀', en: 'Night sky · Star battle' },
    look: { bg: '#20243a', accent: '#ffd56a', ...DARK_LOOK },
    steps: [
      { text: { ko: '가로줄·세로줄·색 구역마다 별이 딱 하나씩 들어가요.', en: 'Exactly one star in every row, every column and every coloured region.' },
        fig: fig({ kind: 'star', star: true, regions: SKY, stones: SKY_STARS }, 'star-one') },
      { text: { ko: '별끼리는 대각선으로도 닿으면 안 돼요. 별 둘레 칸은 비어요.', en: 'Stars never touch, not even corner to corner; the cells around a star stay empty.' },
        fig: fig({ kind: 'star', star: true, regions: SKY, stones: [[0, 1]], fresh: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]] }, 'star-touch') },
      { text: { ko: '칸을 한 번 누르면 ★, 두 번이면 ✕, 한 번 더 누르면 빈칸. 어긋난 별은 빨개져요.', en: 'Tap a cell once for ★, twice for ✕, again to clear. A star that breaks a rule turns red.' },
        fig: fig({ kind: 'star', star: true, regions: SKY, stones: [[2, 0]], crosses: [[2, 1], [2, 2], [3, 0], [3, 1]] }, 'star-tap') },
    ],
    note: { ko: '별이 모두 맞게 놓이면 저절로 열려요.', en: 'When every star is right, it opens by itself.' },
  },
  binairo: {
    title: { ko: '바다문 · 비나이로', en: 'Sea door · Binairo' },
    look: { bg: '#0f2436', accent: '#e0a43a', ...DARK_LOOK },
    steps: [
      { text: { ko: '같은 색이 가로·세로로 세 개 연달아 올 수 없어요.', en: 'Never three of one colour in a row, across or down.' },
        fig: fig({ kind: 'bin', rows: ['bbw.', '....', '....', '....'], fresh: [[0, 2]] }, 'bin-three') },
      { text: { ko: '가로줄·세로줄마다 ●와 ○가 같은 수만큼 들어가요.', en: 'Every row and column holds as many ● as ○.' },
        fig: fig({ kind: 'bin', rows: ['....', '....', '....', 'wbwb'], fresh: [[3, 3]] }, 'bin-half') },
      { text: { ko: '= 는 양쪽이 같은 색, × 는 서로 다른 색이에요.', en: '= means both sides match, × means they differ.' },
        fig: fig({ kind: 'bin', rows: ['bb', 'bw'], fresh: [[0, 1], [1, 1]], signs: [[[0, 0], [0, 1], true], [[1, 0], [1, 1], false]] }, 'bin-signs') },
      { text: { ko: '칸을 누를 때마다 ● → ○ → 빈칸. 점 찍힌 돌은 처음부터 놓인 돌이에요.', en: 'Each tap: ● → ○ → empty. Stones with a dot were there from the start.' },
        fig: fig({ kind: 'bin', rows: BIN_DONE }, 'bin-done') },
    ],
    note: { ko: '판이 모두 맞으면 문이 저절로 열려요.', en: 'When the whole board is right, the door opens by itself.' },
  },
};

/** The 「튜토리얼」 button for the top of a puzzle, coloured after its app; it opens the sheet. */
export function TutorialButton({ kind }: { kind: TutorialKind }) {
  const en = useLocale() === 'en';
  const [open, setOpen] = useState(false);
  const t = TUTORIALS[kind];
  return (
    <>
      <div className="mb-2 flex justify-end">
        <button type="button" onClick={() => { setOpen(true); play('flip'); }} aria-haspopup="dialog"
          className={`ms-press flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-black ring-1 active:scale-95 ${t.look.light ? 'bg-[#e9dcc0] text-[#2b2118] ring-[#d6c4a0]' : 'bg-white/10 text-white/85 ring-white/15'}`}>
          <GraduationCap size={13} />{en ? 'Tutorial' : '튜토리얼'}
        </button>
      </div>
      {open && <TutorialSheet tutorial={t} en={en} onClose={() => setOpen(false)} />}
    </>
  );
}

function TutorialSheet({ tutorial: t, en, onClose }: { tutorial: Tutorial; en: boolean; onClose: () => void }) {
  useBackClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const L = (x: L) => (en ? x.en : x.ko);
  const { look } = t;
  return createPortal(
    <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/65" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${en ? 'Tutorial' : '튜토리얼'} · ${L(t.title)}`} onClick={(e) => e.stopPropagation()}
        className="ms-sheet max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-left shadow-2xl"
        style={{ background: look.bg, color: look.ink }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-black tracking-widest" style={{ color: look.accent }}><GraduationCap size={14} />{en ? 'TUTORIAL' : '튜토리얼'}</p>
            <p className="mt-0.5 text-[17px] font-black">{L(t.title)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={en ? 'Close' : '닫기'} className="rounded-full p-1.5 opacity-60 hover:opacity-100"><X size={18} /></button>
        </div>
        <ol className="mt-3 space-y-2">
          {t.steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl p-2.5" style={{ background: look.card }}>
              <span className="w-[112px] shrink-0">{s.fig}</span>
              <p className="min-w-0 flex-1 break-keep text-[13px] font-bold leading-[1.5]">
                <span className="mr-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full align-[1px] text-[10.5px] font-black" style={{ background: look.accent, color: look.bg }}>{i + 1}</span>
                {L(s.text)}
              </p>
            </li>
          ))}
        </ol>
        {t.note && <p className="mt-3 break-keep text-center text-[12px] font-bold" style={{ color: look.sub }}>{L(t.note)}</p>}
        <button type="button" onClick={onClose} className="mt-3 w-full rounded-2xl py-3 text-[14px] font-black active:scale-[.98]" style={{ background: look.accent, color: look.bg }}>{en ? 'Got it' : '알겠어요'}</button>
      </div>
    </div>,
    document.body,
  );
}
