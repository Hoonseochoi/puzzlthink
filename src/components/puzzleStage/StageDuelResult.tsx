'use client';
// 대결 결과: 이겼는지, 멈춘 게이지, 나와 친구를 나란히, 승점. 다시 대결하거나 노래를 바꾸거나 공유해요.
import { useLocale, useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { OtherGameButton } from '@/components/RoomAgain';
import { RimStone } from '@/components/match/PlayerPlate';
import { Link } from '@/i18n/routing';
import { fullScore, shareOf, type DuelEnd, type DuelLast } from '@/lib/stage/duel';
import { DUEL_IMAGE, DUEL_PARAM, duelPath } from '@/lib/stage/duelShare';
import type { Judge } from '@/lib/stage/play';
import type { Reward } from '@/lib/stage/rewards';
import { STAGE_PATH, pctText as pct } from '@/lib/stage/share';
import { DIFF_EN, DIFF_KO, barSeconds, notesOf, type Song } from '@/lib/stage/songs';
import type { DuelTold } from '@/lib/stageApi';
import { StageResultAd } from './StageAdSpace';
import StageDuelBar from './StageDuelBar';
import { StageDuelCell } from './StageDuelRank';
import StageShare from './StageShare';
import StageUnlocked from './StageUnlocked';
import { nameOf } from './names';

const JUDGES: [Judge, 'jPerfect' | 'jGreat' | 'jGood' | 'jMiss', string][] = [['perfect', 'jPerfect', '#fff3b0'], ['great', 'jGreat', '#7dffc6'], ['good', 'jGood', '#7cc7ff'], ['miss', 'jMiss', '#ff8ba1']];
export default function StageDuelResult({ last, seat, song, tally, friendReady, here, told, won, onAgain, onSongs, onStudio }: {
  last: DuelLast; /** 내 자리 */ seat: number; song: Song; /** 이 방에서 이긴 수: 나, 친구 */ tally: readonly [number, number]; friendReady: boolean; /** 친구가 아직 방에 있는지 */ here: boolean;
  /** 승점: 서버의 답. 손님이거나 나갔으면 null */ told: Promise<DuelTold | null> | null; won: readonly Reward[]; onAgain: () => void; onSongs: () => void; onStudio: () => void;
}) {
  const t = useTranslations('PuzzleStage'), en = useLocale() === 'en', name = nameOf(song, !en), level = en ? DIFF_EN[last.diff] : DIFF_KO[last.diff];
  const mine = last.ends[seat], theirs = last.ends[1 - seat], a = mine === 'left' ? 0 : mine.score, b = theirs === 'left' ? 0 : theirs.score, how = last.win === null ? 'draw' : last.win === seat ? 'win' : 'loss';
  const notes = notesOf(song, last.diff), share = shareOf(a, b, fullScore(notes.flatMap((n) => (n.end ? [n.t, n.end] : [n.t])), barSeconds(song)));
  const side = (who: string, e: DuelEnd, me: boolean) => (
    <div className={`min-w-0 flex-1 rounded-2xl p-3 ${how !== 'draw' && (how === 'win') === me ? 'bg-white/12 ring-2 ring-inset ring-[#ffd45e]' : 'bg-white/[.06]'}`} data-stage-duel-side={me ? 'me' : 'friend'}>
      <span className="flex items-center justify-center gap-2"><RimStone name={who} size={30} /><b className="min-w-0 truncate text-sm font-black" style={{ color: me ? '#7df5de' : '#ffa3b5' }}>{who}</b></span>
      {e === 'left' ? <p className="flex h-[116px] items-center justify-center text-[15px] font-black text-white/75">{t('duelWent')}</p> : <>
        <p className="mt-2 text-[56px] font-black leading-none text-[#fff3b0]">{e.grade}</p>
        <p className="mt-2 text-[21px] font-black leading-none tabular-nums">{e.score.toLocaleString('en-US')}</p>
        <p className="mt-2 text-xs font-bold leading-4 tabular-nums text-white/75">{pct(e.acc)}<br />{t('maxCombo')} {e.combo}</p></>}
    </div>);
  const n = (e: DuelEnd, j: Judge) => (e === 'left' ? '–' : e.tally[j]);
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-10 pt-5 text-center" data-stage-duel-result={how}>
      <section className="rounded-3xl bg-[#130c26] p-4 text-white shadow-[0_14px_34px_rgba(30,10,60,.3)]">
        <p className="truncate text-sm font-bold text-white/80">{name} · {level}</p>
        <h1 className={`mt-1 text-[38px] font-black leading-tight ${how === 'win' ? 'text-[#ffd45e]' : ''}`}>{t(how === 'win' ? 'duelWin' : how === 'loss' ? 'duelLoss' : 'duelDraw')}</h1>
        <StageDuelBar share={share} lead={a - b} className="mt-3" />
        <div className="mt-3 flex gap-2.5">{side(last.names[seat], mine, true)}{side(last.names[1 - seat], theirs, false)}</div>
        <table className="mx-auto mt-3 w-full max-w-[280px] table-fixed text-[13px] font-black tabular-nums leading-6"><tbody>{JUDGES.map(([j, label, color]) => <tr key={j}><td>{n(mine, j)}</td><th scope="row" className="w-24 text-xs font-black italic" style={{ color }}>{t(label)}</th><td className="text-white/75">{n(theirs, j)}</td></tr>)}</tbody></table>
        <StageDuelCell told={told} />
      </section>
      <StageResultAd />
      <div className="mt-1 flex gap-2.5 [@media(min-width:1180px)_and_(pointer:fine)]:mt-5">
        <button type="button" onClick={onAgain} data-stage-duel-again className="flex h-14 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-(--main) text-lg font-black text-white">{friendReady && <Check size={20} strokeWidth={3} aria-hidden />}{t('duelAgain')}</button>
        <button type="button" onClick={onSongs} className="h-14 flex-1 rounded-2xl bg-white text-lg font-black text-(--cool) shadow-sm">{t('duelSongs')}</button>
      </div>
      <p role="status" className="mt-2.5 min-h-5 text-sm font-bold text-(--sub)">{!here ? t('duelFriendLeft') : friendReady ? t('duelFriendReady') : t('duelTallyNow', { me: tally[0], friend: tally[1] })}</p>
      {won.length > 0 && <StageUnlocked items={won} song={song} onStudio={onStudio} />}
      <StageShare className="mt-4" url={duelPath(en)} text={t(how === 'win' ? 'duelShareWin' : how === 'loss' ? 'duelShareLoss' : 'duelShareDraw', { name, level, n: Math.abs(a - b).toLocaleString('en-US') })} image={DUEL_IMAGE} />
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-sm font-black text-(--sub)">
        <OtherGameButton className="flex h-11 items-center gap-1.5 px-4" />
        <Link href={`${STAGE_PATH}?${DUEL_PARAM}=1`} className="flex h-11 items-center px-4">{t('duelLeave')}</Link>
      </div>
    </div>);
}
