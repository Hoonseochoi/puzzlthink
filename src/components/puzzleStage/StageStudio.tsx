'use client';
// 작업실: 내 무대를 꾸미는 곳 (오너 12/28). 스킨 · 노트 · 노트패드를 따로 고르고, 위의 무대에서 바로 봐요. 잠긴 것도 눌러서 미리 볼 수 있어요. 아래에 소리 · 진동 · 박자.
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Lock } from 'lucide-react';
import { REWARDS, keyOf, type Slot } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import StageCover from './StageCover';
import StageTile from './StageTile';
import StageTiming from './StageTiming';
import { Demo } from './stageDemo';
import type { Look } from './stageDraw';
import { dropSheets } from './stageSheet';
import { canBuzz, getBuzz, getLook, getOpened, getTick, getTouch, getWins, setBuzz, setLook, setTick } from './stageStore';
import { StageIconStone, stageIconNameKey, type StageTier } from './StageIcons';
import { useRewardText } from './useRewardText';

const SLOTS = ['skin', 'note', 'pad'] as const satisfies readonly Slot[];
type Part = (typeof SLOTS)[number];

/** 움직이는 무대. 화면 밖으로 나가면 쉬고, 움직임을 줄인 기기에서는 한 장면만 그려요. */
function Preview({ song, look, fever }: { song: Song; look: Look; fever: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef({ look, fever });
  useEffect(() => { now.current = { look, fever }; });
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!, demo = new Demo(song), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, w = 1, h = 1, dpr = 1, seen = true, clock = 3, last = 0;
    const paint = () => demo.paint(g, w, h, dpr, still ? 4.42 : clock % demo.length, now.current.look, now.current.fever);
    const loop = (time: number) => { clock += last ? Math.min(0.05, (time - last) / 1000) : 0; last = time; paint(); raf = seen ? requestAnimationFrame(loop) : 0; };
    const ro = new ResizeObserver(() => { const b = el.getBoundingClientRect(); w = b.width; h = b.height; dpr = Math.min(2, window.devicePixelRatio || 1); el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); paint(); }); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !still) { last = 0; raf = requestAnimationFrame(loop); } }); io.observe(el);
    const again = still ? window.setInterval(paint, 400) : 0;
    return () => { seen = false; cancelAnimationFrame(raf); window.clearInterval(again); ro.disconnect(); io.disconnect(); };
  }, [song]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}

export default function StageStudio({ song, onPractice, onChange }: { song: Song; onPractice: () => void; onChange: () => void }) {
  const t = useTranslations('PuzzleStage'), ti = useTranslations('Icons'), text = useRewardText(), tick = getTick(), buzz = getBuzz();
  const [part, setPart] = useState<Part>('skin'), [fever, setFever] = useState(false);
  /** 잠긴 것을 미리 보는 중이면 그 이름표 */
  const [peek, setPeek] = useState<string | null>(null);
  const opened = getOpened(), wins = getWins(), look = getLook(), items = REWARDS.filter((r) => r.slot === part), shown = REWARDS.find((r) => r.slot === part && r.id === (peek ?? look[part]))!;
  useEffect(() => dropSheets, []);
  const pick = (id: string) => { if (!opened.has(`${part}:${id}`)) { setPeek(id); return; } setPeek(null); setLook({ ...look, [part]: id }); onChange(); };
  const row = (label: string, on: boolean, flip: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={() => { flip(); onChange(); }} className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 font-black shadow-sm">
      {label}<span aria-hidden className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-[#6a22b8]' : 'bg-black/20'}`}><i className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} /></span>
    </button>
  );
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-8 pt-7">
      <h1 className="text-[26px] font-black">{t('studio')}</h1>
      <p className="mt-1 text-pretty text-[15px] text-(--sub)">{t('rwLead')}</p>
      {/* 고르는 동안에만 무대가 위에 붙어 있어요. 아이콘과 설정으로 내려가면 같이 올라가요 */}
      <div>
      <div className="sticky top-2 z-20 mt-4 overflow-hidden rounded-2xl shadow-[0_10px_28px_rgba(30,12,60,.35)]" style={{ background: song.art.stage }}>
        <div role="img" aria-label={t('rwPreview')} className="relative h-[min(44dvh,380px)] w-full overflow-hidden">
          <StageCover song={song} size="bg" className="absolute left-1/2 top-1/2 h-auto min-h-full w-full max-w-none -translate-x-1/2 -translate-y-1/2" />
          <Preview song={song} look={{ ...look, ...(peek ? { [part]: peek } : {}) }} fever={fever} />
        </div>
        <div className="flex min-h-[60px] items-center gap-3 bg-[#1b1030] px-4 py-2 text-white">
          <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 font-black leading-tight">{peek && <Lock size={15} aria-label={t('rwLocked')} className="shrink-0 text-[#ffd45e]" />}{text.name(shown)}</p><p className={`mt-0.5 text-[13px] font-bold leading-snug ${peek ? 'text-[#ffd45e]' : 'text-white/70'}`}>{peek ? text.how(shown.need, wins) : t('rwUsing')}</p></div>
          <button type="button" aria-pressed={fever} onClick={() => setFever(!fever)} className={`h-11 shrink-0 rounded-xl px-3.5 text-sm font-black ${fever ? 'bg-[#ffd45e] text-[#1b1030]' : 'bg-white/15'}`}>{t(fever ? 'rwFeverOff' : 'rwFeverOn')}</button>
        </div>
      </div>
      <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm">
        {SLOTS.map((s) => { const all = REWARDS.filter((r) => r.slot === s), on = s === part; return <button key={s} type="button" role="tab" aria-selected={on} onClick={() => { setPart(s); setPeek(null); }} className={`flex h-12 flex-col items-center justify-center rounded-xl text-[15px] font-black leading-tight ${on ? 'bg-[#6a22b8] text-white' : ''}`}>{text.slot(s)}<span className={`text-[11px] font-bold tabular-nums ${on ? 'text-white/75' : 'text-(--sub)'}`}>{t('rwCount', { n: all.filter((r) => opened.has(keyOf(r))).length, all: all.length })}</span></button>; })}
      </div>
      <ul className={`mt-3 grid gap-2.5 ${part === 'skin' ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {items.map((r) => { const open = opened.has(keyOf(r)), using = open && look[part] === r.id, on = peek ? peek === r.id : using; return (
          <li key={keyOf(r)}>
            <button type="button" aria-pressed={using} onClick={() => pick(r.id)} className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border-[3px] bg-white text-left shadow-sm ${on ? 'border-[#6a22b8]' : 'border-transparent'}`}>
              <span className="relative block w-full"><StageTile slot={part} id={r.id} song={song} className={open ? '' : 'opacity-60'} />
                {(using || !open) && <span className={`absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full ${using ? 'bg-[#6a22b8] text-white' : 'bg-black/70 text-[#ffd45e]'}`}>{using ? <Check size={16} strokeWidth={3.5} aria-label={t('rwUsing')} /> : <Lock size={14} aria-label={t('rwLocked')} />}</span>}
              </span>
              <span className="block px-2 pb-2 pt-1.5"><b className="block text-[13px] font-black leading-tight">{text.name(r)}</b>{!open && <span className="mt-0.5 block text-pretty text-[11.5px] font-bold leading-snug text-(--sub)">{text.how(r.need, wins)}</span>}</span>
            </button>
          </li>); })}
      </ul>
      </div>
      <h2 className="mt-7 text-lg font-black">{t('rwIcon')}</h2>
      <p className="mt-0.5 text-pretty text-sm leading-relaxed text-(--sub)">{t('rwIconLead')}</p>
      <ul className="mt-2.5 grid grid-cols-2 gap-2.5">
        {REWARDS.filter((r) => r.slot === 'icon').map((r) => { const tier = r.id.slice(3) as StageTier, name = ti(stageIconNameKey(tier)); return (
          <li key={r.id} className="flex flex-col items-center rounded-2xl bg-white px-2 pb-3 pt-4 text-center shadow-sm"><StageIconStone id={`studio-${tier}`} name={name} size={72} tier={tier} /><b className="mt-2 text-[14px] font-black leading-tight">{name}</b><span className="mt-0.5 text-pretty text-[12px] font-bold leading-snug text-(--sub)">{text.how(r.need)}</span></li>); })}
      </ul>
      <h2 className="mt-7 text-lg font-black">{t('rwSettings')}</h2>
      <div className="mt-2.5 flex flex-col gap-2.5">
        {row(t('tick'), tick, () => setTick(!tick))}
        {canBuzz() && row(t('buzz'), buzz, () => { setBuzz(!buzz); if (!buzz) navigator.vibrate(12); })}
        <StageTiming value={getTouch()} onChange={onChange} onPractice={onPractice} />
      </div>
    </div>
  );
}
