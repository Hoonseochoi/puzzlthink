"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Loader2, PlayCircle } from 'lucide-react';
import DevlogComments from '@/components/devlog/DevlogComments';
import { rpcCommentApi } from '@/lib/devlogComments';
import { type MsnReplay, type MsnTopRun, msnReplay, msnTopRuns } from '@/lib/mysterySign';
import { accentVars } from '@/components/ui/gameUi';
import MsnReplayView from './MsnReplay';
import { LevelPips } from './MsnParts';
import { MSN_ACCENT, MSN_INK, msnCopy } from './copy';

const MEDAL = ['#ffcf3f', '#d7dde8', '#d9925a'];
const COMMENTS = rpcCommentApi('msn_comment');

/** 랭커들의 풀이: the challenge's top three runs, a per-puzzle summary, a replay of each, and comments under them. */
export default function MsnRankers() {
  const locale = useLocale();
  const c = msnCopy(locale);
  const [runs, setRuns] = useState<MsnTopRun[] | null | undefined>(undefined);
  const [open, setOpen] = useState<number | null>(0);
  const [replay, setReplay] = useState<MsnReplay | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    msnTopRuns().then((r) => { if (live) setRuns(r); });
    return () => { live = false; };
  }, []);

  const watch = async (run: string) => {
    setLoading(run);
    const r = await msnReplay(run);
    setLoading(null);
    if (r) setReplay(r);
  };

  return (
    <section id="rankers" className="mt-6 scroll-mt-20 rounded-[18px] border border-white/10 bg-[#120c16]/85 p-4 text-[#e6e9f0] sm:p-5" style={accentVars(MSN_ACCENT, MSN_INK)}>
      <h2 className="flex items-center gap-2 text-lg font-black tracking-[-0.02em]"><PlayCircle size={18} className="text-(--accent)" />{c.rankersTitle}</h2>
      <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/50">{c.rankersLead}</p>

      <div className="mt-3 space-y-2">
        {runs === undefined && <p className="flex items-center gap-2 py-3 text-xs text-white/40"><Loader2 size={14} className="animate-spin" /></p>}
        {runs === null && <p className="py-3 text-xs text-white/40">{c.rankersOffline}</p>}
        {runs && runs.length === 0 && <p className="rounded-[12px] border border-dashed border-white/12 py-5 text-center text-sm text-white/45">{c.rankersEmpty}</p>}
        {runs?.map((r, i) => (
          <div key={r.run} className="rounded-[14px] border border-white/10 bg-black/30">
            <div className="flex items-center gap-2 px-3 py-2.5">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm font-black text-black" style={{ background: MEDAL[r.rank - 1] ?? '#888' }}>{r.rank}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-black">{r.nickname ?? c.member}</span>
                  <span className="block font-mono text-[11px] font-bold text-white/50">{c.rankLine(r.score, r.wrong)}</span>
                </span>
              </button>
              <button type="button" onClick={() => void watch(r.run)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--accent) px-3 py-1.5 text-[12px] font-black text-(--accent-ink) shadow-[0_0_14px_var(--accent-glow)] active:scale-95">
                {loading === r.run ? <Loader2 size={13} className="animate-spin" /> : <PlayCircle size={13} />}{c.watch}
              </button>
            </div>
            {open === i && (
              <ul className="grid gap-1 border-t border-white/[.06] p-2 sm:grid-cols-2">
                {r.problems.map((p) => (
                  <li key={p.no} className="flex items-center gap-2 rounded-md bg-white/[.03] px-2 py-1.5 text-[11.5px]">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${p.solved ? 'bg-[#5dffa8]' : 'bg-white/20'}`} />
                    <span className="min-w-0 flex-1 truncate font-bold text-white/75">{c.problemLine(p.no, p.hints, p.wrongs)}</span>
                    <span className="shrink-0 font-mono text-[10.5px] text-white/40">{p.a}✦{p.b}={p.answer}</span>
                    <LevelPips level={p.level} />
                    {!p.solved && <span className="shrink-0 text-[10px] font-bold text-white/35">{p.open ? c.open : c.skipped}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <DevlogComments slug="mystery-sign" locale={locale} api={COMMENTS} title={c.commentsTitle} lead={c.commentsLead} compact />
      {replay && <MsnReplayView replay={replay} c={c} onClose={() => setReplay(null)} />}
    </section>
  );
}
