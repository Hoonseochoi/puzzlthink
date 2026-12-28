"use client";

// 퍼즐스테이지 시험판: 음반 한 장, 중간 난이도, 돌과 이음돌. 밝은 첫 화면 → 박자 맞추기(처음 한 번) → 무대 → 결과.
import { useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Judge, Outcome } from '@/lib/stage/play';
import { DIFF_EN, DIFF_KO, SONGS, notesOf } from '@/lib/stage/songs';
import { unlock } from './stageAudio';
import StageCalibrate from './StageCalibrate';
import StageCover from './StageCover';
import StagePlay from './StagePlay';
import { SPEED_MAX, SPEED_MIN, getBest, getSpeed, getTick, getTouch, keepBest, setSpeed, setTick, setTouch } from './stageStore';

const song = SONGS[0], diff = 'normal' as const, KEY = `${song.id}:${diff}`;
/** 어긋난 가운뎃값이 이보다 크면 고쳐 주겠다고 물어요 (ms). */
const WORTH_FIXING = 12;
const never = () => () => {};
const pct = (acc: number) => `${(Math.floor(acc * 10000) / 100).toFixed(2)}%`;

export default function StageApp() {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en';
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [screen, setScreen] = useState<'home' | 'cal' | 'play' | 'result'>('home');
  const [thenPlay, setThenPlay] = useState(false);
  const [out, setOut] = useState<{ o: Outcome; best: boolean; fixed: boolean } | null>(null);
  const [, redraw] = useState(0);
  const name = ko ? song.ko.title : song.en.title, level = ko ? DIFF_KO[diff] : DIFF_EN[diff];

  // 무대로 가는 버튼은 모두 여기로: 누른 순간에 소리를 열어요.
  const go = () => { void unlock(); if (getTouch() === null) { setThenPlay(true); setScreen('cal'); } else setScreen('play'); };
  const home = () => { setScreen('home'); window.scrollTo(0, 0); };

  if (screen === 'play') return <StagePlay song={song} diff={diff} title={`${name} · ${level}`} onQuit={home} onEnd={(o) => { setOut({ o, best: keepBest(KEY, { score: o.score, acc: o.acc, grade: o.grade }), fixed: false }); setScreen('result'); }} />;

  const shell = (body: React.ReactNode) => <main className="min-h-[100dvh] break-keep bg-gradient-to-b from-[#fff3fa] via-[#f6f0ff] to-[#eaf4ff] text-[#2a1746]">{body}</main>;
  if (screen === 'cal') return shell(<StageCalibrate onCancel={home} onDone={() => { if (thenPlay) { void unlock(); setThenPlay(false); setScreen('play'); } else home(); }} />);

  if (screen === 'result' && out) {
    const { o } = out, rows: [Judge, string][] = [['perfect', '#12805a'], ['great', '#1f63b8'], ['good', '#9a6a00'], ['miss', '#c22b55']], off = Math.round(o.off);
    const label = { perfect: t('jPerfect'), great: t('jGreat'), good: t('jGood'), miss: t('jMiss') };
    return shell(
      <div className="mx-auto w-full max-w-md px-5 pb-10 pt-8 text-center">
        <p className="text-sm font-bold text-[#6b5a86]">{name} · {level}</p>
        <p className="mt-3 text-8xl font-black leading-none text-[#e6317f]">{o.grade}</p>
        <p className="mt-3 text-3xl font-black tabular-nums">{o.score.toLocaleString('en-US')}</p>
        <p className="mt-1 font-bold tabular-nums text-[#6b5a86]">{pct(o.acc)}{out.best && <span className="ml-2 text-[#e6317f]">{t('newBest')}</span>}</p>
        <dl className="mt-5 overflow-hidden rounded-2xl bg-white text-left font-bold shadow-sm">
          {rows.map(([j, c]) => <div key={j} className="flex justify-between border-b border-[#f0eaf8] px-4 py-2.5"><dt style={{ color: c }}>{label[j]}</dt><dd className="tabular-nums">{o.tally[j]}</dd></div>)}
          <div className="flex justify-between border-b border-[#f0eaf8] px-4 py-2.5"><dt>{t('maxCombo')}</dt><dd className="tabular-nums">{o.maxCombo}</dd></div>
          <div className="flex justify-between px-4 py-2.5"><dt>{t('fastSlow')}</dt><dd className="tabular-nums">{o.fast} / {o.slow}</dd></div>
        </dl>
        {o.fast + o.slow + o.tally.perfect >= 50 && Math.abs(off) >= WORTH_FIXING && (
          <div className="mt-3 rounded-2xl bg-[#efe6ff] px-4 py-3 text-left text-sm leading-relaxed">
            {out.fixed ? t('fixDone') : <><p>{t(off < 0 ? 'fixFast' : 'fixSlow', { ms: Math.abs(off) })}</p><button type="button" onClick={() => { setTouch((getTouch() ?? 0) + off); setOut({ ...out, fixed: true }); }} className="mt-2 h-11 w-full rounded-xl bg-[#7b3fd4] font-black text-white">{t('fix')}</button></>}
          </div>
        )}
        <div className="mt-5 flex gap-2.5"><button type="button" onClick={go} className="h-14 flex-1 rounded-2xl bg-[#e6317f] text-lg font-black text-white">{t('again')}</button><button type="button" onClick={home} className="h-14 flex-1 rounded-2xl bg-white text-lg font-black text-[#5d3aa0] shadow-sm">{t('toHome')}</button></div>
      </div>);
  }

  const best = ready ? getBest(KEY) : null, speed = ready ? getSpeed() : 2, tick = ready ? getTick() : true, touch = ready ? getTouch() : null;
  return shell(
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-6">
      <h1 className="text-[28px] font-black leading-tight">{t('title')} <span className="ml-1 rounded-full bg-[#e6317f] px-2.5 py-1 align-middle text-xs text-white">{t('trial')}</span></h1>
      <p className="mt-1 text-[15px] text-[#5d5075]">{t('lead')}</p>
      <section className="mt-5 rounded-3xl bg-white p-5 shadow-[0_10px_30px_rgba(90,50,150,.12)]">
        <div className="relative mx-auto mr-auto w-[72%]">
          <div aria-hidden className="absolute inset-y-[4%] left-[34%] aspect-square rounded-full bg-[repeating-radial-gradient(circle,#2a2140_0_3px,#171026_3px_6px)]" />
          <StageCover song={song} className="relative block w-[82%] rounded-xl shadow-lg" />
        </div>
        <h2 className="mt-4 text-xl font-black">{name}</h2>
        <p className="text-sm font-bold text-[#6b5a86]">{song.bpm} BPM · {Math.floor(Math.round(song.length) / 60)}:{String(Math.round(song.length) % 60).padStart(2, '0')} · {level} {song.charts[diff]?.level} · {t('notes', { n: notesOf(song, diff).length })}</p>
        {best && <p className="mt-1 text-sm font-black text-[#e6317f]">{t('best', { grade: best.grade, score: best.score.toLocaleString('en-US'), acc: pct(best.acc) })}</p>}
        <label className="mt-4 flex items-center gap-3 text-sm font-bold">{t('speed')}
          <input type="range" min={SPEED_MIN} max={SPEED_MAX} step={0.1} value={speed} onChange={(e) => { setSpeed(Number(e.target.value)); redraw((n) => n + 1); }} className="h-11 min-w-0 flex-1 accent-[#7b3fd4]" />
          <span className="w-12 text-right tabular-nums">{t('times', { n: speed.toFixed(1) })}</span></label>
        <button type="button" onClick={go} className="mt-2 h-14 w-full rounded-2xl bg-[#e6317f] text-lg font-black text-white">{t('play')}</button>
        <div className="mt-2.5 flex gap-2.5 text-sm font-bold text-[#5d3aa0]">
          <button type="button" onClick={() => { setThenPlay(false); setScreen('cal'); }} className="h-11 flex-1 rounded-xl bg-[#f1eaff]">{touch === null ? t('cal') : t('calNow', { ms: touch })}</button>
          <button type="button" aria-pressed={tick} onClick={() => { setTick(!tick); redraw((n) => n + 1); }} className="h-11 flex-1 rounded-xl bg-[#f1eaff]">{t(tick ? 'tickOn' : 'tickOff')}</button>
        </div>
      </section>
      <section className="mt-5 text-[15px] leading-relaxed text-[#4d4066]"><h2 className="font-black text-[#2a1746]">{t('howTitle')}</h2><p className="mt-1">{t('howTap')}</p><p>{t('howHold')}</p><p>{t('howFever')}</p></section>
      <p className="mt-5 text-xs text-[#6b5a86]">{t('made', { by: song.made })}</p>
      <a href={ko ? '/ko' : '/en'} className="mt-6 inline-flex h-11 items-center text-sm font-bold text-[#6b5a86] underline underline-offset-4">{t('others')}</a>
    </div>);
}
