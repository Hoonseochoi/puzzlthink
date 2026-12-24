// The styles only /shows uses, sent in the page itself (its three worlds have frames, lettering and motion that Tailwind
// classes would spell out dozens of times over). The @font-face rules are in globals.css with the site's other faces.
export const SHOW_HUB_CSS = `
.sh-devil{--ink:#ffe9df;--sub:#d9a79c;--line:rgba(255,90,60,.34);--hot:#ff4a38;--on:#1b0306;--pic:#1d0a0e;--card:#1a080c;background:#0f0406;color:var(--ink)}
.sh-genius{--ink:#f7eed6;--sub:#b9c6a9;--line:rgba(217,172,82,.5);--hot:#e6bd66;--on:#0b2018;--pic:#0b2a1e;--card:#0d3325;background:#082219;color:var(--ink)}
.sh-society{--ink:#16130f;--sub:#5f5340;--line:#16130f;--hot:#f2592a;--on:#fff;--pic:#22333a;--card:#fffaf0;background:#f6e7c4;color:var(--ink)}
.sh-more{--ink:#17201e;--sub:rgba(23,32,30,.6);--line:rgba(23,32,30,.14);--hot:#17201e;--on:#ffd36e;--pic:#17201e;--card:#fff;background:#f3f0e8;color:var(--ink)}
.sh-devil{background-image:repeating-linear-gradient(90deg,rgba(255,74,56,.045) 0 1px,transparent 1px 46px),linear-gradient(180deg,#0f0406 0,#1f060c 22%,#12050a 60%,#0a0304 100%)}
.sh-genius{background-image:linear-gradient(45deg,rgba(217,172,82,.075) 1px,transparent 1.5px),linear-gradient(-45deg,rgba(217,172,82,.075) 1px,transparent 1.5px),linear-gradient(180deg,#0a2a1e 0,#0c3425 40%,#07201a 100%);background-size:44px 44px,44px 44px,auto}
.sh-society{background-image:radial-gradient(rgba(242,89,42,.2) 1.6px,transparent 1.9px),radial-gradient(rgba(25,165,143,.2) 1.6px,transparent 1.9px);background-size:16px 16px;background-position:0 0,8px 8px}

.sh-let{font-weight:400;font-synthesis:none;word-break:keep-all}
.sh-let.f-devil{font-family:'PT Show Devil KO','PT Show Devil EN','Noto Serif KR',serif}
.sh-let.f-genius{font-family:'PT Show Genius KO','PT Show Genius EN','Noto Serif KR',serif}
.sh-let.f-society{font-family:'PT Show Society KO','PT Show Society EN',sans-serif}
.sh-ink-devil{background:linear-gradient(180deg,#fff0e4 0%,#ffb38f 30%,#ff3d2c 62%,#8c0b1c 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.sh-ink-genius{background:linear-gradient(180deg,#fffbe9 0%,#f2d489 38%,#c4913a 60%,#f4dc9c 78%,#a87a2c 100%);-webkit-background-clip:text;background-clip:text;color:transparent}

.sh-door{position:relative;display:block;isolation:isolate;overflow:hidden;transition:transform .25s}
.sh-door:active{transform:scale(.97)}
.sh-door-devil{border-radius:999px 999px 14px 14px;box-shadow:0 0 0 1.5px #ff4a38,0 0 0 5px #1d070b,0 0 0 6.5px rgba(255,74,56,.5),0 16px 44px rgba(224,26,46,.36)}
.sh-door-genius{clip-path:polygon(0 26px,9px 26px,9px 13px,20px 13px,20px 0,calc(100% - 20px) 0,calc(100% - 20px) 13px,calc(100% - 9px) 13px,calc(100% - 9px) 26px,100% 26px,100% 100%,0 100%);background:linear-gradient(180deg,#ffe9ad,#b98a38);padding:2px}
.sh-door-genius>.sh-in{clip-path:polygon(0 26px,9px 26px,9px 13px,20px 13px,20px 0,calc(100% - 20px) 0,calc(100% - 20px) 13px,calc(100% - 9px) 13px,calc(100% - 9px) 26px,100% 26px,100% 100%,0 100%)}
.sh-door-society{border:3px solid #16130f;border-radius:6px;box-shadow:5px 5px 0 #f2592a,5px 5px 0 2px #16130f}
.sh-in{position:relative;display:block;height:100%;width:100%;overflow:hidden}
@media (hover:hover){.sh-door:hover{transform:translateY(-6px)}}

.sh-card{position:relative;display:flex;flex-direction:column;background:var(--card);transition:transform .2s,box-shadow .2s}
.sh-pic{position:relative;overflow:hidden;background:var(--pic)}
.sh-cover::after{content:'';position:absolute;inset:0;z-index:1}
.sh-cover:focus-visible::after{outline:3px solid var(--hot);outline-offset:-3px}
@media (hover:hover){.sh-card:hover{transform:translateY(-4px)}.sh-card:hover .sh-pic>div{transform:scale(1.045)}}
.sh-pic>div{position:absolute;inset:0;height:auto;width:auto;aspect-ratio:auto;transition:transform .35s}
.sh-play{display:inline-flex;align-items:center;gap:4px;font-weight:900;white-space:nowrap;background:var(--hot);color:var(--on)}

.sh-devil .sh-card{clip-path:polygon(0 14px,14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%);background:linear-gradient(180deg,#ff5a40,#6b1019);padding:1.5px}
.sh-devil .sh-card>*{background-color:var(--card)}
.sh-devil .sh-card .sh-pic{background:radial-gradient(90% 90% at 50% 100%,#5c1119,#1d0a0e 70%);clip-path:polygon(0 13.2px,13.2px 0,100% 0,100% 100%,0 100%)}
.sh-devil .sh-card .sh-body{clip-path:polygon(0 0,100% 0,100% calc(100% - 13.2px),calc(100% - 13.2px) 100%,0 100%)}
.sh-devil .sh-play{border-radius:3px;clip-path:polygon(0 0,100% 0,100% 62%,calc(100% - 8px) 100%,0 100%);padding-right:12px!important}
.sh-genius .sh-card{border-radius:12px;border:1.5px solid #d9ac52;box-shadow:inset 0 0 0 3px #0d3325,inset 0 0 0 4px rgba(217,172,82,.55),0 10px 26px rgba(0,0,0,.28);padding:5px}
.sh-genius .sh-pic{border-radius:7px;background:radial-gradient(90% 90% at 50% 0,#1d5c43,#0b2a1e 72%)}
.sh-genius .sh-play{border-radius:999px}
.sh-society .sh-card{border:3px solid #16130f;border-radius:4px;box-shadow:4px 4px 0 #16130f}
.sh-society .sh-pic{border-bottom:3px solid #16130f}
.sh-society .sh-play{border:2px solid #16130f;border-radius:4px}
.sh-more .sh-card{border-radius:18px;box-shadow:0 0 0 1px var(--line);overflow:hidden}
.sh-more .sh-play{border-radius:999px}

.sh-read{position:relative;display:flex;gap:12px;align-items:center;background:var(--card)}
.sh-devil .sh-read{background:linear-gradient(100deg,#2a0c12,#19070b);border-left:3px solid var(--hot)}
.sh-genius .sh-read{background:#f6ecd2;color:#1a2a20;border-radius:8px;box-shadow:inset 0 0 0 1px #c9a052,0 6px 18px rgba(0,0,0,.25);--sub:#5e6a52;--cat:#8d0b2a}
.sh-society .sh-read{border:2.5px solid #16130f;border-radius:4px}
.sh-devil .sh-read{--cat:#ff8a6c}.sh-society .sh-read{--cat:#b8340f}

.sh-rule-row{display:flex;align-items:center;gap:8px;min-height:44px;border-bottom:1px dashed var(--line);transition:background .15s}
.sh-society .sh-rule-row,.sh-more .sh-rule-row{border-bottom-color:rgba(22,19,15,.3)}
.sh-rules summary{list-style:none;cursor:pointer}.sh-rules summary::-webkit-details-marker{display:none}
.sh-rules[open] summary .sh-chev{transform:rotate(180deg)}
.sh-rules[open] .sh-sum-more{display:none}.sh-rules:not([open]) .sh-sum-less{display:none}

.sh-pip{height:8px;flex:1;max-width:22px;border-radius:2px;background:var(--line)}
.sh-genius .sh-pip{transform:rotate(45deg);height:9px;width:9px;flex:none;margin:0 2px;border-radius:1px;background:rgba(217,172,82,.24)}
.sh-society .sh-pip{height:12px;border:2px solid #16130f;background:transparent;border-radius:0}
.sh-pip.on{background:var(--hot)}
.sh-genius .sh-pip.on{background:linear-gradient(135deg,#ff6b86,#a00f33);box-shadow:0 0 0 1px #ffdca0}

@keyframes sh-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}
.sh-blink{transform-box:fill-box;transform-origin:center;animation:sh-blink 5.2s infinite}
@keyframes sh-pulse{0%,100%{opacity:.75}50%{opacity:1}}
.sh-pulse{animation:sh-pulse 3.6s ease-in-out infinite}
@keyframes sh-flame{0%,100%{transform:scaleY(1) skewX(0)}30%{transform:scaleY(1.14) skewX(4deg)}65%{transform:scaleY(.92) skewX(-5deg)}}
.sh-flame{transform-box:fill-box;transform-origin:50% 100%;animation:sh-flame 1.3s ease-in-out infinite}
@keyframes sh-flag{0%,100%{transform:skewY(0)}50%{transform:skewY(-5deg)}}
.sh-flag{transform-box:fill-box;transform-origin:0 50%;animation:sh-flag 2.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.sh-blink,.sh-pulse,.sh-flame,.sh-flag{animation:none}.sh-card,.sh-door,.sh-pic>div{transition:none}}
`.trim();
