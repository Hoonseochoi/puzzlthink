// Motion for 「사라진 퍼즐 작가의 서재」 (scoped by the ms- prefix). Everything stops under prefers-reduced-motion.
export const MS_CSS = `
.ms-root { -webkit-tap-highlight-color: transparent; overscroll-behavior: none; }
.ms-root button { -webkit-user-select: none; user-select: none; }
.ms-press { transition: transform .12s ease, filter .12s ease; }
.ms-press:active { transform: scale(.96); filter: brightness(1.06); }
.ms-hot { -webkit-tap-highlight-color: transparent; }
.ms-hot-glow { animation: ms-glow 2.2s ease-in-out infinite; }
.ms-twinkle { animation: ms-twinkle 1.8s ease-in-out infinite; }
@keyframes ms-twinkle { 0%,100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,226,154,.0), 0 0 14px rgba(255,226,154,.55); } 50% { transform: scale(1.12); box-shadow: 0 0 0 7px rgba(255,226,154,.18), 0 0 22px rgba(255,226,154,.9); } }
.ms-ping { animation: ms-ping 1.4s cubic-bezier(0,0,.2,1) infinite; }
@keyframes ms-ping { 75%,100% { transform: scale(2.1); opacity: 0; } }
.ms-pulse-ring { animation: ms-ring 1.6s ease-in-out infinite; }
@keyframes ms-ring { 0%,100% { box-shadow: 0 0 0 0 rgba(192,72,62,0); transform: rotate(-12deg) scale(1); } 50% { box-shadow: 0 0 0 4px rgba(192,72,62,.35), 0 0 16px 4px rgba(255,190,90,.5); transform: rotate(-12deg) scale(1.08); } }
.ms-curl { animation: ms-curl 1.4s ease-in-out 3; transform-origin: 100% 100%; }
@keyframes ms-curl { 0%,100% { transform: rotate(0); } 50% { transform: rotate(-9deg) translateY(-2px); } }
@keyframes ms-glow { 0%,100% { box-shadow: 0 0 0 0 rgba(255,217,138,0); } 50% { box-shadow: 0 0 0 2px rgba(255,217,138,.55), 0 0 22px 4px rgba(255,190,90,.35); } }
.ms-zoom { animation: ms-zoom .32s cubic-bezier(.2,.9,.3,1.15) both; }
@keyframes ms-zoom { from { opacity: 0; transform: scale(.35); } to { opacity: 1; transform: none; } }
.ms-zoom-in { animation: ms-zoom-in .26s cubic-bezier(.2,.9,.3,1.1) both; }
@keyframes ms-zoom-in { from { opacity: 0; transform: scale(.86); } to { opacity: 1; transform: none; } }
.ms-zoom-out { animation: ms-zoom-out .17s ease-in both; }
@keyframes ms-zoom-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: scale(.9); } }
.ms-fade-out { animation: ms-fade-out .17s ease-in both; }
@keyframes ms-fade-out { from { opacity: 1; } to { opacity: 0; } }
.ms-app-in { animation: ms-app .28s cubic-bezier(.2,.9,.3,1) both; transform-origin: 50% 70%; }
@keyframes ms-app { from { opacity: 0; transform: scale(.82); border-radius: 40px; } to { opacity: 1; transform: none; } }
.ms-sheet { animation: ms-sheet .3s cubic-bezier(.2,.9,.3,1) both; }
@keyframes ms-sheet { from { transform: translateY(100%); } to { transform: none; } }
.ms-shake { animation: ms-shake .42s cubic-bezier(.36,.07,.19,.97) both; }
@keyframes ms-shake { 10%,90% { transform: translateX(-2px); } 20%,80% { transform: translateX(4px); } 30%,50%,70% { transform: translateX(-7px); } 40%,60% { transform: translateX(7px); } }
.ms-shackle { animation: ms-shackle .55s cubic-bezier(.3,1.6,.5,1) both; transform-origin: 43px 22px; }
@keyframes ms-shackle { 0% { transform: translateY(8px); } 60% { transform: translateY(-7px) rotate(-8deg); } 100% { transform: translateY(-4px) rotate(-14deg); } }
.ms-line-in { animation: ms-line .16s ease-out both; }
@keyframes ms-line { from { opacity: .2; } to { opacity: 1; } }
.ms-loop-win line { animation: ms-win 1.1s ease-in-out 2; }
@keyframes ms-win { 50% { stroke: #fff; filter: drop-shadow(0 0 4px #ffd56a); } }
.ms-pop { animation: ms-pop .4s cubic-bezier(.3,1.7,.5,1) both; }
@keyframes ms-pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
.ms-fade-up { animation: ms-fade-up .35s ease-out both; }
.ms-flash { animation: ms-flash .32s ease-out both; }
@keyframes ms-flash { from { opacity: .75; } to { opacity: 0; } }
@keyframes ms-fade-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.ms-fade { animation: ms-fade .6s ease-out both; }
@keyframes ms-fade { from { opacity: 0; } to { opacity: 1; } }
.ms-toast { animation: ms-toast 2.3s cubic-bezier(.2,.9,.3,1) both; }
@keyframes ms-toast { 0% { opacity: 0; transform: translateY(-30px) scale(.96); } 12%,82% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(86vh) scale(.25); } }
.ms-card-spin { animation: ms-spin .6s ease-out both; }
@keyframes ms-spin { from { transform: rotateY(180deg); } to { transform: none; } }
.ms-card-flip { animation: ms-cardflip .5s cubic-bezier(.2,.9,.3,1) both; transform-style: preserve-3d; }
@keyframes ms-cardflip { 0% { opacity: 0; transform: perspective(900px) rotateY(-100deg) scale(.8); } 60% { opacity: 1; } 100% { transform: none; } }
.ms-letter { animation: ms-letter .7s cubic-bezier(.2,.9,.3,1) both; }
@keyframes ms-letter { from { opacity: 0; transform: translateY(40px) rotate(-3deg); } to { opacity: 1; transform: rotate(-.6deg); } }
.ms-float { animation: ms-float 3.4s ease-in-out infinite; }
@keyframes ms-float { 50% { transform: translateY(-6px) rotate(.6deg); } }
.ms-wiggle { animation: ms-wiggle 2.6s ease-in-out infinite; }
@keyframes ms-wiggle { 0%,80%,100% { transform: none; } 85% { transform: rotate(-6deg); } 90% { transform: rotate(6deg); } 95% { transform: rotate(-3deg); } }
.ms-unfold { animation: ms-unfold .45s cubic-bezier(.3,1.5,.5,1) both; border-radius: 6px; }
@keyframes ms-unfold { from { transform: scale(.5) rotate(-20deg); border-radius: 50%; } to { transform: none; } }
.ms-flip { animation: ms-flip .3s ease-out both; }
@keyframes ms-flip { from { opacity: 0; transform: rotateX(80deg); } to { opacity: 1; transform: none; } }
.ms-pin { animation: ms-pin 1.4s ease-in-out infinite; }
@keyframes ms-pin { 50% { transform: translate(-50%, -112%); } }
.ms-blink { animation: ms-blink 1.4s ease-in-out infinite; }
@keyframes ms-blink { 50% { opacity: .35; } }
.ms-bob { animation: ms-bob 2.8s ease-in-out infinite; }
@keyframes ms-bob { 50% { transform: translateY(-4px); } }
.ms-type { animation: ms-type .4s steps(12) both; }
@keyframes ms-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
.ms-title-card { animation: ms-title 3.2s ease-out both; }
@keyframes ms-title { 0% { opacity: 0; transform: scale(1.3); letter-spacing: .4em; } 20%,70% { opacity: 1; transform: none; } 100% { opacity: 0; } }
.ms-cutin { animation: ms-fade .25s ease-out both; }
.ms-cutin-strip { animation: ms-strip .5s cubic-bezier(.2,.9,.3,1.1) .25s both; }
@keyframes ms-strip { from { transform: scaleY(0) translateX(-30%); } to { transform: none; } }
.ms-cutin-line { animation: ms-line-in .45s cubic-bezier(.3,1.6,.5,1) .85s both; }
@keyframes ms-line-in { from { opacity: 0; transform: scale(1.8) rotate(-4deg); } to { opacity: 1; transform: none; } }
.ms-stamp { animation: ms-stamp .45s cubic-bezier(.3,1.7,.5,1) .4s both; }
@keyframes ms-stamp { from { opacity: 0; transform: rotate(-12deg) scale(2.2); } to { opacity: 1; transform: rotate(-12deg); } }
@media (prefers-reduced-motion: reduce) {
  .ms-root *, .ms-root *::before, .ms-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
  .ms-toast { animation: none !important; }
}
`;
