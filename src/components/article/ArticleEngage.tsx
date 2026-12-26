"use client";

/**
 * The footer under every reading article: 하트 · 댓글 count · 공유하기 (KakaoTalk, link copy, system share), then the
 * comment list. Put it after the article body and before the "read next" / footer links:
 *
 *   <ArticleEngage section="lab-sudoku" slug="x-wing" locale={locale} title={c.title} path="/lab/sudoku/x-wing" />
 *
 * - `section` + `slug` name the article in the database (supabase/migrations/20271220250000_article_engage.sql).
 *   section: '^[a-z][a-z0-9-]{1,23}$', slug: '^[a-z0-9][a-z0-9-]{0,63}$'; join nested slugs with articleSlug(a, b)
 *   ('<show>--<game>'). A new section needs no migration — pick a name and keep it forever (it keys the comments).
 * - `path` is the page without the locale ('/devlog/<slug>'); `title` is what KakaoTalk and the share sheet show.
 * - Counts load in the browser (pages are prerendered). Hearts: members one per article, guests one per device.
 *   Comments: members only, the site's writing rules, enforced by the database (DevlogComments shows the reasons).
 * - Never under a live board: it is for reading pages only.
 */
import { useEffect, useState } from 'react';
import { Heart, MessageSquare } from 'lucide-react';
import DevlogComments from '@/components/devlog/DevlogComments';
import ShareButtons from '@/components/ShareButtons';
import { useAuth } from '@/components/AuthProvider';
import { ARTICLE_SLUG, type ArticleSection, type HeartRefusal, type HeartState, articleCommentApi, getHeart, setHeart } from '@/lib/articleEngage';

const SECTION_NAME: Record<string, { ko: string; en: string }> = {
  devlog: { ko: 'PUZZLTHINK 개발 blog', en: 'PUZZLTHINK dev blog' },
  'game-theory': { ko: '퍼즐의 게임이론', en: 'Game theory of puzzles' },
  guide: { ko: 'PUZZLTHINK 게임 공략', en: 'PUZZLTHINK game guide' },
  'board-games': { ko: '보드게임 백과', en: 'Board game encyclopedia' },
  show: { ko: '두뇌 서바이벌', en: 'Brain survival shows' },
  'show-game': { ko: '두뇌 서바이벌 게임 해설', en: 'Brain survival games' },
  'lab-sudoku': { ko: '스도쿠 연구소', en: 'Sudoku lab' },
  job: { ko: '취업띵크', en: 'Job test practice' },
};

const UI = {
  ko: {
    ask: '이 글, 어땠나요?', heart: '하트', comments: '댓글', share: '공유하기', read: '글 읽기',
    heartLabel: (n: string, on: boolean) => (on ? `하트 ${n}개 · 내 하트 빼기` : `하트 ${n}개 · 하트 남기기`),
    err: { rate: '조금 뒤에 다시 눌러 주세요.', busy: '지금은 하트가 몰려 있어요. 잠시 뒤에 다시 눌러 주세요.', device: '이 브라우저에서는 하트를 남길 수 없어요.', error: '하트를 저장하지 못했어요.' } satisfies Record<HeartRefusal, string>,
  },
  en: {
    ask: 'Did you enjoy this?', heart: 'Heart', comments: 'Comments', share: 'Share', read: 'Read',
    heartLabel: (n: string, on: boolean) => (on ? `${n} hearts · remove mine` : `${n} hearts · add a heart`),
    err: { rate: 'Give it a moment and try again.', busy: 'Lots of hearts right now — try again shortly.', device: 'Hearts are not available in this browser.', error: 'Could not save your heart.' } satisfies Record<HeartRefusal, string>,
  },
} as const;

const SECTION_RE = /^[a-z][a-z0-9-]{1,23}$/;

export default function ArticleEngage({ section, slug, locale: loc, title, path }: {
  section: ArticleSection; slug: string; locale: string; title: string; path: string;
}) {
  const locale = loc === 'en' ? 'en' : 'ko';
  const ui = UI[locale];
  const valid = SECTION_RE.test(section) && ARTICLE_SLUG.test(slug);
  const [api] = useState(() => articleCommentApi(section, slug));
  const { user, ready } = useAuth();
  const [heart, setHeartState] = useState<HeartState | null>(null);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [comments, setComments] = useState<number | null>(null);

  useEffect(() => {
    if (!ready || !valid) return;
    let alive = true;
    getHeart(section, slug).then((h) => { if (alive && h) setHeartState(h); });
    return () => { alive = false; };
  }, [ready, user?.id, section, slug, valid]);

  if (process.env.NODE_ENV !== 'production' && !valid) console.warn(`ArticleEngage: bad section/slug ${section}/${slug}`);

  const toggle = async () => {
    if (!heart || busy) return;
    const on = !heart.mine;
    const before = heart;
    setHeartState({ mine: on, count: Math.max(0, heart.count + (on ? 1 : -1)) });
    if (on) setPop((n) => n + 1);
    setBusy(true); setNote(null);
    const r = await setHeart(section, slug, on);
    setBusy(false);
    if (r.ok) setHeartState({ mine: r.on, count: r.count });
    else { setHeartState(before); setNote(ui.err[r.reason]); }
  };

  const full = `/${locale}${path}`;
  const name = SECTION_NAME[section]?.[locale] ?? 'PUZZLTHINK';
  const count = heart ? heart.count.toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR') : '';
  const pill = 'inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-xs font-bold transition';
  return (
    <section className="mt-16 border-t border-white/10 pt-7" aria-label={ui.ask} data-article-engage={`${section}/${slug}`}>
      <p className="text-[11px] font-black tracking-[0.14em] text-white/40">{ui.ask}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {valid && (
          <>
            <button type="button" onClick={toggle} disabled={!heart} aria-pressed={!!heart?.mine} aria-label={heart ? ui.heartLabel(count, heart.mine) : ui.heart}
              className={`${pill} ${heart?.mine ? 'border-[#ff5d7a]/50 bg-[#ff5d7a]/15 text-[#ff9db0]' : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'} disabled:opacity-60`}>
              <span key={pop} className={pop ? 'heart-pop inline-flex' : 'inline-flex'}>
                <Heart size={15} fill={heart?.mine ? 'currentColor' : 'none'} className={heart?.mine ? 'text-[#ff5d7a]' : ''} />
              </span>
              {ui.heart}
              <span className="min-w-[2ch] text-left font-mono tabular-nums text-white/60">{count}</span>
            </button>
            <a href="#comments" className={`${pill} border-white/15 bg-white/5 text-white/80 hover:bg-white/10`}>
              <MessageSquare size={14} />{ui.comments}
              <span className="min-w-[2ch] text-left font-mono tabular-nums text-white/60">{comments ?? ''}</span>
            </a>
            <span className="mx-0.5 hidden h-6 w-px bg-white/10 sm:block" aria-hidden="true" />
          </>
        )}
        <ShareButtons variant="row" path={full} text={title} label={ui.share} card={{ title, description: name, buttonTitle: ui.read }} />
      </div>
      <p className="mt-2 min-h-[18px] break-keep text-[12px] font-bold text-[#ff9b8f]" role="status">{note ?? ''}</p>
      {valid && <DevlogComments slug={slug} locale={locale} api={api} compact onCount={setComments} />}
    </section>
  );
}
