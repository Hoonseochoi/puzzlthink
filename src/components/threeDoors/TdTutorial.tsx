import InlineSteps from '@/components/ui/InlineSteps';
import { HellStoneArt, PutStone } from './TdArt';
import { TdScene } from './TdParts';

// The entry screen's tutorial: four steps, one picture each.
const TEXT = {
  ko: [
    ['문 3개 중 하나', '방마다 문이 3개 있어요. 하나를 골라 열어요. 생각할 건 없어요, 감으로!'],
    ['퍼띵 바둑알이면 통과', '2개의 문 뒤에는 퍼띵 바둑알. 그 문을 지나 다음 방으로 빨려 들어가요. 깊이 갈수록 문이 점점 화려해져요.'],
    ['헬 바둑알이면 끝', '1개의 문 뒤에는 헬 바둑알. 만나면 거기서 끝나고, 통과한 방 수가 기록이 돼요.'],
    ['내 운은 몇 %?', 'n번째 방까지 갈 확률은 (2/3)ⁿ. 끝나면 로또·동전·주사위로 내 확률을 보여 주고, 친구에게 자랑할 수 있어요.'],
  ],
  en: [
    ['One of three doors', 'Every room has three doors. Pick one and open it. No thinking, just a hunch!'],
    ['Lucky stone: through', 'Two doors hide a lucky stone: you are pulled through into the next room. The deeper you go, the fancier the doors.'],
    ['Hell stone: done', 'One door hides the hell stone. Meet it and the run ends; rooms passed are your score.'],
    ['How lucky are you?', 'Getting through n rooms has odds (2/3)ⁿ. At the end you see yours next to lotteries, coins and dice, ready to brag about.'],
  ],
} as const;

export function TdTutorialSteps({ locale }: { locale: string }) {
  const steps = TEXT[locale === 'en' ? 'en' : 'ko'];
  const box = 'flex h-[150px] w-[150px] items-center justify-center overflow-hidden rounded-[14px] bg-[#140c07]';
  const visuals = [
    <div key="a" className={box}><TdScene /></div>,
    <div key="b" className={box}><PutStone size={96} /></div>,
    <div key="c" className={box}><HellStoneArt size={100} /></div>,
    <div key="d" className={`${box} flex-col`}><span className="text-[34px] font-black text-[#ffe27a]">1/130</span><span className="text-xs font-bold text-white/60">{locale === 'en' ? '12 rooms' : '12번째 방'}</span></div>,
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
