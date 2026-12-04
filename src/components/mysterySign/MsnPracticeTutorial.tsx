"use client";

import { useCallback, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowLeftRight, Check, GraduationCap, Megaphone, Swords, Target, X } from 'lucide-react';
import { type PracticeRule, PRACTICE_RULES, practiceProblem, practiceRule } from '@/lib/mysterySignPractice';
import { isProblemNumber, validAnswer, validNumber } from '@/lib/mysterySign';
import type { MarkMood } from './MysterySignMark';
import { HintList, type HintRow, NumberPad, ProblemCard, Sparks, Stamp, useDigitKeys } from './MsnParts';

export const TUTORIAL_SEEN_KEY = 'puzzlthink_msn_tutorial_seen';

const T = {
  ko: {
    title: '튜토리얼', close: '닫기', next: '다음', start: '챌린지 시작', more: '연습 문제 더 풀기', done: '끝내기', back: '튜토리얼로',
    practiceRule: '연습 규칙', practiceNote: '이 튜토리얼의 규칙은 연습용이에요. 실제 게임에는 나오지 않아요.',
    partner: (n: number) => `짝 수 (연습에서는 ${n}으로 고정)`, random: '랜덤', call: '부르기', answer: '정답!', mineFront: '내 수를 앞에', mineBack: '내 수를 뒤에',
    steps: [
      { title: '기호에 숨은 규칙', body: '54 ✦ 76 = ? 가운데 기호는 두 수로 무언가를 해요. 무엇인지는 알려 주지 않아요. 수를 넣어 보며 알아내는 게임이에요.' },
      { title: '수를 불러 보세요', body: '키패드로 1을 누르고 「부르기」. 내 수가 앞에, 짝 수가 뒤에 들어가 같은 규칙으로 계산한 힌트가 나와요. 작은 수일수록 결과를 읽기 쉬워요.', expect: '1' },
      { title: '앞/뒤를 바꿔 보세요', body: '「내 수를 앞에」를 눌러 뒤로 바꾸고, 다시 1을 불러 보세요. 결과가 달라지면 순서가 중요한 규칙이에요.', expect: '1' },
      { title: '한 수만 바꿔 보세요', body: '이번엔 10을 앞에 불러요. 짝 수는 그대로니 앞 수만 바뀐 셈이에요. 1일 때와 10일 때 결과가 얼마나 달라지는지 보세요.', expect: '10' },
      { title: '정답을 내 보세요', body: '1 → 5, 10 → 23: 앞 수가 9 늘자 결과가 18 늘었어요. 앞 수를 두 배 하고 뒤 수를 더하는 규칙! 54 ✦ 76은? 「정답 내기」에 답을 넣으세요.', expect: '184' },
      { title: '챌린지와 대결', body: '' },
    ],
    rightTip: '정답! 54 × 2 + 76 = 184.', wrongTip: '다시 계산해 보세요: 앞 수 × 2 + 뒤 수.', wantNumber: (n: string) => `${n}을(를) 눌러 주세요`, wantSide: '먼저 「내 수를 앞에」를 눌러 뒤로 바꿔 주세요', given: '문제에 나온 수는 부를 수 없어요',
    modes: [
      { icon: 'target', title: '챌린지 (혼자)', lines: ['수 부르기 50번, 시간 제한 없음. 맞힌 문제 수가 점수예요.', '짝 수는 1~99 랜덤. 오답과 넘기기도 1번씩 써요.', '판은 서버에 저장돼 언제든 이어서 해요.'] },
      { icon: 'swords', title: '대결 (친구 2~6명)', lines: ['짝끼리 수를 하나씩 내 힌트를 받아요: 한 사람은 앞, 한 사람은 뒤.', '규칙을 찾으면 버저! 맞히면 +1, 틀리면 −1.', '아이템 DOUBLE · SECRET · 무감점은 대결에서만, 게임마다 한 번씩.'] },
    ],
    practiceTitle: (i: number, n: number) => `연습 문제 ${i} / ${n}`, revealed: '이 문제의 연습 규칙', hintFree: '연습에서는 힌트가 무제한이에요.', nextPractice: '다음 연습 문제', allDone: '연습 문제를 다 풀었어요!',
    tabCall: '수 부르기', tabAnswer: '정답 내기', noHints: '수를 불러 힌트를 받아 보세요',
  },
  en: {
    title: 'Tutorial', close: 'Close', next: 'Next', start: 'Start the challenge', more: 'More practice puzzles', done: 'Done', back: 'Back to the tutorial',
    practiceRule: 'Practice rule', practiceNote: 'This tutorial uses a practice rule. It never appears in the real game.',
    partner: (n: number) => `partner number (fixed at ${n} here)`, random: 'random', call: 'Call', answer: 'Answer!', mineFront: 'Mine in front', mineBack: 'Mine behind',
    steps: [
      { title: 'A rule hidden in the sign', body: '54 ✦ 76 = ? The sign does something with the two numbers, and nobody tells you what. You find out by feeding it numbers.' },
      { title: 'Call a number', body: 'Press 1 on the keypad, then Call. Your number goes in front, the partner behind, and the same rule gives a hint. Small numbers make results easy to read.', expect: '1' },
      { title: 'Swap the sides', body: 'Tap "Mine in front" to move yours behind, then call 1 again. A different result means the order matters.', expect: '1' },
      { title: 'Change one number only', body: 'Now call 10 in front. The partner stays the same, so only the front changed. Compare the results for 1 and 10.', expect: '10' },
      { title: 'Give the answer', body: '1 → 5, 10 → 23: the front went up 9 and the result up 18. Double the front, add the back! What is 54 ✦ 76? Type it under Answer.', expect: '184' },
      { title: 'Challenge and matches', body: '' },
    ],
    rightTip: 'Correct! 54 × 2 + 76 = 184.', wrongTip: 'Try again: front × 2 + back.', wantNumber: (n: string) => `Type ${n}`, wantSide: 'First tap "Mine in front" to move yours behind', given: 'You cannot call a number shown in the puzzle',
    modes: [
      { icon: 'target', title: 'Challenge (solo)', lines: ['50 calls, no time limit. Your score is puzzles solved.', 'The partner number is a random 1–99. Wrong answers and skips cost a call.', 'Your run is saved on the server: carry on any time.'] },
      { icon: 'swords', title: 'Match (2–6 friends)', lines: ['Pairs each give a number for a hint: one in front, one behind.', 'Found the rule? Buzz! Right +1, wrong −1.', 'Items DOUBLE, SECRET and NO PENALTY: matches only, once each per game.'] },
    ],
    practiceTitle: (i: number, n: number) => `Practice ${i} / ${n}`, revealed: 'The practice rule', hintFree: 'Hints are unlimited in practice.', nextPractice: 'Next practice puzzle', allDone: 'You solved every practice puzzle!',
    tabCall: 'Call a number', tabAnswer: 'Answer', noHints: 'Call a number for a hint',
  },
};

const PARTNER = 3;
type Hint = { x: number; y: number; c: string; me: 'x' | 'y' };

/** The hands-on tutorial (pops up the first time, reopens from the header), then free practice on the practice rules. */
export default function MsnPracticeTutorial({ onClose, onStart }: { onClose: () => void; onStart?: () => void }) {
  const ui = T[useLocale() === 'en' ? 'en' : 'ko'];
  const [mode, setMode] = useState<'guide' | 'practice'>('guide');
  const close = () => { try { localStorage.setItem(TUTORIAL_SEEN_KEY, '1'); } catch { /* optional */ } onClose(); };
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={ui.title}>
      <div className="flex max-h-[100svh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[18px] border border-white/10 bg-[#100a14] text-[#e6e9f0] shadow-2xl sm:rounded-[18px]">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
          <GraduationCap size={17} className="text-(--accent)" />
          <p className="flex-1 text-sm font-black">{ui.title}</p>
          <button type="button" onClick={close} aria-label={ui.close} className="rounded-md p-1.5 text-white/60 hover:bg-white/10"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {mode === 'guide'
            ? <Guide ui={ui} onPractice={() => setMode('practice')} onStart={() => { close(); onStart?.(); }} />
            : <Practice ui={ui} onDone={close} />}
        </div>
      </div>
    </div>
  );
}

function Guide({ ui, onPractice, onStart }: { ui: typeof T.ko; onPractice: () => void; onStart: () => void }) {
  const rule = practiceRule('double');
  const [step, setStep] = useState(0);
  const [front, setFront] = useState(true);
  const [typed, setTyped] = useState('');
  const [tab, setTab] = useState<'call' | 'answer'>('call');
  const [hints, setHints] = useState<Hint[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [mood, setMood] = useState<{ m: MarkMood; k: number }>({ m: 'idle', k: 0 });
  const [solved, setSolved] = useState(false);
  const s = ui.steps[step];
  const expect = 'expect' in s ? s.expect : undefined;
  const interactive = step >= 1 && step <= 4;

  const call = useCallback(() => {
    if (!validNumber(typed)) return;
    // a refused try clears the keypad, so the next try starts clean
    if (expect && typed !== expect) { setNote(ui.wantNumber(expect)); setTyped(''); return; }
    if (step === 2 && front) { setNote(ui.wantSide); setTyped(''); return; }
    const n = Number(typed);
    const x = front ? n : PARTNER; const y = front ? PARTNER : n;
    setHints((h) => [...h, { x, y, c: rule.fn(x, y), me: front ? 'x' : 'y' }]);
    setMood({ m: 'zap', k: Date.now() }); setTyped(''); setNote(null);
    setStep((v) => v + 1);
    if (step === 2) setFront(true);
    if (step === 3) setTab('answer');
  }, [typed, expect, step, front, rule, ui]);
  const answer = useCallback(() => {
    if (!validAnswer(typed)) return;
    if (typed === rule.fn(54, 76)) { setSolved(true); setMood({ m: 'right', k: Date.now() }); setNote(ui.rightTip); window.setTimeout(() => setStep(5), 1700); }
    else { setMood({ m: 'wrong', k: Date.now() }); setNote(ui.wrongTip); }
    setTyped('');
  }, [typed, rule, ui]);
  const onDigit = useCallback((d: string) => setTyped((t) => (tab === 'call' ? (t === '' && d === '0' ? t : (t + d).slice(0, 6)) : (t + d).slice(0, 8))), [tab]);
  const onBack = useCallback(() => setTyped((t) => t.slice(0, -1)), []);
  useDigitKeys(interactive && !solved, onDigit, onBack, tab === 'call' ? call : answer);

  const rows: HintRow[] = hints.map((h, i) => ({ key: `g${i}`, x: h.x, y: h.y, c: h.c, mine: h.me })).reverse();
  return (
    <div>
      <div className="mb-2 flex items-center gap-1">{ui.steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-(--accent)' : 'bg-white/10'}`} />)}</div>
      <p className="font-mono text-[10px] font-black tracking-widest text-(--accent)">STEP {step + 1} / {ui.steps.length}</p>
      <h3 className="mt-0.5 text-lg font-black">{s.title}</h3>
      {s.body && <p className="mt-1 break-keep text-[13px] leading-6 text-white/65">{s.body}</p>}

      {step < 5 && (
        <div className="mt-2.5">
          <div className="relative">
            <ProblemCard a={54} b={76} mood={mood.m} moodKey={mood.k} answer={solved ? '184' : null} answerTone="right" shake={mood.m === 'wrong'} />
            {solved && <><Sparks /><Stamp tone="right">✓ 184</Stamp></>}
          </div>
          <p className="mt-1.5 text-center text-[10.5px] text-white/40">{ui.practiceNote}</p>
          {hints.length > 0 && <div className="mt-2"><HintList rows={rows} empty="" freshKey={rows[0]?.key} hiddenLabel="" /></div>}
        </div>
      )}

      {interactive && !solved && (
        <div className="mt-2.5 rounded-[14px] border border-white/10 bg-black/40 p-2">
          {note && <p className="mb-1.5 text-center text-[12px] font-bold text-[#ffcf6e]">{note}</p>}
          {tab === 'call' ? (
            <div className="mb-2 flex items-center gap-2">
              <button type="button" onClick={() => setFront((f) => !f)}
                className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-2 text-[11px] font-black active:scale-95 ${step === 2 && front ? 'animate-pulse border-(--accent) text-(--accent)' : 'border-white/15 text-white/80'}`}>
                <ArrowLeftRight size={13} />{front ? ui.mineFront : ui.mineBack}
              </button>
              <div className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-(--accent)/40 bg-black/50 font-mono text-xl font-black">
                {front ? <><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || expect}</span><span className="text-white/30">✦</span><span className="text-base text-white/50">{PARTNER}</span></>
                  : <><span className="text-base text-white/50">{PARTNER}</span><span className="text-white/30">✦</span><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || expect}</span></>}
              </div>
            </div>
          ) : (
            <div className="mb-2 flex h-11 items-center justify-center rounded-md border border-[#62f3ff]/40 bg-black/50 font-mono text-2xl font-black text-[#62f3ff]">{typed || <span className="text-base text-white/25">?</span>}</div>
          )}
          <NumberPad onDigit={onDigit} onBack={onBack} onEnter={tab === 'call' ? call : answer} canEnter={tab === 'call' ? validNumber(typed) : validAnswer(typed)}
            enterLabel={tab === 'call' ? ui.call : ui.answer} tone={tab === 'call' ? 'accent' : 'cyan'} />
          <p className="mt-1 text-center text-[10px] text-white/35">{ui.partner(PARTNER)}</p>
        </div>
      )}

      {step === 0 && <button type="button" onClick={() => setStep(1)} className="mt-3 w-full rounded-md bg-(--accent) py-3 text-sm font-black text-(--accent-ink)">{ui.next}</button>}

      {step === 5 && (
        <div className="mt-2 space-y-2">
          {ui.modes.map((m) => (
            <div key={m.title} className="rounded-[12px] border border-white/10 bg-white/[.03] p-3">
              <p className="flex items-center gap-1.5 text-sm font-black">{m.icon === 'target' ? <Target size={15} className="text-(--accent)" /> : <Swords size={15} className="text-[#62f3ff]" />}{m.title}</p>
              <ul className="mt-1.5 space-y-1 text-[12.5px] leading-5 text-white/65">{m.lines.map((l) => <li key={l} className="flex gap-1.5"><Check size={13} className="mt-0.5 shrink-0 text-white/35" /><span className="break-keep">{l}</span></li>)}</ul>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button type="button" onClick={onPractice} className="rounded-md border border-white/15 bg-white/5 py-3 text-xs font-black text-white/85">{ui.more}</button>
            <button type="button" onClick={onStart} className="flex items-center justify-center gap-1.5 rounded-md bg-(--accent) py-3 text-xs font-black text-(--accent-ink)"><Megaphone size={14} />{ui.start}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Free practice on the other practice rules: random partner, unlimited hints, the rule shown once solved. */
function Practice({ ui, onDone }: { ui: typeof T.ko; onDone: () => void }) {
  const loc = useLocale() === 'en' ? 'en' : 'ko';
  const list = PRACTICE_RULES.filter((r) => r.id !== 'double');
  const [idx, setIdx] = useState(0);
  const [puzzle, setPuzzle] = useState(() => practiceProblem(list[0]));
  const [hints, setHints] = useState<Hint[]>([]);
  const [front, setFront] = useState(true);
  const [tab, setTab] = useState<'call' | 'answer'>('call');
  const [typed, setTyped] = useState('');
  const [mood, setMood] = useState<{ m: MarkMood; k: number }>({ m: 'idle', k: 0 });
  const [solved, setSolved] = useState(false);
  const rule: PracticeRule | undefined = list[idx];
  const givenNum = validNumber(typed) && isProblemNumber(puzzle, Number(typed));

  const call = useCallback(() => {
    if (!rule || !validNumber(typed)) return;
    const n = Number(typed);
    if (isProblemNumber(puzzle, n)) return;
    let p = 1 + Math.floor(Math.random() * 99);
    while (isProblemNumber(puzzle, p)) p = 1 + Math.floor(Math.random() * 99);
    const x = front ? n : p; const y = front ? p : n;
    setHints((h) => [...h, { x, y, c: rule.fn(x, y), me: front ? 'x' : 'y' }]);
    setMood({ m: 'zap', k: Date.now() }); setTyped('');
  }, [rule, typed, front, puzzle]);
  const answer = useCallback(() => {
    if (!validAnswer(typed)) return;
    if (typed.replace(/^0+(?=\d)/, '') === puzzle.answer) { setSolved(true); setMood({ m: 'right', k: Date.now() }); }
    else setMood({ m: 'wrong', k: Date.now() });
    setTyped('');
  }, [typed, puzzle]);
  const onDigit = useCallback((d: string) => setTyped((t) => (tab === 'call' ? (t === '' && d === '0' ? t : (t + d).slice(0, 6)) : (t + d).slice(0, 10))), [tab]);
  const onBack = useCallback(() => setTyped((t) => t.slice(0, -1)), []);
  useDigitKeys(!!rule && !solved, onDigit, onBack, tab === 'call' ? call : answer);
  const next = () => {
    const i = idx + 1;
    setIdx(i); setHints([]); setSolved(false); setTab('call'); setMood({ m: 'idle', k: Date.now() });
    if (list[i]) setPuzzle(practiceProblem(list[i]));
  };

  if (!rule) return (
    <div className="py-6 text-center">
      <p className="text-lg font-black">{ui.allDone}</p>
      <button type="button" onClick={onDone} className="mt-4 w-full rounded-md bg-(--accent) py-3 text-sm font-black text-(--accent-ink)">{ui.done}</button>
    </div>
  );
  const rows: HintRow[] = hints.map((h, i) => ({ key: `p${idx}-${i}`, x: h.x, y: h.y, c: h.c, mine: h.me })).reverse();
  return (
    <div>
      <p className="font-mono text-[10px] font-black tracking-widest text-(--accent)">{ui.practiceTitle(idx + 1, list.length)}</p>
      <p className="mb-2 text-[11.5px] text-white/45">{ui.hintFree} {ui.practiceNote}</p>
      <div className="relative">
        <ProblemCard a={puzzle.a} b={puzzle.b} mood={mood.m} moodKey={mood.k} answer={solved ? puzzle.answer : null} answerTone="right" shake={mood.m === 'wrong'} />
        {solved && <Sparks />}
      </div>
      <div className="mt-2 max-h-[22svh] overflow-y-auto"><HintList rows={rows} empty={ui.noHints} freshKey={rows[0]?.key} hiddenLabel="" /></div>
      {solved ? (
        <div className="mt-2.5 rounded-[12px] border border-[#5dffa8]/40 bg-[#5dffa8]/10 p-3">
          <p className="text-[11px] font-black text-[#5dffa8]">{ui.revealed}</p>
          <p className="mt-0.5 text-sm font-black">{rule.name[loc]}</p>
          <p className="mt-1 break-keep text-[12.5px] leading-5 text-white/65">{rule.tell[loc]}</p>
          <button type="button" onClick={next} className="mt-2.5 w-full rounded-md bg-(--accent) py-2.5 text-sm font-black text-(--accent-ink)">{idx + 1 < list.length ? ui.nextPractice : ui.done}</button>
        </div>
      ) : (
        <div className="mt-2.5 rounded-[14px] border border-white/10 bg-black/40 p-2">
          <div className="mb-2 grid grid-cols-2 gap-1 rounded-[10px] bg-white/[.04] p-1">
            {(['call', 'answer'] as const).map((k) => (
              <button key={k} type="button" onClick={() => { setTab(k); setTyped(''); }}
                className={`rounded-md py-2 text-xs font-black ${tab === k ? (k === 'call' ? 'bg-(--accent) text-(--accent-ink)' : 'bg-[#62f3ff] text-[#05262b]') : 'text-white/55'}`}>{k === 'call' ? ui.tabCall : ui.tabAnswer}</button>
            ))}
          </div>
          {tab === 'call' ? (
            <div className="mb-2 flex items-center gap-2">
              <button type="button" onClick={() => setFront((f) => !f)} className="flex shrink-0 items-center gap-1 rounded-md border border-white/15 px-2 py-2 text-[11px] font-black text-white/80 active:scale-95"><ArrowLeftRight size={13} />{front ? ui.mineFront : ui.mineBack}</button>
              <div className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-(--accent)/40 bg-black/50 font-mono text-xl font-black">
                {front ? <><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || '?'}</span><span className="text-white/30">✦</span><span className="text-sm text-white/35">{ui.random}</span></>
                  : <><span className="text-sm text-white/35">{ui.random}</span><span className="text-white/30">✦</span><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || '?'}</span></>}
              </div>
            </div>
          ) : (
            <div className="mb-2 flex h-11 items-center justify-center rounded-md border border-[#62f3ff]/40 bg-black/50 font-mono text-2xl font-black text-[#62f3ff]">{typed || <span className="text-base text-white/25">?</span>}</div>
          )}
          {tab === 'call' && givenNum && <p className="mb-1.5 break-keep text-center text-[11px] font-bold text-[#ffb0ba]">{ui.given}</p>}
          <NumberPad onDigit={onDigit} onBack={onBack} onEnter={tab === 'call' ? call : answer} canEnter={tab === 'call' ? validNumber(typed) && !givenNum : validAnswer(typed)}
            enterLabel={tab === 'call' ? ui.call : ui.answer} tone={tab === 'call' ? 'accent' : 'cyan'} />
        </div>
      )}
    </div>
  );
}
