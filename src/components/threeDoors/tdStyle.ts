// 3개의 문's motion, kept with the game (only its page loads it). Everything animates transform / opacity, timed by
// --td-s (1 = normal, 0.5 = 빨리 감기). With reduced motion the zoom, shakes and swings give way to short fades.
export const TD_CSS = `
.td-stage{--td-s:1;position:relative;overflow:hidden;isolation:isolate;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.td-stage[data-fast]{--td-s:.5}
.td-wall,.td-floor{position:absolute;left:0;right:0;transition:opacity .5s}
.td-wall{top:0;bottom:0}
.td-floor{bottom:0;height:36%;transform-origin:50% 0;transform:perspective(320px) rotateX(38deg) scale(1.6,1);opacity:.95}
.td-floor::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 12.5%),linear-gradient(180deg,rgba(0,0,0,.0),rgba(0,0,0,.55))}
.td-vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 70% at 50% 45%,transparent 55%,rgba(0,0,0,.7) 100%)}
.td-dust{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--td-light);opacity:0;animation:td-dust 6s linear infinite}
@keyframes td-dust{0%{opacity:0;transform:translate3d(0,0,0)}15%{opacity:.7}100%{opacity:0;transform:translate3d(12px,-120px,0)}}

/* the camera dives into the door, then snaps back under the flash (no zoom-out on the way back) */
.td-scene{transform-origin:var(--ox,50%) var(--oy,50%)}
.td-scene[data-zoom]{transform:scale(3.6);transition:transform calc(.56s*var(--td-s)) cubic-bezier(.7,0,.35,1)}
.td-flash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at var(--ox,50%) var(--oy,50%),#fff 0%,var(--td-light) 40%,var(--td-light) 100%);opacity:0;transition:opacity calc(.3s*var(--td-s)) ease}
.td-flash[data-on]{opacity:1;transition-delay:calc(.26s*var(--td-s))}
.td-enter{animation:td-enter calc(.42s*var(--td-s)) cubic-bezier(.2,.9,.3,1) both}
@keyframes td-enter{from{opacity:0;transform:scale(.78)}to{opacity:1;transform:none}}
.td-in{animation:td-in calc(.5s*var(--td-s)) cubic-bezier(.2,1.3,.4,1) both}
@keyframes td-in{from{opacity:0;transform:translateY(26px) scale(.86)}}

.td-door{position:relative;width:100%;aspect-ratio:100/160;}
/* phones: the doors are the stage — a touch taller (the art stretches 8%, too little to see) */
@media (max-width:639px){.td-door{aspect-ratio:100/173}}
.td-door{transition:transform .28s ease,filter .28s ease,opacity .28s;will-change:transform}
.td-door[data-dim]{filter:brightness(.42) saturate(.6);transform:scale(.93)}
.td-door[data-state=pick]{animation:td-tremble calc(.1s*var(--td-s)) linear infinite}
@keyframes td-tremble{0%,100%{transform:translate3d(0,0,0) rotate(0)}25%{transform:translate3d(-1.6px,.4px,0) rotate(-.6deg)}75%{transform:translate3d(1.6px,-.4px,0) rotate(.6deg)}}
.td-hole{position:absolute;left:14%;top:10%;width:72%;height:87.5%;overflow:hidden;perspective:420px;background:#050407}
.td-arch{border-radius:50% 50% 0 0/20% 20% 0 0}
.td-glow{position:absolute;inset:0;background:radial-gradient(ellipse 70% 55% at 50% 72%,var(--td-light) 0%,transparent 72%);opacity:.18;transition:opacity calc(.4s*var(--td-s))}
.td-door[data-state=pick] .td-glow{opacity:.45}
.td-door[data-state=open] .td-glow{opacity:1;transition-delay:var(--td-d,0ms)}
.td-inside{position:absolute;left:0;right:0;bottom:6%;display:flex;justify-content:center;opacity:0;transform:translateY(40%) scale(.3)}
.td-door[data-reveal] .td-inside{opacity:1;transform:none;transition:opacity calc(.18s*var(--td-s)) var(--td-d,0ms),transform calc(.34s*var(--td-s)) cubic-bezier(.3,1.7,.5,1) var(--td-d,0ms)}
.td-seam{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 1.5px var(--td-light),inset 0 0 14px var(--td-light);opacity:0;transition:opacity .15s}
.td-door[data-state=pick] .td-seam{opacity:1}
.td-door[data-state=open] .td-seam{opacity:0}
.td-leaf{position:absolute;display:block;transition:transform calc(.42s*var(--td-s)) cubic-bezier(.55,0,.25,1) var(--td-d,0ms),opacity calc(.42s*var(--td-s)) var(--td-d,0ms);backface-visibility:hidden}
.td-leaf-f{inset:0;width:100%;height:100%;transform-origin:0 50%}
.td-leaf-l{left:0;top:0;width:50%;height:100%;transform-origin:0 50%}
.td-leaf-r{left:50%;top:0;width:50%;height:100%;transform-origin:100% 50%}
.td-leaf-t{left:0;top:0;width:100%;height:50%}
.td-leaf-b{left:0;top:50%;width:100%;height:50%}
.td-frame{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
.td-open-swing[data-state=open] .td-leaf-f{transform:rotateY(80deg)}
.td-open-double[data-state=open] .td-leaf-l{transform:rotateY(82deg)}
.td-open-double[data-state=open] .td-leaf-r{transform:rotateY(-82deg)}
.td-open-split[data-state=open] .td-leaf-l{transform:translate3d(-102%,0,0)}
.td-open-split[data-state=open] .td-leaf-r{transform:translate3d(102%,0,0)}
.td-open-splitv[data-state=open] .td-leaf-t{transform:translate3d(0,-102%,0)}
.td-open-splitv[data-state=open] .td-leaf-b{transform:translate3d(0,102%,0)}
.td-open-lift[data-state=open] .td-leaf-f{transform:translate3d(0,-104%,0)}
.td-open-shatter[data-state=open] .td-leaf-f{transform:scale(1.35);opacity:0}
.td-open-iris .td-leaf-f{transform-origin:50% 50%}
.td-open-iris[data-state=open] .td-leaf-f{transform:rotate(220deg) scale(0);opacity:0}
.td-door[data-state=pick] .td-wheel{animation:td-spin calc(.6s*var(--td-s)) cubic-bezier(.5,0,.5,1) infinite}
@keyframes td-spin{to{transform:rotate(360deg)}}

.td-peek{position:absolute;left:50%;top:-4%;width:38%;transform:translate(-50%,-100%) scale(.2);opacity:0;pointer-events:none}
.td-peek[data-on]{opacity:1;transform:translate(-50%,-100%) scale(1);transition:opacity calc(.16s*var(--td-s)),transform calc(.3s*var(--td-s)) cubic-bezier(.3,1.6,.5,1)}
.td-burst{position:absolute;left:50%;bottom:18%;width:180%;aspect-ratio:1;transform:translate(-50%,50%) scale(.2);border-radius:50%;background:radial-gradient(circle,var(--td-light) 0%,transparent 62%);opacity:0;pointer-events:none}
.td-door[data-reveal] .td-burst{animation:td-burst calc(.6s*var(--td-s)) ease-out var(--td-d,0ms) both}
@keyframes td-burst{0%{opacity:.95;transform:translate(-50%,50%) scale(.2)}100%{opacity:0;transform:translate(-50%,50%) scale(1.3)}}

.td-quake{animation:td-quake .55s cubic-bezier(.36,.07,.19,.97) both}
@keyframes td-quake{10%,90%{transform:translate3d(-2px,1px,0)}20%,80%{transform:translate3d(5px,-2px,0)}30%,50%,70%{transform:translate3d(-9px,3px,0)}40%,60%{transform:translate3d(9px,-3px,0)}}
.td-red{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 55%,rgba(255,36,72,.0) 20%,rgba(255,20,50,.75) 100%);opacity:0}
.td-red[data-on]{animation:td-red 1.6s ease-out both}
@keyframes td-red{0%{opacity:0}12%{opacity:1}40%{opacity:.55}100%{opacity:.35}}
.td-hellrise{animation:td-hellrise .7s cubic-bezier(.2,1.4,.4,1) both}
@keyframes td-hellrise{from{opacity:0;transform:translateY(30%) scale(.4) rotate(-12deg)}to{opacity:1;transform:none}}

.td-toast{animation:td-toast 2.2s cubic-bezier(.2,.9,.3,1) both}
@keyframes td-toast{0%{opacity:0;transform:translate(-50%,-12px) scale(.9)}12%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-8px)}}
.td-tick{animation:td-tick .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes td-tick{0%{transform:scale(1)}35%{transform:scale(1.22)}100%{transform:scale(1)}}
.td-pulse{animation:td-pulse 1.8s ease-in-out infinite}
@keyframes td-pulse{0%,100%{opacity:.55}50%{opacity:1}}
.td-big{animation:td-big .7s cubic-bezier(.2,1.5,.4,1) both}
@keyframes td-big{from{opacity:0;transform:scale(.4)}}

@media (prefers-reduced-motion:reduce){
  .td-scene,.td-scene[data-zoom]{transform:none!important;transition:none}
  .td-door[data-state=pick],.td-quake,.td-dust,.td-door[data-state=pick] .td-wheel{animation:none!important}
  .td-leaf{transition:opacity .2s!important;transform:none!important}
  .td-door[data-state=open] .td-leaf{opacity:0}
  .td-enter,.td-in,.td-hellrise,.td-big,.td-tick{animation-duration:.01s!important}
  .td-door[data-reveal] .td-inside{transition:opacity .15s}
}
`;
