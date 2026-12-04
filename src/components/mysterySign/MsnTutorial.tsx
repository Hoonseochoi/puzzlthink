"use client";

import { Megaphone } from 'lucide-react';
import InlineSteps from '@/components/ui/InlineSteps';
import { CallGauge, HintList, ProblemCard } from './MsnParts';

// The tutorial's sign works by a made-up practice rule (front × 2 + back) that is NOT one of the game's rules, so the
// tutorial gives nothing away. Keep it out of the private rule set.
const TEXT = {
  ko: [
    ['기호에 숨은 규칙', '가운데 기호(미스터리 사인)는 두 수로 무언가를 해요. 무엇인지는 알려 주지 않아요. 이 예시 규칙은 튜토리얼에만 나와요.'],
    ['수를 불러 힌트 받기', '수를 하나 부르면 짝 수와 함께 같은 규칙으로 계산한 힌트가 나와요. 내 수를 앞에 둘지 뒤에 둘지 고를 수 있어요. 문제에 나온 두 수는 부를 수 없어요.'],
    ['규칙 찾기', '1 ✦ 1 = 3, 10 ✦ 1 = 21, 3 ✦ 5 = 11 … 앞 수를 두 배 하고 뒤 수를 더하는 것 같아요. 실제 게임엔 읽기·모양·자리 놀이 같은 발상 규칙이 많아요.'],
    ['답을 맞히면 다음 문제', '54 ✦ 76 = 184! 챌린지는 수 부르기 50번으로 몇 문제를 맞히는지 겨뤄요. 시간 제한은 없고, 오답·넘기기도 1번씩 써요.'],
    ['친구와는 버저 대결', '짝끼리 수를 하나씩 내 힌트를 받고, 규칙을 찾은 사람이 버저를 눌러 답해요. 맞히면 +1, 틀리면 −1.'],
  ],
  en: [
    ['A rule hidden in the sign', 'The sign in the middle does something with the two numbers; you are not told what. This practice rule appears only in the tutorial.'],
    ['Call a number for a hint', 'Call a number and it is paired with another and run through the same rule. You choose whether yours goes in front or behind. The puzzle’s own two numbers cannot be called.'],
    ['Find the rule', '1 ✦ 1 = 3, 10 ✦ 1 = 21, 3 ✦ 5 = 11 … looks like the front doubled plus the back. The real game has plenty of lateral rules about reading, shapes and digits.'],
    ['Solve it, get the next one', '54 ✦ 76 = 184! The challenge is how many you solve with 50 calls, no time limit; wrong answers and skips cost a call each.'],
    ['Buzz against friends', 'Pairs each give a number for a hint, and whoever cracks the rule buzzes to answer. Right +1, wrong −1.'],
  ],
} as const;

const row = (x: number, y: number, c: string, mine?: 'x' | 'y') => ({ key: `${x}-${y}`, x, y, c, mine });

/** The entry screen's tutorial cards. */
export function MsnTutorialSteps({ locale }: { locale: string }) {
  const steps = TEXT[locale === 'en' ? 'en' : 'ko'];
  const visuals = [
    <div key="sign" className="w-[250px]"><ProblemCard a={54} b={76} /></div>,
    <div key="call" className="w-[250px] space-y-2"><CallGauge left={49} max={50} label="" /><HintList rows={[row(1, 1, '3', 'x')]} empty="" hiddenLabel="" /></div>,
    <div key="find" className="w-[250px]"><HintList rows={[row(3, 5, '11', 'y'), row(10, 1, '21', 'x'), row(1, 1, '3', 'x')]} empty="" hiddenLabel="" /></div>,
    <div key="solve" className="w-[250px]"><ProblemCard a={54} b={76} answer="184" answerTone="right" mood="right" /></div>,
    <div key="buzz" className="flex flex-col items-center gap-2">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff8d9b,#e0263f_60%,#8a0f22)] text-sm font-black text-white shadow-[0_6px_0_#6d0f1f,0_0_24px_rgba(255,90,110,.6)]"><Megaphone size={26} /></span>
      <span className="font-mono text-xs font-black text-[#5dffa8]">+1 / −1</span>
    </div>,
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
