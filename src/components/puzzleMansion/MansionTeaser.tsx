"use client";

// 퍼즐 크라임 EP.2 「퍼즐 미리보기」 (owner 12/12: "ep2도 트레일러처럼 어떤 느낌의 퍼즐들이 들어있는지 눌러서 흥미 끌 수 있게"):
// EP.1 has a video trailer; EP.2 gets a tap-through story instead: the case in one line, then one puzzle per page on
// its own room art (slow zoom), then the numbers and the way in. Autoplays once started; tap right/left to skip, hold
// to pause. Says what KIND of puzzle each is, never how it is solved or what it opens (the repo and the page are
// public). Pictures are the game's own public art; none that shows a clue.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { countPromo } from '@/lib/promoEvents';

type Slide = { pic: string; chip?: { ko: string; en: string }; ko: string; en: string; sub?: { ko: string; en: string } };

const ART = '/puzzle-mansion';
const SLIDES: Slide[] = [
  { pic: `${ART}/bg/intro.webp`, ko: '폭설에 갇힌 퍼즐 저택', en: 'A puzzle mansion snowed in',
    sub: { ko: '회장이 숨진 채 발견됐다. 경찰이 오는 정오까지, 세 시간.', en: 'The chairman is found dead. Three hours until the police arrive at noon.' } },
  { pic: `${ART}/ev/obj-locker.webp`, chip: { ko: '휴대폰 보관함', en: 'Phone lockers' }, ko: '다섯 칸, 다섯 대의 휴대폰', en: 'Five lockers, five phones',
    sub: { ko: '칸마다 붙은 그림만 보고 누구 칸인지 맞혀라.', en: 'Work out whose locker is whose from the pictures alone.' } },
  { pic: `${ART}/ev/phone-son.webp`, chip: { ko: '휴대폰 잠금', en: 'Phone locks' }, ko: '잠긴 휴대폰마다 다른 퍼즐', en: 'Every phone, a different puzzle',
    sub: { ko: '패턴, 숫자, 결합까지. 주인을 알면 풀린다.', en: 'Patterns, numbers, combinations. Know the owner, open the phone.' } },
  { pic: `${ART}/ev/obj-hedge.webp`, chip: { ko: '발자국 추리', en: 'Footprints' }, ko: '밤새 내린 눈 위의 발자국', en: 'Footprints in last night’s snow',
    sub: { ko: '누가, 언제, 어디로 오갔을까?', en: 'Who went where, and when?' } },
  { pic: `${ART}/ev/obj-wall-safe.webp`, chip: { ko: '숫자 금고', en: 'The safe' }, ko: '회장의 금고는 숫자 퍼즐로', en: 'The chairman’s safe runs on a number puzzle',
    sub: { ko: '퍼즐그룹 회장다운 자물쇠.', en: 'A lock worthy of a puzzle tycoon.' } },
  { pic: `${ART}/ev/mailbox.webp`, chip: { ko: '암호 쪽지', en: 'Cipher notes' }, ko: '그대로는 읽을 수 없는 쪽지', en: 'Notes you can’t read as they are',
    sub: { ko: '우체통 모양 상자 속, 회장이 남긴 말.', en: 'Left by the chairman in a mailbox-shaped box.' } },
  { pic: `${ART}/ev/obj-bookshelf-block.webp`, chip: { ko: '3D 블록 쌓기', en: '3D blocks' }, ko: '보이는 모양대로 블록을 쌓아라', en: 'Stack the blocks to match the views',
    sub: { ko: '앞에서, 옆에서 본 모양이 열쇠다.', en: 'The front and side views are the key.' } },
  { pic: `${ART}/ev/clock.webp`, chip: { ko: '시간 추리', en: 'Timeline' }, ko: '복도의 괘종시계는 맞았을까', en: 'Was the hall clock right?',
    sub: { ko: '모든 알리바이는 시간 위에 서 있다.', en: 'Every alibi stands on the time.' } },
  { pic: `${ART}/ev/obj-goboard.webp`, chip: { ko: '오리지널 게임', en: 'Original games' }, ko: '퍼즐띵 게임도 사건 속에', en: 'PUZZLTHINK’s own games, inside the case',
    sub: { ko: '명제 바둑, 결합… 아는 게임이 단서가 된다.', en: 'Proposition Go, combinations… games you know become clues.' } },
  { pic: `${ART}/ev/starbox.webp`, chip: { ko: '숨은 상자', en: 'A hidden box' }, ko: '끝까지 파고든 탐정만 여는 상자', en: 'A box only the most thorough detective opens',
    sub: { ko: '열면 등급이 달라진다.', en: 'Open it and your grade changes.' } },
];
const STEP_MS = 3400;

export default function MansionTeaser({ className = '' }: { className?: string }) {
  const en = useLocale() === 'en';
  const [i, setI] = useState(-1); // -1: the cover, SLIDES.length: the last page
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const last = SLIDES.length;
  const timer = useRef<number | null>(null);

  const go = useCallback((n: number) => { setI(Math.max(0, Math.min(last, n))); setElapsed(0); }, [last]);
  useEffect(() => { if (i === last) countPromo('trailer_end', 'ep2-teaser'); }, [i, last]);
  useEffect(() => {
    if (i < 0 || i >= last || paused) return;
    const t0 = performance.now() - elapsed;
    const tick = () => {
      const e = performance.now() - t0;
      if (e >= STEP_MS) { go(i + 1); return; }
      setElapsed(e);
      timer.current = requestAnimationFrame(tick);
    };
    timer.current = requestAnimationFrame(tick);
    return () => { if (timer.current) cancelAnimationFrame(timer.current); };
  }, [i, paused, last, go]); // eslint-disable-line react-hooks/exhaustive-deps -- elapsed is read once, as the resume point

  const start = () => { countPromo('trailer_play', 'ep2-teaser'); go(0); };
  const enter = () => document.getElementById('enter')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const s = i >= 0 && i < last ? SLIDES[i] : null;
  const pic = i < 0 ? `${ART}/bg/intro.webp` : s ? s.pic : `${ART}/bg/hall.webp`;

  return (
    <section aria-label={en ? 'EP.2 puzzle preview' : 'EP.2 퍼즐 미리보기'} className={`mx-auto w-full max-w-[420px] ${className}`}>
      <div className="relative aspect-[9/14] select-none overflow-hidden rounded-[22px] bg-black ring-1 ring-[#d4b06a]/35 shadow-[0_24px_60px_rgba(0,0,0,.5)]"
        onPointerDown={() => { if (s) setPaused(true); }} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed, pre-sized webps under public/ */}
        <img key={pic} src={pic} alt="" decoding="async" className="pc-kenburns absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.55)_0%,rgba(0,0,0,0)_28%,rgba(0,0,0,.15)_50%,rgba(0,0,0,.88)_100%)]" />

        {/* progress, as in a story */}
        {i >= 0 && <div className="absolute inset-x-3 top-3 flex gap-1">
          {SLIDES.map((_, k) => <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full bg-white" style={{ width: k < i || i === last ? '100%' : k === i ? `${(elapsed / STEP_MS) * 100}%` : '0%' }} />
          </span>)}
        </div>}
        <p className="absolute left-3 top-6 font-mono text-[10px] font-black tracking-[0.24em] text-[#e8c77a]">PUZZLE CRIME · EP.2</p>
        {s && paused && <Pause size={18} className="absolute right-3 top-6 text-white/80" />}

        {i < 0 ? (
          <button type="button" onClick={start} className="absolute inset-0 flex flex-col items-center justify-end p-6 pb-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0b0a0e]/70 text-[#ffd98a] ring-2 ring-[#ffd98a]/70 backdrop-blur"><Play size={26} className="ml-1 fill-current" /></span>
            <span className="mt-4 text-[22px] font-black tracking-[-0.03em] text-white [text-shadow:0_2px_16px_rgba(0,0,0,.7)]">{en ? 'What puzzles are inside?' : '어떤 퍼즐이 기다리고 있을까?'}</span>
            <span className="mt-1.5 text-[12.5px] font-bold text-white/75">{en ? `Tap to see ${last} pages · about 30 seconds` : `눌러서 미리보기 · ${last}장, 30초`}</span>
          </button>
        ) : s ? (
          <>
            {/* tap zones: left third back, the rest forward */}
            <button type="button" aria-label={en ? 'Previous' : '이전'} onClick={() => go(i - 1)} className="absolute inset-y-0 left-0 w-1/3" />
            <button type="button" aria-label={en ? 'Next' : '다음'} onClick={() => go(i + 1)} className="absolute inset-y-0 right-0 w-2/3" />
            <div key={i} className="ms-zoom-in pointer-events-none absolute inset-x-0 bottom-0 p-5 pb-6">
              {s.chip && <span className="inline-block rounded-full bg-[#ffd98a] px-2.5 py-1 text-[11.5px] font-black text-[#1b1206]">{en ? s.chip.en : s.chip.ko}</span>}
              <p className="mt-2.5 break-keep text-[25px] font-black leading-[1.18] tracking-[-0.04em] text-white [text-shadow:0_2px_18px_rgba(0,0,0,.7)]">{en ? s.en : s.ko}</p>
              {s.sub && <p className="mt-2 break-keep text-[13.5px] font-bold leading-relaxed text-white/80">{en ? s.sub.en : s.sub.ko}</p>}
            </div>
          </>
        ) : (
          <div className="ms-zoom-in absolute inset-0 flex flex-col items-center justify-end p-6 pb-7 text-center">
            <p className="text-[12px] font-black tracking-[0.2em] text-[#e8c77a]">{en ? 'PUZZLE CRIME · EP.2' : '퍼즐 크라임 EP.2'}</p>
            <p className="mt-1 text-[27px] font-black tracking-[-0.04em] text-white">{en ? 'Murder at the Puzzle Mansion' : '퍼즐 저택 살인사건'}</p>
            <ul className="mt-4 grid w-full grid-cols-3 gap-2">
              {[[en ? 'locks' : '잠금', '29'], [en ? 'phones' : '휴대폰', '5'], [en ? 'endings' : '엔딩', '7']].map(([k, v]) => (
                <li key={k} className="rounded-2xl bg-black/45 py-2.5 ring-1 ring-white/15 backdrop-blur"><p className="font-mono text-[24px] font-black leading-none text-[#ffd98a]">{v}</p><p className="mt-1 text-[11px] font-bold text-white/70">{k}</p></li>
              ))}
            </ul>
            <button type="button" onClick={enter} className="mt-4 flex w-full items-center justify-center gap-1 rounded-2xl bg-[#ffd98a] py-3.5 text-[15px] font-black text-[#1b1206]">{en ? 'Enter the mansion' : '저택으로 들어가기'}<ChevronRight size={17} /></button>
            <button type="button" onClick={() => go(0)} className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-white/60"><RotateCcw size={12} />{en ? 'Watch again' : '다시 보기'}</button>
          </div>
        )}
      </div>
    </section>
  );
}
