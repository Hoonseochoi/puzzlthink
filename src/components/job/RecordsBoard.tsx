'use client';

// 기록실: the ranking of each mock (members' first sitting), then what I have done: my mocks and my accuracy by type.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { jobMockBoard, jobMockMine, type JobBoard, type JobMockPast, type JobRankRow } from '@/lib/jobApi';
import { countJobLogin } from '@/lib/jobLogin';
import { markSignupSource } from '@/lib/signupSource';
import type { JobSetId } from '@/content/job/types';
import { clearRecords, clock, jobRecords, mockHistory, type MockDone } from './store';

type RecordsMock = { id: string; round: number; total: number; minutes: number; sections: string[] };
export type RecordsExam = { name: string; mocks: RecordsMock[]; sets: { set: JobSetId; name: string; count: number }[] };
const day = (iso: string) => { const d = new Date(Date.parse(iso) + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const H = 'text-[21px] font-black tracking-[-0.045em]';

export default function RecordsBoard({ exams }: { exams: RecordsExam[] }) {
  const { user, ready, configured, signIn } = useAuth();
  const [at, setAt] = useState(0);
  const e = exams[at];
  const [rounds, setRounds] = useState<Record<string, number>>({});
  const round = rounds[e.name] ?? 0, mock = e.mocks[round];
  const [boards, setBoards] = useState<Record<string, JobBoard | 'none'>>({});
  const [mine, setMine] = useState<JobMockPast[] | null>(null);
  const local = useSyncExternalStore(jobRecords.subscribe, jobRecords.get, jobRecords.server);
  const [here, setHere] = useState<MockDone[]>([]);
  const uid = user?.id ?? '';
  const guest = ready && configured && !user;
  useEffect(() => { queueMicrotask(() => setHere(mockHistory())); }, []);
  useEffect(() => { if (guest) countJobLogin('shown', 'job_records'); }, [guest]);
  useEffect(() => {
    if (!ready) return;
    let on = true;
    void jobMockBoard(mock.id).then((b) => { if (on) setBoards((x) => ({ ...x, [`${uid}/${mock.id}`]: b ?? 'none' })); });
    return () => { on = false; };
  }, [ready, uid, mock.id]);
  useEffect(() => {
    if (!ready || !uid) return;
    let on = true;
    void jobMockMine().then((m) => { if (on) setMine(m ?? []); });
    return () => { on = false; };
  }, [ready, uid]);
  const board = boards[`${uid}/${mock.id}`];
  // A member's exams come from the account; sittings only this browser knows (before signing in, or not sent) are added.
  const past = [...(uid ? mine ?? [] : []), ...here.filter((h) => !uid || !(mine ?? []).some((m) => m.mock === h.mock && Math.abs(Date.parse(m.at) - Date.parse(h.at)) < 120000)).map((h) => ({ ...h, counted: false }))]
    .filter((p) => p.mock === mock.id).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const best = past.reduce<JobMockPast | null>((b, p) => (!b || p.score > b.score ? p : b), null);
  const solved = e.sets.map((s) => { const r = Object.values(local[s.set] ?? {}); return { ...s, n: r.length, ok: r.filter((x) => x.r).length }; });
  const mockHref = `/job/mock/${mock.id}`;

  const row = (r: JobRankRow, extra = '') => (
    <li key={`${r.rank}${r.nickname}${extra}`} className={`flex min-h-12 items-center gap-2.5 px-3 ${r.me ? 'rounded-xl bg-[#2f5bd3]/10' : ''} ${extra}`}>
      <span className={`w-8 shrink-0 text-center font-mono text-[15px] font-black ${r.rank <= 3 ? 'text-[#2349b3]' : 'text-black/50'}`}>{r.rank}</span>
      <Stone name={r.nickname} size={26} stone={r.stone} />
      <span className="min-w-0 flex-1 truncate text-[14px] font-black">{r.nickname}{r.me && <span className="ml-1.5 text-[12px] text-[#2349b3]">나</span>}</span>
      <span className="text-[14.5px] font-black tabular-nums">{r.score}<span className="text-[12px] font-bold text-black/50">/{r.total}</span></span>
      <span className="w-[52px] text-right text-[13px] font-bold tabular-nums text-black/60">{clock(r.sec)}</span>
    </li>
  );

  return (
    <>
      <div role="tablist" aria-label="시험" className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, exams.length)}, minmax(0, 1fr))` }}>
        {exams.map((x, i) => <button key={x.name} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className={`h-13 rounded-2xl text-[17px] font-black tracking-[-0.03em] ${i === at ? 'bg-[#17306f] text-white' : 'bg-white text-[#14203a]/70 ring-1 ring-black/10'}`}>{x.name}</button>)}
      </div>
      <div role="group" aria-label="회차 고르기" className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${e.mocks.length}, minmax(0, 1fr))` }}>
        {e.mocks.map((m, i) => <button key={m.id} type="button" aria-pressed={i === round} onClick={() => setRounds((x) => ({ ...x, [e.name]: i }))} className={`h-11 rounded-xl text-[14.5px] font-black ${i === round ? 'bg-white text-[#2349b3] ring-2 ring-[#2f5bd3]' : 'bg-white/60 text-[#14203a]/65 ring-1 ring-black/10'}`}>{m.round}회</button>)}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <section aria-labelledby="rec-rank" className="rounded-[22px] bg-white p-4 ring-1 ring-black/10 sm:p-6">
          <h2 id="rec-rank" className={H}>{e.name} 모의고사 {mock.round}회 랭킹</h2>
          <p className="mt-1 break-keep text-[13px] font-bold leading-[1.6] text-black/60">처음 응시한 한 번만 올라가요. 맞은 수가 같으면 빨리 끝낸 사람이 앞이에요.</p>
          {!board ? <p className="py-10 text-center text-[13.5px] font-bold text-black/50">불러오는 중이에요</p>
            : board === 'none' ? <p className="py-10 text-center text-[13.5px] font-bold text-black/60">지금은 랭킹을 불러올 수 없어요.</p>
              : board.rows.length === 0 ? <p className="break-keep py-9 text-center text-[14px] font-bold leading-[1.7] text-black/60">아직 응시한 사람이 없어요.<br />첫 번째로 이름을 올려 보세요.</p>
                : <>
                  <p className="mt-3 border-y border-black/10 py-2 text-[13px] font-bold tabular-nums text-black/70">응시 {board.players}명 · 평균 {board.average}개 정답</p>
                  <ol className="mt-2">{board.rows.map((r) => row(r))}</ol>
                  {board.me && !board.rows.some((r) => r.me) && <ol className="mt-1 border-t border-dashed border-black/20 pt-2">{row(board.me, 'mine')}</ol>}
                </>}
          <Link href={mockHref} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#2f5bd3] text-[15px] font-black text-white">{past.length ? '모의고사 다시 풀기' : '모의고사 응시하기'}<ArrowRight size={17} /></Link>
          {guest && <p className="mt-3 break-keep text-center text-[13px] font-bold leading-[1.6] text-black/60">랭킹에 올리려면 시험을 시작하기 전에 <button type="button" onClick={() => { markSignupSource('job_records'); void signIn(); }} className="font-black text-[#2349b3] underline underline-offset-2">로그인</button>해 주세요.</p>}
        </section>

        <div className="space-y-5">
          <section aria-labelledby="rec-mine" className="rounded-[22px] bg-white p-4 ring-1 ring-black/10 sm:p-6">
            <h2 id="rec-mine" className={H}>내 {e.name} {mock.round}회 기록</h2>
            {best ? <>
              <p className="mt-2 text-[13.5px] font-bold text-black/60">가장 높은 점수 <b className="ml-1 text-[24px] font-black tracking-[-0.03em] text-[#14203a]">{best.score}</b> / {best.total}</p>
              <ul className="mt-2 divide-y divide-black/10 border-t border-black/10">
                {past.slice(0, 10).map((p) => (
                  <li key={p.at} className="py-2.5 text-[13.5px] font-bold">
                    <span className="flex items-baseline gap-2"><span className="w-[68px] shrink-0 text-black/60">{day(p.at)}</span><b className="font-black tabular-nums">{p.score}/{p.total}</b><span className="tabular-nums text-black/60">{clock(p.sec)}</span>{p.counted && <span className="ml-auto text-[12px] font-black text-[#2349b3]">랭킹 기록</span>}</span>
                    {p.sections.length > 1 && <span className="mt-0.5 block pl-[76px] text-[12.5px] text-black/60">{p.sections.map((s, i) => `${mock.sections[i]} ${s}`).join(' · ')}</span>}
                  </li>
                ))}
              </ul>
            </> : <p className="mt-2 break-keep text-[13.5px] font-bold leading-[1.7] text-black/60">이 회차는 아직 끝내지 않았어요. {mock.total}문항을 {mock.minutes}분 동안 풀면 점수와 약한 유형이 여기 남아요.</p>}
          </section>

          <section aria-labelledby="rec-types" className="rounded-[22px] bg-white p-4 ring-1 ring-black/10 sm:p-6">
            <h2 id="rec-types" className={H}>유형별 정답률</h2>
            <ul className="mt-2">
              {solved.map((s) => (
                <li key={s.set}><Link href={`/job/${s.set}`} className="flex min-h-11 items-center gap-3 border-t border-black/10 text-[13.5px] font-bold first:border-t-0">
                  <span className="w-[92px] shrink-0 break-keep font-black">{s.name}</span>
                  <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#dfe8f8]"><span className="block h-full rounded-full bg-[#2f5bd3]" style={{ width: s.n ? `${(s.ok / s.n) * 100}%` : 0 }} /></span>
                  <span className="w-[92px] shrink-0 text-right tabular-nums text-black/70">{s.n ? `${Math.round((s.ok / s.n) * 100)}% (${s.ok}/${s.n})` : '아직이에요'}</span>
                </Link></li>
              ))}
            </ul>
            <p className="mt-2 break-keep border-t border-black/10 pt-2.5 text-[12.5px] font-bold leading-[1.6] text-black/55">연습 기록은 이 브라우저에만 저장돼요.{solved.some((s) => s.n) && <> <button type="button" onClick={() => { if (confirm('이 브라우저의 연습 기록을 모두 지울까요? GSAT와 NCS 기록이 함께 지워져요.')) clearRecords(); }} className="font-black underline underline-offset-2">연습 기록 지우기</button></>}</p>
          </section>
        </div>
      </div>
    </>
  );
}
