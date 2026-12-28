"use client";

// 퍼즐스테이지: 음반 선반 → 음반(난이도 고르기) → 15초 연습(처음 한 번, 박자도 맞춰요) → 무대 → 결과(박자를 옮길지 물어요). 뒤로 가기는 한 칸씩 돌아가요.
import { useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Judge, Outcome } from '@/lib/stage/play';
import { fallOf, ratingOf } from '@/lib/stage/level';
import { DIFFS, DIFF_EN, DIFF_KO, PRACTICE, SONGS, hasMoves, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import { useBackClose } from '@/hooks/useBackClose';
import { copyText } from '@/lib/kakaoShare';
import { outLag, unlock } from './stageAudio';
import StageAdSpace from './StageAdSpace';
import StageTiming from './StageTiming';
import StageCover from './StageCover';
import StagePlay from './StagePlay';
import StageRating from './StageRating';
import { canBuzz, getBest, getBuzz, setBuzz, getDiff, getTick, getTouch, hasTouch, keepBest, knowsPlay, setKnowsPlay, setDiff, setTick, setTouch } from './stageStore';

/** 어긋난 가운뎃값이 이보다 크면 고쳐 주겠다고 물어요 (ms). */
const WORTH_FIXING = 12;
/** 밝은 화면의 색은 음반에서 와요 (선반은 1번 음반의 색). */
const paintOf = (song: Song) => Object.fromEntries(Object.entries(song.art).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;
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

type Out = { o: Outcome; log: string; touch: number; lag: number; drift: number | null };
/** 붙여 넣으면 어디서 어긋났는지 다시 볼 수 있는 글 한 덩이. 이름이나 계정은 안 들어가요. */
const recordText = (song: Song, diff: Diff, { o, log, touch, lag, drift }: Out) => [
  `퍼즐스테이지 기록 1 | ${song.id} ${diff} ${notesOf(song, diff).length}`,
  `${o.grade} ${o.score} ${pct(o.acc)} | P${o.tally.perfect} G${o.tally.great} O${o.tally.good} M${o.tally.miss} | 콤보 ${o.maxCombo} | 평균 ${Math.round(o.avg)}ms 전체 ${drift === null ? '모름' : `${Math.round(drift)}ms`}`,
  `보정 ${touch}ms 소리 ${lag}ms | ${window.innerWidth}x${window.innerHeight} | ${navigator.userAgent}`,
  log,
].join('\n');

export default function StageApp() {
  const t = useTranslations('PuzzleStage'), ko = useLocale() !== 'en';
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [screen, setScreen] = useState<'shelf' | 'album' | 'practice' | 'fit' | 'play' | 'result'>('shelf');
  const [song, setSong] = useState<Song>(SONGS[0]);
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<{ o: Outcome; best: boolean; fixed: boolean; /** 이 판을 얼마나 옮기면 맞는지 */ drift: number | null; /** 노트마다 어긋난 ms */ log: string; /** 이 판에 쓴 보정값과 기기가 알려 준 소리 지연 (ms) */ touch: number; lag: number } | null>(null);
  /** 연습에서 박자를 쟀는지 */
  const [fit, setFit] = useState(false);
  /** 새 돌만 익히는 연습: 맞춰 둔 박자는 그대로 둬요 */
  const [keep, setKeep] = useState(false);
  const [, redraw] = useState(0);
  const diff = ready ? getDiff() : 'normal', KEY = `${song.id}:${diff}`;
  const name = ko ? song.ko.title : song.en.title, level = ko ? DIFF_KO[diff] : DIFF_EN[diff];

  // 무대로 가는 버튼은 모두 여기로: 누른 순간에 소리를 열어요.
  const go = () => { void unlock(); const known = knowsPlay(hasMoves(song, diff)); if (!known) setKeep(hasTouch()); setScreen(known ? 'play' : 'practice'); };
  const drill = () => { void unlock(); setKeep(false); setScreen('practice'); };
  const to = (s: 'shelf' | 'album') => { setScreen(s); window.scrollTo(0, 0); };
  const home = () => to('album'), shelf = () => to('shelf');
  useBackClose(screen !== 'shelf', shelf);
  useBackClose(screen === 'practice' || screen === 'fit' || screen === 'play' || screen === 'result', home);

  if (screen === 'practice') return <><StagePlay key="practice" song={PRACTICE} diff="easy" onQuit={home} onSkip={() => { setKnowsPlay(); void unlock(); setScreen('play'); }} onEnd={(_, __, drift) => { setKnowsPlay(); if (drift !== null && !keep) setTouch(getTouch() + drift); setFit(keep || drift !== null); setScreen('fit'); }} /><SideAd dark /></>;
  if (screen === 'play') return <><StagePlay key="play" song={song} diff={diff} onQuit={home} onEnd={(o, log, drift) => { setCopied(false); setOut({ o, log, drift, best: keepBest(KEY, { score: o.score, acc: o.acc, grade: o.grade }), fixed: false, touch: getTouch(), lag: Math.round(outLag() * 1000) }); setScreen('result'); }} /><SideAd dark /></>;

  const shell = (body: React.ReactNode) => <><main className={`min-h-[100dvh] break-keep bg-gradient-to-b from-(--sky) via-(--paper) to-(--sand) text-(--ink) ${WIDE_PAD}`} style={paintOf(screen === 'shelf' ? SONGS[0] : song)}>{body}</main><SideAd dark={false} /></>;

  if (screen === 'fit') return shell(
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-5 py-10 text-center">
      <h1 className="text-2xl font-black">{t(keep ? 'fitKeep' : fit ? 'fitDone' : 'fitNone')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-(--sub)">{t(keep ? 'fitKeepSub' : fit ? 'fitDoneSub' : 'fitNoneSub')}</p>
      <StageTiming value={getTouch()} onChange={() => redraw((n) => n + 1)} className="mt-6" />
      <button type="button" onClick={fit ? go : drill} className="mt-3 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white">{t(fit ? 'play' : 'fitAgain')}</button>
      <button type="button" onClick={fit ? drill : go} className="mt-2.5 h-14 w-full rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t(fit ? 'fitAgain' : 'play')}</button>
    </div>);

  if (screen === 'result' && out) {
    const { o } = out, rows: [Judge, string][] = [['perfect', '#12805a'], ['great', '#1f63b8'], ['good', '#9a6a00'], ['miss', '#c22b55']], off = out.drift === null ? null : Math.round(out.drift), avg = off ?? Math.round(o.avg);
    const label = { perfect: t('jPerfect'), great: t('jGreat'), good: t('jGood'), miss: t('jMiss') };
    return shell(
      <div className="mx-auto w-full max-w-md px-5 pb-10 pt-8 text-center">
        <StageCover song={song} className="mx-auto block w-28 rounded-xl shadow-lg" />
        <p className="mt-3 text-sm font-bold text-(--sub)">{name} · {level}</p>
        <p className="mt-3 text-8xl font-black leading-none text-(--main)">{o.grade}</p>
        <p className="mt-3 text-3xl font-black tabular-nums">{o.score.toLocaleString('en-US')}</p>
        <p className="mt-1 font-bold tabular-nums text-(--sub)">{pct(o.acc)}{out.best && <span className="ml-2 text-(--main)">{t('newBest')}</span>}</p>
        <StageAdSpace size="h-[250px] w-[min(300px,calc(100vw-24px))]" className={`mt-4 flex pb-4 ${WIDE_HIDE}`} />
        <div className="mt-1 flex gap-2.5 [@media(min-width:1180px)_and_(pointer:fine)]:mt-5"><button type="button" onClick={go} className="h-14 flex-1 rounded-2xl bg-(--main) text-lg font-black text-white">{t('again')}</button><button type="button" onClick={home} className="h-14 flex-1 rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t('toAlbum')}</button></div>
        <section className="mt-5 rounded-2xl bg-white p-3 text-left shadow-sm">
          {out.fixed ? <p className="px-1.5 pb-2.5 text-[15px] font-bold">{t('fixDone')}</p>
            : off !== null && Math.abs(off) >= WORTH_FIXING ? <div className="pb-2.5"><p className="px-1.5 text-[15px] font-bold leading-relaxed">{t(off < 0 ? 'fixFast' : 'fixSlow', { ms: Math.abs(off) })}</p><button type="button" onClick={() => { setTouch(out.touch + off); setOut({ ...out, fixed: true }); }} className="mt-2 h-12 w-full rounded-xl bg-(--cool) font-black text-white">{t('fix')}</button></div>
              : off !== null && <p className="px-1.5 pb-2.5 text-[15px] font-bold">{t('fixNone')}</p>}
          <StageTiming value={getTouch()} onChange={() => redraw((n) => n + 1)} />
        </section>
        <dl className="mt-3 overflow-hidden rounded-2xl bg-white text-left font-bold shadow-sm">
          {rows.map(([j, c]) => <div key={j} className="flex justify-between border-b border-(--paper) px-4 py-2.5"><dt style={{ color: c }}>{label[j]}</dt><dd className="tabular-nums">{o.tally[j]}</dd></div>)}
          <div className="flex justify-between border-b border-(--paper) px-4 py-2.5"><dt>{t('maxCombo')}</dt><dd className="tabular-nums">{o.maxCombo}</dd></div>
          <div className="flex justify-between px-4 py-2.5"><dt>{t('fastSlow')}</dt><dd className="tabular-nums">{o.fast} / {o.slow}</dd></div>
        </dl>
        {/* 시험판: 손맛이 이상할 때 이 화면 한 장이면 까닭을 찾을 수 있게 */}
        <dl className="mt-3 overflow-hidden rounded-2xl bg-white/70 text-left text-sm font-bold text-(--sub)">
          {[[t('avgOff'), t(avg < 0 ? 'msFast' : avg > 0 ? 'msSlow' : 'msEven', { ms: Math.abs(avg) })], [t('calValue'), `${out.touch}ms`], [t('noteSpeed'), t('seconds', { n: fallOf(song.bpm, diff).toFixed(2) })], [t('soundLag'), `${out.lag}ms`]].map(([k, v]) => <div key={k} className="flex justify-between px-4 py-1.5"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
        </dl>
        <button type="button" onClick={() => { void copyText(recordText(song, diff, out)).then(setCopied); }} className="mt-3 h-11 w-full rounded-xl bg-(--soft) text-sm font-black text-(--cool)">{t(copied ? 'copied' : 'copyRecord')}</button>
      </div>);
  }

  if (screen === 'shelf') return shell(
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-6 sm:max-w-2xl">
      <h1 className="text-[28px] font-black leading-tight">{t('title')} <span className="ml-1 rounded-full bg-(--main) px-2.5 py-1 align-middle text-xs text-white">{t('trial')}</span></h1>
      <p className="mt-1 text-[15px] text-(--sub)">{t('lead')}</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {SONGS.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => { setSong(s); to('album'); }} className="block w-full rounded-3xl bg-white p-3 text-left shadow-[0_8px_22px_rgba(90,60,40,.13)] transition-transform active:scale-[.97]">
              <StageCover song={s} size="s" className="block w-full rounded-2xl" />
              <span className="mt-2.5 block text-[15px] font-black leading-tight">{ko ? s.ko.title : s.en.title}</span>
              <span className="mt-0.5 block text-xs font-bold text-(--sub)">{ko ? s.ko.genre : s.en.genre}</span>
              <span className="mt-2 flex flex-col gap-1">
                {DIFFS.map((d) => { const n = ratingOf(notesOf(s, d)), b = ready ? getBest(`${s.id}:${d}`) : null; return (
                  <span key={d} className="flex items-center justify-between text-[11px] font-bold text-(--sub)"><span>{ko ? DIFF_KO[d] : DIFF_EN[d]}</span><span className="flex items-center gap-1.5"><StageRating value={n} label={t('rating', { n })} size={11} /><span className="w-3 text-center font-black text-(--main)">{b?.grade ?? ''}</span></span></span>); })}
              </span>
            </button>
          </li>))}
      </ul>
      <StageAdSpace size="h-[100px] w-[320px] max-w-full" className={`mt-6 flex ${WIDE_HIDE}`} />
      <a href={ko ? '/ko' : '/en'} className="mt-6 inline-flex h-11 items-center text-sm font-bold text-(--sub) underline underline-offset-4">{t('others')}</a>
    </div>);

  const best = ready ? getBest(KEY) : null, tick = ready ? getTick() : true, buzz = ready ? getBuzz() : true;
  return shell(
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-6">
      <button type="button" onClick={shelf} className="-ml-2 h-11 px-2 text-sm font-bold text-(--sub)">{t('toShelf')}</button>
      <section className="mt-1 rounded-3xl bg-white p-5 shadow-[0_10px_30px_rgba(120,70,30,.14)]">
        <div className="relative mx-auto mr-auto w-[72%]">
          <div aria-hidden className="absolute inset-y-[4%] left-[34%] aspect-square rounded-full bg-[repeating-radial-gradient(circle,#2b2b2e_0_3px,#161618_3px_6px)]" />
          <StageCover song={song} className="relative block w-[82%] rounded-xl shadow-lg" />
        </div>
        <h1 className="mt-4 text-xl font-black">{name}</h1>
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
          <button type="button" aria-pressed={tick} onClick={() => { setTick(!tick); redraw((n) => n + 1); }} className="h-11 flex-1 rounded-xl bg-(--soft)">{t(tick ? 'tickOn' : 'tickOff')}</button>
          {ready && canBuzz() && <button type="button" aria-pressed={buzz} onClick={() => { setBuzz(!buzz); if (!buzz) navigator.vibrate(12); redraw((n) => n + 1); }} className="h-11 flex-1 rounded-xl bg-(--soft)">{t(buzz ? 'buzzOn' : 'buzzOff')}</button>}
        </div>
        <StageTiming value={ready ? getTouch() : 0} onPractice={drill} onChange={() => redraw((n) => n + 1)} className="mt-2.5" />
      </section>
      <StageAdSpace size="h-[100px] w-[320px] max-w-full" className={`mt-6 flex ${WIDE_HIDE}`} />
      <section className="mt-5 text-[15px] leading-relaxed text-(--sub)"><h2 className="font-black text-(--ink)">{t('howTitle')}</h2><p className="mt-1 text-pretty">{t('howTap')}</p><p>{t('howHold')}</p><p>{t('howFlick')}</p><p>{t('howSlide')}</p><p className="hidden [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</p><p>{t('howFever')}</p></section>
      <p className="mt-5 text-xs text-(--sub)">{t('made', { by: song.made })}</p>
    </div>);
}
