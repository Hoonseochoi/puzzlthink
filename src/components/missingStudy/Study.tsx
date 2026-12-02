"use client";

// The study: the drawn room with tappable hotspots (press state, a soft glow on spots not looked at yet once the
// player has been idle a while), and the close-up of each spot, which zooms up from where it was tapped.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search, Sparkles } from 'lucide-react';
import type { LockId, Postcard, Reveal, ZoomId } from '@/lib/missingStudy/types';
import { EPISODE, LOCK } from '@/lib/missingStudy/episode1';
import { StudyArt } from './StudyArt';
import { PhotoArt } from './PhotoArt';
import { Pic, SCENE, ZoomPic } from './Art';
import { CodeLock, type LockFeedback } from './Locks';
import { play } from '@/lib/missingStudy/sfx';

export function StudyScene({ seen, onOpen, boxOpen, idle }: { seen: string[]; onOpen: (z: ZoomId, origin: string) => void; boxOpen: boolean; idle: boolean }) {
  // the room is drawn at exactly 2:3 and the hotspots are % of it, so the box keeps that shape at any screen size
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ containerType: 'size' }}>
    <div className="relative aspect-[2/3] overflow-hidden rounded-[18px]" style={{ width: 'min(100cqw, calc(100cqh * 2 / 3))' }}>
      <Pic src={SCENE.study} eager fallback={<StudyArt boxOpen={boxOpen} />} className="absolute inset-0 h-full w-full object-cover" />
      {EPISODE.hotspots.map((h) => {
        const [x, y, w, hh] = h.box;
        const style: CSSProperties = { left: `${x}%`, top: `${(y / 150) * 100}%`, width: `${w}%`, height: `${(hh / 150) * 100}%` };
        const fresh = !seen.includes(h.id);
        return (
          <button key={h.id} type="button" aria-label={h.label} style={style}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onOpen(h.id, `${r.left + r.width / 2}px ${r.top + r.height / 2}px`); }}
            className={`ms-hot group absolute rounded-xl ${fresh && idle ? 'ms-hot-glow' : ''}`}>
            <span className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-[#ffd98a]/0 transition group-active:bg-[#ffd98a]/15 group-active:ring-[#ffd98a]/70" />
            {fresh && idle && <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-[#ffd98a] ring-1 ring-[#ffd98a]/60"><Search size={14} /></span>}
            {!fresh && <Marker n={seen.indexOf(h.id) + 1} top={hh > 40} />}
          </button>
        );
      })}
    </div>
    </div>
  );
}

/** A numbered yellow evidence tent, as at a crime scene: set on every spot already examined. */
function Marker({ n, top }: { n: number; top?: boolean }) {
  return (
    <svg viewBox="0 0 24 22" className={`ms-pop pointer-events-none absolute left-0.5 h-[22px] w-6 drop-shadow-[0_2px_2px_rgba(0,0,0,.6)] ${top ? 'top-1' : '-bottom-1'}`} aria-hidden>
      <path d="M 3 21 L 9 3 L 21 3 L 23 21 Z" fill="#c99a12" />
      <path d="M 1 21 L 7 3 L 17 3 L 19 21 Z" fill="#ffd23a" stroke="#1a1208" strokeWidth=".8" strokeLinejoin="round" />
      <text x="10" y="17" fontSize="11" fontWeight="900" textAnchor="middle" fill="#1a1208" fontFamily="ui-monospace, monospace">{n}</text>
    </svg>
  );
}

type ZoomProps = {
  id: ZoomId;
  origin: string;
  onClose: () => void;
  collect: (ids: string[]) => void;
  found: (id: string) => void;
  foundIds: string[];
  solved: Set<string>;
  tryLock: (lock: LockId, code: string) => Promise<LockFeedback>;
  wrongs: (lock: LockId) => number;
  onHint: (target: LockId) => void;
  reveals: Partial<Record<LockId, Reveal>>;
};

/** A close-up card. Clues it shows are collected when it opens. */
export function Zoom(p: ZoomProps) {
  const label = EPISODE.hotspots.find((h) => h.id === p.id)?.label ?? '';
  const auto: Partial<Record<ZoomId, string[]>> = { window: ['garage-empty'], photo: ['wedding-photo'], calendar: ['calendar'], coat: ['coat-left', 'key-hook'], log: ['caretaker-log'], desk: ['proof'], drawer: ['forced-drawer'], bin: ['c-pill-bag'], postcards: ['c-postcards'] };
  useEffect(() => { const c = auto[p.id]; if (c) p.collect(c); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center" onClick={p.onClose}>
      <div className="ms-zoom max-h-[94dvh] w-full max-w-[460px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-[#f3e7d0] shadow-[0_-20px_60px_rgba(0,0,0,.6)] ring-1 ring-white/10 sm:rounded-[28px]"
        style={{ transformOrigin: p.origin }} onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="mb-3 flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[16px] font-black"><Search size={16} className="text-[#e0a43a]" />{label}</p>
          <button type="button" onClick={p.onClose} className="h-11 rounded-full bg-white/10 px-5 text-[13px] font-black active:scale-95">닫기</button>
        </div>
        <ZoomBody {...p} />
      </div>
    </div>
  );
}

function Paper({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-[#f9f2e4] p-4 text-[#2b2118] shadow-inner ${className}`}>{children}</div>;
}
const Say = ({ children }: { children: ReactNode }) => <p className="mt-3 rounded-xl bg-white/5 px-3.5 py-2.5 text-[13.5px] font-bold leading-relaxed text-[#f3e7d0]/85">{children}</p>;

function ZoomBody(p: ZoomProps) {
  switch (p.id) {
    case 'window': return <>
      <ZoomPic spot="window" fallback={<>
      <div className="overflow-hidden rounded-2xl ring-1 ring-white/10">
        <svg viewBox="0 0 120 80" className="block w-full" aria-hidden>
          <rect width="120" height="80" fill="#14223a" /><circle cx="96" cy="16" r="7" fill="#f4ecd0" opacity=".85" />
          <path d="M0 50 L40 44 L80 48 L120 42 L120 80 L0 80Z" fill="#1c2b42" />
          <path d="M30 80 L30 48 L80 48 L80 80" fill="#25364f" stroke="#3d5677" strokeWidth="1" /><path d="M36 80 L36 54 L74 54 L74 80Z" fill="#0b1322" />
          <path d="M50 80 C52 70 60 66 84 62 L120 58" fill="none" stroke="#5c7a9a" strokeWidth="1.4" strokeDasharray="3 2" /><path d="M58 80 C60 72 66 70 88 66 L120 62" fill="none" stroke="#5c7a9a" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="104" y="54" fontSize="5" fontWeight="800" fill="#9fc4ff" textAnchor="middle">바다 쪽 →</text>
          {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${(i * 13) % 120} ${(i * 7) % 60} l-2 6`} stroke="#9fc4ff" strokeWidth=".5" opacity=".5" />)}
        </svg>
      </div>
      </>}>
        <span className="absolute right-[6%] top-[58%] rounded bg-black/45 px-2 py-0.5 text-[12px] font-black text-[#9fc4ff]">바다 쪽 →</span>
      </ZoomPic>
      <Say>차고가 비어 있다. 젖은 바닥의 바퀴 자국이 바다 쪽 길로 이어진다.</Say>
    </>;
    case 'photo': return <>
      <div className="mx-auto max-w-[320px] rounded-md bg-[#c99a4a] p-3 shadow-lg ring-2 ring-[#7a5a2a]">
        <PhotoArt art="wedding" className="aspect-[4/3] w-full overflow-hidden" />
        <p className="mt-2 rounded bg-[#f4ead6] py-1 text-center font-serif text-[13px] font-bold text-[#5a4030]">윤희와 — 1981년 여름</p>
      </div>
      <Say>바닷가의 젊은 두 사람. 그녀는 고래가 그려진 파란 책을 꼭 안고 있다.</Say>
    </>;
    case 'calendar': return <Calendar onJune={() => p.collect(['calendar-june'])} />;
    case 'coat': return <Coat {...p} />;
    case 'log': return <>
      <ZoomPic spot="log" className="mb-3 aspect-[2/1]" />
      <Paper className="font-serif [background-image:repeating-linear-gradient(#f9f2e4_0_25px,#e7dcc6_25px_26px)]">
        <p className="mb-1 text-center text-[14px] font-black">관리 일지 · 노 씨</p>
        {[['11/12 18:00', '선생님 저녁. 생선 준비.']].map(([a, b]) => <p key={a} className="flex gap-3 text-[14px] leading-[26px]"><span className="w-[88px] shrink-0 font-mono text-[12px] font-black text-[#7a6a54]">{a}</span><b>{b}</b></p>)}
        <Rubbing done={p.foundIds.includes('c-log-rubbing')} onReveal={() => p.found('c-log-rubbing')} />
        {[['11/13 22:40', '선생님께 유자차.'], ['11/13 22:50', '선생님 취침. 저도 일찍 잠.'], ['11/14 06:00', '선생님 산책 나가심 (뒷산 쪽).'], ['11/14 08:30', '돌아오지 않으셔서 신고.']].map(([a, b]) => <p key={a} className="flex gap-3 text-[14px] leading-[26px]"><span className="w-[88px] shrink-0 font-mono text-[12px] font-black text-[#7a6a54]">{a}</span><b>{b}</b></p>)}
        <div className="mt-2 h-3 [background:linear-gradient(135deg,transparent_33%,#231a14_33%,#231a14_66%,transparent_66%)_0_0/10px_10px]" />
      </Paper>
      <Say>11/13과 11/14 사이, 한 장이 뜯겨 나갔다. 11/12 칸 아래 빈자리는 반들반들 눌려 있다.</Say>
    </>;
    case 'desk': return <Desk {...p} />;
    case 'drawer': {
      const got = p.foundIds.includes('torn-page');
      return <>
        <ZoomPic spot="drawer" className="mb-3 aspect-[16/9]" />
        <Paper className="bg-[#5c3922] text-[#f4ead6]">
          <div className="relative rounded-xl bg-[#3a2414] p-4">
            <div className="mx-auto w-[70%] rotate-[-4deg] rounded bg-[#f4ead6] p-2 text-center text-[13px] font-black text-[#2b2118]">비상금 <span className="text-[#d0473f]">(비어 있음)</span></div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[12px] font-bold text-[#e8c89a]"><span className="h-3 w-6 rotate-[-18deg] rounded bg-[#c9a24a]" />비틀려 열린 자물쇠 · 새 긁힘</div>
            <button type="button" onClick={() => { if (!got) { play('flip'); p.found('torn-page'); } }}
              className={`ms-press mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13px] font-black ${got ? 'border-[#8ff0c0]/50 text-[#8ff0c0]' : 'border-[#e8c89a]/40 text-[#e8c89a]/80'}`}>
              {got ? <><Sparkles size={14} />뜯긴 일지 한 장을 찾았다</> : '서랍 밑, 어두운 틈을 살펴본다'}
            </button>
          </div>
        </Paper>
        <Say>자물쇠가 비틀려 있다. 봉투는 비었고 서류는 그대로다.</Say>
      </>;
    }
    case 'bin': {
      const got = p.foundIds.includes('receipt');
      return <>
        <ZoomPic spot="bin" className="mb-3 aspect-[16/9]" />
        <div className="flex flex-col items-center rounded-2xl bg-[#3a2c22] p-5">
          <button type="button" onClick={() => { if (!got) { play('flip'); p.found('receipt'); } }} className={`ms-press relative flex h-28 w-28 items-center justify-center rounded-full ${got ? 'bg-white' : 'bg-[#f4ead6]'} shadow-lg ${got ? 'ms-unfold' : 'ms-wiggle'}`}>
            {got ? <span className="font-mono text-[10px] font-bold leading-4 text-[#333]">하루편의점<br />솔밭점<br />22:52<br />윤재*</span> : <span className="text-[12px] font-black text-[#2b2118]/70">구겨진<br />종이</span>}
          </button>
          <p className="mt-3 text-[12.5px] font-bold text-[#f3e7d0]/70">{got ? '편의점 영수증이다. 그날 밤 22:52.' : '구겨진 종이를 펴 본다'}</p>
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#f9f2e4] p-3 text-[#2b2118]">
          <span className="relative flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-sm bg-white text-[9px] font-black leading-tight shadow ring-1 ring-black/10 [transform:rotate(-6deg)]"><span className="absolute inset-x-0 top-0 h-2 bg-[#3aa6a0]" />솔밭<br />약국</span>
          <span><b className="block text-[14px]">빈 약봉투</b><span className="text-[12px] font-bold text-[#2b2118]/65">윤재민 님 · 11/09 조제 · 취침 전 1정 · 7일분. 속이 비어 있다.</span></span>
        </div>
      </>;
    }
    case 'shelf': return <Shelf {...p} />;
    case 'postcards': return <Postcards {...p} />;
    case 'rug': return <Rug {...p} />;
  }
}

// ── 엽서 벽: six postcards from 윤희, each turns over to its back ──────────────────────────────────────────────

/** A postcard's picture side, drawn small (no text in the picture). */
function CardFront({ scene }: { scene: Postcard['scene'] }) {
  const sky = { cliff: '#9fd3ea', church: '#bcd6ef', peaks: '#cfe6f2', sunflower: '#a9d8f5', street: '#f2d6a8', lake: '#d6ecf4' }[scene];
  return <svg viewBox="0 0 60 40" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <rect width="60" height="40" fill={sky} />
    {scene === 'cliff' && <><path d="M0 26 C14 22 30 30 60 24 L60 40 L0 40Z" fill="#3e8fb0" /><path d="M0 40 L0 16 L12 14 L20 22 L26 40Z" fill="#8a7a5a" /><rect x="5" y="10" width="7" height="6" fill="#f6efe0" /><path d="M4 10 L8.5 6 L13 10Z" fill="#c0483e" /><path d="M30 20 c2 -2 5 -2 7 0" stroke="#fff" strokeWidth=".8" fill="none" /></>}
    {scene === 'church' && <><rect y="30" width="60" height="10" fill="#7a9a5a" /><rect x="22" y="14" width="16" height="17" fill="#d9c09a" /><path d="M20 15 L30 6 L40 15Z" fill="#8a4a3a" /><rect x="28" y="2" width="4" height="8" fill="#d9c09a" /><rect x="27" y="23" width="6" height="8" fill="#5a3a2a" /></>}
    {scene === 'peaks' && <><path d="M0 30 L14 10 L24 24 L36 6 L60 30Z" fill="#6f8aa8" /><path d="M32 11 L36 6 L40 11 L37 10Z" fill="#fff" /><rect y="28" width="60" height="12" fill="#4fa3b8" /><path d="M0 40 L8 26 L16 40Z" fill="#2f5a3a" /><path d="M48 40 L54 28 L60 40Z" fill="#2f5a3a" /></>}
    {scene === 'sunflower' && <><rect y="22" width="60" height="18" fill="#6f9a3a" />{Array.from({ length: 9 }, (_, i) => <g key={i}><circle cx={4 + i * 7} cy={22 + (i % 2) * 5} r="2.6" fill="#ffc83d" /><circle cx={4 + i * 7} cy={22 + (i % 2) * 5} r="1" fill="#6a3a1a" /></g>)}</>}
    {scene === 'street' && <><rect x="0" y="0" width="16" height="40" fill="#e7a36a" /><rect x="44" y="0" width="16" height="40" fill="#d98a6a" /><path d="M16 40 L26 14 L34 14 L44 40Z" fill="#c9b49a" /><rect x="25" y="22" width="10" height="6" rx="1" fill="#ffd23a" /><circle cx="27" cy="29" r="1" fill="#333" /><circle cx="33" cy="29" r="1" fill="#333" /></>}
    {scene === 'lake' && <><path d="M0 22 L16 8 L28 20 L40 10 L60 22Z" fill="#7d9a8a" /><rect y="22" width="60" height="18" fill="#7fc0d6" /><path d="M8 30 h16 M30 34 h20" stroke="#fff" strokeWidth=".6" opacity=".7" /></>}
  </svg>;
}

function Postcards(p: ZoomProps) {
  const [flipped, setFlipped] = useState<string[]>([]);
  const turn = (c: Postcard) => {
    play('flip');
    setFlipped((f) => (f.includes(c.id) ? f.filter((x) => x !== c.id) : [...f, c.id]));
    if (c.clue && !flipped.includes(c.id)) p.collect([c.clue]);
  };
  return <>
    <div className="rounded-2xl bg-[#5d6b4f] p-3 shadow-inner ring-1 ring-black/30 [background-image:radial-gradient(circle_at_30%_20%,rgba(255,255,255,.08),transparent_60%)]">
      <div className="grid grid-cols-2 gap-3">
        {EPISODE.postcards.map((c, i) => {
          const back = flipped.includes(c.id);
          return <button key={c.id} type="button" onClick={() => turn(c)} aria-label={`${c.place} 엽서 ${back ? '앞면 보기' : '뒤집어 보기'}`}
            className="ms-press relative aspect-[3/2] w-full" style={{ transform: `rotate(${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg)` }}>
            <span className="absolute left-1/2 top-[-4px] z-10 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#c99a12] shadow ring-1 ring-black/30" />
            {!back ? <span key="f" className="ms-flip block h-full w-full overflow-hidden rounded-[3px] bg-white p-[3px] shadow-[0_4px_10px_rgba(0,0,0,.35)]"><CardFront scene={c.scene} /></span>
              : <span key="b" className="ms-flip relative flex h-full w-full flex-col overflow-hidden rounded-[3px] bg-[#fbf3e3] p-1.5 text-left font-serif text-[#3a2c22] shadow-[0_4px_10px_rgba(0,0,0,.35)]">
                <span className="absolute right-1 top-1 flex h-[30%] w-[22%] items-center justify-center border border-dashed border-[#c0663a]/70 bg-[#fff8ec] text-center font-sans text-[9px] font-black leading-none text-[#c0663a]">{/^\d$/.test(c.stamp) ? <span className="text-[15px]">{c.stamp}</span> : c.stamp.includes('고래') ? '🐋' : '—'}</span>
                <b className="pr-[26%] font-sans text-[10.5px] leading-tight">{c.place}</b>
                <span className="font-sans text-[9.5px] font-bold text-[#7a5a3a]">{c.date}</span>
                <span className="mt-0.5 line-clamp-3 text-[9.5px] leading-[1.3]">{c.text}</span>
              </span>}
          </button>;
        })}
      </div>
    </div>
    <Say>윤희가 여행지마다 서재로 부친 엽서들. 눌러서 뒤집어 볼 수 있다. 우표가 제각각이다.</Say>
  </>;
}

// ── 러그 아래: a floor safe under the rug ─────────────────────────────────────────────────────────────────────

function Rug(p: ZoomProps) {
  const solved = p.solved.has('floor');
  const [lifted, setLifted] = useState(solved);
  const inside = p.reveals.floor?.clues ?? [];
  useEffect(() => { if (solved && inside.length) p.collect(inside.map((c) => c.id)); }, [solved, inside.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div className="relative overflow-hidden rounded-2xl bg-[#6a4428] ring-1 ring-black/30" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#6a4428 0 46px,#5a3820 46px 48px)' }}>
      <div className="relative h-40">
        {/* the floor hatch */}
        <div className="absolute left-1/2 top-1/2 flex h-24 w-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-[#4a2e18] shadow-[inset_0_3px_10px_rgba(0,0,0,.6)] ring-2 ring-[#2b1a0c]">
          <span className="absolute left-2 top-2 h-2 w-2 rounded-full bg-[#c9a24a]" /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#c9a24a]" />
          <span className="rounded bg-[#2b1a0c] px-2 py-1 font-mono text-[11px] font-black text-[#e8c89a]">{solved ? '열림' : '□□□□'}</span>
        </div>
        {/* the rug, rolled back once lifted */}
        <div className={`absolute inset-0 transition-transform duration-700 ${lifted ? '-translate-x-[86%]' : ''}`}
          style={{ background: 'repeating-radial-gradient(circle at 50% 50%,#9a3a2a 0 10px,#b8892a 10px 13px,#7a2a1e 13px 22px)', boxShadow: '6px 0 14px rgba(0,0,0,.5)' }}>
          <div className="absolute inset-2 rounded border-2 border-dashed border-[#f0d39a]/40" />
        </div>
      </div>
    </div>
    {!lifted ? <button type="button" onClick={() => { setLifted(true); play('whoosh'); }} className="ms-press mt-3 w-full rounded-xl border border-dashed border-[#e8c89a]/50 py-3 text-[13px] font-black text-[#e8c89a]">러그 한쪽이 들떠 있다 · 걷어 본다</button>
      : solved ? <div className="ms-fade-up mt-3 space-y-2">
          <Say>바닥 금고 안에 작가가 넣어 둔 종이 두 장.</Say>
          {inside.map((c) => <Paper key={c.id} className="font-serif">
            <p className="text-[12px] font-black text-[#b8292c]">{c.title}</p>
            {c.lines?.map((l, i) => <p key={i} className="text-[13.5px] leading-6">{l}</p>)}
          </Paper>)}
        </div>
      : <div className="ms-fade-up mt-3 rounded-3xl bg-black/30 p-4 ring-1 ring-[#e0a43a]/30">
          <p className="mb-2 text-center text-[13px] font-bold text-[#f3e7d0]/80">바닥판에 작은 번호 금고. 뚜껑에 새긴 글씨:<br /><b className="text-[#ffd98a]">“윤희가 부친 순서대로”</b></p>
          <CodeLock spec={LOCK.floor} wrongs={p.wrongs('floor')} onSubmit={(code) => p.tryLock('floor', code)} />
          <button type="button" onClick={() => p.onHint('floor')} className="mx-auto mt-1 block rounded-full bg-white/10 px-4 py-2 text-[12px] font-black text-[#ffd98a]">힌트 보기</button>
        </div>}
  </>;
}

const CAL_TIP = 'puzzlthink:missing-study:cal-tip';
function Calendar({ onJune }: { onJune: () => void }) {
  const [m, setM] = useState(11);
  // the first time the calendar is opened, its corner curls and says it can be turned
  const [firstVisit] = useState(() => { try { return !localStorage.getItem(CAL_TIP); } catch { return false; } });
  useEffect(() => { try { localStorage.setItem(CAL_TIP, '1'); } catch { /* no storage */ } }, []);
  const [turned, setTurned] = useState(false);
  useEffect(() => { if (m === 6) onJune(); }, [m]); // eslint-disable-line react-hooks/exhaustive-deps
  const marks: Record<number, Record<number, string>> = { 6: { 27: '♥ 결혼 45주년' }, 11: { 3: '윤희 기일', 14: '은행 10시 · 해경 2시', 17: '『마지막 퍼즐』 출간' }, 9: { 1: '아침 산책 06:30 시작' }, 10: { 20: '표지 회의' } };
  const first = new Date(2026, m - 1, 1).getDay(), days = new Date(2026, m, 0).getDate();
  const flip = (d: number) => { setM((x) => Math.min(12, Math.max(1, x + d))); setTurned(true); play('flip'); };
  return <>
    <div className="overflow-hidden rounded-2xl bg-[#f6efe2] text-[#2b2118] shadow-inner">
      <div className="flex items-center justify-between bg-[#d0473f] px-2 py-1.5 text-white">
        <button type="button" onClick={() => flip(-1)} className="flex h-10 items-center gap-0.5 rounded-full pl-1 pr-2.5 text-[11.5px] font-black active:bg-white/20" aria-label="지난달"><ChevronLeft size={20} />지난달</button>
        <p key={m} className="ms-flip text-[18px] font-black">{m}월</p>
        <button type="button" onClick={() => flip(1)} className="flex h-10 items-center gap-0.5 rounded-full pl-2.5 pr-1 text-[11.5px] font-black active:bg-white/20" aria-label="다음 달">다음 달<ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-px bg-[#e3d7c3] p-px text-center">
        {['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d} className="bg-[#f6efe2] py-1 text-[10px] font-black text-[#2b2118]/50">{d}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} className="bg-[#f6efe2]" />)}
        {Array.from({ length: days }, (_, i) => { const note = marks[m]?.[i + 1];
          return <span key={i} className={`relative min-h-[38px] bg-[#f6efe2] pt-1 text-[12px] font-black ${note ? 'text-[#d0473f]' : ''}`}>
            {note && <span className="absolute inset-1 rounded-full border-2 border-[#d0473f]/70" />}{i + 1}</span>; })}
        {Array.from({ length: 42 - first - days }, (_, i) => <span key={`t${i}`} className="min-h-[38px] bg-[#f6efe2]" />)}
      </div>
      <div className="relative min-h-[52px] space-y-0.5 px-3 py-2 pr-24">{Object.entries(marks[m] ?? {}).map(([d, t]) => <p key={d} className="text-[13px] font-bold"><b className="mr-2 font-mono text-[#d0473f]">{m}/{d}</b>{t}</p>)}
        {/* a page corner to lift: turns back a month */}
        <button type="button" onClick={() => flip(-1)} aria-label="달력 넘겨 보기 (지난달)" className={`absolute bottom-0 right-0 h-16 w-24 ${firstVisit && !turned ? 'ms-curl' : ''}`}>
          <span className="absolute bottom-0 right-0 h-0 w-0 border-b-[46px] border-l-[46px] border-b-[#d9ccb2] border-l-transparent drop-shadow-[-3px_-3px_3px_rgba(0,0,0,.18)]" />
          <span className="absolute bottom-[5px] right-[50px] whitespace-nowrap rounded-full bg-[#d0473f] px-2 py-0.5 text-[10.5px] font-black text-white shadow">넘겨 보기</span>
        </button>
      </div>
    </div>
    {firstVisit && !turned ? <p className="ms-fade-up mt-3 rounded-xl bg-[#f9f2e4] px-3.5 py-2.5 text-[13px] font-black text-[#2b2118] ring-2 ring-[#e0a43a]">달력은 넘겨 볼 수 있어요. 다른 달에도 표시가 있을지 몰라요.</p>
      : <Say>‹ 지난달 · 다음 달 › 로, 또는 아래 모서리를 넘겨 달을 바꿀 수 있다.</Say>}
  </>;
}

function Shelf(p: ZoomProps) {
  const solved = p.solved.has('lockbox');
  const [pulled, setPulled] = useState(solved);
  return <>
    <ZoomPic spot="shelf" fallback={<>
    <div className="rounded-2xl bg-[#3a2516] p-3 ring-1 ring-black/30">
      {[0, 1].map((row) => <div key={row} className="mb-2 flex h-28 items-end gap-[3px] border-b-4 border-[#6e4a2e] px-1">
        {Array.from({ length: 13 }, (_, i) => {
          const whale = row === 1 && i === 7;
          const c = ['#b5473a', '#d8a63c', '#3e6f5a', '#7a4e8a', '#c9c0ad', '#8c5a32', '#4c5f8a', '#a83a5a', '#d1814a', '#5d7a3a'][(i + row * 3) % 10];
          if (whale) return <button key={i} type="button" onClick={() => { setPulled(true); play('whoosh'); }} aria-label="파란 고래 책"
            className={`ms-press relative h-[100px] w-7 shrink-0 rounded-sm bg-[#2f74b5] ring-2 ring-[#cfe8ff]/50 transition-transform duration-500 ${pulled ? '-translate-y-3 rotate-[-10deg]' : ''}`}>
            <svg viewBox="0 0 22 12" className="absolute left-0.5 top-8 w-6" aria-hidden><path d="M0 6 C2 0 12 -1 16 4 C18 2 21 1 22 0 C22 3 21 5 19 6 C21 7 22 9 22 12 C20 10 18 9 16 8 C12 12 2 12 0 6Z" fill="#cfe8ff" /></svg>
          </button>;
          return <span key={i} className="block shrink-0 rounded-sm" style={{ background: c, width: `${16 + ((i * 7) % 5) * 3}px`, height: `${78 + ((i * 5) % 4) * 7}px` }} />;
        })}
      </div>)}
    </div>
    </>}>
      <button type="button" onClick={() => { setPulled(true); play('whoosh'); }} aria-label="파란 고래 책"
        className={`ms-press absolute left-[46%] top-[40%] h-[44%] w-[13%] rounded-sm transition-transform duration-500 ${pulled ? '-translate-y-[8%] rotate-[-6deg] ring-2 ring-[#ffd98a]/80' : 'ring-2 ring-[#cfe8ff]/0 active:ring-[#cfe8ff]/70'}`} />
    </ZoomPic>
    {!pulled ? <Say>퍼즐집과 소설책이 빼곡하다.</Say> : solved ? (
      <Say>책 속 금고는 비어 있다. 휴대폰과 쪽지는 챙겼다.</Say>
    ) : (
      <div className="ms-fade-up mt-3 rounded-3xl bg-black/30 p-4 ring-1 ring-[#e0a43a]/30">
        <Pic src="evidence/prop-hollow-book.webp" className="mx-auto -mt-2 mb-1 block w-[62%] drop-shadow-[0_8px_14px_rgba(0,0,0,.5)]" />
        <p className="mb-2 text-center text-[13px] font-bold text-[#f3e7d0]/80">책 속이 파여 있고, 작은 금고가 들어 있다.</p>
        {/* the lid's engraving, large: the same mark is somewhere in the study */}
        <div className="mx-auto mb-3 flex w-fit items-center gap-3 rounded-2xl bg-[linear-gradient(160deg,#c9a24a,#8a6a2a)] px-4 py-2.5 shadow-[inset_0_2px_0_rgba(255,255,255,.35),0_6px_14px_rgba(0,0,0,.4)] ring-1 ring-[#5a4416]">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f6efe2] text-[30px] leading-none text-[#d0473f] shadow-[inset_0_2px_6px_rgba(0,0,0,.35)] [text-shadow:0_1px_0_rgba(255,255,255,.6)]">♥</span>
          <span className="text-left text-[12px] font-black leading-snug text-[#2b2118]">뚜껑의 각인<br /><span className="font-bold text-[#2b2118]/70">이 표시를 어디서 봤더라?</span></span>
        </div>
        {/* two wrong codes: a nudge toward where to look (never the answer), and the first hint costs nothing */}
        {p.wrongs('lockbox') >= 2 && <p className="ms-fade-up mb-3 break-keep rounded-xl bg-[#f9f2e4] px-3.5 py-2.5 text-[12.5px] font-black leading-snug text-[#2b2118] ring-2 ring-[#e0a43a]">같은 ♥ 표시를 서재 어딘가에서 또 볼 수 있어요. 날짜가 적힌 물건을 하나씩 다시 살펴보세요.</p>}
        <CodeLock spec={LOCK.lockbox} wrongs={p.wrongs('lockbox')} onSubmit={(code) => p.tryLock('lockbox', code)} />
        <button type="button" onClick={() => p.onHint('lockbox')} className={`mx-auto mt-1 block rounded-full bg-white/10 px-4 py-2 text-[12px] font-black text-[#ffd98a] ${p.wrongs('lockbox') >= 2 ? 'animate-pulse ring-2 ring-[#ffd98a]' : ''}`}>힌트 보기 <span className="text-[#8ff0c0]">· ① 무료</span></button>
      </div>
    )}
  </>;
}

/** The author's winter coat, left behind; a sealed envelope in the inside pocket. */
function Coat(p: ZoomProps) {
  const [open, setOpen] = useState(false);
  const paper = <Paper className="bg-[#7a5233] text-[#f4ead6]">
      <div className="grid grid-cols-3 gap-3 text-center">
        {[['현관', true], ['창고', true], ['차', false]].map(([n, has]) => <div key={n as string} className="rounded-xl bg-black/20 p-2">
          <div className="mx-auto h-8 w-1 rounded bg-[#d8cbb0]" />
          {has ? <div className="mx-auto -mt-1 h-7 w-3 rounded-sm bg-[#e0c25a]" /> : <div className="mx-auto -mt-1 h-7 w-3 rounded-sm border border-dashed border-[#d8cbb0]/60" />}
          <p className="mt-1 text-[12px] font-black">{n as string}</p>
          {!has && <p className="text-[10.5px] font-bold text-[#ffd98a]">비어 있음</p>}
        </div>)}
      </div>
    </Paper>;
  return <>
    <ZoomPic spot="coat" fallback={paper}>
      {/* the three paper tags in zoom-coat.webp (measured on the picture, in % of its box) */}
      {([[20.4, 59.4, 13.2, 9.3, '현관'], [42.8, 59.4, 13.2, 9.3, '창고'], [65.1, 59.4, 13.2, 9.3, '차']] as const).map(([x, y, w, h, t]) => <span key={t} className="absolute flex items-center justify-center whitespace-nowrap pt-[0.6%] text-center font-serif font-black leading-none tracking-tighter text-[#3a2c22]" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, fontSize: t.length > 3 ? 'min(9px, 2.3vw)' : 'min(10.5px, 2.8vw)' }}>{t}</span>)}
    </ZoomPic>
    <div className="mt-3 rounded-2xl bg-[#2a1f18] p-3 ring-1 ring-white/10">
      <p className="px-1 pb-2 text-[13px] font-bold leading-relaxed text-[#f3e7d0]/80">걸이 옆에 작가의 두꺼운 겨울 코트. 안주머니가 불룩하다.</p>
      {!open ? <button type="button" onClick={() => { setOpen(true); play('flip'); p.collect(['fake-note']); }} className="ms-press mt-1 w-full rounded-xl border border-dashed border-[#e8c89a]/50 py-3 text-[13px] font-black text-[#e8c89a]">불룩한 안주머니를 살펴본다</button>
        : <div className="ms-fade-up mt-1 rounded-lg bg-[#fbf6ec] p-3 font-serif text-[13.5px] leading-7 text-[#3a2c22] shadow-inner">
          <p className="mb-1 text-center font-sans text-[11px] font-black tracking-widest text-[#b8292c]">봉인된 봉투 · 「유서」</p>
          <p>재민에게, 그리고 나를 기억하는 모든 이에게.</p><p>윤희와 결혼한 지 40년.</p><p>오랫만에 마음이 편하다. 그녀 곁으로 가는 것이 나의 마지막 바램이다.</p><p>나를 찾지 마라. 윤희의 바다로 간다.</p><p className="text-right">— 도하, 11월 14일 새벽</p>
        </div>}
    </div>
    <Say>11월 비 오는 새벽. 작가의 두꺼운 겨울 코트가 그대로 걸려 있다.</Say>
  </>;
}

/** Pencil rubbing: drag over the erased spot under the 11/12 line; the pressed-in letters come up. */
function Rubbing({ done, onReveal }: { done: boolean; onReveal: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [pts, setPts] = useState<[number, number][]>([]);
  const cells = useRef(new Set<number>());
  const fired = useRef(done);
  const on = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const add = (e: RPointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
    // a quick swipe sends few samples: fill the stroke in between so it rubs a continuous band
    const from = last.current ?? [x, y];
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], (y - from[1]) / 4) / 3));
    const add2: [number, number][] = [];
    for (let k = 1; k <= steps; k++) {
      const px = from[0] + ((x - from[0]) * k) / steps, py = from[1] + ((y - from[1]) * k) / steps;
      add2.push([px, py]);
      cells.current.add(Math.floor(Math.min(px, 99.9) / 10) + Math.floor(Math.min(py, 99.9) / 34) * 10);
    }
    last.current = [x, y];
    setPts((q) => [...q, ...add2].slice(-600));
    if (!fired.current && cells.current.size >= 14) { fired.current = true; play('clue'); onReveal(); }
  };
  return (
    <div className="my-1.5">
      <div ref={box} className="relative h-[52px] touch-none overflow-hidden rounded bg-[#efe6d2] ring-1 ring-[#c9b99a]"
        onPointerDown={(e) => { on.current = true; last.current = null; e.currentTarget.setPointerCapture(e.pointerId); add(e); }}
        onPointerMove={(e) => { if (on.current) add(e); }} onPointerUp={() => { on.current = false; }} onPointerCancel={() => { on.current = false; }}>
        {/* under: graphite with the pressed-in letters showing light; over: clean paper, holed where rubbed */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#6a6a70] font-serif text-[12.5px] font-bold leading-[17px] tracking-wide text-[#f4ead6]"><span>나를 찾지 마라. 윤희의 바다로 간다.</span><span>오랫만에 마음이 편하다.</span></div>
        {!done && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs><mask id="ms-rub"><rect width="100" height="100" fill="#fff" />{pts.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="26" fill="#000" />)}</mask></defs>
          <rect width="100" height="100" fill="#efe6d2" mask="url(#ms-rub)" />
          <path d="M 4 40 L 96 36 M 6 62 L 92 66" stroke="#d9cdb4" strokeWidth="6" opacity=".7" mask="url(#ms-rub)" />
        </svg>}
        {!done && pts.length === 0 && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11.5px] font-bold text-[#7a6a54]">✎ 눌린 자국 · 연필로 살살 문질러 본다</span>}
      </div>
    </div>
  );
}

/** The desk: the proof (page 99 is a little clock puzzle) and the author's laptop with a note stuck to it. */
function Desk(p: ZoomProps) {
  const [open, setOpen] = useState<'none' | 'proof' | 'laptop'>('none');
  // a side puzzle solved earlier (another visit, a reload): its card is still collected when shown here
  const history = p.reveals.laptop?.clues?.[0]?.id, clock = p.reveals.proof99?.clues?.[0]?.id;
  useEffect(() => { if (open === 'laptop' && history) p.collect([history]); if (open === 'proof' && clock) p.collect([clock]); }, [open, history, clock]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <ZoomPic spot="desk" className="mb-3 aspect-[2/1]" />
    <Paper>
      <p className="text-[12px] font-black text-[#d0473f]">『마지막 퍼즐』 교정지</p>
      <div className="mt-2 grid grid-cols-5 gap-1">{Array.from({ length: 10 }, (_, i) => <button key={i} type="button" disabled={i !== 8} onClick={() => setOpen(open === 'proof' ? 'none' : 'proof')}
        className={`flex aspect-square items-center justify-center rounded text-[11px] font-black ${i === 9 ? 'border-2 border-dashed border-[#d0473f] text-[#d0473f]' : i === 8 ? 'ms-press bg-[#ffe27a] text-[#2b2118] ring-2 ring-[#e0a43a]' : 'bg-[#e9dcc0] text-[#2b2118]/60'}`}>{91 + i}</button>)}</div>
      <p className="mt-3 text-[13px] font-bold">100번 자리에 작가의 메모: <i>“99번까지 다 됐다. 오랜만에 마음에 드는 원고. 마지막 문제는 독자가 채워 주는 것이 내 바람.”</i></p>
      <p className="mt-1 text-[13px] font-bold text-[#d0473f]">여백의 빨간 펜: “선생님, 이번 주까지! — 서”</p>
    </Paper>
    {open === 'proof' && <div className="ms-fade-up mt-3 rounded-2xl bg-[#fbf6ec] p-4 text-[#2b2118]">
      <p className="text-[12px] font-black text-[#7a6a54]">99번 · 시계 셈</p>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[17px] font-black">{['9 ◇ 5 = 02', '8 ◇ 8 = 04', '10 ◇ 10 = 08', '6 ◇ 6 = 00'].map((l) => <span key={l}>{l}</span>)}</div>
      <p className="mt-2 font-mono text-[17px] font-black text-[#b8292c]">( 8 ◇ 6 ) ( 7 ◇ 6 ) = □□□□</p>
      {p.solved.has('proof99') ? <p className="mt-2 text-[13px] font-black text-[#2f9e6a]">풀었다.{p.reveals.proof99?.clues?.[0]?.title ? ` ${p.reveals.proof99.clues[0].title}.` : ''}</p>
        : <div className="mt-3 rounded-2xl bg-[#231a14] p-3"><CodeLock spec={LOCK.proof99} wrongs={p.wrongs('proof99')} onSubmit={(c) => p.tryLock('proof99', c)} />
          <button type="button" onClick={() => p.onHint('proof99')} className="mx-auto block rounded-full bg-white/10 px-4 py-2 text-[12px] font-black text-[#ffd98a]">힌트 보기</button></div>}
    </div>}
    <button type="button" onClick={() => setOpen(open === 'laptop' ? 'none' : 'laptop')} className="ms-press mt-3 flex w-full items-center gap-3 rounded-2xl bg-[#2a2d36] p-3 text-left text-white ring-1 ring-white/10">
      <svg viewBox="0 0 60 40" className="h-10 w-14 shrink-0" aria-hidden><rect x="6" y="4" width="48" height="30" rx="2" fill="#3a3f4c" stroke="#111" /><rect x="0" y="34" width="60" height="4" rx="1" fill="#555b68" /><rect x="34" y="8" width="16" height="14" fill="#ffe27a" transform="rotate(4 42 15)" /></svg>
      <span><b className="block text-[14px]">작가의 노트북</b><span className="text-[11.5px] text-white/60">{p.solved.has('laptop') ? '열림' : '잠김 · 노란 쪽지가 붙어 있다'}</span></span>
    </button>
    {open === 'laptop' && <div className="ms-fade-up mt-3 rounded-2xl bg-[#1d2028] p-4 text-white">
      <div className="mx-auto w-fit rotate-[-2deg] bg-[#ffe27a] px-4 py-3 font-mono text-[16px] font-black text-[#3a2c0c] shadow-lg">
        <p>2 ☆ 3 = 01</p><p>3 ☆ 4 = 05</p><p>4 ☆ 5 = 11</p><p className="mt-1 text-[#b8292c]">비번 = (6☆9)(4☆6)</p>
      </div>
      {p.solved.has('laptop') ? <div className="ms-fade-up mt-3 overflow-hidden rounded-xl bg-white text-[#1d1d22]">
          <p className="flex items-center gap-1.5 bg-[#e9edf3] px-3 py-1.5 text-[11px] font-bold text-[#5a6b8a]"><span className="h-2 w-2 rounded-full bg-[#ff5f57]" /><span className="h-2 w-2 rounded-full bg-[#febc2e]" /><span className="h-2 w-2 rounded-full bg-[#28c840]" />방문 기록 · 11/12</p>
          {p.reveals.laptop?.clues?.[0]?.rows?.map(([a, b]) => <p key={a} className="flex gap-2 border-b border-black/5 px-3 py-1.5 text-[12.5px]"><span className="w-11 shrink-0 font-mono font-black text-[#5a6b8a]">{a}</span><b>{b}</b></p>)}
        </div>
        : <div className="mt-3"><CodeLock spec={LOCK.laptop} wrongs={p.wrongs('laptop')} onSubmit={(c) => p.tryLock('laptop', c)} />
          <button type="button" onClick={() => p.onHint('laptop')} className="mx-auto block rounded-full bg-white/10 px-4 py-2 text-[12px] font-black text-[#ffd98a]">힌트 보기</button></div>}
    </div>}
  </>;
}
