"use client";

// 나의 퍼즐 결산: everything on /recap that depends on the day or on who is looking.
//   before 12/30 → when it opens · 12/30 to 1/3 → the member's card, or (signed out, e.g. through a shared link) what
//   this is, a sample card and a way in · after → it is over. Games to play are under it every time.
// The card is painted in the browser (drawCard.ts); no request to the Worker carries a member's numbers.
//
// Looking at it early: /recap?preview=1 shows the real card outside the window to the maker's account only (the
// database decides: year_recap(p_preview)). In development ?preview=heavy|solo|light|one|none|error|guest|before|over also
// shows made-up states without a sign-in.
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDown, Check, ChevronRight, Download, Link2, RotateCw, Send } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import SocialShareButtons from '@/components/ui/SocialShareButtons';
import type { CatalogGame } from '@/lib/gameCatalog';
import { countShareEvent } from '@/lib/kakaoShare';
import { useNow } from '@/lib/useNow';
import { RECAP_PATH, type CardText, type RecapData, type RecapView, cardText, fetchRecap, recapGame, recapNumber, recapPhase, recapShareText, recapViews } from '@/lib/yearRecap';
import { RECAP_COPY } from './copy';
import { drawRecapCard } from './drawCard';

export type RecapPick = { id: string; href: CatalogGame['href']; name: string; desc: string; tile: ReactNode };
type State = 'loading' | 'before' | 'over' | 'guest' | 'error' | RecapData;

const DEV = process.env.NODE_ENV === 'development';
/** Made-up members for development. */
const SAMPLES: Record<string, RecapData> = DEV ? {
  heavy: { plays: 1284, days: 38, clears: 971, wins: 64, games: 27, top: { game: 'masyu', plays: 412 }, best: { game: 'masyu', ms: 70_400 }, floor: 47,
    people: { beat: { name: '퍼즐왕뚱이', w: 37, l: 5, game: 'hidden_word_plus', n: 21 }, lost: { name: 'Gomoku_King99', w: 3, l: 18, game: 'point_omok', n: 11 }, even: { w: 8, l: 8, game: 'wallgo2', n: 9 } },
    rank: { game: 'masyu', plays: 412, pct: 1, place: 3 }, day: { on: '2026-12-14', plays: 128 }, night: 311, streak: 14 },
  solo: { plays: 397, days: 29, clears: 210, wins: 12, games: 18, top: { game: 'three_doors', plays: 183 }, best: { game: 'ice_delivery', ms: 80_000 }, floor: 5, rank: { game: 'three_doors', plays: 183, pct: 4 }, day: { on: '2026-12-24', plays: 41 }, night: 22 },
  light: { plays: 14, days: 3, clears: 0, wins: 6, games: 4, top: { game: 'wallgo2', plays: 7 }, people: { beat: { name: '봄', w: 4, l: 0, game: 'wallgo2', n: 4 } } },
  one: { plays: 1, days: 1, clears: 0, wins: 0, games: 1, top: { game: 'hidden_word', plays: 1 } },
  none: { plays: 0, days: 0, clears: 0, wins: 0, games: 0 },
} : {};
/** 2027-01-01 00:00 KST: nothing is added to 2026 after it. */
const NEW_YEAR = Date.UTC(2026, 11, 31, 15);

const noop = () => () => {};
const usePreview = () => useSyncExternalStore(noop, () => new URLSearchParams(window.location.search).get('preview') ?? '', () => '');

function useRecap(): { state: State; retry: () => void } {
  const now = useNow(), preview = usePreview();
  const { user, ready } = useAuth();
  const [got, setGot] = useState<{ key: string; value: Exclude<State, 'loading' | 'guest'> } | null>(null);
  const [round, setRound] = useState(0);
  const phase = now ? recapPhase(now) : null;
  const uid = user?.id ?? null;
  const early = preview === '1' && phase !== 'open';
  const key = uid && phase && (phase === 'open' || early) ? `${uid}:${phase}:${round}` : '';
  useEffect(() => {
    if (!key) return;
    let alive = true;
    fetchRecap(early).then((a) => { if (alive) setGot({ key, value: !a ? 'error' : a.status === 'open' ? a : a.status }); });
    return () => { alive = false; };
  }, [key, early]);
  const retry = () => setRound((n) => n + 1);
  // This clock says open, the database's still says not yet (a device a little fast at 12/30 00:00): ask again shortly.
  const tooEarly = phase === 'open' && !!key && got?.key === key && got.value === 'before';
  useEffect(() => {
    if (!tooEarly) return;
    const id = setTimeout(() => setRound((n) => n + 1), 15_000);
    return () => clearTimeout(id);
  }, [tooEarly]);
  if (DEV && preview && preview !== '1') {
    if (!now) return { state: 'loading', retry };
    if (SAMPLES[preview]) return { state: SAMPLES[preview], retry };
    if (preview === 'guest' || preview === 'before' || preview === 'over' || preview === 'error') return { state: preview, retry };
  }
  if (!phase) return { state: 'loading', retry };
  if (key) return { state: got?.key === key ? got.value : 'loading', retry };
  if (phase !== 'open') return { state: phase, retry };
  return { state: ready ? 'guest' : 'loading', retry };
}

type Painted = { text: string; blob: Blob; url: string };
/** The painted card for these words: null while it is being drawn, 'failed' if this browser cannot. */
function useCard(text: CardText | null): Painted | 'failed' | null {
  const key = text ? JSON.stringify(text) : '';
  const [card, setCard] = useState<Painted | null>(null);
  const [failed, setFailed] = useState('');
  useEffect(() => {
    if (!key) return;
    let alive = true, url = '';
    drawRecapCard(JSON.parse(key) as CardText).then(
      (blob) => { if (alive) { url = URL.createObjectURL(blob); setCard({ text: key, blob, url }); } },
      () => { if (alive) setFailed(key); },
    );
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [key]);
  if (failed && failed === key) return 'failed';
  return card?.text === key ? card : null;
}

const BTN = 'flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] px-3 text-[14px] font-black transition active:scale-[.98]';

function CardPicture({ card, alt, loading }: { card: Painted | 'failed' | null; alt: string; loading: string }) {
  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[400px] overflow-hidden rounded-[26px] bg-[linear-gradient(180deg,#0c0730,#35169a_45%,#9a45e8_80%,#ffb27a)] shadow-[0_24px_60px_rgba(0,0,0,.5)] ring-2 ring-white/20 lg:max-w-[460px]">
      {card && card !== 'failed'
        // eslint-disable-next-line @next/next/no-img-element -- painted in this browser (a blob URL)
        ? <img src={card.url} alt={alt} width={1080} height={1350} className="h-full w-full animate-[recap-in_.5s_ease-out] motion-reduce:animate-none" />
        : <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-[14px] font-bold text-white/80">{card === 'failed' ? alt : <span className="animate-pulse">{loading}</span>}</p>}
    </div>
  );
}

/** Phones that can hand the picture itself to another app (KakaoTalk, Instagram, X). */
const canSendFiles = () => {
  try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; }
};

function ShareBox({ data, view, hide, card, name }: { data: RecapData; view: RecapView; hide: boolean; card: Painted | 'failed' | null; name: (k: string) => string }) {
  const sends = useSyncExternalStore(noop, canSendFiles, () => false);
  const locale = useLocale(), en = locale === 'en', c = RECAP_COPY[en ? 'en' : 'ko'];
  const [done, setDone] = useState<'saved' | 'copied' | null>(null);
  const url = `/${locale}${RECAP_PATH}`, share = recapShareText(data, view, en, name, hide);
  const flash = (v: 'saved' | 'copied') => { setDone(v); window.setTimeout(() => setDone(null), 1800); };
  const save = async () => {
    if (!card || card === 'failed') return;
    const file = new File([card.blob], 'puzzlthink-2026.png', { type: 'image/png' });
    // iPhones save a picture from the share sheet; everywhere else the browser downloads it.
    if (/iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch { /* closed */ }
      return;
    }
    const a = document.createElement('a');
    a.href = card.url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    flash('saved');
  };
  const send = async () => {
    if (!card || card === 'failed') return;
    try { await navigator.share({ files: [new File([card.blob], 'puzzlthink-2026.png', { type: 'image/png' })], text: `${share.text}\n${window.location.origin}${url}` }); } catch { /* closed */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}${url}`); countShareEvent('copied', 'play', url); flash('copied'); } catch { /* blocked */ }
  };
  return (
    <div className="grid gap-2.5 lg:mt-6">
      {sends && (
        <button type="button" onClick={send} disabled={!card || card === 'failed'} className={`${BTN} bg-[#ffd84d] text-[#1c0d2b] hover:bg-[#ffe274] disabled:opacity-50`}><Send size={17} />{c.send}</button>
      )}
      <button type="button" onClick={save} disabled={!card || card === 'failed'} className={`${BTN} disabled:opacity-50 ${sends ? 'border border-white/25 bg-white/10 text-white hover:bg-white/15' : 'bg-[#ffd84d] text-[#1c0d2b] hover:bg-[#ffe274]'}`}>
        {done === 'saved' ? <Check size={17} /> : <Download size={17} />}{done === 'saved' ? c.saved : c.save}
      </button>
      <KakaoShareButton preload className="min-h-12 w-full !rounded-[14px] !text-[14px]" get={() => ({ title: share.title, description: share.description || undefined, url, buttonTitle: c.kakaoButton, kind: 'play' })} />
      <SocialShareButtons url={url} text={share.text} buttonClassName="min-h-12 !rounded-[14px] !text-[14px]" className="!gap-2.5" />
      <button type="button" onClick={copy} className={`${BTN} border border-white/25 bg-white/10 text-white hover:bg-white/15`}>
        {done === 'copied' ? <Check size={16} /> : <Link2 size={16} />}{done === 'copied' ? c.copied : c.copy}
      </button>
      <p className="break-keep text-[12.5px] font-medium leading-5 text-white/70">{c.hold} {view === 'beat' || view === 'lost' || view === 'even' ? c.privacyFriend : c.privacy}</p>
    </div>
  );
}

/** Which card to show, and whether the friend on it keeps their name. */
function Picker({ views, view, onView, named, hide, onHide }: { views: RecapView[]; view: RecapView; onView: (v: RecapView) => void; named: boolean; hide: boolean; onHide: (v: boolean) => void }) {
  const c = RECAP_COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const alone = !views.some((v) => v === 'beat' || v === 'lost' || v === 'even');
  return (
    <div className="mx-auto w-full max-w-[400px] lg:mx-0 lg:mt-6">
      {views.length > 1 && (
        <div role="group" aria-label={c.pick} className="flex flex-wrap justify-center gap-2 lg:justify-start">
          {views.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => onView(v)} className={`min-h-11 rounded-full px-4 text-[14px] font-black transition active:scale-[.97] ${v === view ? 'bg-[#ffd84d] text-[#1c0d2b]' : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'}`}>{c.views[v]}</button>
          ))}
        </div>
      )}
      {named && (
        <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-2 text-[13.5px] font-bold text-white/85 lg:justify-start">
          <input type="checkbox" checked={hide} onChange={(e) => onHide(e.target.checked)} className="h-5 w-5 accent-[#ffd84d]" />{c.hide}
        </label>
      )}
      {alone && <p className="mt-3 break-keep text-[13px] font-medium leading-5 text-white/75">{c.noFriend} <Link href="/game-list" className="font-black text-[#ffd84d] underline underline-offset-4">{c.noFriendCta}</Link></p>}
    </div>
  );
}

export default function RecapClient({ picks, gameCount }: { picks: RecapPick[]; gameCount: number }) {
  const en = useLocale() === 'en', c = RECAP_COPY[en ? 'en' : 'ko'];
  const tc = useTranslations('Common');
  const name = (key: string) => (tc.has(key) ? tc(key) : '');
  const now = useNow();
  const { state, retry } = useRecap();
  const data = typeof state === 'object' ? state : null;
  const played = data && data.plays > 0 ? data : null;
  const closed = state === 'before' || state === 'over';
  // A card for whoever played; the question-mark one for guests and for members with nothing to count yet.
  const [picked, setPicked] = useState<RecapView | null>(null), [hide, setHide] = useState(false);
  const views: RecapView[] = played ? recapViews(played) : ['year'], view = picked && views.includes(picked) ? picked : views[0];
  const person = played && (view === 'beat' || view === 'lost' || view === 'even') ? played.people?.[view] : undefined;
  const text = played ? cardText(played, view, en, name, hide) : state === 'guest' || data ? cardText(null, 'year', en, name) : null;
  const card = useCard(text);
  const yearOver = now >= NEW_YEAR;

  const [title, lead] = state === 'before' ? [c.before, c.beforeLead]
    : state === 'over' ? [c.over, c.overLead]
      : state === 'error' ? [c.error, c.errorLead]
        : state === 'guest' ? [c.guest, c.guestLead]
          : played ? (played.plays < 5 && !yearOver ? [c.few(recapNumber(played.plays)), c.fewLead] : [c.mine, yearOver ? c.mineLeadDone : c.mineLead])
            : data ? [c.none, yearOver ? c.noneLeadDone : c.noneLead] : [c.loading, ''];
  const topId = played?.top ? recapGame(played.top.game)?.game.id : undefined;
  const shown = picks.filter((p) => p.id !== topId).slice(0, 4);

  return (
    <>
      <section className="overflow-hidden rounded-b-[34px] bg-[radial-gradient(120%_70%_at_50%_0%,#3a1c86_0%,#1a0f45_55%,#0c0730_100%)] px-4 pb-10 pt-8 text-white sm:px-6 lg:pb-14 lg:pt-12">
        <div className={`mx-auto grid max-w-5xl gap-6 ${closed || state === 'error' ? '' : 'lg:grid-cols-[460px_minmax(0,1fr)] lg:items-center lg:gap-14'}`}>
          {!closed && state !== 'error' && (
            <div className={`${played ? 'order-2' : 'order-3'} lg:order-1`}><CardPicture card={card} loading={c.loading} alt={played && text ? c.alt(`${text.lead} ${text.hero}${text.unit}`, text.caption) : c.altGuest} /></div>
          )}
          <div className={`min-w-0 ${closed || state === 'error' ? 'mx-auto max-w-xl py-6 text-center lg:py-12' : 'order-1 contents text-center lg:order-2 lg:block lg:text-left'}`}>
            <div className="order-1">
              <h1 className="text-[15px] font-black text-[#ffd84d]">{c.kicker} {c.title}</h1>
              <p role="status" className="mt-2 break-keep font-[family-name:'PT_Recap'] text-[34px] leading-[1.14] sm:text-[42px] lg:text-[50px]">{title}</p>
              {lead && <p className="mx-auto mt-3 max-w-md break-keep text-[15px] font-medium leading-6 text-white/80 lg:mx-0">{lead}</p>}
              {played && <div className="mt-5 lg:mt-0"><Picker views={views} view={view} onView={setPicked} named={!!person?.name} hide={hide} onHide={setHide} /></div>}
            </div>
            {/* On a phone the card comes before its share buttons, but the way in (sign in, a first game) comes before the sample card. */}
            <div className={`${played ? 'order-3' : 'order-2'} mx-auto w-full max-w-[400px] lg:mx-0`}>
              {played && <ShareBox data={played} view={view} hide={hide} card={card} name={name} />}
              {data && !played && <Link href={shown[0].href} className={`${BTN} bg-[#ffd84d] text-[#1c0d2b] lg:mt-6`}>{c.noneCta}<ChevronRight size={17} /></Link>}
              {state === 'guest' && (
                <div className="rounded-[22px] border border-white/20 bg-white/10 p-4 text-center lg:mt-6 lg:p-5">
                  <p className="flex items-center justify-center gap-1.5 text-[18px] font-black"><ArrowDown size={18} className="text-[#ffd84d]" aria-hidden />{c.guestCta}</p>
                  <div className="mt-3.5 flex min-h-11 justify-center"><AuthButton full source="recap" /></div>
                  <p className="mt-3 break-keep text-[12.5px] font-medium leading-5 text-white/70">{c.guestNote}</p>
                </div>
              )}
              {state === 'error' && <button type="button" onClick={retry} className={`${BTN} mx-auto mt-6 bg-[#ffd84d] px-6 text-[#1c0d2b]`}><RotateCw size={16} />{c.retry}</button>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-9 sm:px-6">
        {!data && (
          <section className="mb-9">
            <h2 className="text-[20px] font-black tracking-[-0.03em]">{c.about}</h2>
            <p className="mt-2 max-w-2xl break-keep text-[15px] leading-7 text-black/70">{c.aboutText(gameCount)}</p>
          </section>
        )}
        <section>
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[20px] font-black tracking-[-0.03em]">{played ? c.gamesMine : c.games}</h2>
            <Link href="/game-list" className="flex min-h-11 shrink-0 items-center text-[13.5px] font-black text-black/60 hover:text-black">{c.all}<ChevronRight size={15} /></Link>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {shown.map((p) => (
              <li key={p.id} data-play-game={p.id}>
                <Link href={p.href} className="flex h-full flex-col overflow-hidden rounded-[20px] border border-black/10 bg-white transition hover:-translate-y-0.5 active:scale-[.98]">
                  <span className="block aspect-[5/4] w-full overflow-hidden bg-[#17201e]">{p.tile}</span>
                  <span className="block p-3.5">
                    <b className="block break-keep text-[16px] font-black leading-5 tracking-[-0.03em]">{p.name}</b>
                    <span className="mt-1 line-clamp-2 break-keep text-[12.5px] font-medium leading-[18px] text-black/60">{p.desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data && <Link href="/records" className="mt-4 inline-flex min-h-11 items-center text-[13.5px] font-black text-black/60 hover:text-black">{c.records}<ChevronRight size={15} /></Link>}
        </section>
      </div>
    </>
  );
}
