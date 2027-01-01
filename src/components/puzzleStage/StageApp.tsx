"use client";

// PUZZLSTAGE: 아래 탭 셋(STAGE · 기록실 · 작업실)과, STAGE 에서 이어지는 15초 연습(처음 한 번, 박자도 맞춰요) → 무대 → 결과. 뒤로 가기는 STAGE 로 돌아가요.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Outcome } from '@/lib/stage/play';
import { fallOf, ratingOf } from '@/lib/stage/level';
import { RANK_ON, type Proof } from '@/lib/stage/rank';
import { STAGE_PATH, albumPath, pctText as pct, previewImage, resultText } from '@/lib/stage/share';
import { drawStageCard } from '@/lib/stage/shareCard';
import type { Reward } from '@/lib/stage/rewards';
import { DIFF_EN, DIFF_KO, PRACTICE, SHELF, SONGS, hasMoves, notesOf, songById, type Diff, type Song } from '@/lib/stage/songs';
import { stageDone, stageFinish, stageStart, type StageTold } from '@/lib/stageApi';
import { useBackClose } from '@/hooks/useBackClose';
import { useAuth } from '@/components/AuthProvider';
import { MomentCard } from '@/components/MomentShare';
import GameReviews from '@/components/reviews/GameReviews';
import GuestPieceCard, { useGuestPieceShown } from '@/components/GuestPieceCard';
import { copyText } from '@/lib/kakaoShare';
import { reportGame } from '@/lib/stats';
import { outLag, unlock } from './stageAudio';
import StageAdSpace, { STAGE_ADS, StageResultAd, StageSideAd } from './StageAdSpace';
import StageTiming from './StageTiming';
import StageMake from './StageMake';
import StagePlay from './StagePlay';
import StageHome from './StageHome';
import StageClear from './StageClear';
import StagePopular from './StagePopular';
import { StageGuest, StageRankCell } from './StageRank';
import StageRecords, { type RecordsView } from './StageRecords';
import StageScore from './StageScore';
import StageShare from './StageShare';
import StageStudio from './StageStudio';
import StageUnlocked from './StageUnlocked';
import StageTabs, { type Tab } from './StageTabs';
import { breakReady, prepareBreak } from './stageBreak';
import { forgetAsked } from './useAsked';
import { paintOf } from './stagePaint';
import useStageAccount from './useStageAccount';
import { getDiff, getSong, getTouch, hasTouch, keepBest, keepWin, knowsPlay, sawNewest, setDiff, setKnowsPlay, setSawNewest, setSong, setTouch } from './stageStore';

/** 어긋난 가운뎃값이 이보다 크면 고쳐 주겠다고 물어요 (ms). */
const WORTH_FIXING = 12;
const never = () => () => {};

/** PC: 화면 오른쪽 한 줄은 어느 화면에서든 광고 자리예요 (오너 12/28). 화면이 바뀌어도 그대로 있어서 정식 때 광고를 다시 부르지 않고, 레일과는 150px 넘게 떨어져요. */
const WIDE_PAD = '[@media(min-width:1180px)_and_(pointer:fine)]:pr-[324px]', WIDE_HIDE = '[@media(min-width:1180px)_and_(pointer:fine)]:hidden';
/** key="side" 를 꼭 붙여요: 화면이 바뀌어도 같은 광고가 남아요. 광고를 켜면 연습에는 없고, 결과에서는 큰 배너에 자리를 내줘요 (한 화면에 하나). */
function SideAd({ screen = '' }: { screen?: string }) {
  const dark = screen === 'practice' || screen === 'play', result = screen === 'result' || screen === 'clear';
  return (
    <aside className={`fixed inset-y-0 right-0 z-[10000] hidden w-[324px] items-center justify-center ${STAGE_ADS && result ? '' : '[@media(min-width:1180px)_and_(pointer:fine)]:flex'} ${dark ? 'bg-[#07090f]' : 'bg-white/45'}`}>
      {STAGE_ADS && <StageSideAd dark={dark} playing={screen === 'play'} rest={result || screen === 'practice'} />}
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

/** first: 공유 링크로 온 음반 · make: 곡 신청 안내로 바로 온 링크 · article: STAGE 탭 맨 아래의 공략 글 (서버가 그려요) */
export default function StageApp({ first, make = false, article }: { first?: string; make?: boolean; article?: React.ReactNode }) {
  const t = useTranslations('PuzzleStage'), ts = useTranslations('ShareEvent'), ko = useLocale() !== 'en';
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [screen, setScreen] = useState<Tab | 'intro' | 'practice' | 'fit' | 'play' | 'clear' | 'result' | 'make'>(make ? 'make' : 'stage');
  const [picked, setPicked] = useState<Song | null>(() => songById(first ?? ''));
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<{ o: Outcome; /** 이 판으로 새로 열린 것 */ won: Reward[]; best: boolean; fixed: boolean; /** 이 판을 얼마나 옮기면 맞는지 */ drift: number | null; /** 노트마다 어긋난 ms */ log: string; /** 이 판에 쓴 보정값과 기기가 알려 준 소리 지연 (ms) */ touch: number; lag: number; /** 순위: 서버의 답 (손님이면 null) */ sent: Promise<StageTold | null> | null } | null>(null);
  const [, redraw] = useState(0);
  const piece = useGuestPieceShown('puzzle_stage');
  const { user } = useAuth(), ticket = useRef<Promise<string | null> | null>(null);
  const [look, setLook] = useState<RecordsView>('mine');
  /** 연습에서 박자를 쟀는지 */
  const [fit, setFit] = useState(false);
  /** 새 돌만 익히는 연습: 맞춰 둔 박자는 그대로 둬요 */
  const [keep, setKeep] = useState(false);
  // 새 음반이 나온 뒤 첫 방문에는 맨 앞에서 시작해요. 음반 링크로 온 분은 그 음반을 보니까, 새 음반은 다음에 보여 줘요
  const [fresh] = useState(() => typeof window !== 'undefined' && !sawNewest());
  useEffect(() => { if (screen === 'stage' && !first) setSawNewest(); }, [screen, first]);
  const song = picked ?? (ready && !fresh ? songById(getSong() ?? '') : null) ?? SHELF[0];
  useStageAccount(screen === 'studio', () => redraw((n) => n + 1));
  const pickSong = (s: Song) => { setSong(s.id); setPicked(s); };
  const diff = ready ? getDiff() : 'normal', KEY = `${song.id}:${diff}`;
  const name = ko ? song.ko.title : song.en.title, level = ko ? DIFF_KO[diff] : DIFF_EN[diff];

  // 무대로 가는 버튼은 모두 여기로: 누른 순간에 소리를 열어요.
  const go = () => { setSong(song.id); void unlock(); const known = knowsPlay(hasMoves(song, diff)); if (!known) setKeep(hasTouch()); setScreen(known ? 'play' : 'intro'); window.scrollTo(0, 0); };
  const skip = () => { setKnowsPlay(); void unlock(); setScreen('play'); };
  const drill = () => { void unlock(); setKeep(false); setScreen('practice'); };
  const to = (s: Tab) => { setScreen(s); window.scrollTo(0, 0); };
  const home = () => to('stage');
  /** 다른 게임처럼 판 하나를 적어요: 플레이 수, 내 기록, 별점을 쓸 자격. 브라우저가 보내는 값이라 순위에는 쓰지 않아요. */
  const count = (o: Outcome) => { void reportGame(`stage-${crypto.randomUUID()}`, 'puzzle_stage', 'solo', o.grade === 'D' ? 'loss' : 'win', { kind: song.id, level: diff, rank: o.grade, score: o.score }); };
  const records = (v: RecordsView) => { setLook(v); to('records'); };
  /** 끝까지 친 판: 손님 판도 플레이 수에 들어가고, 순위에는 회원의 판만 올라가요. */
  const send = (proof: Proof) => {
    const mine = ticket.current; ticket.current = null;
    void mine?.then((id) => { if (id) void stageDone(id); });
    return mine && user ? mine.then((id) => (id ? stageFinish(id, proof) : null)).then((v) => { forgetAsked(); return v; }) : null;
  };
  useBackClose(screen !== 'stage', home);
  useEffect(prepareBreak, []);

  if (screen === 'practice') return <><StagePlay key="practice" song={PRACTICE} diff="easy" onQuit={home} onSkip={skip} onEnd={(_, __, drift) => { setKnowsPlay(); if (drift !== null && !keep) setTouch(getTouch() + drift); setFit(keep || drift !== null); setScreen('fit'); }} /><SideAd key="side" screen={screen} /></>;
  if (screen === 'play') return <><StagePlay key="play" song={song} diff={diff} onQuit={home} onBegin={() => { ticket.current = RANK_ON ? stageStart(song, diff) : null; }} onEnd={(o, log, drift, proof) => { count(o); setCopied(false); const won = keepWin(song.id, diff, o.grade); setOut({ o, won, log, drift, sent: send(proof), best: keepBest(KEY, { score: o.score, acc: o.acc, grade: o.grade }), fixed: false, touch: getTouch(), lag: Math.round(outLag() * 1000) }); setScreen(breakReady() ? 'clear' : 'result'); }} /><SideAd key="side" screen={screen} /></>;

  // 바탕은 고른 음반의 색이에요. 음반마다 한 장씩 겹쳐 두고 흐리기만 바꿔서, 넘길 때 색이 부드럽게 이어져요
  const shell = (body: React.ReactNode, tab?: Tab) => (
    <>
      <main className={`relative isolate min-h-[100dvh] break-keep text-(--ink) ${tab ? 'pb-[calc(72px+env(safe-area-inset-bottom))]' : ''} ${WIDE_PAD}`} style={paintOf(song)}>
        {SONGS.map((s) => <div key={s.id} aria-hidden className={`absolute inset-0 -z-10 bg-gradient-to-b from-(--sky) via-(--paper) to-(--sand) transition-opacity duration-500 ${s === song ? '' : 'opacity-0'}`} style={paintOf(s)} />)}
        {body}
      </main>
      {tab && <StageTabs tab={tab} onTab={(v) => (v === 'records' ? records('mine') : to(v))} />}
      <SideAd key="side" screen={screen} />
    </>);

  // 기다리는 사이에 다른 화면으로 갔으면 그대로 둬요
  if (screen === 'clear') return shell(<StageClear song={song} title={`${name} · ${level}`} onDone={() => setScreen((s) => (s === 'clear' ? 'result' : s))} />);

  // 튜토리얼이 갑자기 시작되지 않게, 먼저 알려 주고 눌러서 시작해요
  if (screen === 'intro') return shell(
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-5 py-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- 게임 아이콘 */}
      <img src="/puzzle-stage/mark.webp" alt="" width={96} height={96} className="h-24 w-24 drop-shadow-[0_8px_18px_rgba(90,26,156,.35)]" />
      <p className="mt-5 rounded-full bg-[#6a22b8] px-3.5 py-1.5 text-sm font-black text-white">{t('tutorial')}</p>
      <h1 className="mt-3 text-2xl font-black">{t(keep ? 'introNew' : 'introTitle')}</h1>
      <p className="mt-2 text-pretty text-[15px] leading-relaxed text-(--sub)">{t(keep ? 'introNewSub' : 'introSub', { name })}</p>
      <button type="button" onClick={() => { void unlock(); setScreen('practice'); }} className="mt-6 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white">{t('introStart')}</button>
      <button type="button" onClick={skip} className="mt-2.5 h-14 w-full rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t('introSkip')}</button>
    </div>);

  if (screen === 'fit') return shell(
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-5 py-10 text-center">
      <p className="mx-auto mb-3 rounded-full bg-[#6a22b8] px-3.5 py-1.5 text-sm font-black text-white">{t('tutorialDone')}</p>
      <h1 className="text-2xl font-black">{t(keep ? 'fitKeep' : fit ? 'fitDone' : 'fitNone')}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-(--sub)">{t(keep ? 'fitKeepSub' : fit ? 'fitDoneSub' : 'fitNoneSub')}</p>
      <StageTiming value={getTouch()} onChange={() => redraw((n) => n + 1)} className="mt-6" />
      <button type="button" onClick={fit ? go : drill} className="mt-3 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white">{t(fit ? 'play' : 'fitAgain')}</button>
      <button type="button" onClick={fit ? drill : go} className="mt-2.5 h-14 w-full rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t(fit ? 'fitAgain' : 'play')}</button>
    </div>);

  if (screen === 'result' && out) {
    const { o } = out, off = out.drift === null ? null : Math.round(out.drift), avg = off ?? Math.round(o.avg);
    return shell(
      <div className="mx-auto w-full max-w-md px-5 pb-10 pt-5 text-center">
        <StageScore song={song} title={`${name} · ${level}`} o={o} best={out.best} rank={RANK_ON && <StageRankCell sent={out.sent} />} />
        <StageResultAd />
        <StageAdSpace size="h-[250px] w-[min(300px,calc(100vw-24px))]" className={`mt-4 flex pb-4 ${WIDE_HIDE}`} />
        <div className="mt-1 flex gap-2.5 [@media(min-width:1180px)_and_(pointer:fine)]:mt-5"><button type="button" onClick={go} className="h-14 flex-1 rounded-2xl bg-(--main) text-lg font-black text-white">{t('again')}</button><button type="button" onClick={home} className="h-14 flex-1 rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t('toStage')}</button></div>
        <GuestPieceCard game="puzzle_stage" className="mt-4" />
        {RANK_ON && !user && !piece && <StageGuest className="mt-4" />}
        {out.won.length > 0 && <StageUnlocked items={out.won} song={song} onStudio={() => to('studio')} />}
        <StageShare className="mt-4" url={albumPath(song, !ko)} text={resultText(song, diff, o, !ko)} image={previewImage(song)} fileName={`puzzlstage-${song.id}.png`}
          picture={() => drawStageCard(song, { title: name, level, rating: ratingOf(notesOf(song, diff)), grade: o.grade, score: o.score.toLocaleString('en-US'), acc: pct(o.acc), combo: `${t('maxCombo')} ${o.maxCombo}`, full: o.tally.miss === 0, url: `puzzlthink.com${STAGE_PATH}` }, getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif')} />
        {out.best && <MomentCard className="mt-3 bg-(--ink)" moment={{ kind: 'record', game: 'puzzlstage', url: albumPath(song, !ko), text: ts('momentRecord', { game: `PUZZLSTAGE ${name}`, score: `${level} ${o.grade} ${o.score.toLocaleString('en-US')}` }) }} />}
        <section className="mt-5 rounded-2xl bg-white p-3 text-left shadow-sm">
          {out.fixed ? <p className="px-1.5 pb-2.5 text-[15px] font-bold">{t('fixDone')}</p>
            : off !== null && Math.abs(off) >= WORTH_FIXING ? <div className="pb-2.5"><p className="px-1.5 text-[15px] font-bold leading-relaxed">{t(off < 0 ? 'fixFast' : 'fixSlow', { ms: Math.abs(off) })}</p><button type="button" onClick={() => { setTouch(out.touch + off); setOut({ ...out, fixed: true }); }} className="mt-2 h-12 w-full rounded-xl bg-(--cool) font-black text-white">{t('fix')}</button></div>
              : off !== null && <p className="px-1.5 pb-2.5 text-[15px] font-bold">{t('fixNone')}</p>}
          <StageTiming value={getTouch()} onChange={() => redraw((n) => n + 1)} />
        </section>
        {/* 손맛이 이상할 때 이 화면 한 장이면 까닭을 찾을 수 있게 */}
        <dl className="mt-3 overflow-hidden rounded-2xl bg-white/70 text-left text-sm font-bold text-(--sub)">
          {[[t('fastSlow'), `${o.fast} / ${o.slow}`], [t('avgOff'), t(avg < 0 ? 'msFast' : avg > 0 ? 'msSlow' : 'msEven', { ms: Math.abs(avg) })], [t('calValue'), `${out.touch}ms`], [t('noteSpeed'), t('seconds', { n: fallOf(song.bpm, diff).toFixed(2) })], [t('soundLag'), `${out.lag}ms`]].map(([k, v]) => <div key={k} className="flex justify-between px-4 py-1.5"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
        </dl>
        <button type="button" onClick={() => { void copyText(recordText(song, diff, out)).then(setCopied); }} className="mt-3 h-11 w-full rounded-xl bg-(--soft) text-sm font-black text-(--cool)">{t(copied ? 'copied' : 'copyRecord')}</button>
        <GameReviews game="puzzle_stage" tone="light" className="mt-5" />
      </div>);
  }

  if (screen === 'make') return shell(<StageMake onBack={home} />);
  if (screen === 'popular') return shell(<StagePopular onOpen={(s) => { pickSong(s); home(); }} />, 'popular');
  if (screen === 'records') return shell(<StageRecords key={look} song={song} diff={diff} first={look} onOpen={(s, d) => { pickSong(s); setDiff(d); home(); }} />, 'records');
  if (screen === 'studio') return shell(<StageStudio song={song} onPractice={drill} onChange={() => redraw((n) => n + 1)} />, 'studio');
  return shell(<><StageHome song={song} diff={diff} ready={ready} onSong={pickSong} onDiff={(d) => { setDiff(d); redraw((n) => n + 1); }} onPlay={go} onMake={() => { setScreen('make'); window.scrollTo(0, 0); }} onRank={() => records('album')} adHide={WIDE_HIDE} />
    <GameReviews game="puzzle_stage" place="page" tone="light" className="mx-auto mb-12 w-[calc(100%-40px)] max-w-[448px]" />
    {article && <div className="mx-auto mt-10 w-full max-w-5xl overflow-hidden [--accent:#c9a2ff] sm:w-[calc(100%-40px)] sm:rounded-[28px]">{article}</div>}
  </>, 'stage');
}
