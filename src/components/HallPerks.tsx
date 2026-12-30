"use client";

// 명예의 전당 특전 (owner 12/30): the member's tier (PerkHost keeps it for the page), the grand card that tells of it once at 100,
// 500 and 1,000 points, the banner over 누적 종합 랭킹, and the "+1 피스" line on a result screen. What each tier takes away is in
// src/lib/perks.ts. The card has no ad in it.
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Check, ChevronRight, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { getSupabase } from '@/lib/supabase';
import { isGamePath } from '@/lib/siteBus';
import { keepPerk, PERK_POINTS, perkEventOn, RESULT_EVENT, usePerk, type Perk, type PerkTier } from '@/lib/perks';
import { useNow } from '@/lib/useNow';
import { walletChanged } from '@/lib/pieceWallet';
import { useAuth } from './AuthProvider';
import { ICONS_CHECK_EVENT } from './IconUnlock';
import { Piece } from './CompetitionBoard';
import { PuzzlePiece } from './PuzzlePiece';
import { HpIconStone, type HpTier } from './HallPerkIcons';

type Stage = 100 | 500 | 1000;
const points = (n: number) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

export default function PerkHost() {
  const { user, ready } = useAuth();
  const path = usePathname();
  const [stage, setStage] = useState<Stage | null>(null);
  const [open, setOpen] = useState<Stage | null>(null);
  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    if (!user || !supabase) { keepPerk(null); return; }
    let alive = true;
    supabase.rpc('my_perks').then(({ data, error }) => {
      if (!alive || error || !data) return; // not known now: the kept copy stands
      const d = data as { score: number; tier: PerkTier; rank: number | null; notice: Stage | null };
      keepPerk({ u: user.id, tier: d.tier, score: Number(d.score), rank: d.rank });
      setStage(d.notice);
    });
    return () => { alive = false; };
  }, [user, ready]);

  // Never over a game, a timed test or another card: it waits for the next quiet moment.
  const busy = isGamePath(path) || path.startsWith('/job/') || path === '/recap';
  useEffect(() => {
    if (!stage || busy) return;
    const id = window.setInterval(() => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      window.clearInterval(id);
      getSupabase()?.rpc('mark_perk_seen', { p_stage: stage }).then(() => {});
      setOpen(stage); setStage(null);
    }, 1300);
    return () => window.clearInterval(id);
  }, [stage, busy]);

  const perk = usePerk();
  return (
    <>
      <PieceLine />
      {open && perk && createPortal(<PerkCard stage={open} perk={perk} onClose={() => setOpen(null)} />, document.body)}
    </>
  );
}

/** The stage's light: turning rays and falling gold dust, behind an icon. CSS only. */
function Glory({ tone }: { tone: 'gold' | 'prism' }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className={`hpk-rays ${tone === 'prism' ? 'hpk-prism' : ''}`} />
      {DUST.map(([x, s, dur, at]) => <i key={x} className="hpk-dust" style={{ left: `${x}%`, width: s, height: s, animationDuration: `${dur}s`, animationDelay: `${-at}s` }} />)}
    </span>
  );
}
const DUST: [number, number, number, number][] = [[6, 3, 7, 1], [15, 2, 9, 5], [24, 4, 8, 3], [33, 2, 6.5, 6], [44, 3, 9.5, 2], [55, 2, 7.5, 4], [64, 4, 8.5, 7], [73, 2, 6.8, 1.6], [83, 3, 9, 3.4], [94, 2, 7.8, 5.6]];

export function PerkCard({ stage, perk, onClose }: { stage: Stage; perk: Perk; onClose: () => void }) {
  const t = useTranslations('Perks');
  const en = useLocale() === 'en';
  const { nickname } = useAuth();
  const name = nickname ?? '';
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const lead: HpTier = stage === 1000 ? 1000 : 500;
  return (
    <div data-perk-card={stage} className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-contain bg-black/85 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="perk-title" onClick={onClose}>
      <style href="hall-perks" precedence="low">{CSS}</style>
      <div className="hall-pop relative my-auto w-full max-w-[392px]" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden className={`hpk-aura ${stage === 1000 ? 'hpk-aura-prism' : ''}`} />
        <div className="relative rounded-[6px] bg-[linear-gradient(160deg,#fff3c4,#b8862c_22%,#5c3c0c_48%,#e9c46a_74%,#fff3c4)] p-[2px]">
          <div className="relative overflow-hidden rounded-[5px] bg-[radial-gradient(110%_60%_at_50%_0%,#3b2a10_0%,#171008_52%,#0a0704_100%)] text-center text-[#f6ead0]">
            <span aria-hidden className="pointer-events-none absolute inset-[7px] z-10 border border-[#e8c77a]/35" />
            {['left-[3px] top-[3px]', 'right-[3px] top-[3px] rotate-90', 'bottom-[3px] right-[3px] rotate-180', 'bottom-[3px] left-[3px] -rotate-90'].map((c) => <Corner key={c} className={`absolute z-10 ${c}`} />)}
            <button type="button" onClick={onClose} aria-label={t('close')} className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center text-[#e8c77a]/70 hover:text-[#fff3c4]"><X size={18} /></button>

            <div className="relative px-6 pt-8">
              <Glory tone={stage === 1000 ? 'prism' : 'gold'} />
              <p className={`relative font-serif text-[11px] font-bold text-[#e8c77a] ${en ? 'tracking-[0.12em]' : 'tracking-[0.34em]'}`}>{t('kicker')}</p>
              {stage === 100 ? (
                <div className="relative mt-7 flex items-end justify-center gap-7"><HpIconStone id="pc500" name={t('name500')} size={92} tier={500} /><HpIconStone id="pc1000" name={t('name1000')} size={104} tier={1000} /></div>
              ) : (
                <div className="relative mt-6 flex justify-center"><HpIconStone id="pcl" name={t(`name${lead}`)} size={118} tier={lead} /></div>
              )}
              <h2 id="perk-title" className="hpk-title relative mt-5 break-keep text-balance font-serif text-[24px] font-black leading-[1.28] tracking-[-0.02em]">{t(`title${stage}`)}</h2>
              <Rule />
              <p className="relative mx-auto max-w-[300px] break-keep text-balance text-[13.5px] font-medium leading-[1.65] text-[#f6ead0]/85">{t.rich(`body${stage}`, { name, score: points(perk.score), b: (c) => <b className="font-black text-[#ffe9b0]">{c}</b> })}</p>
            </div>

            <div className="relative px-5 pb-5 pt-4">
              <ul className="space-y-2 text-left">{PERK_POINTS.map((p) => <Tier key={p} tier={p} score={perk.score} had={perk.tier} serif />)}</ul>
              <Progress perk={perk} />
              <Link href={{ pathname: '/records', hash: 'total' }} onClick={onClose} className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(180deg,#fff0bd,#e0ae45_55%,#b57d1d)] font-serif text-[16px] font-black text-[#2a1a04] shadow-[inset_0_1px_0_rgba(255,255,255,.8),0_10px_30px_rgba(224,174,69,.28)] transition hover:brightness-105">{t('enter')}<ArrowRight size={17} strokeWidth={2.6} /></Link>
              <button type="button" onClick={onClose} className="mt-1.5 h-10 w-full text-[12.5px] font-bold text-[#f6ead0]/55 hover:text-[#f6ead0]">{t('later')}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** On the 1,000-point perk: 「새해 이벤트 · 1/31까지」, then that it is over. */
function EventTag({ className = '' }: { className?: string }) {
  const t = useTranslations('Perks'), on = perkEventOn(useNow());
  return <span data-perk-event className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-[3px] text-[10.5px] font-black leading-none ${on ? 'bg-[linear-gradient(90deg,#ff4f7a,#ff9a3c)] text-white' : 'bg-white/15 text-white/70'} ${className}`}>{t(on ? 'eventTag' : 'eventOver')}</span>;
}

const Corner = ({ className }: { className: string }) => <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden className={className}><path d="M2 28 V8 Q2 2 8 2 H28 M7 22 V12 Q7 7 12 7 H22" fill="none" stroke="#e8c77a" strokeWidth="1.3" /><path d="M7 3.4 L10.6 7 L7 10.6 L3.4 7 Z" fill="#ffe9b0" /></svg>;
const Rule = () => <span aria-hidden className="relative mx-auto my-3 flex w-[210px] items-center gap-2"><i className="h-px flex-1 bg-gradient-to-r from-transparent to-[#e8c77a]" /><i className="h-1.5 w-1.5 rotate-45 bg-[#ffe9b0]" /><i className="h-px flex-1 bg-gradient-to-l from-transparent to-[#e8c77a]" /></span>;

/** One tier: its icon, its points, what it gives, and whether it is held. */
function Tier({ tier, score, had, serif = false }: { tier: HpTier; score: number; had: PerkTier; serif?: boolean }) {
  const t = useTranslations('Perks');
  const held = had >= (tier === 1000 ? 2 : 1);
  const prism = tier === 1000;
  return (
    <li className={`relative flex items-center gap-3 overflow-hidden rounded-[10px] border px-3 py-3 ${prism ? 'border-[#c98bff]/50 bg-[linear-gradient(110deg,rgba(120,50,220,.42),rgba(255,79,176,.2)_52%,rgba(63,140,255,.32))]' : 'border-[#e8c77a]/45 bg-[linear-gradient(110deg,rgba(214,150,30,.36),rgba(120,72,8,.2))]'}`}>
      <span className="shrink-0 pt-1.5"><HpIconStone id={`t${serif ? 'c' : 'b'}${tier}`} name={t(`name${tier}`)} size={54} tier={tier} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex min-h-[24px] items-center justify-between gap-2"><b className={`font-mono text-[17px] font-black ${prism ? 'text-white' : 'text-[#ffe08a]'}`}>{t('points', { n: tier.toLocaleString('en-US') })}</b>
          {held ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#ffe9b0] px-2 py-1 text-[10.5px] font-black text-[#2a1a04]"><Check size={11} strokeWidth={3.4} />{t('held')}</span>
            : score > 0 && <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-black text-white/60">{t('left', { n: points(Math.max(0, tier - score)) })}</span>}</span>
        <span className="mt-0.5 block break-keep text-[13.5px] font-black leading-[1.4] text-white">{t(`gift${tier}`)}</span>
        {prism && !held && <EventTag className="mt-1" />}
      </span>
    </li>
  );
}

/** My score on the way to 1,000. */
function Progress({ perk }: { perk: Perk }) {
  const t = useTranslations('Perks');
  if (perk.score <= 0) return null;
  return (
    <div className="mt-4">
      <p className="flex items-baseline justify-between text-[11.5px] font-bold text-white/60"><span>{t('mine')}</span><b className="font-mono text-[15px] font-black text-[#ffe9b0]">{points(perk.score)}</b></p>
      <span className="relative mt-1.5 block h-2.5 rounded-full bg-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,.5)]">
        <i className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#b57d1d,#ffe08a_60%,#ff8ad0)] shadow-[0_0_12px_rgba(255,205,90,.6)]" style={{ width: `${Math.max(2, Math.min(100, perk.score / 10))}%` }} />
        <i className="absolute -bottom-0.5 -top-0.5 left-1/2 w-[2px] bg-[#fff3c4]" />
      </span>
      <p className="mt-1 flex justify-between font-mono text-[10px] font-black text-white/45"><span>0</span><span>500</span><span>1,000</span></p>
    </div>
  );
}

/** Over 누적 종합 랭킹: the hall's gifts, in full light. */
export function HallPerksBanner() {
  const t = useTranslations('Perks');
  const en = useLocale() === 'en';
  const { user } = useAuth();
  const perk = usePerk(), on = perkEventOn(useNow());
  return (
    <section data-perk-banner className="relative mt-6 overflow-hidden rounded-[26px] p-[2.5px]">
      <style href="hall-perks" precedence="low">{CSS}</style>
      <span aria-hidden className="hpk-edge" />
      <div className="relative overflow-hidden rounded-[24px] bg-[radial-gradient(80%_70%_at_50%_0%,#7a4bff55,transparent_70%),radial-gradient(60%_60%_at_100%_100%,#ff4fb044,transparent_70%),linear-gradient(165deg,#2b1a4e,#171029_52%,#0c0818)] px-4 pb-5 pt-6 text-white sm:px-7">
        <Glory tone="prism" />
        <div className="relative text-center">
          <p className="text-[11px] font-black tracking-[0.2em] text-[#ffe08a]">{t(on ? 'eventKicker' : 'kicker')}</p>
          <h2 className={`hpk-title mt-1.5 break-keep font-black leading-[1.15] tracking-[-0.04em] ${en ? 'text-[25px] sm:text-[34px]' : 'text-[28px] sm:text-[38px]'}`}>{t('bannerTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md break-keep text-[13px] font-bold leading-5 text-white/75">{t('bannerDesc')}</p>
        </div>
        <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
          {PERK_POINTS.map((p) => {
            const prism = p === 1000, held = (perk?.tier ?? 0) >= (prism ? 2 : 1);
            return (
              <div key={p} className={`relative flex flex-col items-center rounded-[20px] border px-4 pb-4 pt-7 text-center ${prism ? 'border-[#d9a8ff]/60 bg-[linear-gradient(160deg,rgba(150,70,255,.4),rgba(255,79,176,.22)_50%,rgba(63,140,255,.36))]' : 'border-[#ffd36b]/60 bg-[linear-gradient(160deg,rgba(255,190,50,.36),rgba(140,80,0,.24))]'}`}>
                {held && <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-[#ffe9b0] px-2 py-1 text-[10.5px] font-black text-[#2a1a04]"><Check size={11} strokeWidth={3.4} />{t('held')}</span>}
                <HpIconStone id={`bn${p}`} name={t(`name${p}`)} size={116} tier={p} />
                <b className={`mt-3 font-mono text-[25px] font-black leading-none ${prism ? 'text-white' : 'text-[#ffe08a]'}`}>{t('points', { n: p.toLocaleString('en-US') })}</b>
                <span className="mt-1.5 break-keep text-[17px] font-black leading-snug tracking-[-0.02em]">{t(`gift${p}`)}</span>
                {prism && <EventTag className="mt-1.5" />}
                <span className="mt-1 text-[12px] font-bold text-white/65">{t('plusIcon', { name: t(`name${p}`) })}</span>
              </div>
            );
          })}
        </div>
        <div className="relative">
          {perk && <Progress perk={perk} />}
          {!user && <p className="mt-4 text-center text-[12px] font-bold text-white/60">{t('signIn')}</p>}
          <p className="mt-3 break-keep text-center text-[11.5px] font-bold leading-[1.6] text-white/55">{on && <span className="mb-1 block text-[#ffe9b0]">{t('eventNote')}</span>}{t('forever')}</p>
        </div>
      </div>
    </section>
  );
}

/** Over the AI hall of fame in 기록실: one line of the same light that opens the hall's tab. */
export function HallPerksStrip({ onOpen }: { onOpen: () => void }) {
  const t = useTranslations('Perks'), on = perkEventOn(useNow());
  return (
    <button type="button" data-perk-strip onClick={onOpen} className="relative mt-6 block w-full overflow-hidden rounded-[20px] p-[2px] text-left transition active:scale-[.99]">
      <style href="hall-perks" precedence="low">{CSS}</style>
      <span aria-hidden className="hpk-edge" />
      <span className="relative flex items-center gap-3 overflow-hidden rounded-[18px] bg-[linear-gradient(110deg,#3a2210,#2a1650_55%,#1a1040)] px-3.5 py-3 text-white">
        <span className="flex shrink-0 items-center pt-1"><HpIconStone id="st500" name="" size={42} tier={500} /><span className="-ml-1.5"><HpIconStone id="st1000" name="" size={46} tier={1000} /></span></span>
        <span className="min-w-0 flex-1"><b className="hpk-title block break-keep text-[16px] font-black leading-tight tracking-[-0.03em] sm:text-[19px]">{t('bannerTitle')}</b><span className="mt-0.5 block break-keep text-[11.5px] font-bold leading-4 text-white/70">{t(on ? 'strip' : 'stripOver')}</span></span>
        <ChevronRight size={18} className="shrink-0 text-[#ffe08a]" />
      </span>
    </button>
  );
}

type Grant = { kind: string; id: number; amount: number; nth?: number; cap?: number };
type Puzzle = { game: string; n: number; nth: number; cap: number };

/** "+1 피스 · 오늘 3/10" or "+1 퍼즐피스 · 오늘 3/5" at the top of a result screen when this game has just paid (piece_grants win:…, puzzle_pieces). */
function PieceLine() {
  const t = useTranslations('Perks');
  const { user } = useAuth();
  const [got, setGot] = useState<{ n: number; nth: number; cap: number; puzzle: boolean } | null>(null);
  const look = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const [a, b] = await Promise.all([supabase.rpc('my_piece_news'), supabase.rpc('take_puzzle_piece_news')]);
    const rows = (Array.isArray(a.data) ? (a.data as Grant[]) : []).filter((g) => /^win:/.test(g.kind)), puzzles = Array.isArray(b.data) ? (b.data as Puzzle[]) : [];
    if (rows.length) supabase.rpc('mark_piece_news_seen', { p_periods: [], p_grants: rows.map((g) => g.id) }).then(() => walletChanged());
    const last = puzzles.at(-1), win = rows.at(-1);
    if (last) setGot({ n: last.n, nth: last.nth, cap: last.cap, puzzle: true });
    else if (win) setGot({ n: win.amount, nth: win.nth ?? 1, cap: win.cap ?? 1, puzzle: false });
  }, []);
  useEffect(() => {
    if (!user) return;
    let id = 0;
    const on = () => { window.clearTimeout(id); id = window.setTimeout(look, 1800); }; // the result is saved while its screen opens
    window.addEventListener(RESULT_EVENT, on); window.addEventListener(ICONS_CHECK_EVENT, on);
    return () => { window.clearTimeout(id); window.removeEventListener(RESULT_EVENT, on); window.removeEventListener(ICONS_CHECK_EVENT, on); };
  }, [user, look]);
  useEffect(() => { if (!got) return; const id = window.setTimeout(() => setGot(null), 4200); return () => window.clearTimeout(id); }, [got]);
  if (!got) return null;
  return createPortal(
    <div role="status" data-piece-line className="pointer-events-none fixed inset-x-0 top-[max(10px,env(safe-area-inset-top))] z-[125] flex justify-center px-4">
      <style href="hall-perks" precedence="low">{CSS}</style>
      <span className={`hpk-line flex items-center gap-2 rounded-full border py-2 pl-3.5 pr-4 text-[13px] font-black ${got.puzzle ? 'border-[#d3baff]/70 bg-[linear-gradient(110deg,#2a1063,#6a34d6_55%,#2a1063)] text-[#f1e6ff] shadow-[0_8px_30px_rgba(0,0,0,.45),0_0_22px_rgba(160,107,255,.5)]' : 'border-[#ffe08a]/70 bg-[linear-gradient(110deg,#3a2708,#6a4711_55%,#3a2708)] text-[#fff3c4] shadow-[0_8px_30px_rgba(0,0,0,.45),0_0_22px_rgba(255,205,90,.4)]'}`}>
        {got.puzzle ? <PuzzlePiece size={17} /> : <Piece size={14} />}{t(got.puzzle ? 'gotPuzzle' : 'gotWin', { n: got.n })}{got.cap > 1 && <span className="font-mono text-[11.5px] opacity-75">{t('gotToday', { nth: got.nth, cap: got.cap })}</span>}
      </span>
    </div>, document.body);
}

const CSS = `
.hpk-aura{position:absolute;inset:-26px;border-radius:60px;background:radial-gradient(closest-side,rgba(255,200,90,.55),transparent);filter:blur(22px);animation:hpk-breathe 4s ease-in-out infinite alternate}
.hpk-aura-prism{background:conic-gradient(#ff4fb0,#ffb03a,#ffe95c,#5cf0a8,#45c8ff,#8b6bff,#ff4fb0)}
@keyframes hpk-breathe{from{opacity:.35}to{opacity:.7}}
.hpk-edge{position:absolute;left:50%;top:50%;width:1500px;height:1500px;margin:-750px 0 0 -750px;background:conic-gradient(#ffe95c,#ff9a3c,#ff4fb0,#8b6bff,#45c8ff,#5cf0a8,#ffe95c);animation:hpk-spin 9s linear infinite}
@keyframes hpk-spin{to{transform:rotate(360deg)}}
.hpk-rays{position:absolute;left:50%;top:128px;width:1000px;height:1000px;margin:-500px 0 0 -500px;opacity:.5;background:repeating-conic-gradient(rgba(255,214,120,.42) 0 4deg,transparent 4deg 15deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,transparent 58%);mask-image:radial-gradient(closest-side,#000 6%,transparent 58%);animation:hpk-spin 90s linear infinite}
.hpk-prism{opacity:.55;background:repeating-conic-gradient(rgba(255,79,176,.42) 0 4deg,transparent 4deg 12deg,rgba(255,224,122,.46) 12deg 16deg,transparent 16deg 24deg,rgba(69,200,255,.42) 24deg 28deg,transparent 28deg 36deg)}
.hpk-dust{position:absolute;top:-8px;border-radius:50%;background:#ffe9b0;box-shadow:0 0 6px #ffd36b;opacity:0;animation:hpk-dust linear infinite}
@keyframes hpk-dust{0%{transform:translateY(0);opacity:0}15%{opacity:.9}80%{opacity:.5}100%{transform:translateY(440px);opacity:0}}
.hpk-title{background:linear-gradient(100deg,#fff6d8 0%,#ffd76a 22%,#fffdf2 42%,#f0b13c 60%,#fff3c4 80%,#ffd76a 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:hpk-shine 7s linear infinite}
@keyframes hpk-shine{to{background-position:-220% 0}}
.hpk-line{animation:hpk-line 4.2s cubic-bezier(.2,.9,.3,1) both}
@keyframes hpk-line{0%{transform:translateY(-40px) scale(.9);opacity:0}9%{transform:none;opacity:1}88%{transform:none;opacity:1}100%{transform:translateY(-16px);opacity:0}}
@media (prefers-reduced-motion:reduce){.hpk-aura,.hpk-edge,.hpk-rays,.hpk-title{animation:none}.hpk-dust{display:none}.hpk-line{animation-timing-function:step-end}}`;
