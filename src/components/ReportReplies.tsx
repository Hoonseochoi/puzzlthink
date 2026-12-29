"use client";

// 「제보 답변이 도착했어요」: the operator's answer to a player's report, shown on the site the next time the reporter opens
// it signed in (not in the middle of a game). Mail replies from contact@ don't reach a player whose Gmail is full, so
// the answer is kept on the report too (20271222100000_bug_report_replies.sql). One reply at a time; 확인 marks it seen.
// A row with category 'song' is a song a player sent to PUZZLSTAGE that is now out (game 'puzzle-stage:<album id>'): the same
// card says so and links to that album. scripts/stage/song-out.sh writes it.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { MessageSquareReply, Music2 } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from './AuthProvider';

type Reply = { id: string; game?: string; category?: string; sent_at: string; message: string; reply: string; replied_at: string };

const COPY = {
  ko: { title: '제보 답변이 도착했어요', sent: (d: string) => `${d}에 보내 주신 제보`, from: '퍼즐띵 답변', ok: '확인했어요', next: (n: number) => `확인하고 다음 답변 보기 (${n}개 더)`,
    songTitle: '보내 주신 곡이 나왔어요!', songSent: (d: string) => `${d}에 보내 주신 곡`, songGo: '내 곡 치러 가기' },
  en: { title: 'A reply to your report', sent: (d: string) => `Your report from ${d}`, from: 'Reply from PUZZLTHINK', ok: 'Got it', next: (n: number) => `Next reply (${n} more)`,
    songTitle: 'Your song is out!', songSent: (d: string) => `The song you sent on ${d}`, songGo: 'Play my song' },
} as const;

export default function ReportReplies() {
  const { user } = useAuth();
  const locale = useLocale();
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const pathname = usePathname();
  const inGame = isGamePath(pathname);
  const userId = user?.id;
  const [list, setList] = useState<Reply[]>([]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !userId || inGame) return;
    let alive = true;
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase.rpc('my_report_replies');
      if (alive && !error && Array.isArray(data)) setList(data as Reply[]);
    }, 1500);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [userId, inGame]);

  const r = list[0];
  if (!r || !userId || inGame) return null;
  const date = new Date(r.sent_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });
  const song = r.category === 'song', Icon = song ? Music2 : MessageSquareReply;
  const album = /^puzzle-stage:([a-z0-9-]+)$/.exec(r.game ?? '')?.[1];
  const done = () => {
    const supabase = getSupabase();
    if (supabase) supabase.rpc('seen_report_reply', { p_id: r.id }).then(() => {}, () => {});
    setList((l) => l.slice(1));
  };
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-5" role="dialog" aria-modal="true" aria-labelledby="report-reply-title">
      <div className="w-full max-w-[400px] rounded-2xl bg-white p-5 text-[#17201e] shadow-2xl">
        <p id="report-reply-title" className="flex items-center gap-2 text-[17px] font-black"><Icon size={19} className="text-[#2f7d6b]" aria-hidden />{song ? c.songTitle : c.title}</p>
        <p className="mt-3 text-[11.5px] font-bold text-black/45">{song ? c.songSent(date) : c.sent(date)}</p>
        <p className="mt-1 line-clamp-3 break-keep rounded-xl bg-black/[.04] px-3 py-2 text-[12.5px] leading-5 text-black/60">{r.message}</p>
        <p className="mt-3 text-[11.5px] font-bold text-[#2f7d6b]">{c.from}</p>
        <p className="mt-1 max-h-[45dvh] overflow-y-auto whitespace-pre-line break-keep text-[14px] font-medium leading-6">{r.reply}</p>
        {song && <Link href={album ? `/puzzle-stage?song=${album}` : '/puzzle-stage'} onClick={done} className="mt-4 block w-full rounded-xl bg-[#6a22b8] py-3 text-center text-[14px] font-black text-white">{c.songGo}</Link>}
        <button type="button" onClick={done} className={`${song ? 'mt-2' : 'mt-4'} w-full rounded-xl bg-[#17201e] py-3 text-[14px] font-black text-white`}>{list.length > 1 ? c.next(list.length - 1) : c.ok}</button>
      </div>
    </div>
  );
}
