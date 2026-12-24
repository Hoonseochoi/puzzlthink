"use client";

// The inside of a 게임 리뷰 card (GameReviews loads it when the card is near the screen): the average, my review or the
// stars to tap (a tap posts them), and the newest reviews. Everything before a tap has a fixed height, so loading moves nothing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Eye, EyeOff, Flag, LogIn, PenLine, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../AuthProvider';
import { Stone } from '../StoneAvatar';
import {
  type GameReview, type GameReviewPage, type MyGameReview, type ReviewRefusal, REVIEW_MAX, STARS_ONLY,
  deleteGameReview, hideGameReview, listGameReviews, recordLine, reportGameReview, saveGameReview,
} from '@/lib/gameReviews';
import { markSignupSource } from '@/lib/signupSource';
import type { GameId } from '@/lib/stats';

const UI = {
  ko: {
    star: (n: number) => `별 ${n}개`, words: ['', '별로예요', '아쉬워요', '괜찮아요', '재밌어요', '최고예요'], tap: '별을 누르면 바로 등록돼요', saving: '등록 중…', saved: '별점을 등록했어요',
    count: (n: number) => `리뷰 ${n.toLocaleString('ko-KR')}개`, none: '아직 리뷰가 없어요. 첫 리뷰를 남겨 주세요.', loading: '리뷰를 불러오는 중…', failed: '리뷰를 불러오지 못했어요.', retry: '다시 불러오기',
    guest: '로그인하면 리뷰를 남길 수 있어요', signIn: '로그인', notYet: '한 판을 끝내면 리뷰를 남길 수 있어요', banned: (t: string) => `채팅 제한 중이라 ${t}까지 리뷰를 쓸 수 없어요`,
    placeholder: '한 줄 더 남겨 주세요. 어떤 점이 좋았나요? (안 써도 돼요)', starsOnlyNote: '이 게임은 숨은 규칙이 알려지지 않게 별점만 받아요.', post: '글 등록', posting: '등록 중…', close: '닫기',
    mine: '내 리뷰', edit: '수정', del: '삭제', delAsk: '내 리뷰를 지울까요?', delFailed: '지우지 못했어요. 잠시 뒤에 다시 해 주세요.', hiddenMine: '신고로 가려져 나에게만 보여요', hidden: '가려진 리뷰',
    member: '회원', staff: '퍼띵 운영자', starsOnly: '별점만 남겼어요', more: '더 보기', moreLoading: '불러오는 중…',
    report: '신고', reportAsk: '이 리뷰를 신고할까요? 서로 다른 세 명이 신고하면 가려져요.', reported: '신고했어요', hide: '가리기', show: '다시 보이기',
    err: {
      login: '로그인이 필요해요.', game: '이 게임에는 리뷰를 남길 수 없어요.', play: '저장된 기록이 아직 없어요. 한 판을 끝낸 뒤 다시 남겨 주세요.', stars: '별점을 골라 주세요.', long: `${REVIEW_MAX}자까지 쓸 수 있어요.`,
      notext: '이 게임은 별점만 남길 수 있어요.', rate: '너무 자주 고치고 있어요. 나중에 다시 해 주세요.', banned: '채팅 제한 중이라 리뷰를 쓸 수 없어요.',
      profanity: '욕설이나 비하 표현은 쓸 수 없어요.', sexual: '선정적인 표현은 쓸 수 없어요.', phone: '전화번호는 남길 수 없어요.', rrn: '주민등록번호는 남길 수 없어요.', email: '이메일 주소는 남길 수 없어요.',
      contact: '메신저 아이디나 오픈채팅은 남길 수 없어요.', link: '다른 사이트 링크는 남길 수 없어요.', error: '등록하지 못했어요. 잠시 뒤에 다시 해 주세요.',
    } satisfies Record<ReviewRefusal, string>,
  },
  en: {
    star: (n: number) => `${n} ${n === 1 ? 'star' : 'stars'}`, words: ['', 'Not for me', 'Could be better', 'Okay', 'Fun', 'Loved it'], tap: 'Tap a star and it is posted', saving: 'Posting…', saved: 'Your stars are posted',
    count: (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'review' : 'reviews'}`, none: 'No reviews yet. Be the first.', loading: 'Loading reviews…', failed: 'Could not load the reviews.', retry: 'Try again',
    guest: 'Sign in to leave a review', signIn: 'Sign in', notYet: 'Finish one game to leave a review', banned: (t: string) => `You are muted, so no reviews until ${t}`,
    placeholder: 'Add a line? What did you like or miss? (optional)', starsOnlyNote: 'Stars only here, so the hidden rule stays hidden.', post: 'Post text', posting: 'Posting…', close: 'Close',
    mine: 'My review', edit: 'Edit', del: 'Delete', delAsk: 'Delete your review?', delFailed: 'Could not delete it. Please try again shortly.', hiddenMine: 'Hidden after reports; only you see it', hidden: 'Hidden review',
    member: 'Member', staff: 'PUZZLTHINK staff', starsOnly: 'Stars only', more: 'Show more', moreLoading: 'Loading…',
    report: 'Report', reportAsk: 'Report this review? It is hidden once three different members report it.', reported: 'Reported', hide: 'Hide', show: 'Show again',
    err: {
      login: 'Please sign in.', game: 'This game takes no reviews.', play: 'No saved result yet. Finish a game and try again.', stars: 'Pick a star rating.', long: `Up to ${REVIEW_MAX} characters.`,
      notext: 'This game takes stars only.', rate: 'Too many edits. Please try again later.', banned: 'You are muted, so you cannot review right now.',
      profanity: 'Swearing and slurs are not allowed.', sexual: 'Sexual content is not allowed.', phone: 'Phone numbers are not allowed.', rrn: 'ID numbers are not allowed.', email: 'E-mail addresses are not allowed.',
      contact: 'Messenger IDs and open-chat links are not allowed.', link: 'Links to other sites are not allowed.', error: 'Could not post. Please try again shortly.',
    } satisfies Record<ReviewRefusal, string>,
  },
} as const;
type Ui = (typeof UI)[keyof typeof UI];

const day = (ms: number, en: boolean) => {
  const v = new Intl.DateTimeFormat(en ? 'en-US' : 'en-CA', en ? { timeZone: 'Asia/Seoul', year: 'numeric', month: 'short', day: 'numeric' } : { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  return en ? v : v.replaceAll('-', '.');
};
const clockTime = (iso: string, en: boolean) => new Intl.DateTimeFormat(en ? 'en-GB' : 'ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));

const GOLD = '#ffc23d';
function StarRow({ n, size, dark, label }: { n: number; size: number; dark: boolean; label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-px" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => { const on = i <= Math.round(n); return <Star key={i} size={size} fill={on ? GOLD : 'transparent'} color={on ? (dark ? GOLD : '#d99a12') : dark ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.25)'} />; })}
    </span>
  );
}

export default function ReviewPanel({ game, place, dark, en }: { game: GameId; place: 'result' | 'page'; dark: boolean; en: boolean }) {
  const ui: Ui = en ? UI.en : UI.ko;
  const { user, ready, configured, signIn } = useAuth();
  const rows = place === 'page' ? 3 : 2;
  const [page, setPage] = useState<GameReviewPage | null | undefined>(undefined);
  const [full, setFull] = useState(false); // 더 보기 was pressed: whole texts, report buttons, and further pages
  const [busyMore, setBusyMore] = useState(false);
  const [reported, setReported] = useState<ReadonlySet<number>>(() => new Set());
  const [draft, setDraft] = useState<{ stars: number; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [starState, setStarState] = useState<'saving' | 'saved' | null>(null);
  const wanted = useRef<number | null>(null); // the last star tapped and not sent yet
  const sending = useRef<Promise<void> | null>(null);
  const starsOnly = STARS_ONLY.has(game);

  // One more than the rows shown: my own review sits above the list, not in it.
  const load = useCallback(async () => { setFull(false); setPage(await listGameReviews(game, rows + 1)); }, [game, rows]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    listGameReviews(game, rows + 1).then((p) => { if (alive) setPage(p); });
    return () => { alive = false; };
  }, [ready, user?.id, game, rows]);

  // Typing must not reach a game's own window shortcuts.
  const textRef = useRef<HTMLTextAreaElement>(null);
  const writing = !!draft && !starsOnly;
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const stop = (e: Event) => e.stopPropagation();
    for (const type of ['keydown', 'keyup', 'keypress']) el.addEventListener(type, stop);
    return () => { for (const type of ['keydown', 'keyup', 'keypress']) el.removeEventListener(type, stop); };
  }, [writing]);

  const me = page?.me;
  const mine = me?.review ?? null;
  const others = (page?.items ?? []).filter((r) => !r.mine);
  const canWrite = !!me?.member && !me.banned_until && (place === 'result' || me.can_write || !!mine);

  // One tap posts the stars (owner, 12/24); the text is an extra. The first tap goes out at once, and stars changed after
  // it are sent together once the finger rests, since the server allows only a few saves a day.
  const sendStars = async (body: string) => {
    for (let first = true; ; first = false) {
      if (!first) await new Promise((done) => window.setTimeout(done, 700));
      const stars = wanted.current;
      if (stars === null) break;
      wanted.current = null;
      const refused = await saveGameReview(game, stars, body, place === 'result');
      if (refused) { wanted.current = null; setStarState(null); setErr(ui.err[refused] ?? ui.err.error); return; }
      if (wanted.current === null) setStarState('saved');
      await load();
    }
  };
  const pick = (stars: number) => {
    setErr(null);
    setDraft((d) => ({ stars, body: d?.body ?? '' }));
    if (starState && draft?.stars === stars) return; // on its way or saved already
    setStarState('saving');
    wanted.current = stars;
    sending.current ??= sendStars(starsOnly ? '' : mine?.body ?? '').finally(() => { sending.current = null; });
  };
  const close = () => { setDraft(null); setErr(null); setStarState(null); };
  const submit = async () => {
    if (!draft || busy) return;
    setBusy(true); setErr(null);
    wanted.current = null; // this save carries the stars too
    await sending.current;
    const refused = await saveGameReview(game, draft.stars, draft.body.trim(), place === 'result');
    setBusy(false);
    if (refused) { setErr(ui.err[refused] ?? ui.err.error); return; }
    close();
    await load();
  };
  const remove = async () => {
    if (busy || !window.confirm(ui.delAsk)) return;
    setBusy(true);
    wanted.current = null;
    await sending.current;
    const ok = await deleteGameReview(game);
    setBusy(false);
    if (!ok) { setErr(ui.delFailed); return; }
    close();
    await load();
  };
  const more = async () => {
    if (!page || busyMore) return;
    if (!full && others.length > rows) { setFull(true); return; } // what is loaded already first
    setFull(true);
    if (!page.next) return;
    setBusyMore(true);
    const p = await listGameReviews(game, 10, page.next);
    setBusyMore(false);
    if (p) setPage((cur) => (cur ? { ...cur, items: [...cur.items, ...p.items.filter((r) => !cur.items.some((x) => x.id === r.id))], next: p.next } : p));
  };
  const report = async (r: GameReview) => {
    if (!window.confirm(ui.reportAsk)) return;
    const done = await reportGameReview(r.id);
    if (!done.ok) return;
    setReported((s) => new Set(s).add(r.id));
    if (done.hidden) setPage((cur) => (cur ? { ...cur, items: cur.items.filter((x) => x.id !== r.id) } : cur));
  };
  const setHidden = async (r: GameReview, hidden: boolean) => {
    if (await hideGameReview(r.id, hidden)) setPage((cur) => (cur ? { ...cur, items: cur.items.map((x) => (x.id === r.id ? { ...x, hidden } : x)) } : cur));
  };

  const dim = dark ? 'text-white/50' : 'text-black/50';
  const box = dark ? 'bg-white/[0.05]' : 'bg-white ring-1 ring-black/5';
  const small = `inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-black ${dark ? 'bg-white/10 text-white/80 hover:bg-white/15' : 'bg-black/[0.06] text-black/70 hover:bg-black/10'}`;
  const count = page?.count ?? 0;
  const hasMore = !!page && (full ? !!page.next : count > (mine && !mine.hidden ? 1 : 0) + rows || others.slice(0, rows).some((r) => r.body.length > 18));

  const hint = !page ? (page === null ? '' : ui.loading) : !me?.member ? ui.guest : me.banned_until ? ui.banned(clockTime(me.banned_until, en)) : canWrite ? ui.tap : ui.notYet;

  return (
    <div>
      {/* the average and the count */}
      {place === 'page' ? (
        <div className="box-content flex h-[76px] items-center gap-4 pt-2">
          <div className="w-[92px] shrink-0 text-center">
            <p className="font-mono text-[32px] font-black leading-none">{page?.avg != null ? Number(page.avg).toFixed(1) : '–'}</p>
            <p className="mt-1.5 flex justify-center"><StarRow n={page?.avg ?? 0} size={13} dark={dark} label={ui.star(Math.round(page?.avg ?? 0))} /></p>
            <p className={`mt-1 text-[11px] font-bold leading-none ${dim}`}>{ui.count(count)}</p>
          </div>
          <ol className="min-w-0 max-w-[340px] flex-1 space-y-[3px]">
            {[5, 4, 3, 2, 1].map((s, i) => (
              <li key={s} className={`flex h-[12px] items-center gap-2 font-mono text-[10px] font-bold ${dim}`} aria-label={`${ui.star(s)}: ${page?.dist?.[i] ?? 0}`}>
                <span className="w-2 shrink-0">{s}</span>
                <span className={`h-1.5 min-w-0 flex-1 overflow-hidden rounded-full ${dark ? 'bg-white/10' : 'bg-black/10'}`}><span className="block h-full rounded-full" style={{ background: GOLD, width: `${count ? ((page?.dist?.[i] ?? 0) / count) * 100 : 0}%` }} /></span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className={`flex h-[20px] items-center gap-1.5 text-[12px] font-bold ${dim}`}>
          {count > 0 && <><Star size={12} fill={GOLD} color={GOLD} /><b className={`font-mono font-black ${dark ? 'text-white' : 'text-[#17201e]'}`}>{Number(page!.avg).toFixed(1)}</b><span>{ui.count(count)}</span></>}
        </p>
      )}

      {/* my review, or the stars to tap (the text box opens under them) */}
      <div className="mt-2 min-h-[70px]">
        {mine && !draft ? (
          <MineRow r={mine} record={recordLine(game, page?.items.find((r) => r.mine)?.record ?? null, en)} ui={ui} dark={dark} box={box} dim={dim} small={small} starsOnly={starsOnly}
            onEdit={() => { setErr(null); setDraft({ stars: mine.stars, body: mine.body }); }} />
        ) : (
          <>
            <div className="-ml-1.5 flex h-[42px] items-center" role="radiogroup" aria-label={ui.tap}>
              {[1, 2, 3, 4, 5].map((i) => {
                const on = !!draft && i <= draft.stars;
                return (
                  <button key={i} type="button" role="radio" aria-checked={draft?.stars === i} aria-label={ui.star(i)} disabled={!canWrite || busy} onClick={() => pick(i)}
                    className="flex h-[42px] w-[42px] items-center justify-center rounded-lg transition active:scale-90 disabled:opacity-45">
                    <Star size={30} strokeWidth={1.8} fill={on ? GOLD : 'transparent'} color={on ? GOLD : dark ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.4)'} />
                  </button>
                );
              })}
            </div>
            <div className="flex h-[28px] items-center justify-between gap-2">
              {/* closed before the stars were refused: say so here, the text box is gone */}
              <p role={err && !draft ? 'alert' : 'status'} className={`flex min-w-0 items-center gap-1 text-[12px] font-bold ${err && !draft ? (dark ? 'text-[#ff9b8f]' : 'text-[#c2410c]') : dim}`}>
                {draft && starState === 'saved' && <Check size={13} strokeWidth={3} className={`shrink-0 ${dark ? 'text-[#7ff0bf]' : 'text-[#0f8a5f]'}`} />}
                <span className="truncate">{!draft ? err ?? hint : starState ? ui[starState] : ui.words[draft.stars]}</span>
              </p>
              {page && !me?.member && ready && configured && <button type="button" onClick={() => { markSignupSource(place === 'result' ? 'result' : 'other'); void signIn(); }} className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-black ${dark ? 'bg-white text-[#0a0b10]' : 'bg-[#17201e] text-white'}`}><LogIn size={13} />{ui.signIn}</button>}
            </div>
            {draft && (
              <div className="mt-1">
                {starsOnly ? <p className={`break-keep text-[12px] font-bold leading-5 ${dim}`}>{ui.starsOnlyNote}</p> : (
                  <textarea ref={textRef} value={draft.body} onChange={(e) => { const body = e.target.value.slice(0, REVIEW_MAX); setErr(null); setDraft((d) => (d ? { ...d, body } : d)); }} rows={3} maxLength={REVIEW_MAX}
                    placeholder={ui.placeholder} aria-label={ui.placeholder}
                    className={`block w-full touch-auto select-text resize-none rounded-xl border px-3 py-2.5 text-[16px] leading-6 outline-none ${dark ? 'border-white/12 bg-black/30 text-white placeholder:text-white/35 focus:border-[#ffc23d]/60' : 'border-black/12 bg-white text-[#17201e] placeholder:text-black/35 focus:border-[#d99a12]'}`} />
                )}
                <p role={err ? 'alert' : undefined} className={`mt-1 min-h-5 break-keep text-[12px] font-bold leading-5 ${err ? (dark ? 'text-[#ff9b8f]' : 'text-[#c2410c]') : dim}`}>{err ?? (starsOnly ? '' : `${draft.body.length} / ${REVIEW_MAX}`)}</p>
                <div className="mt-1 flex items-center gap-2">
                  {mine && <button type="button" disabled={busy} onClick={remove} className={`${small} !px-3 !py-2`}><Trash2 size={13} />{ui.del}</button>}
                  <button type="button" disabled={busy} onClick={close} className={`${small} ml-auto !px-3.5 !py-2`}>{ui.close}</button>
                  {!starsOnly && <button type="button" disabled={busy || (!draft.body.trim() && !mine?.body && !err)} onClick={submit} className="rounded-full bg-[#ffc23d] px-5 py-2 text-[13px] font-black text-[#2b1d00] transition hover:brightness-110 disabled:opacity-50">{busy ? ui.posting : ui.post}</button>}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* the newest reviews */}
      <div className={`mt-2 ${full ? '' : place === 'page' ? 'h-[188px]' : 'h-[124px]'}`}>
        {!others.length ? (
          <div className={`flex h-full min-h-[124px] flex-col items-center justify-center gap-2 rounded-xl px-4 text-center text-[12.5px] font-bold ${box} ${dim}`}>
            <p className="break-keep">{page === undefined ? ui.loading : page === null ? ui.failed : mine ? '' : ui.none}</p>
            {page === null && <button type="button" onClick={() => { setPage(undefined); void load(); }} className={small}>{ui.retry}</button>}
          </div>
        ) : (
          <ul className="space-y-1">
            {(full ? others : others.slice(0, rows)).map((r) => (
              <li key={r.id} className={`flex gap-2.5 rounded-xl px-2.5 py-1.5 ${box} ${full ? '' : 'h-[60px] overflow-hidden'} ${r.hidden ? 'opacity-55' : ''}`}>
                <span className="mt-0.5 shrink-0"><Stone name={r.nickname ?? ui.member} size={28} stone={r.stone} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex h-[17px] items-center gap-1.5">
                    <span className={`min-w-0 truncate text-[12.5px] font-black ${r.staff ? 'text-[#e0a11e]' : ''}`}>{r.staff ? ui.staff : r.nickname ?? ui.member}</span>
                    <StarRow n={r.stars} size={11} dark={dark} label={ui.star(r.stars)} />
                    <span className={`ml-auto shrink-0 font-mono text-[10px] font-bold ${dark ? 'text-white/35' : 'text-black/40'}`}>{day(r.at, en)}</span>
                  </p>
                  <p className={`h-[15px] truncate text-[11px] font-bold leading-[15px] ${dark ? 'text-[#ffd98a]/85' : 'text-[#9a6a10]'}`}>{recordLine(game, r.record, en)}</p>
                  {r.body ? <p className={`text-[13px] ${full ? 'break-words pb-0.5 pt-0.5 leading-[20px]' : 'truncate leading-[16px]'} ${dark ? 'text-white/85' : 'text-black/80'}`}>{r.body}</p>
                    : <p className={`text-[11.5px] font-bold leading-[16px] ${dark ? 'text-white/30' : 'text-black/35'}`}>{starsOnly ? '' : ui.starsOnly}</p>}
                  {full && me?.member && !r.staff && (
                    <p className="flex justify-end gap-1">
                      {me.staff ? <button type="button" onClick={() => setHidden(r, !r.hidden)} className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${dim}`}>{r.hidden ? <Eye size={12} /> : <EyeOff size={12} />}{r.hidden ? ui.show : ui.hide}</button>
                        : reported.has(r.id) ? <span className={`px-2 py-1 text-[11px] font-bold ${dim}`}>{ui.reported}</span>
                        : <button type="button" onClick={() => report(r)} className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${dim}`}><Flag size={11} />{ui.report}</button>}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex h-[36px] items-end justify-center">
        {hasMore && <button type="button" disabled={busyMore} onClick={more} className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[12px] font-black ${dark ? 'text-white/65 hover:bg-white/10' : 'text-black/60 hover:bg-black/5'}`}>{busyMore ? ui.moreLoading : ui.more}<ChevronDown size={14} /></button>}
      </div>
    </div>
  );
}

/** My review in place of the stars, in the same height: stars, 수정, my record and the text. */
function MineRow({ r, record, ui, dark, box, dim, small, starsOnly, onEdit }: {
  r: MyGameReview; record: string | null; ui: Ui; dark: boolean; box: string; dim: string; small: string; starsOnly: boolean; onEdit: () => void;
}) {
  return (
    <div className={`flex h-[70px] items-center gap-2 rounded-xl px-3 ring-1 ring-[#ffc23d]/40 ${box}`}>
      <div className="min-w-0 flex-1">
        <p className="flex h-[18px] items-center gap-1.5"><span className="shrink-0 rounded-full bg-[#ffc23d] px-1.5 py-px text-[10px] font-black leading-[14px] text-[#2b1d00]">{ui.mine}</span><StarRow n={r.stars} size={13} dark={dark} label={ui.star(r.stars)} /></p>
        <p className={`truncate text-[11px] font-bold leading-[16px] ${dark ? 'text-[#ffd98a]/85' : 'text-[#9a6a10]'}`}>{r.hidden ? ui.hiddenMine : record}</p>
        <p className={`truncate text-[13px] leading-[18px] ${r.body ? '' : dim}`}>{r.body || (starsOnly ? '' : ui.starsOnly)}</p>
      </div>
      <button type="button" onClick={onEdit} className={small}><PenLine size={12} />{ui.edit}</button>
    </div>
  );
}
