"use client";

// 퍼즐 크라임 replay rewards (20271215500000_missing_study_rewards.sql): the 탐정 등급 seal and its breakdown, the
// five-slot ending collection, and the 기록 panel shown on the entry page and from the in-game menu. The server works
// out every grade and slot; an unseen ending comes without its id or title, so nothing here can spoil one.
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, LogIn, MessageSquareQuote, Search, Sparkles, Trophy, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { DETECTIVE_GRADES, DETECTIVE_RANKS, detectiveNameKey } from '@/components/DetectiveIcons';
import { mansionNameKey, type MansionTier } from '@/components/MansionIcons';
import { contestNameKey, type ContestTier } from '@/components/ContestIcons';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { dropLayer, pushLayer } from '@/lib/backStack';
import { ReviewSheet } from './Reviews';
import { type EndingSlot, type Grade, type GradeNeed, type MsCollection, type MsGrade, type MsGradeLimits, type MsRecords, clock, msRecords } from '@/lib/missingStudy/client';

export const GRADE_LOOK: Record<Grade, { fill: string; ring: string; ink: string; glow: string }> = {
  S: { fill: '#f5cf4a', ring: '#a8740c', ink: '#3a2606', glow: 'rgba(245,207,74,.55)' },
  A: { fill: '#9fc4ff', ring: '#2f62d8', ink: '#0f2456', glow: 'rgba(159,196,255,.45)' },
  B: { fill: '#8fe0b8', ring: '#2f9e6a', ink: '#0c3a24', glow: 'rgba(143,224,184,.35)' },
  C: { fill: '#d8c8b4', ring: '#7a6a54', ink: '#3a2c22', glow: 'rgba(216,200,180,.25)' },
};

/** A round rubber stamp with the grade letter. */
export function GradeSeal({ grade, size = 64, stamp }: { grade: Grade; size?: number; stamp?: boolean }) {
  const k = GRADE_LOOK[grade];
  const t = useTranslations('PuzzleCrimeRecords');
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${stamp ? 'ms-stamp' : ''}`} style={{ width: size, height: size, background: k.fill, boxShadow: `0 0 0 ${Math.max(2, size / 22)}px ${k.ring}, 0 0 ${size / 2.5}px ${k.glow}`, transform: stamp ? 'rotate(-8deg)' : undefined }} aria-label={t('gradeSeal', { grade })}>
      <span className="absolute rounded-full" style={{ inset: size / 10, border: `${Math.max(1, size / 40)}px dashed ${k.ring}`, opacity: 0.55 }} />
      <span className="font-serif font-black leading-none" style={{ fontSize: size * 0.56, color: k.ink }}>{grade}</span>
    </span>
  );
}

/** "힌트 0 · 엿보기 0 · 오답 1 · 31분" */
export function gradeLine(g: MsGrade) {
  return `힌트 ${g.hints} · 엿보기 ${g.peeks} · 오답 ${g.wrongs} · ${Math.max(1, Math.round(g.time_ms / 60000))}분`;
}
/** What a run still lacks, worded with the numbers it was actually graded against. The codes name the KIND of gap;
 *  the number comes from the run, because a longer case is held to its own limits. With none given, every line reads
 *  exactly as it always has. */
export function gradeNeedText(n: GradeNeed, limits?: MsGradeLimits): string {
  const L = limits;
  if (!L) return GRADE_NEED[n];
  if (n === 'bonus' && L.bonus_label) return L.bonus_label;
  if (n === 'help0' && L.s_help != null) return L.s_help === 0 ? GRADE_NEED.help0 : `힌트·엿보기 ${L.s_help}개 이하`;
  if (n === 'wrongs3' && L.s_wrongs != null) return `오답 ${L.s_wrongs}번 이하`;
  if (n === 'time45' && L.s_min != null) return `${L.s_min}분 이내`;
  if (n === 'help3' && L.a_help != null) return `힌트·엿보기 ${L.a_help}개 이하`;
  if (n === 'time75' && L.a_min != null) return `${L.a_min}분 이내`;
  return GRADE_NEED[n];
}
export const GRADE_NEED: Record<GradeNeed, string> = {
  true: 'TRUE END', bonus: '보너스(서랍)까지 증명', culprit: '진범 지목', help0: '힌트·엿보기 0',
  help3: '힌트·엿보기 3개 이하', help5: '힌트·엿보기 5개 이하', wrongs3: '오답 3번 이하', time45: '45분 이내', time75: '75분 이내', map80: '관계도 80%',
};
/** The grade letters, top first; their rules are the PuzzleCrimeRecords rule{S,A,B,C} messages (= ms_grade in the migration). */
export const GRADES: Grade[] = ['S', 'A', 'B', 'C'];

const SLOT_TONE = (s: EndingSlot) => s.sub.startsWith('TRUE') ? '#ffd98a' : s.sub.startsWith('NORMAL') ? '#9fc4ff' : '#ff9a9a';

/** The episode's endings (EP.1 five, EP.2 seven): seen ones with their title, unseen ones as silhouettes. `current`
 *  marks this run's ending. Up to five sit in one row; more go in two rows. */
export function EndingShelf({ collection, current, fresh, light }: { collection: MsCollection; current?: string | null; fresh?: boolean; light?: boolean }) {
  const n = collection.slots.length;
  const t = useTranslations('PuzzleCrimeRecords');
  return (
    <ol className={`grid gap-1.5 ${n > 5 ? 'grid-cols-4' : 'grid-cols-5'}`}>
      {collection.slots.map((s, i) => {
        const tone = SLOT_TONE(s);
        const here = !!current && s.id === current;
        return (
          <li key={i} className={`relative flex min-h-[86px] flex-col items-center justify-start overflow-hidden rounded-xl px-1 pb-1.5 pt-2 text-center ${s.seen ? (light ? 'bg-white ring-1 ring-black/10' : 'bg-white/10 ring-1 ring-white/15') : light ? 'bg-black/[0.06]' : 'bg-black/30 ring-1 ring-white/5'}`}
            style={here ? { boxShadow: `0 0 0 2px ${tone}` } : undefined} aria-label={s.seen ? `${s.sub} ${s.title ?? ''}` : t('unseen', { sub: s.sub })}>
            {here && fresh && <span className="absolute right-0.5 top-0.5 rounded-full bg-[#d0473f] px-1 text-[8px] font-black leading-[13px] text-white">NEW</span>}
            {s.seen ? <>
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-black" style={{ background: tone, color: '#2b2118' }}>{s.bonus ? <Sparkles size={15} /> : i + 1}</span>
              <span className="mt-1 text-[8.5px] font-black tracking-wide" style={{ color: light ? '#8a5c12' : tone }}>{s.sub.replace(' END', '')}</span>
              <span className={`mt-0.5 line-clamp-2 break-keep text-[10px] font-black leading-tight ${light ? 'text-[#2b2118]' : 'text-[#f3e7d0]'}`}>{s.title}</span>
            </> : <>
              {/* silhouette: a closed case folder */}
              <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden className={light ? 'text-black/25' : 'text-white/20'}>
                <path d="M4 9 h9 l2.5 2.5 H28 V26 H4 Z" fill="currentColor" />
                <text x="16" y="23" fontSize="10" fontWeight="900" textAnchor="middle" fill={light ? '#f9f2e4' : '#140f0b'}>?</text>
              </svg>
              <span className={`mt-1 text-[8.5px] font-black tracking-wide ${light ? 'text-black/35' : 'text-white/30'}`}>{s.sub.replace(' END', '')}</span>
              <span className={`mt-0.5 text-[10px] font-black ${light ? 'text-black/30' : 'text-white/25'}`}>???</span>
            </>}
          </li>
        );
      })}
    </ol>
  );
}

// ── 기록 panel ────────────────────────────────────────────────────────────────────────────────────────────────────

const EMPTY: MsCollection = { seen: 0, total: 5, slots: ['TRUE END', 'NORMAL END', 'BAD END', 'BAD END', 'BAD END'].map((sub) => ({ id: null, sub, title: null, seen: false, bonus: false })) };

function useRecords() {
  const { user, ready } = useAuth();
  const [rec, setRec] = useState<MsRecords | null>(null);
  const { id: episode } = useEpisode();
  const locale = useLocale();
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    msRecords(episode, locale === 'en' ? 'en' : 'ko').then(({ data }) => { if (alive) setRec(data ?? { member: !!user, collection: null, runs: 0, best: null, first: null, icons: [] }); });
    return () => { alive = false; };
  }, [ready, user?.id, episode, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  return rec;
}

/** The records card: ending collection, best grade, first (ranked) run and the detective icons. */
export function RecordsBody({ rec }: { rec: MsRecords | null }) {
  const t = useTranslations('PuzzleCrimeRecords');
  const ti = useTranslations('Icons');
  const { signIn } = useAuth();
  const col = rec?.collection ?? EMPTY;
  const [review, setReview] = useState(false);
  // EP.2 (pm-*, MansionIcons) and EP.3 (pg-*, ContestIcons) have their own icon sets on the same four steps: clear → TRUE END → grade → ranking
  const ep = useEpisode().id;
  const pre = ep === 'ep2' ? 'pm' : ep === 'ep3' ? 'pg' : 'pc';
  const tierName = (tier: string) => ti(ep === 'ep2' ? mansionNameKey(tier as MansionTier) : ep === 'ep3' ? contestNameKey(tier as ContestTier) : detectiveNameKey(tier as Parameters<typeof detectiveNameKey>[0]));
  return (
    <div className="text-[#f3e7d0]">
      <div className="flex items-baseline justify-between">
        <p className="text-[12px] font-black tracking-[0.14em] text-[#ffd98a]">{t('endings')}</p>
        <p className="font-mono text-[15px] font-black">{col.seen}<span className="text-white/40"> / {col.total}</span></p>
      </div>
      <div className="mt-2"><EndingShelf collection={col} /></div>
      {rec && !rec.member && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2.5">
          <p className="min-w-0 flex-1 break-keep text-[12px] font-bold text-white/70">{t('guest')}</p>
          <button type="button" onClick={() => signIn()} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[12px] font-black text-[#17201e]"><LogIn size={13} />{t('signIn')}</button>
        </div>
      )}
      {rec?.member && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/[.06] p-2.5">
            {rec.best ? <GradeSeal grade={rec.best.grade} size={40} /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[15px] font-black text-white/30">-</span>}
            <div className="min-w-0">
              <p className="text-[10.5px] font-black text-white/50">{t('best')}</p>
              {rec.best ? <p className="font-mono text-[13px] font-black leading-tight">{rec.best.score}<span className="block text-[10.5px] text-white/50">{clock(rec.best.time_ms)}</span></p> : <p className="text-[12px] font-black">{t('none')}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-white/[.06] p-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e0a43a]/20 text-[#ffd98a]"><Trophy size={18} /></span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-black text-white/50">{t('first')}</p>
              <p className="font-mono text-[13px] font-black leading-tight">{rec.first ? t('rank', { n: rec.first.rank, grade: rec.first.grade }) : t('none')}</p>
            </div>
          </div>
        </div>
      )}
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/[.06] p-2.5">
        {/* the clear and TRUE END icons, the grade icon (one, from the first run) and the ranking place held now */}
        <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
          {([['clear', 'needClear'], ['true', 'needTrue'], [DETECTIVE_GRADES.find((g) => rec?.icons.includes(`${pre}-${g}`)) ?? 's', 'needGrade'],
            [DETECTIVE_RANKS.find((g) => rec?.icons.includes(`${pre}-${g}`)) ?? 'r1', 'needRank']] as const).map(([tier, need]) => {
            const icon = `${pre}-${tier}`, mine = !!rec?.icons.includes(icon), name = tierName(tier);
            return <span key={need} className={`flex min-w-0 flex-col items-center gap-0.5 text-center ${mine ? '' : 'opacity-35 grayscale'}`} title={name}>
              <Stone name="" size={36} icon={icon} />
              <span className="line-clamp-2 break-keep text-[10px] font-black leading-tight">{mine ? name : need === 'needTrue' ? 'TRUE END' : t(need !== 'needClear' ? need : ep === 'ep2' ? 'needClear2' : ep === 'ep3' ? 'needClear3' : need)}</span>
            </span>;
          })}
        </div>
        <Link href="/icons" className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label={t('allIcons')}><ArrowRight size={15} /></Link>
      </div>
      {rec?.member && rec.runs > 0 && <div className="mt-2 flex items-center justify-between gap-2">
        {/* the review asked for at the ending, reachable again */}
        <button type="button" onClick={() => setReview(true)} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-black text-[#ffd98a]"><MessageSquareQuote size={13} />{t('review')}</button>
        <p className="text-[10.5px] font-bold text-white/40">{t('runs', { n: rec.runs })}</p>
      </div>}
      {review && <ReviewSheet onClose={() => setReview(false)} />}
    </div>
  );
}

/** The grade rule's message key for this episode (EP.2 grades with its relationship map: ms_grade). */
function useRuleKey() {
  const ep2 = useEpisode().id === 'ep2';
  return (g: Grade) => `rule${g}${ep2 ? '2' : ''}` as const;
}

/** On the entry page, under the intro: the player's 퍼즐 크라임 records. */
export function CrimeRecordsCard() {
  const t = useTranslations('PuzzleCrimeRecords');
  const rec = useRecords();
  const rule = useRuleKey();
  return (
    <section className="mt-5 rounded-2xl border border-[#e0a43a]/30 bg-[#140f0b]/85 p-4 sm:p-5" aria-label={t('title')}>
      <h3 className="mb-3 flex items-center gap-1.5 text-[15px] font-black text-white"><Search size={16} className="text-[#ffd98a]" />{t('title')}</h3>
      <RecordsBody rec={rec} />
      <details className="mt-3 rounded-xl bg-white/[.04] px-3 py-2 text-[#f3e7d0]">
        <summary className="cursor-pointer text-[11.5px] font-black text-white/60">{t('rules')}</summary>
        <ul className="mt-2 space-y-1.5 pb-1">{GRADES.map((g) => <li key={g} className="flex items-center gap-2 text-[11.5px] font-bold text-white/70"><GradeSeal grade={g} size={20} /><span className="break-keep">{t(rule(g))}</span></li>)}</ul>
      </details>
    </section>
  );
}

/** The same records as a sheet, from the in-game menu. */
export const RecordsIcon = Search;

export function RecordsSheet({ onClose }: { onClose: () => void }) {
  const t = useTranslations('PuzzleCrimeRecords');
  const rec = useRecords();
  const rule = useRuleKey();
  // its own entry on the shared back stack: the system back gesture closes the sheet, not the game
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const id = pushLayer(() => close.current());
    return () => dropLayer(id);
  }, []);
  return <div className="fixed inset-0 z-[97] flex items-end justify-center bg-black/70" onClick={onClose}>
    <div className="ms-sheet max-h-[85dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[17px] font-black text-[#f3e7d0]"><Search size={18} className="text-[#ffd98a]" />{t('title')}</p>
        <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#f3e7d0]" aria-label={t('close')}><X size={17} /></button>
      </div>
      <RecordsBody rec={rec} />
      <ul className="mt-3 space-y-1.5 rounded-xl bg-white/[.04] p-3">{GRADES.map((g) => <li key={g} className="flex items-center gap-2 text-[11.5px] font-bold text-[#f3e7d0]/70"><GradeSeal grade={g} size={20} /><span className="break-keep">{t(rule(g))}</span></li>)}</ul>
    </div>
  </div>;
}
