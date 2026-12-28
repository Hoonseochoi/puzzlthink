'use client';
// 획득한 사람들: 먼저 얻은 분부터 차례로, 스무 명씩. 서버가 확인한 판으로 얻은 회원만 나와요.
import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Users } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { readEarners, type Earner } from '@/lib/stage/account';
import { STAGE_ACCOUNT_OPEN } from '@/lib/stage/open';

type Got = { rows: Earner[]; total: number };
export default function StudioEarners({ reward }: { reward: string }) {
  const t = useTranslations('PuzzleStage'), locale = useLocale(), [got, setGot] = useState<Got | null>(STAGE_ACCOUNT_OPEN ? null : { rows: [], total: 0 }), [state, setState] = useState<'' | 'busy' | 'failed'>('');
  const load = useCallback((have: Got | null) => readEarners(reward, have?.rows.length ?? 0).then((next) => ({ next, all: next && { rows: [...(have?.rows ?? []), ...next.rows], total: next.rows.length ? next.total : have?.rows.length ?? 0 } })), [reward]);
  useEffect(() => { if (!STAGE_ACCOUNT_OPEN) return; let alive = true; void load(null).then(({ all }) => { if (alive) { if (all) setGot(all); else setState('failed'); } }); return () => { alive = false; }; }, [load]);
  const more = () => { setState('busy'); void load(got).then(({ all }) => { if (all) setGot(all); setState(all ? '' : 'failed'); }); };
  const day = (at: string) => new Date(at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });
  return (
    <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
      <h3 className="flex items-center gap-1.5 text-[15px] font-black"><Users size={16} aria-hidden />{t('rwEarners')}{!!got?.total && <span className="ml-auto tabular-nums text-[#6a22b8]">{t('rwPeople', { n: got.total })}</span>}</h3>
      {got && !got.rows.length && <><p className="mt-2 text-pretty text-[15px] font-bold leading-relaxed">{t('rwNobody')}</p><p className="mt-1 text-pretty text-sm leading-relaxed text-(--sub)">{t(STAGE_ACCOUNT_OPEN ? 'rwEarnersRule' : 'rwEarnersWhen')}</p></>}
      {!!got?.rows.length && <ol className="mt-2 divide-y divide-black/8">
        {got.rows.map((p, i) => <li key={i} className="flex h-13 items-center gap-2.5"><span className="w-7 shrink-0 text-center text-[13px] font-black tabular-nums text-(--sub)">{i + 1}</span><Stone name={p.nickname} size={32} stone={p.stone} /><b className="min-w-0 flex-1 truncate text-[15px] font-black">{p.nickname}</b><time dateTime={p.earned_at} className="shrink-0 text-[13px] font-bold tabular-nums text-(--sub)">{day(p.earned_at)}</time></li>)}
      </ol>}
      {!got && state !== 'failed' && <p role="status" className="mt-2 text-[15px] text-(--sub)">{t('rwLoading')}</p>}
      {state === 'failed' && <p role="alert" className="mt-2 text-[15px] font-bold">{t('rwEarnersFail')}</p>}
      {(state === 'failed' || (got && got.rows.length < got.total)) && <button type="button" disabled={state === 'busy'} onClick={more} className="mt-2 h-12 w-full rounded-xl bg-(--soft) text-[15px] font-black text-(--cool) disabled:opacity-60">{t(state === 'failed' ? 'rwAgain' : state === 'busy' ? 'rwLoading' : 'rwMore')}</button>}
    </section>
  );
}
