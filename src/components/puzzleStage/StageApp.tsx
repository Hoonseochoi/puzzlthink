"use client";

// 퍼즐스테이지 시험판: 음반 한 장, 세 난이도, 돌과 이음돌. 밝은 첫 화면 → 박자 맞추기(처음 한 번) → 무대 → 결과.
import { useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Judge, Outcome } from '@/lib/stage/play';
import { fallOf, ratingOf } from '@/lib/stage/level';
import { DIFFS, DIFF_EN, DIFF_KO, SONGS, notesOf } from '@/lib/stage/songs';
import { outLag, unlock } from './stageAudio';
import StageAdSpace from './StageAdSpace';
import StageCalibrate from './StageCalibrate';
import StageCover from './StageCover';
import StagePlay from './StagePlay';
import StageRating from './StageRating';
import { getBest, getDiff, getTick, getTouch, keepBest, setDiff, setTick, setTouch } from './stageStore';

const song = SONGS[0];
/** 어긋난 가운뎃값이 이보다 크면 고쳐 주겠다고 물어요 (ms). */
const WORTH_FIXING = 12;
/** 밝은 화면의 색은 음반에서 와요. */
const paint = Object.fromEntries(Object.entries(song.art).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;
const never = () => () => {};
const pct = (acc: number) => `${(Math.floor(acc * 10000) / 100).toFixed(2)}%`;

/** PC: 화면 오른쪽 한 줄은 어느 화면에서든 광고 자리예요 (오너 12/28). 화면이 바뀌어도 그대로 있어서 정식 때 광고를 다시 부르지 않고, 레일과는 150px 넘게 떨어져요. */
const WIDE_PAD = '[@media(min-width:1180px)_and_(pointer:fine)]:pr-[324px]', WIDE_HIDE = '[@media(min-width:1180px)_and_(pointer:fine)]:hidden';
function SideAd({ dark }: { dark: boolean }) {
  return (
    <aside className={`fixed inset-y-0 right-0 z-[10000] hidden w-[324px] items-center justify-center [@media(min-width:1180px)_and_(pointer:fine)]:flex ${dark ? 'bg-[#07090f]' : 'bg-white/45'}`}>
      <StageAdSpace dark={dark} size="w-[300px] h-[250px] [@media(min-height:680px)]:h-[600px]" className="flex" />
    </aside>
  );
}

export default function StageApp() {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en';
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [screen, setScreen] = useState<'home' | 'cal' | 'play' | 'result'>('home');
  const [thenPlay, setThenPlay] = useState(false);
  const [out, setOut] = useState<{ o: Outcome; best: boolean; fixed: boolean; /** 이 판에 쓴 보정값과 기기가 알려 준 소리 지연 (ms) */ touch: number; lag: number } | null>(null);
  const [, redraw] = useState(0);
  const diff = ready ? getDiff() : 'normal', KEY = `${song.id}:${diff}`;
  const name = ko ? song.ko.title : song.en.title, level = ko ? DIFF_KO[diff] : DIFF_EN[diff];

  // 무대로 가는 버튼은 모두 여기로: 누른 순간에 소리를 열어요.
  const go = () => { void unlock(); if (getTouch() === null) { setThenPlay(true); setScreen('cal'); } else setScreen('play'); };
  const home = () => { setScreen('home'); window.scrollTo(0, 0); };

  if (screen === 'play') return <><StagePlay song={song} diff={diff} onQuit={home} onEnd={(o) => { setOut({ o, best: keepBest(KEY, { score: o.score, acc: o.acc, grade: o.grade }), fixed: false, touch: getTouch() ?? 0, lag: Math.round(outLag() * 1000) }); setScreen('result'); }} /><SideAd dark /></>;

  const shell = (body: React.ReactNode) => <><main className={`min-h-[100dvh] break-keep bg-gradient-to-b from-(--sky) via-(--paper) to-(--sand) text-(--ink) ${WIDE_PAD}`} style={paint}>{body}</main><SideAd dark={false} /></>;
  if (screen === 'cal') return shell(<StageCalibrate onCancel={home} onDone={() => { if (thenPlay) { void unlock(); setThenPlay(false); setScreen('play'); } else home(); }} />);

  if (screen === 'result' && out) {
    const { o } = out, rows: [Judge, string][] = [['perfect', '#12805a'], ['great', '#1f63b8'], ['good', '#9a6a00'], ['miss', '#c22b55']], off = Math.round(o.off), avg = Math.round(o.avg);
    const label = { perfect: t('jPerfect'), great: t('jGreat'), good: t('jGood'), miss: t('jMiss') };
    return shell(
      <div className="mx-auto w-full max-w-md px-5 pb-10 pt-8 text-center">
        <StageCover song={song} className="mx-auto block w-28 rounded-xl shadow-lg" />
        <p className="mt-3 text-sm font-bold text-(--sub)">{name} · {level}</p>
        <p className="mt-3 text-8xl font-black leading-none text-(--main)">{o.grade}</p>
        <p className="mt-3 text-3xl font-black tabular-nums">{o.score.toLocaleString('en-US')}</p>
        <p className="mt-1 font-bold tabular-nums text-(--sub)">{pct(o.acc)}{out.best && <span className="ml-2 text-(--main)">{t('newBest')}</span>}</p>
        <StageAdSpace size="h-[250px] w-[min(300px,calc(100vw-24px))]" className={`mt-4 flex pb-4 ${WIDE_HIDE}`} />
        <div className="mt-1 flex gap-2.5 [@media(min-width:1180px)_and_(pointer:fine)]:mt-5"><button type="button" onClick={go} className="h-14 flex-1 rounded-2xl bg-(--main) text-lg font-black text-white">{t('again')}</button><button type="button" onClick={home} className="h-14 flex-1 rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t('toHome')}</button></div>
        <dl className="mt-5 overflow-hidden rounded-2xl bg-white text-left font-bold shadow-sm">
          {rows.map(([j, c]) => <div key={j} className="flex justify-between border-b border-(--paper) px-4 py-2.5"><dt style={{ color: c }}>{label[j]}</dt><dd className="tabular-nums">{o.tally[j]}</dd></div>)}
          <div className="flex justify-between border-b border-(--paper) px-4 py-2.5"><dt>{t('maxCombo')}</dt><dd className="tabular-nums">{o.maxCombo}</dd></div>
          <div className="flex justify-between px-4 py-2.5"><dt>{t('fastSlow')}</dt><dd className="tabular-nums">{o.fast} / {o.slow}</dd></div>
        </dl>
        {/* 시험판: 손맛이 이상할 때 이 화면 한 장이면 까닭을 찾을 수 있게 */}
        <dl className="mt-3 overflow-hidden rounded-2xl bg-white/70 text-left text-sm font-bold text-(--sub)">
          {[[t('avgOff'), t(avg < 0 ? 'msFast' : avg > 0 ? 'msSlow' : 'msEven', { ms: Math.abs(avg) })], [t('calValue'), `${out.touch}ms`], [t('noteSpeed'), t('seconds', { n: fallOf(song.bpm, diff).toFixed(2) })], [t('soundLag'), `${out.lag}ms`]].map(([k, v]) => <div key={k} className="flex justify-between px-4 py-1.5"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
        </dl>
        {o.fast + o.slow + o.tally.perfect >= 50 && Math.abs(off) >= WORTH_FIXING && (
          <div className="mt-3 rounded-2xl bg-(--soft) px-4 py-3 text-left text-sm leading-relaxed">
            {out.fixed ? t('fixDone') : <><p>{t(off < 0 ? 'fixFast' : 'fixSlow', { ms: Math.abs(off) })}</p><button type="button" onClick={() => { setTouch((getTouch() ?? 0) + off); setOut({ ...out, fixed: true }); }} className="mt-2 h-11 w-full rounded-xl bg-(--cool) font-black text-white">{t('fix')}</button></>}
          </div>
        )}
      </div>);
  }

  const best = ready ? getBest(KEY) : null, tick = ready ? getTick() : true, touch = ready ? getTouch() : null;
  return shell(
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-6">
      <h1 className="text-[28px] font-black leading-tight">{t('title')} <span className="ml-1 rounded-full bg-(--main) px-2.5 py-1 align-middle text-xs text-white">{t('trial')}</span></h1>
      <p className="mt-1 text-[15px] text-(--sub)">{t('lead')}</p>
      <section className="mt-5 rounded-3xl bg-white p-5 shadow-[0_10px_30px_rgba(120,70,30,.14)]">
        <div className="relative mx-auto mr-auto w-[72%]">
          <div aria-hidden className="absolute inset-y-[4%] left-[34%] aspect-square rounded-full bg-[repeating-radial-gradient(circle,#2b2b2e_0_3px,#161618_3px_6px)]" />
          <StageCover song={song} className="relative block w-[82%] rounded-xl shadow-lg" />
        </div>
        <h2 className="mt-4 text-xl font-black">{name}</h2>
        <p className="text-sm font-bold text-(--sub)">{song.bpm} BPM · {Math.floor(Math.round(song.length) / 60)}:{String(Math.round(song.length) % 60).padStart(2, '0')} · {t('notes', { n: notesOf(song, diff).length })}</p>
        {best && <p className="mt-1 text-sm font-black text-(--main)">{t('best', { grade: best.grade, score: best.score.toLocaleString('en-US'), acc: pct(best.acc) })}</p>}
        <div role="radiogroup" aria-label={t('pick')} className="mt-4 flex flex-col gap-2">
          {DIFFS.map((d) => { const n = ratingOf(notesOf(song, d)), on = d === diff; return (
            <button key={d} type="button" role="radio" aria-checked={on} onClick={() => { setDiff(d); redraw((v) => v + 1); }} className={`flex h-14 items-center justify-between rounded-2xl border-2 px-4 ${on ? 'border-(--main) bg-(--paper)' : 'border-transparent bg-(--soft)'}`}>
              <span className="font-black">{ko ? DIFF_KO[d] : DIFF_EN[d]}</span><StageRating value={n} label={t('rating', { n })} size={20} />
            </button>); })}
        </div>
        <button type="button" onClick={go} className="mt-2 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white">{t('play')}</button>
        <div className="mt-2.5 flex gap-2.5 text-sm font-bold text-(--cool)">
          <button type="button" onClick={() => { setThenPlay(false); setScreen('cal'); }} className="h-11 flex-1 rounded-xl bg-(--soft)">{touch === null ? t('cal') : t('calNow', { ms: touch })}</button>
          <button type="button" aria-pressed={tick} onClick={() => { setTick(!tick); redraw((n) => n + 1); }} className="h-11 flex-1 rounded-xl bg-(--soft)">{t(tick ? 'tickOn' : 'tickOff')}</button>
        </div>
      </section>
      <StageAdSpace size="h-[100px] w-[320px] max-w-full" className={`mt-6 flex ${WIDE_HIDE}`} />
      <section className="mt-5 text-[15px] leading-relaxed text-(--sub)"><h2 className="font-black text-(--ink)">{t('howTitle')}</h2><p className="mt-1 text-pretty">{t('howTap')}</p><p>{t('howHold')}</p><p className="hidden [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</p><p>{t('howFever')}</p></section>
      <p className="mt-5 text-xs text-(--sub)">{t('made', { by: song.made })}</p>
      <a href={ko ? '/ko' : '/en'} className="mt-6 inline-flex h-11 items-center text-sm font-bold text-(--sub) underline underline-offset-4">{t('others')}</a>
    </div>);
}
