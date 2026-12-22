// 퍼즐띵크 큐브 pictures outside the game (server-safe): the title screen's key art, the home tile and the entry
// screen's tutorial cards. Every cube in them is a real state of the game's engine.
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import { applied, invMove, moveName, parseMoves, solvedCube } from '@/lib/cube/engine';
import { DESIGNS } from '@/lib/cube/designs';
import { CubePicture, ZonePicture, seenCube } from './CubeArt';

/** The last seven turns of a solve, all on faces the picture shows. */
const LAST = parseMoves("R U F2 R' U2 F R2");
const START = applied(solvedCube(), [...LAST].reverse().map(invMove));
const FRAMES = LAST.map((m, i) => ({ seen: seenCube(applied(START, LAST.slice(0, i))), arrow: moveName(m) }));
const SOLVED = seenCube(solvedCube());
const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });
const STEP = 0.56;

/** Title-screen key art: the end of a solve, turn by turn with its arrow, then the finished cube. */
export function CubeKeyArt() {
  const end = 0.3 + LAST.length * STEP;
  return (
    <div className="relative mx-auto aspect-square h-full max-w-full" aria-hidden>
      <span className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle,rgba(90,162,255,.35),transparent_68%)]" />
      <CubePicture seen={FRAMES[0].seen} gid="pckas" className="pc-ka-frame absolute inset-[7%] h-[86%] w-[86%]" />
      {FRAMES.map((f, i) => <div key={i} className="pc-ka-frame absolute inset-[7%]" style={at(0.3 + i * STEP, { animationDuration: `${STEP}s` })}><CubePicture seen={f.seen} arrow={f.arrow} gid={`pcka${i}`} className="h-full w-full" /></div>)}
      <div className="pc-ka-end absolute inset-[7%]" style={at(end)}><CubePicture seen={SOLVED} gid="pckae" className="h-full w-full" /></div>
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full overflow-visible">
        {[[44, 62, 9], [262, 92, 11], [250, 232, 8], [36, 214, 10], [150, 12, 9]].map(([x, y, r], i) => (
          <path key={i} className="pc-ka-spark" style={at(end + 0.1 + i * 0.07)} d={`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z`} fill={DESIGNS.basic.stones[(i * 2 + 3) % 6]} />
        ))}
      </svg>
    </div>
  );
}

/** The home card's picture. */
export function CubePreview() {
  return (
    <div className="flex w-full items-center justify-center rounded-xl bg-[linear-gradient(145deg,#eaf1f6,#a9c4dc)] p-2 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-4 sm:shadow-2xl">
      <CubePicture seen={FRAMES[4].seen} gid="pcprev" className="block h-auto w-[82%]" />
    </div>
  );
}

const STEPS = {
  ko: [
    ['화면이 곧 큐브예요', '화면 위쪽을 옆으로 밀면 윗층, 아래쪽은 아랫층, 왼쪽과 오른쪽은 위아래로 밀면 그쪽 층이 돌아가요. 큐브를 정확히 누르지 않아도 돼요.'],
    ['가운데는 통째로', '가운데를 밀면 큐브 전체가 돌아가요. 뒷면도 이렇게 앞으로 데려와서 돌려요. 컴퓨터에서는 방향키예요.'],
    ['키보드로는 여섯 글자', 'U D L R F B를 누르면 그 면이 시계 방향으로, Shift와 함께 누르면 반대로 돌아가요. 도움말에서 언제든 다시 볼 수 있어요.'],
    ['막히면 GUIDE ON', '연습 모드에서 가이드를 켜면 지금 만들 모양, 볼 조각, 다음에 돌릴 곳을 알려 줘요. 다르게 돌려도 거기서부터 다시 이어 줘요.'],
  ],
  en: [
    ['The screen is the cube', 'Swipe the top of the screen sideways for the top layer, the bottom for the bottom one, and the left or right side up and down for that side. No need to hit the cube itself.'],
    ['The middle turns it all', 'Swipe the middle and the whole cube turns: that is how the back comes round. On a computer, use the arrow keys.'],
    ['Six letters on a keyboard', 'U D L R F B turn that face clockwise, and with Shift the other way. The help window shows them any time.'],
    ['Stuck? GUIDE ON', 'In practice, the guide shows the shape to make, the pieces to watch and the next turn. Turn something else and it carries on from there.'],
  ],
} as const;

/** The entry screen's tutorial cards (server component). */
export function CubeTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const pair = (a: ReactNode, b: ReactNode) => <div className="flex items-center gap-4"><div className="w-[104px]">{a}</div><div className="w-[112px]">{b}</div></div>;
  const turned = (s: string) => seenCube(applied(solvedCube(), parseMoves(s)));
  const key = (k: string) => <kbd key={k} className="grid h-11 w-11 place-items-center rounded-xl border-b-4 border-[#0f1a2c] bg-[#2b3d5c] font-mono text-lg font-black text-white">{k}</kbd>;
  const visuals = [
    pair(<ZonePicture zone="top" className="block h-auto w-full" />, <CubePicture seen={turned("U'")} arrow="U" gid="pctut1" className="block h-auto w-full" />),
    pair(<ZonePicture zone="centre" className="block h-auto w-full" />, <CubePicture seen={seenCube(solvedCube(), 1)} gid="pctut2" className="block h-auto w-full" />),
    <div key="keys" className="grid grid-cols-3 gap-2">{['U', 'D', 'L', 'R', 'F', 'B'].map(key)}</div>,
    pair(<CubePicture seen={turned("R U R' U'")} arrow="U" gid="pctut3" className="block h-auto w-full" />, <CubePicture seen={SOLVED} gid="pctut4" className="block h-auto w-full" />),
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
