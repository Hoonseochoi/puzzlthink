"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { type ColumnPopup, markColumnPopupSeen, myColumnPopups } from '@/lib/columnSubjects';
import { columnPath, subjectColumn } from '@/content/devlog/playerColumns';
import { useAuth } from './AuthProvider';
import { Stone } from './StoneAvatar';

// Pages that are a game in progress even though they are not a catalogue game (as PieceNews / LaunchPopup skip them).
const SKIP = ['/job', '/recap', '/hell', '/missing-study', '/puzzle-crime', '/puzzle-mansion', '/puzzle-tower'];
const FIRST_CHECK_MS = 3500; // after the new-icon, piece-news and crown popups had their turn
const RETRY_MS = 2000;
const MAX_TRIES = 20;

/**
 * 「○○님의 플레이 분석이 도착했어요!」 (a tribute column: 「○○님께 드리는 헌정 글이 도착했어요!」): once per member per 고수 칼럼, to the player the column is about
 * (my_column_popups; seen is recorded by mark_column_popup_seen, so once across devices). Not on game pages, not on the
 * column itself, and it waits while another dialog is up (any [role=dialog][aria-modal=true]), then gives up for this
 * page after ~40 s (it is still unseen, so it comes back on the next page). It asks the subject to leave a 소감 in the
 * comments, where their comment is pinned first with the 주인공 badge (article_comment_list is_subject).
 */
export default function ColumnSubjectPopup() {
  const en = useLocale() === 'en';
  const path = usePathname();
  const { user, ready, nickname } = useAuth();
  const uid = user?.id ?? null;
  const [queue, setQueue] = useState<ColumnPopup[]>([]);
  const skip = isGamePath(path) || SKIP.some((p) => path === p || path.startsWith(`${p}/`));

  useEffect(() => {
    if (!ready || !uid || skip) return;
    let alive = true;
    let timer = 0;
    let tries = 0;
    const tryShow = (rows: ColumnPopup[]) => {
      if (!alive) return;
      const fresh = rows.filter((r) => { const c = subjectColumn(r.slug); return !!c && !window.location.pathname.endsWith(columnPath(c)); });
      if (!fresh.length) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        if (++tries <= MAX_TRIES) timer = window.setTimeout(() => tryShow(rows), RETRY_MS);
        return;
      }
      setQueue(fresh);
    };
    timer = window.setTimeout(() => { myColumnPopups().then(tryShow); }, FIRST_CHECK_MS);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [ready, uid, skip]);

  const head = queue[0];
  if (!head || !uid || skip) return null;
  const col = subjectColumn(head.slug);
  if (!col) return null;
  const name = head.nickname?.trim() || nickname?.trim() || col.nickname;
  const copy = en ? col.en : col.ko;
  const done = () => { markColumnPopupSeen(head.slug); setQueue((q) => q.slice(1)); };
  const mail = `mailto:contact@puzzlthink.com?subject=${encodeURIComponent(en ? `[Edit/removal request] ${copy.title}` : `[수정·삭제 요청] ${copy.title}`)}`;

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="column-subject-title" onClick={done}>
      <div className="hall-pop relative my-auto w-full max-w-sm overflow-hidden rounded-[28px] border border-[#e8c77a]/35 bg-gradient-to-b from-[#2a2212] via-[#17201e] to-[#0f130f] px-6 pb-5 pt-7 text-center text-white shadow-[0_0_120px_rgba(255,204,77,.28),inset_0_1px_0_rgba(255,255,255,.12)]" onClick={(e) => e.stopPropagation()}>
        <span className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#ffcc4d]/20 blur-3xl" />
        <button type="button" onClick={done} aria-label={en ? 'Close' : '닫기'} className="absolute right-4 top-4 z-10 text-white/40 hover:text-white"><X size={18} /></button>
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] px-3 py-1 font-mono text-[10px] font-black tracking-[0.2em] text-[#2a1d05]"><Sparkles size={11} />{col.badge ? (en ? col.badge.en : col.badge.ko) : en ? "MASTERS' SECRETS" : '고수들의 비법'}</span>
        <div className="relative mx-auto mt-5 flex h-[112px] w-[112px] items-center justify-center">
          <span className="icon-ring absolute inset-0 rounded-full border-2 border-[#ffcc4d]" />
          <span className="icon-rise relative" style={{ filter: 'drop-shadow(0 0 18px rgba(255,204,77,.45))' }}><Stone name={name} size={84} /></span>
        </div>
        <h2 id="column-subject-title" className="relative mt-4 break-keep text-[22px] font-black leading-tight tracking-[-0.03em]">
          {col.tribute
            ? (en ? <>A tribute to you is here, <span className="text-[#ffe08a]">{name}</span>!</> : <><span className="text-[#ffe08a]">{name}</span>님께 드리는 헌정 글이 도착했어요!</>)
            : (en ? <>Your play analysis is here, <span className="text-[#ffe08a]">{name}</span>!</> : <><span className="text-[#ffe08a]">{name}</span>님의 플레이 분석이 도착했어요!</>)}
        </h2>
        <p className="relative mt-2 break-keep text-[13px] leading-5 text-white/65">
          {col.tribute
            ? (en ? `We counted every attempt and wrote it up: “${copy.title}”.` : `도전 기록을 하나하나 세어 「${copy.title}」을 썼어요.`)
            : (en ? `We studied your records and wrote it up: “${copy.title}”.` : `기록을 살펴보고 「${copy.title}」을 썼어요.`)}
        </p>
        <p className="relative mt-2 break-keep rounded-xl bg-white/[0.06] px-3 py-2 text-[12.5px] font-bold leading-5 text-[#ffe08a]/90">
          {en ? 'When you have read it, please leave a few words in the comments. Yours shows first, marked as the featured player.' : '다 읽으셨다면 글 아래 댓글로 소감을 남겨 주세요. 주인공 표시와 함께 맨 위에 보여요.'}
        </p>
        <Link href={columnPath(col)} onClick={done}
          className="relative mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] py-3.5 text-[15px] font-black text-[#2a1d05] shadow-[0_10px_30px_rgba(232,176,74,.3)] transition hover:brightness-105">
          {en ? 'Read it' : '보러 가기'}<ArrowRight size={16} />
        </Link>
        <button type="button" onClick={done} className="relative mt-2 w-full rounded-[14px] py-2.5 text-[12.5px] font-bold text-white/55 hover:text-white/85">{en ? 'Later' : '나중에'}</button>
        <a href={mail} className="relative mt-1 inline-block text-[11px] font-bold text-white/35 underline underline-offset-2 hover:text-white/65">{en ? 'Request an edit or removal' : '수정·삭제 요청'}</a>
      </div>
    </div>
  );
}
