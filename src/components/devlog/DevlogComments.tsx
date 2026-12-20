"use client";

// Comments under a 개발 노트 article (src/lib/devlogComments.ts). Anyone can read; members write, delete their own and
// report others (3 reports hide a comment). The server applies the 라운지 rules; this only shows why a post was refused.
import { useCallback, useEffect, useState } from 'react';
import { Flag, LogIn, MessageSquare, Send, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { COMMENT_MAX, type CommentApi, type CommentRefusal, type DevlogComment, type DevlogCommentPage, devlogApi } from '@/lib/devlogComments';

const UI = {
  ko: {
    title: '댓글', lead: '읽은 소감이나 궁금한 점을 남겨 주세요. 로그인한 회원만 쓸 수 있고, 라운지와 같은 규칙(욕설·개인정보·외부 링크 금지)이 적용돼요.',
    placeholder: '댓글을 남겨 주세요', post: '등록', posting: '등록 중…', guest: '로그인하면 댓글을 남길 수 있어요.', signIn: '로그인',
    empty: '아직 댓글이 없어요. 첫 댓글을 남겨 주세요.', loading: '댓글을 불러오는 중…', offline: '댓글을 불러오지 못했어요.',
    member: '회원', subject: '주인공', staff: '퍼띵 운영자', mine: '내 댓글', del: '삭제', delAsk: '이 댓글을 지울까요?', report: '신고', reportAsk: '이 댓글을 신고할까요? 서로 다른 세 명이 신고하면 가려져요.', reported: '신고했어요',
    banned: (until: string) => `채팅 제한 중이에요 (${until}까지). 라운지와 댓글을 쓸 수 없어요.`,
    err: {
      login: '로그인이 필요해요.', slug: '이 글에는 댓글을 달 수 없어요.', empty: '내용을 입력해 주세요.', long: `${COMMENT_MAX}자까지 쓸 수 있어요.`,
      banned: '채팅 제한 중이라 댓글을 쓸 수 없어요.', fast: '조금만 기다렸다가 다시 써 주세요.', rate: '댓글을 너무 자주 쓰고 있어요. 잠시 뒤에 다시 써 주세요.',
      repeat: '같은 내용을 이미 남겼어요.', profanity: '욕설이나 비하 표현은 쓸 수 없어요.', sexual: '선정적인 표현은 쓸 수 없어요.',
      phone: '전화번호는 남길 수 없어요.', rrn: '주민등록번호는 남길 수 없어요.', email: '이메일 주소는 남길 수 없어요.',
      contact: '메신저 아이디나 오픈채팅은 남길 수 없어요.', link: '다른 사이트 링크는 남길 수 없어요.', error: '등록하지 못했어요. 잠시 뒤에 다시 시도해 주세요.',
    } satisfies Record<CommentRefusal, string>,
  },
  en: {
    title: 'Comments', lead: 'Thoughts or questions? Members can comment; the lounge rules apply (no abuse, personal details or outside links).',
    placeholder: 'Write a comment', post: 'Post', posting: 'Posting…', guest: 'Sign in to comment.', signIn: 'Sign in',
    empty: 'No comments yet. Be the first.', loading: 'Loading comments…', offline: 'Could not load the comments.',
    member: 'Member', subject: 'Featured player', staff: 'PUZZLTHINK staff', mine: 'You', del: 'Delete', delAsk: 'Delete this comment?', report: 'Report', reportAsk: 'Report this comment? It is hidden once three different members report it.', reported: 'Reported',
    banned: (until: string) => `You are muted until ${until}. The lounge and comments are closed to you until then.`,
    err: {
      login: 'Please sign in.', slug: 'Comments are not open on this note.', empty: 'Write something first.', long: `Up to ${COMMENT_MAX} characters.`,
      banned: 'You are muted, so you cannot comment right now.', fast: 'Wait a moment before posting again.', rate: 'Too many comments in a short time. Try again later.',
      repeat: 'You already posted that.', profanity: 'Swearing and slurs are not allowed.', sexual: 'Sexual content is not allowed.',
      phone: 'Phone numbers are not allowed.', rrn: 'ID numbers are not allowed.', email: 'E-mail addresses are not allowed.',
      contact: 'Messenger IDs and open-chat links are not allowed.', link: 'Links to other sites are not allowed.', error: 'Could not post. Please try again shortly.',
    } satisfies Record<CommentRefusal, string>,
  },
} as const;

const stamp = (ms: number, locale: 'ko' | 'en') =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));

/**
 * `api` / `title` / `lead`: the same list on another page (미스터리 사인's 랭커들의 풀이 uses its own msn_comment_* RPCs;
 * every article footer uses article_comment_* through ArticleEngage). `onCount` hears the comment count after each load.
 */
export default function DevlogComments({ slug, locale: loc, api: given, title, lead, compact = false, onCount }: { slug: string; locale: string; api?: CommentApi; title?: string; lead?: string; compact?: boolean; onCount?: (count: number) => void }) {
  const locale = loc === 'en' ? 'en' : 'ko';
  const ui = UI[locale];
  const [api] = useState(() => given ?? devlogApi(slug));
  const { user, ready, signIn } = useAuth();
  const [page, setPage] = useState<DevlogCommentPage | null | undefined>(undefined);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [reported, setReported] = useState<Set<number>>(() => new Set());
  useEffect(() => { if (page) onCount?.(page.count); }, [page, onCount]);

  const load = useCallback(async () => { setPage(await api.list()); }, [api]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    api.list().then((p) => { if (alive) setPage(p); });
    return () => { alive = false; };
  }, [ready, user?.id, api]);

  const submit = async () => {
    const text = body.trim();
    if (!text) { setErr(ui.err.empty); return; }
    setBusy(true); setErr(null);
    const r = await api.post(text);
    setBusy(false);
    if (!r.ok) { setErr(ui.err[r.reason] ?? ui.err.error); return; }
    setBody('');
    await load();
  };
  const remove = async (c: DevlogComment) => {
    if (!window.confirm(ui.delAsk)) return;
    if (await api.remove(c.id)) await load();
  };
  const report = async (c: DevlogComment) => {
    if (!window.confirm(ui.reportAsk)) return;
    const r = await api.report(c.id);
    if (r.ok) setReported((s) => new Set(s).add(c.id));
    if (r.hidden) await load();
  };

  const member = !!user;
  const bannedUntil = page?.me.bannedUntil ?? null;
  const count = page?.count ?? 0;
  // A 고수 칼럼's own player is pinned above everyone else (oldest first among theirs, like the rest).
  const items = page ? [...page.items.filter((c) => c.is_subject), ...page.items.filter((c) => !c.is_subject)] : [];
  return (
    <section id="comments" className={`${compact ? 'mt-8' : 'mt-16'} scroll-mt-20`} aria-labelledby="comments-title">
      <h2 id="comments-title" className={`flex items-center gap-2 ${compact ? 'text-lg' : 'text-2xl'} font-black tracking-[-0.03em]`}><MessageSquare size={compact ? 17 : 20} className="text-(--accent)" />{title ?? ui.title}{page ? <span className="font-mono text-base text-white/40">{count}</span> : null}</h2>
      <p className="mt-3 break-keep text-[14px] leading-7 text-white/50">{lead ?? ui.lead}</p>

      <div className="mt-5 rounded-[18px] border border-white/10 bg-white/[0.035] p-4 sm:p-5">
        {!ready ? <p className="text-[13px] font-bold text-white/45">{ui.loading}</p>
          : !member ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="break-keep text-[13.5px] font-bold text-white/70">{ui.guest}</p>
              <button type="button" onClick={() => signIn()} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-black text-[#0a0b10]"><LogIn size={14} />{ui.signIn}</button>
            </div>
          ) : bannedUntil ? (
            <p className="rounded-xl bg-[#d0473f]/15 px-3 py-2.5 text-[13px] font-bold text-[#ffb3a8]">{ui.banned(stamp(bannedUntil, locale))}</p>
          ) : (
            <div>
              <textarea value={body} onChange={(e) => { setBody(e.target.value.slice(0, COMMENT_MAX)); setErr(null); }} rows={3} maxLength={COMMENT_MAX}
                placeholder={ui.placeholder} aria-label={ui.placeholder}
                className="block w-full resize-y rounded-xl border border-white/10 bg-black/30 px-3.5 py-3 text-[15px] leading-7 text-white outline-none placeholder:text-white/30 focus:border-(--accent)/60" />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className={`min-h-5 break-keep text-[12.5px] font-bold ${err ? 'text-[#ff9b8f]' : 'text-white/35'}`} role={err ? 'alert' : undefined}>{err ?? `${body.length} / ${COMMENT_MAX}`}</p>
                <button type="button" onClick={submit} disabled={busy || !body.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--accent) px-4 py-2 text-[13px] font-black text-black/85 transition hover:brightness-110 disabled:opacity-40"><Send size={14} />{busy ? ui.posting : ui.post}</button>
              </div>
            </div>
          )}
      </div>

      <ul className="mt-4 space-y-2.5">
        {page === undefined && ready && <li className="px-1 text-[13px] font-bold text-white/40">{ui.loading}</li>}
        {page === null && <li className="px-1 text-[13px] font-bold text-white/40">{ui.offline}</li>}
        {page && page.items.length === 0 && <li className="px-1 text-[13px] font-bold text-white/40">{ui.empty}</li>}
        {page && items.map((c) => (
          <li key={c.id} className={c.is_subject
            ? 'rounded-[16px] border border-[#e8c77a]/70 bg-[linear-gradient(160deg,rgba(255,214,110,.12),rgba(255,214,110,.03))] px-4 py-3 shadow-[0_0_22px_rgba(255,204,77,.22),inset_0_1px_0_rgba(255,236,170,.15)]'
            : 'rounded-[16px] border border-white/[0.07] bg-white/[0.025] px-4 py-3'}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
              {c.is_subject && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] py-0.5 pl-0.5 pr-2 text-[10.5px] font-black text-[#2a1d05]">
                  <Stone name={c.nickname ?? ''} size={18} stone={c.stone ?? null} />{ui.subject}
                </span>
              )}
              <span className={`font-black ${c.staff ? 'text-(--accent)' : c.is_subject ? 'text-[#ffe08a]' : 'text-white/85'}`}>{c.staff ? ui.staff : c.nickname ?? ui.member}</span>
              {c.mine && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-black text-white/60">{ui.mine}</span>}
              <span className="font-mono text-[11px] text-white/35">{stamp(c.at, locale)}</span>
              <span className="ml-auto flex items-center gap-1">
                {c.mine || page.me.staff ? (
                  <button type="button" onClick={() => remove(c)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-bold text-white/40 hover:bg-white/10 hover:text-white/80"><Trash2 size={12} />{ui.del}</button>
                ) : member && !c.staff ? (
                  reported.has(c.id) ? <span className="px-2 py-1 text-[11.5px] font-bold text-white/30">{ui.reported}</span>
                    : <button type="button" onClick={() => report(c)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-bold text-white/35 hover:bg-white/10 hover:text-white/70"><Flag size={12} />{ui.report}</button>
                ) : null}
              </span>
            </div>
            <p className="mt-1.5 whitespace-pre-line break-words text-[14.5px] leading-7 text-white/75">{c.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
