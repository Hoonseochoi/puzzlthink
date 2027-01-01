'use client';
// 대결 대기실: 나 VS 친구, 초대, 노래와 난이도 (둘 다 바꿀 수 있어요), 아래에 늘 있는 준비 단추.
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronLeft, Link2, Loader2, PencilLine, UserRoundPlus } from 'lucide-react';
import { KakaoInviteButton } from '@/components/ui/KakaoShareButton';
import { RimStone } from '@/components/match/PlayerPlate';
import { Link } from '@/i18n/routing';
import { copyText, countShareEvent } from '@/lib/kakaoShare';
import type { Peer } from '@/lib/room';
import type { DuelRoom } from '@/lib/stage/duel';
import { DUEL_IMAGE, DUEL_PARAM, duelRoomPath } from '@/lib/stage/duelShare';
import { STAGE_PATH } from '@/lib/stage/share';
import type { Diff, Song } from '@/lib/stage/songs';
import { stageDuelVersus, type DuelTally } from '@/lib/stageApi';
import StageDiffs from './StageDiffs';
import StageShareSheet from './StageShareSheet';
import StageShelf from './StageShelf';
import { nameOf } from './names';

/** 이만큼 머무른 음반만 방에 알려요: 넘기는 동안 친구 화면이 따라 넘어가지 않게 (ms). */
const SETTLE = 350;

export default function StageDuelLobby({ code, state, me, friend, member, song, busy, knows, onPick, onReady, onRename, onPractice }: {
  code: string; state: DuelRoom; me: { id: string; name: string }; friend: Peer | null; /** 로그인했는지 */ member: boolean; song: Song;
  /** 준비를 눌러 노래를 받는 중 */ busy: boolean; /** 치는 법을 아는지 */ knows: boolean;
  onPick: (s: Song, d: Diff) => void; onReady: (on: boolean) => void; onRename: (name: string) => void; onPractice: () => void;
}) {
  const t = useTranslations('PuzzleStage'), en = useLocale() === 'en', { diff } = state, [copied, setCopied] = useState(false), [draft, setDraft] = useState<string | null>(null);
  const [versus, setVersus] = useState<{ uid: string; v: DuelTally } | null>(null), uid = member ? friend?.uid : undefined;
  useEffect(() => { let on = true; if (uid) void stageDuelVersus(uid).then((v) => { if (on && v) setVersus({ uid, v }); }); return () => { on = false; }; }, [uid, state.last?.sid]);

  // 넘기는 중에는 내 화면의 음반만 바뀌고, 멈추면 방에 알려요. 친구가 바꾸면 선반이 그 음반으로 다시 열려요
  const [mine, setMine] = useState<Song | null>(null), shown = mine ?? song, timer = useRef(0), sent = useRef(song.id), [shelf, setShelf] = useState(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (sent.current === song.id) return; sent.current = song.id; window.clearTimeout(timer.current); setMine(null); setShelf((n) => n + 1); }, [song.id]);
  const slide = (s: Song) => { setMine(s); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { if (s.id === sent.current) return; sent.current = s.id; onPick(s, state.diff); }, SETTLE); };
  const settled = shown.id === song.id;

  const path = `/${en ? 'en' : 'ko'}${duelRoomPath(code)}`, iAm = state.ready.includes(me.id), theyAre = !!friend && state.ready.includes(friend.id);
  const copy = async () => { const url = new URL(path, window.location.origin).href; if (!(await copyText(`${t('duelInviteText', { code })}\n${url}`))) return; countShareEvent('copied', 'invite', path); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const wins = (id: string) => state.wins[id] ?? 0, tally = versus?.uid === uid ? versus?.v : null, met = tally && tally.win + tally.draw + tally.loss > 0;
  const rename = () => { if (draft?.trim()) onRename(draft); setDraft(null); };
  const card = (who: 'me' | 'friend', name: string, on: boolean) => (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2" {...(who === 'friend' && friend ? { 'data-chat-seat': friend.id } : {})}>
      <span className="rounded-full p-[3px]" style={{ background: who === 'me' ? 'linear-gradient(135deg,#1fd8b4,#38e8ff)' : 'linear-gradient(135deg,#ff9a5c,#ff4f79)' }}><RimStone name={name} size={58} /></span>
      {who === 'me' && !member ? draft !== null
        ? <form onSubmit={(e) => { e.preventDefault(); rename(); }} className="w-full"><input autoFocus value={draft} maxLength={16} onChange={(e) => setDraft(e.target.value)} onBlur={rename} aria-label={t('duelName')} className="h-9 w-full rounded-lg bg-white/15 px-2 text-center text-base font-black text-white outline-none focus:bg-white/25" /></form>
        : <button type="button" onClick={() => setDraft(name)} aria-label={t('duelName')} className="-my-1 flex h-9 max-w-full items-center gap-1.5 text-[15px] font-black"><span className="truncate">{name}</span><PencilLine size={14} className="shrink-0 text-white/70" aria-hidden /></button>
        : <b className="max-w-full truncate text-[15px] font-black leading-7">{name}</b>}
      <span className={`flex h-7 items-center gap-1 rounded-full px-3 text-[13px] font-black ${on ? 'bg-[#7dffc6] text-[#04231f]' : 'bg-white/12 text-white/80'}`} data-stage-duel-ready={`${who}:${on ? 1 : 0}`}>{on && <Check size={14} strokeWidth={3} aria-hidden />}{t(on ? 'duelReadyOn' : 'duelReadyOff')}</span>
    </div>);

  return (
    <div className="mx-auto w-full max-w-[720px] pb-[calc(104px+env(safe-area-inset-bottom))] pt-3" data-stage-duel-lobby>
      <div className="mx-auto max-w-md px-5">
        <div className="flex items-center justify-between gap-2">
          <Link href={`${STAGE_PATH}?${DUEL_PARAM}=1`} aria-label={t('duelLeave')} className="-ml-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full"><ChevronLeft size={26} aria-hidden /></Link>
          <h1 className="truncate text-[19px] font-black">{t('duelTitle')}</h1>
          <StageShareSheet label={t('duelInvite')} get={() => ({ url: path, text: t('duelInviteText', { code }), image: DUEL_IMAGE })} />
        </div>
        <section className="mt-2 rounded-3xl bg-[#130c26] p-4 text-white shadow-[0_14px_34px_rgba(30,10,60,.3)]">
          <div className="flex items-start gap-1">
            {card('me', me.name, iAm)}
            <div className="flex w-[68px] shrink-0 flex-col items-center pt-4"><b className="text-[30px] font-black italic leading-none">VS</b>{friend && <b className="mt-3 whitespace-nowrap text-lg font-black tabular-nums" aria-label={t('duelRoomTally')} data-stage-duel-tally>{wins(me.id)} : {wins(friend.id)}</b>}</div>
            {friend ? card('friend', friend.name, theyAre) : <div className="flex min-w-0 flex-1 flex-col items-center gap-2"><span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-white/35 text-white/70"><UserRoundPlus size={26} aria-hidden /></span><b className="text-[15px] font-black leading-7 text-white/80">{t('duelEmpty')}</b></div>}
          </div>
          {met && <p className="mt-3 border-t border-white/12 pt-2.5 text-center text-[13px] font-bold tabular-nums text-white/80">{t('duelVersus', tally)}</p>}
        </section>
        {!friend && (
          <section className="mt-3 rounded-3xl bg-white p-4 text-center shadow-sm [--accent:#6a22b8]">
            <p className="text-sm font-bold text-(--sub)">{t('duelCode')}</p>
            <p className="mt-1 pl-[.25em] text-[46px] font-black uppercase leading-none tracking-[.25em] tabular-nums text-[#6a22b8]" data-stage-duel-code>{code}</p>
            <p className="mt-2 text-pretty text-[13px] font-bold leading-snug text-(--sub)">{t('duelCodeHint')}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <KakaoInviteButton code={code} host={me.name} game="PUZZLSTAGE" url={path} className="h-12 !text-sm" />
              <button type="button" onClick={() => void copy()} aria-live="polite" className="flex h-12 items-center justify-center gap-1.5 rounded-[10px] bg-(--soft) text-sm font-black text-(--cool) active:scale-[.98]">{copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}{t(copied ? 'copied' : 'shareCopy')}</button>
            </div>
          </section>)}
      </div>
      <StageShelf key={shelf} small song={shown} diff={diff} onPick={slide} nameOf={(s) => nameOf(s, !en)} />
      <div className="mx-auto max-w-md px-5 text-center">
        <h2 className="text-[22px] font-black leading-tight" data-stage-duel-song={song.id}>{nameOf(shown, !en)}</h2>
        <p className="mt-0.5 text-[13px] font-bold text-(--sub)">{t('duelPickNote')}</p>
        <StageDiffs song={shown} diff={diff} ready onDiff={(d) => { window.clearTimeout(timer.current); sent.current = shown.id; onPick(shown, d); }} />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur [@media(min-width:1180px)_and_(pointer:fine)]:right-[324px]">
        <div className="mx-auto flex max-w-md gap-2">
          {!knows && !iAm && <button type="button" onClick={onPractice} disabled={busy} className="h-14 shrink-0 rounded-2xl bg-(--soft) px-4 text-[15px] font-black text-(--cool)">{t('duelPractice')}</button>}
          <button type="button" onClick={() => onReady(!iAm)} disabled={!friend || busy || !settled} data-stage-duel-go className={`flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl text-lg font-black active:scale-[.98] ${!friend ? 'bg-black/10 text-(--sub)' : iAm ? 'bg-white text-(--cool) ring-2 ring-inset ring-(--main)' : 'bg-(--main) text-white shadow-[0_8px_20px_rgba(60,20,40,.22)]'}`}>
            {busy && <Loader2 size={20} className="animate-spin" aria-hidden />}{t(!friend ? 'duelWaitFriend' : busy ? 'loading' : iAm ? 'duelUnready' : theyAre ? 'duelReadyGo' : 'duelReady')}
          </button>
        </div>
      </div>
    </div>);
}
