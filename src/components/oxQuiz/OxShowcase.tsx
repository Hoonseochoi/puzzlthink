// OX:실력과운 shown outside the game: the title screen's picture (OxKeyArt), the small card (OxPreview), the three steps of
// how to play (OxTutorialSteps) and the guide's figures. Plain SVG, no hooks: the server draws it once.
import type { ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';

const RED = '#e4203a', BLUE = '#2f57ff', GOLD = '#ffd45e', DARK = '#0f0c17';
const O = ({ x, y, r, w = r * 0.56, c = RED, className }: { x: number; y: number; r: number; w?: number; c?: string; className?: string }) => <g className={className}><circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={w} /><path d={`M${x - r * 0.72} ${y - r * 0.56} A${r * 0.92} ${r * 0.92} 0 0 1 ${x + r * 0.06} ${y - r * 0.98}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={w * 0.16} strokeLinecap="round" /></g>;
const X = ({ x, y, r, w = r * 0.66, c = BLUE, className }: { x: number; y: number; r: number; w?: number; c?: string; className?: string }) => <g className={className}><path d={`M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}`} stroke={c} strokeWidth={w} strokeLinecap="round" /><path d={`M${x - r * 1.02} ${y - r * 0.9} L${x - r * 0.42} ${y - r * 0.3}`} stroke="#fff" strokeOpacity=".5" strokeWidth={w * 0.15} strokeLinecap="round" /></g>;
const text = (x: number, y: number, size: number, s: string, fill = '#fff', extra?: object) => <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fill={fill} {...extra}>{s}</text>;

const CSS = `
.oxk g, .oxk path, .oxk circle, .oxk text { transform-box: fill-box; transform-origin: center; }
.oxk-o { animation: oxk-in .7s .1s cubic-bezier(.2,1.5,.4,1) both, oxk-dim .3s 2.1s both, oxk-win .7s 3.5s cubic-bezier(.2,1.7,.4,1) both; }
.oxk-x { animation: oxk-in .7s .25s cubic-bezier(.2,1.5,.4,1) both, oxk-pick .4s 1.3s cubic-bezier(.2,1.6,.4,1) both, oxk-lose .5s 2.1s both; }
.oxk-ring { stroke-dasharray: 100; animation: oxk-ring 3s .5s linear both, oxk-full .3s 3.7s both; }
.oxk-n10 { animation: oxk-ten 2.6s 1.2s both; } .oxk-n5 { opacity: 0; animation: oxk-blink 1s 1.2s both; } .oxk-n3 { opacity: 0; animation: oxk-blink .7s 2.2s both; } .oxk-n1 { opacity: 0; animation: oxk-blink .6s 2.9s both; }
.oxk-crown { animation: oxk-crown .6s 3.7s cubic-bezier(.2,1.6,.4,1) both; }
.oxk-bit { animation: oxk-bit .8s 3.55s cubic-bezier(.1,.8,.3,1) both; }
@keyframes oxk-in { from { opacity: 0; transform: scale(.2) rotate(-40deg); } }
@keyframes oxk-pick { 50% { transform: scale(1.18); } to { transform: scale(1.08); } }
@keyframes oxk-dim { from { opacity: .4; } to { opacity: 1; } }
@keyframes oxk-lose { from { transform: scale(1.08); opacity: 1; } to { transform: scale(.86); opacity: .62; } }
@keyframes oxk-win { from { transform: scale(1); } 45% { transform: scale(1.24); } to { transform: scale(1.1); } }
@keyframes oxk-full { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes oxk-ring { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 100; } }
@keyframes oxk-ten { 0% { opacity: 1; } 1%, 97% { opacity: 0; } 100% { opacity: 1; } } @keyframes oxk-blink { 0% { opacity: 0; transform: scale(1.7); } 25%, 80% { opacity: 1; transform: none; } 100% { opacity: 0; } }
@keyframes oxk-crown { from { opacity: 0; transform: translateY(-70px) rotate(-20deg); } }
@keyframes oxk-bit { from { opacity: 0; transform: translate(var(--bx), var(--by)) scale(.2); } }
@media (prefers-reduced-motion: reduce) { .oxk * { animation-duration: .01ms !important; animation-delay: 0s !important; } }`;
const BITS: [number, number, string][] = [[52, 120, GOLD], [96, 58, '#fff'], [186, 62, RED], [28, 212, '#7cc4ff'], [54, 300, GOLD], [226, 312, '#fff'], [240, 130, GOLD], [150, 332, '#ff9b8f'], [250, 226, '#7cc4ff']];
const CROWN = 'M-34 14 L-40 -20 L-19 -5 L0 -30 L19 -5 L40 -20 L34 14 Z';

/** Two choices, ten seconds, a change of heart at the last moment. */
export function OxKeyArt() {
  return (
    <div className="relative mx-auto aspect-square h-full max-w-full" aria-hidden>
      <style>{CSS}</style>
      <span className="absolute inset-[2%] rounded-full bg-[radial-gradient(circle_at_28%_52%,rgba(228,32,58,.45),transparent_55%),radial-gradient(circle_at_74%_52%,rgba(47,87,255,.48),transparent_55%)]" />
      <svg viewBox="0 0 400 400" className="oxk absolute inset-0 h-full w-full overflow-visible">
        {BITS.map(([x, y, c], i) => <rect key={i} className="oxk-bit" x={x - 6} y={y - 9} width="12" height="18" rx="3" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} style={{ '--bx': `${138 - x}px`, '--by': `${200 - y}px` } as React.CSSProperties} />)}
        <defs><linearGradient id="oxko" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ff8a66" /><stop offset=".75" stopColor={RED} /></linearGradient><linearGradient id="oxkx" gradientUnits="userSpaceOnUse" x1="238" y1="146" x2="346" y2="254"><stop stopColor="#a9d8ff" /><stop offset="1" stopColor="#4a78ff" /></linearGradient></defs>
        <X className="oxk-x" x={296} y={200} r={52} c="url(#oxkx)" />
        <O className="oxk-o" x={134} y={200} r={72} c="url(#oxko)" />
        <g transform="translate(134 88) rotate(-7) scale(1.12)"><path className="oxk-crown" d={CROWN} fill={GOLD} stroke={DARK} strokeWidth="5" strokeLinejoin="round" /></g>
        <g><circle cx="218" cy="330" r="38" fill={DARK} stroke="rgba(255,255,255,.18)" strokeWidth="9" /><circle className="oxk-ring" cx="218" cy="330" r="38" fill="none" stroke={GOLD} strokeWidth="9" pathLength="100" transform="rotate(-90 218 330)" strokeLinecap="butt" />
          {([['oxk-n10', '10'], ['oxk-n5', '5'], ['oxk-n3', '3'], ['oxk-n1', '1']] as const).map(([c, n]) => <g key={c} className={c}>{text(218, 344, 40, n)}</g>)}</g>
      </svg>
    </div>
  );
}

/** The same, small and still. */
export function OxPicture({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 200" className={className} aria-hidden>
      <O x={92} y={92} r={50} /><X x={208} y={92} r={38} />
      <path d={CROWN} transform="translate(92 14) rotate(-7) scale(.62)" fill={GOLD} stroke={DARK} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="150" cy="164" r="22" fill={DARK} stroke={GOLD} strokeWidth="6" strokeDasharray="104 40" transform="rotate(-90 150 164)" />{text(150, 172, 22, '10')}
    </svg>
  );
}
export function OxPreview() {
  return <div className="flex w-full items-center justify-center rounded-xl bg-[radial-gradient(circle_at_20%_30%,rgba(228,32,58,.55),transparent_60%),radial-gradient(circle_at_82%_30%,rgba(47,87,255,.6),transparent_60%),#17121f] p-2 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-4 sm:shadow-2xl"><OxPicture className="block h-auto w-[92%]" /></div>;
}

/** The two pads as they stand while one thinks: nothing chosen, one chosen, locked with the shares showing. */
export function OxPads({ state, words = ['O', 'X'] }: { state: 'pick' | 'lock' | 'shares'; words?: [string, string] }) {
  const pad = (x: number, on: boolean, o: boolean, share: number) => (
    <g opacity={state !== 'pick' && !on ? 0.5 : 1}>
      <rect x={x} y="14" width="122" height="122" rx="22" fill={on ? 'rgba(255,212,94,.16)' : 'rgba(255,255,255,.07)'} stroke={on ? GOLD : 'rgba(255,255,255,.2)'} strokeWidth={on ? 5 : 2} />
      {state === 'shares' && <rect x={x + 5} y={131 - share * 1.12} width="112" height={share * 1.12} rx="14" fill={o ? RED : BLUE} opacity=".35" />}
      {o ? <O x={x + 61} y={62} r={27} /> : <X x={x + 61} y={62} r={21} />}
      {text(x + 61, 124, 17, state === 'shares' ? `${share}%` : words[o ? 0 : 1])}
    </g>);
  return <svg viewBox="0 0 280 150" className="block h-auto w-full" aria-hidden>{pad(10, state !== 'pick', true, 38)}{pad(148, false, false, 62)}{state === 'lock' && <g><circle cx="118" cy="22" r="17" fill={GOLD} stroke={DARK} strokeWidth="4" /><path d="M110 22 L116 28 L127 16" fill="none" stroke={DARK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></g>}</svg>;
}
/** The five stages as they get harder: how many questions each has. */
export function OxStages({ names }: { names: string[] }) {
  const rows = [['#fbfcff', '#1c2b57', 3], ['#10352b', '#f6ecd2', 4], ['#06384f', '#d8fff7', 5], ['#ff4a34', '#fff7e3', 4], ['#2a1458', '#ffe9a3', 4]] as const;
  return <svg viewBox="0 0 300 210" className="block h-auto w-full" aria-hidden>{rows.map(([bg, ink, n], i) => <g key={i}><rect x="0" y={i * 42} width="300" height="42" rx={i === 0 || i === 4 ? 8 : 0} fill={bg} /><text x="14" y={i * 42 + 27} fontSize="15" fontWeight="900" fill={ink}>{names[i]}</text>{Array.from({ length: n }, (_, k) => i === 4 && k === 3 ? <text key={k} x={150 + k * 30} y={i * 42 + 28} fontSize="19" textAnchor="middle" fill={GOLD}>♛</text> : <circle key={k} cx={150 + k * 30} cy={i * 42 + 21} r="7.5" fill="none" stroke={ink} strokeWidth="4" />)}</g>)}</svg>;
}

const STEPS = {
  ko: [
    ['10초 안에 O나 X', '문장이 맞으면 O, 틀리면 X예요. 한 번 누르면 고르기만 해서 마음껏 바꿀 수 있어요.'],
    ['한 번 더 누르면 확정', '같은 것을 다시 누르거나 10초가 지나면 확정돼요. 다른 사람들이 고른 비율은 그때 보여요.'],
    ['틀리면 거기서 끝', '쉬움에서 시작해 말도 안 되는 문제까지 20개. 멀리 갈수록 순위가 높아요.'],
  ],
  en: [
    ['O or X in ten seconds', 'O if the sentence is true, X if it is not. The first tap only chooses, so change your mind as you like.'],
    ['Tap again to lock', 'Tap the same one again, or let the ten seconds run out. What the others chose shows only then.'],
    ['One miss and it is over', 'Twenty questions, from easy to beyond reason. The further you get, the higher you rank.'],
  ],
} as const;
const LEVELS = { ko: ['쉬움', '중간', '어려움', '매우 어려움', '말도 안 됨'], en: ['Easy', 'Medium', 'Hard', 'Very hard', 'Beyond reason'] };
export const oxLevels = (locale: string) => LEVELS[locale === 'en' ? 'en' : 'ko'];
export function OxTutorialSteps({ locale }: { locale: string }) {
  const en = locale === 'en', box = (n: ReactNode) => <div className="w-[210px] rounded-[22px] bg-[radial-gradient(circle_at_15%_40%,rgba(228,32,58,.35),transparent_60%),radial-gradient(circle_at_85%_40%,rgba(47,87,255,.38),transparent_60%),#17121f] p-3">{n}</div>;
  const words: [string, string] = en ? ['True', 'False'] : ['맞아요', '아니에요'];
  const visuals = [box(<OxPads state="pick" words={words} />), box(<OxPads state="shares" words={words} />), box(<OxStages names={oxLevels(locale)} />)];
  return <InlineSteps steps={STEPS[en ? 'en' : 'ko'].map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
