/* eslint-disable @next/next/no-img-element */
// 퍼즐스테이지's card in the home hero (owner 12/28: 「완전 찬란하고 완전 화려하게」): a lit stage with rainbow rays, sweeping
// spotlights, an equalizer, three album covers, the purple stone and notes running down a neon road. Motion is CSS only
// (transform/opacity, plus the title's own sheen) and stops under reduced motion. Nothing random: safe on the server.
//
// STAGE_BANNER is the switch: false takes the card off the home.
export const STAGE_BANNER: boolean = true;
/** The game's page: STAGE_PATH (src/lib/stage/share.ts), written again here because that file brings every chart along. */
export const STAGE_HREF = '/puzzle-stage' as const;

export const stageHeroText = (en: boolean) => en
  ? { tag: 'BIG ORIGINAL', title: 'PUZZLSTAGE', sub: 'A browser rhythm game: tap the stones to the beat', subLong: 'Tap, hold and flick the stones to the beat. Hit a 100 combo and the whole stage bursts into fever.', cta: 'Play now' }
  : { tag: '퍼즐띵크 오리지널 대작', title: '퍼즐스테이지', sub: '설치 없이 두드리는 바둑알 웹\u00a0리듬게임', subLong: '음악에 맞춰 바둑알을 두드리고, 누르고, 튕겨 보세요. 100콤보를 이으면 무대 전체가 피버로 터져요.', cta: '무대 오르기' };

export const STAGE_BG = 'radial-gradient(62% 90% at 78% 46%, rgba(255,64,196,.62), transparent 70%), radial-gradient(48% 80% at 100% 4%, rgba(40,220,255,.55), transparent 72%), radial-gradient(52% 70% at 48% 108%, rgba(255,150,40,.6), transparent 72%), linear-gradient(115deg, #14043a 0%, #3a0a86 46%, #7a12b4 74%, #1b0a5c 100%)';
export const STAGE_CTA = 'linear-gradient(100deg, #ffe45c 0%, #ffb03a 34%, #ff6fb1 72%, #b98bff 100%)';

/** A note on the road: lane (0–3), colour, seconds per run and its place in the run. */
const NOTES: [number, string, number, number][] = [
  [0, '#5ff0ff', 2.4, 0], [2, '#ffe45c', 2.4, 0.3], [1, '#ff5cae', 2.4, 0.6], [3, '#8dff6a', 2.4, 0.9], [0, '#ffe45c', 2.4, 1.2], [2, '#ff5cae', 2.4, 1.5], [3, '#5ff0ff', 2.4, 1.8], [1, '#b98bff', 2.4, 2.1],
];
const BARS = [38, 62, 46, 80, 58, 92, 70, 50, 84, 64, 96, 74, 54, 88, 66, 44, 78, 100, 60, 82, 52, 72, 90, 56, 68, 42, 86, 48];
/** Lights in the air: x %, y %, size, colour, delay. */
const SPARKS: [number, number, number, string, number][] = [
  [47, 14, 9, '#fff', 0], [60, 8, 6, '#ffe45c', .5], [93, 16, 11, '#fff', 1.1], [54, 38, 6, '#5ff0ff', 1.6], [97, 52, 8, '#ffe45c', .8], [66, 20, 7, '#ff9bd6', 2.1], [84, 7, 7, '#5ff0ff', 1.9], [43, 62, 6, '#ff9bd6', 1.3], [90, 80, 8, '#fff', 2.4], [51, 86, 7, '#ffe45c', .2],
];
/** Confetti: x %, colour, seconds, delay, tilt. */
const CONFETTI: [number, string, number, number, number][] = [
  [44, '#ffe45c', 5.2, 0, 20], [52, '#ff5cae', 4.4, 1.7, 70], [58, '#37e6ff', 6, 3.1, 130], [64, '#8dff6a', 4.9, .8, 40], [70, '#fff', 5.6, 2.4, 95], [76, '#ffb03a', 4.6, 3.6, 10], [82, '#b98bff', 5.4, 1.2, 60], [88, '#ffe45c', 4.8, 2.9, 150], [93, '#ff5cae', 5.8, .4, 35], [97, '#37e6ff', 5, 2, 110], [36, '#b98bff', 6.2, 4.2, 80], [28, '#ff5cae', 6.6, 2.6, 25],
];
const CSS = `
.sth{--fx:77%;--fy:47%}@media (min-width:1024px){.sth{--fx:79%;--fy:56%}}.sth.sth-band{--fx:78%;--fy:57%}
.sth-rays{position:absolute;left:var(--fx);top:var(--fy);width:1100px;height:1100px;margin:-550px 0 0 -550px;opacity:.78;mix-blend-mode:screen;background:repeating-conic-gradient(#ff3fa4 0 5deg,transparent 5deg 15deg,#ffcf3f 15deg 20deg,transparent 20deg 30deg,#37e6ff 30deg 35deg,transparent 35deg 45deg,#a06bff 45deg 50deg,transparent 50deg 60deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,rgba(0,0,0,.5) 34%,transparent 74%);mask-image:radial-gradient(closest-side,#000 6%,rgba(0,0,0,.5) 34%,transparent 74%);animation:sth-spin 46s linear infinite}
@keyframes sth-spin{to{transform:rotate(360deg)}}
.sth-beam{position:absolute;top:-8%;width:74px;height:130%;transform-origin:50% 0;mix-blend-mode:screen;clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);opacity:.8;animation:sth-sway 5.6s ease-in-out infinite alternate}
@keyframes sth-sway{from{transform:rotate(var(--a))}to{transform:rotate(var(--b))}}
.sth-eq{position:absolute;inset:auto 0 0 0;height:46%;display:flex;align-items:flex-end;gap:3px;padding:0 6px;opacity:.85;mix-blend-mode:screen}
.sth-eq i{flex:1;border-radius:4px 4px 0 0;transform-origin:50% 100%;animation:sth-eq 1.1s ease-in-out infinite alternate}
@keyframes sth-eq{from{transform:scaleY(.28)}to{transform:scaleY(1)}}
.sth-road{position:absolute;left:var(--fx);bottom:-6%;width:250px;height:330px;margin-left:-125px;transform-origin:50% 100%;transform:perspective(300px) rotateX(62deg);background:linear-gradient(180deg,rgba(20,4,58,0),rgba(20,4,58,.88) 40%,rgba(12,2,40,.95));border:solid #ff6fd0;border-width:0 4px;border-image:linear-gradient(180deg,transparent,#37e6ff 45%,#ff5cd0) 1;overflow:hidden}
.sth-road:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 60px,rgba(255,255,255,.38) 60px 62px)}
.sth-note{position:absolute;top:0;width:46px;height:46px;border-radius:50%;opacity:0;animation:sth-run 2.4s linear infinite}
@keyframes sth-run{0%{transform:translateY(20px);opacity:0}18%{opacity:1}86%{transform:translateY(262px);opacity:1}92%,100%{transform:translateY(280px) scale(1.5);opacity:0}}
.sth-line{position:absolute;left:0;right:0;bottom:22px;height:10px;border-radius:9px;background:linear-gradient(90deg,#37e6ff,#fff 50%,#ff5cd0);box-shadow:0 0 22px 6px rgba(255,150,240,.9);animation:sth-hit .6s ease-out infinite}
@keyframes sth-hit{0%{opacity:1}100%{opacity:.45}}
.sth-cover{position:absolute;border-radius:9%;overflow:hidden;box-shadow:0 14px 34px rgba(10,0,40,.6),0 0 0 2px rgba(255,255,255,.85),0 0 34px var(--g)}
.sth-cover img{width:100%;height:100%;object-fit:cover;display:block}
.sth-float{animation:sth-float 4.2s ease-in-out infinite alternate}
@keyframes sth-float{from{transform:translateY(-3px)}to{transform:translateY(5px)}}
.sth-halo{position:absolute;inset:-13%;border-radius:50%;background:conic-gradient(#ff3fa4,#ffb03a,#ffe45c,#8dff6a,#37e6ff,#8b6bff,#ff3fa4);filter:blur(1px);-webkit-mask-image:radial-gradient(closest-side,transparent 84%,#000 86%);mask-image:radial-gradient(closest-side,transparent 84%,#000 86%);animation:sth-spin 6s linear infinite}
.sth-ring{position:absolute;inset:-13%;border-radius:50%;border:3px solid #fff;opacity:0;animation:sth-ring 2.4s ease-out infinite}
@keyframes sth-ring{0%{transform:scale(.9);opacity:.9}70%,100%{transform:scale(1.9);opacity:0}}
.sth-beat{animation:sth-beat .6s ease-out infinite}
@keyframes sth-beat{0%{transform:scale(1.07)}60%,100%{transform:scale(1)}}
.sth-spark{position:absolute;clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%);animation:sth-tw 2.6s ease-in-out infinite}
@keyframes sth-tw{0%,100%{transform:scale(.2);opacity:0}50%{transform:scale(2);opacity:1}}
.sth-conf{position:absolute;top:-6%;width:5px;height:10px;border-radius:1.5px;animation:sth-fall 5s linear infinite}
@keyframes sth-fall{0%{transform:translateY(0) rotate(var(--r)) rotateX(0);opacity:1}80%{opacity:1}100%{transform:translateY(390px) rotate(calc(var(--r) + 220deg)) rotateX(900deg);opacity:0}}
.sth-frame{position:absolute;inset:0;border-radius:inherit;padding:2.5px;background:linear-gradient(100deg,#ffe45c,#ff5cae 30%,#b98bff 55%,#37e6ff 80%,#8dff6a);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.sth-title{background:linear-gradient(100deg,#fff 0%,#fff3a8 16%,#ffb8e2 34%,#fff 50%,#a9f4ff 66%,#e3c8ff 82%,#fff 100%) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(60,0,110,.75)) drop-shadow(0 0 14px rgba(255,92,208,.75));animation:sth-sheen 5s linear infinite}
@keyframes sth-sheen{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.sth *,.sth-title{animation:none!important}.sth-note,.sth-spark{opacity:1}}`;

const cover = (id: string) => ({ src: `/puzzle-stage/${id}-s.webp`, srcSet: `/puzzle-stage/${id}-s.webp 240w, /puzzle-stage/${id}.webp 640w`, sizes: '(min-width: 1024px) 210px, 104px' });

/** The whole card's picture, edge to edge, under the text. `band`: the lower banner (StageBanner), one size at every width. */
export default function StageHero({ band = false }: { band?: boolean }) {
  return (
    <span aria-hidden className={`sth absolute inset-0 overflow-hidden rounded-[inherit] ${band ? 'sth-band' : ''}`}>
      <style href="stage-hero" precedence="low">{CSS}</style>
      <span className="sth-rays" />
      <span className="sth-eq">{BARS.map((h, i) => <i key={i} style={{ height: `${h}%`, background: `linear-gradient(180deg, hsl(${(185 + i * 9) % 360} 100% 68%), hsl(${(270 + i * 6) % 360} 95% 55% / .18))`, animationDelay: `${-((i * 37) % 11) / 10}s`, animationDuration: `${0.7 + ((i * 13) % 7) / 10}s` }} />)}</span>
      {([['42%', '#37e6ff', '-24deg', '-6deg', 0], ['66%', '#ffe45c', '14deg', '-12deg', -2], ['92%', '#ff5cd0', '26deg', '4deg', -4]] as const).map(([left, c, a, b, d]) => (
        <span key={left} className="sth-beam" style={{ left, background: `linear-gradient(180deg, ${c}, ${c}00 82%)`, animationDelay: `${d}s`, ['--a' as string]: a, ['--b' as string]: b }} />
      ))}
      {/* the road and the notes on it */}
      <span className={`absolute inset-0 ${band ? '' : 'origin-[77%_100%] lg:origin-[79%_100%] lg:[transform:scale(1.65)]'}`}>
        <span className="sth-road">
          {NOTES.map(([lane, c, dur, at]) => <i key={`${lane}-${at}`} className="sth-note" style={{ left: lane * 61 + 7, background: `radial-gradient(circle at 36% 30%, #fff, ${c} 42%, ${c} 70%, #2a0850)`, boxShadow: `0 0 20px 4px ${c}`, animationDuration: `${dur}s`, animationDelay: `${at - dur}s` }} />)}
          <i className="sth-line" />
        </span>
      </span>
      {/* three of the records behind, the stone in front */}
      <span className={`absolute left-(--fx) top-(--fy) h-0 w-0 [transform:scale(.86)] ${band ? 'sm:[transform:scale(1.02)]' : 'sm:[transform:scale(1.1)] lg:[transform:scale(1.46)]'}`}>
        <span className="sth-float absolute [animation-delay:-3.2s]"><span className="sth-cover h-[86px] w-[86px]" style={{ left: -41, top: -119, transform: 'rotate(3deg)', ['--g' as string]: '#a48bff' }}><img {...cover('our-galaxy')} alt="" /></span></span>
        <span className="sth-float absolute"><span className="sth-cover h-[88px] w-[88px]" style={{ left: -92, top: -62, transform: 'rotate(-15deg)', ['--g' as string]: '#ff9a3a' }}><img {...cover('orange-summer')} alt="" /></span></span>
        <span className="sth-float absolute [animation-delay:-2.1s]"><span className="sth-cover h-[88px] w-[88px]" style={{ left: 6, top: -64, transform: 'rotate(14deg)', ['--g' as string]: '#37e6ff' }}><img {...cover('velocity-of-hammer')} alt="" /></span></span>
        <span className="absolute" style={{ left: -42, top: -28, width: 84, height: 84 }}>
          <span className="sth-ring" /><span className="sth-ring [animation-delay:-1.2s]" /><span className="sth-halo" />
          <img src="/puzzle-stage/mark.webp" alt="" className="sth-beat relative h-full w-full drop-shadow-[0_6px_14px_rgba(20,0,60,.7)]" />
        </span>
      </span>
      {CONFETTI.map(([x, c, dur, at, tilt]) => <i key={x} className="sth-conf" style={{ left: `${x}%`, background: c, animationDuration: `${dur}s`, animationDelay: `${-at}s`, ['--r' as string]: `${tilt}deg` }} />)}
      {SPARKS.map(([x, y, s, c, d]) => <i key={`${x}-${y}`} className="sth-spark" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: c, animationDelay: `${-d}s` }} />)}
      {/* the words' side stays dark enough to read */}
      <span className="absolute inset-y-0 left-0 w-[62%] bg-[linear-gradient(90deg,rgba(16,3,48,.8),rgba(16,3,48,.5)_62%,transparent)] lg:w-[54%] lg:bg-[linear-gradient(90deg,rgba(16,3,48,.72),rgba(16,3,48,.42)_60%,transparent)]" />
      <span className="sth-frame" />
    </span>
  );
}
