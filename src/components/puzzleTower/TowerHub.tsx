'use client';

// 퍼즐의 탑's page (/puzzle-tower): the tower around my floor (5 below, 5 above, with who stands on each), the next
// floor and its start button, the ranking, the rewards (10 icons, 20 borders) and the whole floor list.
import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown, Crown, Lock, Play, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import GameUpdates from '@/components/GameUpdates';
import { Stone } from '@/components/StoneAvatar';
import KeyArtStage from '@/components/titleScreen/KeyArtStage';
import { type TowerMe, type TowerRankRow, type TowerView, towerMe, towerRanking, towerSetBorder, towerView } from '@/lib/puzzleTower/api';
import { FLOORS, NAME_KEY, TOWER_TOP, type TowerBand, bandOf, borderTier, floorOf, GAME_COLOR, towerSlug } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, BAND_NAME, floorFeel, floorLine } from '@/lib/puzzleTower/floorText';
import TowerSky from './TowerSky';
import TowerArt from './TowerArt';
import { TOWER_ICON_FLOORS, TowerIconStone, towerIconNameKey } from './TowerIcons';
import { TowerBorderPreview } from './TowerBorderPreview';
import { refreshTowerBorders } from './TowerBorder';

const COPY = {
  ko: {
    kicker: 'PUZZLTHINK ORIGINAL', title: '퍼즐의 탑', lead: '100층, 30가지 게임. 한 층에 한 판, 힌트 없이 실력만으로.',
    my: '내 최고 층', rank: '랭킹', climbers: (n: number) => `${n}명이 오르는 중`, none: '아직 오르지 않았어요',
    go: (n: number) => `${n}층 도전`, signin: '로그인하고 오르기', top: '정상 정복!',
    view: '탑의 지금', viewSub: '내 층을 가운데로 위아래 다섯 층, 그 층에 선 사람들', entrance: '입구', here: '여기', next: '다음 층',
    more: (n: number) => `+${n}명`, passed: (n: number) => `${n}명 통과`, empty: '아무도 없어요',
    ranking: '랭킹', rankingSub: '가장 높은 층, 같은 층이면 먼저 오른 순', noRank: '아직 아무도 첫 층을 넘지 못했어요.',
    rewards: '보상', icons: '10층마다 탑 아이콘', iconsSub: '10층부터 100층까지, 오를수록 더 화려해져요.',
    borders: '5층마다 프로필 테두리', bordersSub: '프로필이 보이는 모든 곳에 테두리가 둘러져요. 20단계.',
    borderOn: '내 프로필에 탑 테두리 표시', rules: '규칙', rulesList: [
      '한 층 = 한 판. 시간 안에 이기거나 풀면 다음 층이 열려요.',
      '힌트·정답 보기·이어하기는 없어요. 층을 나가면 그 층은 실패예요.',
      '도전할 때마다 새 판이 나와요. 실패해도 최고 층은 그대로예요.',
      '몇몇 층에는 도전 과제가 붙어요: 시간 제한, 실수 없이, 1등, AI 선공.',
      '결과는 서버가 확인해요.',
    ],
    all: '100층 전체 보기', floorN: (n: number) => `${n}층`,
  },
  en: {
    kicker: 'PUZZLTHINK ORIGINAL', title: 'Puzzle Tower', lead: '100 floors, 30 games. One game per floor, no hints, skill only.',
    my: 'My best floor', rank: 'Rank', climbers: (n: number) => `${n} climbing`, none: 'Not started yet',
    go: (n: number) => `Climb ${n}F`, signin: 'Sign in to climb', top: 'Summit reached!',
    view: 'The tower now', viewSub: 'Five floors below and above mine, and who stands on each', entrance: 'Entrance', here: 'You', next: 'Next floor',
    more: (n: number) => `+${n}`, passed: (n: number) => `${n} passed`, empty: 'Nobody here',
    ranking: 'Ranking', rankingSub: 'Highest floor; on the same floor, whoever got there first', noRank: 'Nobody has cleared the first floor yet.',
    rewards: 'Rewards', icons: 'A tower icon every 10 floors', iconsSub: 'From 10F to 100F, more brilliant the higher you go.',
    borders: 'A profile border every 5 floors', bordersSub: 'Shown wherever your profile appears. 20 tiers.',
    borderOn: 'Show my tower border on my profile', rules: 'Rules', rulesList: [
      'One floor = one game. Win or solve it in time to open the next floor.',
      'No hints, answers or resuming. Leaving a floor fails it.',
      'Every try is a new board. A fail never lowers your best floor.',
      'Some floors add a challenge: a tight clock, no mistakes, finish first, the AI moves first.',
      'Results are checked by the server.',
    ],
    all: 'All 100 floors', floorN: (n: number) => `${n}F`,
  },
};

function Section({ title, sub, children, id }: { title: string; sub?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="text-lg font-black">{title}</h2>
      {sub && <p className="mt-0.5 text-xs text-white/50">{sub}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function TowerHub() {
  const en = useLocale() === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const tc = useTranslations('Common');
  const ti = useTranslations('Icons');
  const auth = useAuth();
  const [me, setMe] = useState<TowerMe | null>(null);
  const [view, setView] = useState<TowerView | null>(null);
  const [rank, setRank] = useState<TowerRankRow[] | null>(null);
  const [borderOn, setBorderOn] = useState(true);

  useEffect(() => {
    if (!auth.ready) return;
    let alive = true;
    (async () => {
      const m = auth.user ? (await towerMe()).data : null;
      if (!alive) return;
      setMe(m); setBorderOn(!m?.border_off);
      const [v, r] = await Promise.all([towerView(m ? m.best : 0, 8), towerRanking(50)]);
      if (!alive) return;
      setView(v.data); setRank(r.data ?? []);
    })();
    return () => { alive = false; };
  }, [auth.ready, auth.user]);

  const best = me?.best ?? 0;
  const next = best < TOWER_TOP ? floorOf(best + 1) : null;
  const goHref = next ? `/puzzle-tower/play/${towerSlug(next.game)}` : '/puzzle-tower';
  const toggleBorder = async () => {
    const on = !borderOn;
    setBorderOn(on);
    await towerSetBorder(on);
    refreshTowerBorders();
  };

  return (
    <main className="relative min-h-screen bg-[#090c2a] pb-24 text-[#eef0f6]">
      <TowerSky />
      <div className="relative mx-auto max-w-3xl px-4 pt-6 sm:px-6">
        <div className="mb-3 flex justify-end"><GameUpdates game="puzzle_tower" /></div>
        {/* hero */}
        <div className="grid items-center gap-5 sm:grid-cols-[1fr_260px]">
          <div className="order-2 sm:order-1">
            <p className="text-[11px] font-black tracking-[0.3em] text-[#c9d4ff]">{c.kicker}</p>
            <h1 className="mt-1 bg-[linear-gradient(180deg,#fffbe8,#f5c451_60%,#c4851a)] bg-clip-text text-4xl font-black text-transparent sm:text-5xl">{c.title}</h1>
            <p className="mt-2 break-keep text-sm text-white/70">{c.lead}</p>
            <div className="mt-4 flex items-stretch gap-2">
              <div className="flex-1 rounded-2xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10">
                <p className="text-[10px] font-bold text-white/45">{c.my}</p>
                <p className="font-mono text-2xl font-black text-[#ffe9a8]" data-testid="tower-best">{me ? (best ? `${best}F` : '0F') : '—'}</p>
              </div>
              <div className="flex-1 rounded-2xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10">
                <p className="text-[10px] font-bold text-white/45">{c.rank}</p>
                <p className="font-mono text-2xl font-black">{me?.rank ? `#${me.rank}` : '—'}</p>
              </div>
            </div>
            {next && (
              <div className="mt-3 rounded-2xl border border-[#f5c451]/30 bg-[#f5c451]/[0.07] p-3" data-testid="tower-preview">
                <p className="text-[10px] font-black tracking-[0.25em]" style={{ color: BAND_COLOR[bandOf(next.floor)] }}>{c.next.toUpperCase()} · {BAND_NAME[en ? 'en' : 'ko'][bandOf(next.floor)]}{next.boss ? ' · BOSS' : ''}</p>
                <p className="mt-0.5 font-black"><span className="font-mono text-[#ffe9a8]">{next.floor}F</span> <span style={{ color: GAME_COLOR[next.game] }}>{tc(NAME_KEY[next.game])}</span></p>
                <p className="text-[13px] font-bold text-white/80">{floorLine(next, tc(NAME_KEY[next.game]), en)}</p>
                <p className="mt-0.5 break-keep text-xs text-white/50">{floorFeel(next, en)}</p>
              </div>
            )}
            {auth.ready && (auth.user ? (
              next ? <Link href={goHref} data-testid="tower-go" className="ka-cta relative mt-3 flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-base font-black text-[#2a1903] shadow-[0_10px_30px_-10px_#f5b83d]"><Play size={18} />{c.go(next.floor)}</Link>
                : <p className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#f5c451]/15 py-3.5 font-black text-[#ffe9a8]"><Crown size={18} />{c.top}</p>
            ) : (
              <button type="button" onClick={auth.signIn} className="ka-cta relative mt-3 flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-base font-black text-[#2a1903]"><Play size={18} />{c.signin}</button>
            ))}
            {me && <p className="mt-2 text-center text-[11px] text-white/40">{c.climbers(me.climbers)}</p>}
          </div>
          <KeyArtStage loop={9} className="order-1 mx-auto aspect-square w-[220px] sm:order-2 sm:w-[260px]"><TowerArt id="hub" /></KeyArtStage>
        </div>

        {/* the tower ±5 */}
        <Section title={c.view} sub={c.viewSub} id="tower-view">
          <ol data-testid="tower-view" className="relative space-y-1.5">
            <span aria-hidden className="absolute bottom-2 left-[27px] top-2 w-px bg-gradient-to-b from-[#f5c451]/50 via-white/15 to-white/5" />
            {(view?.floors ?? []).map((v) => {
              const f = floorOf(v.floor);
              const band: TowerBand = v.floor ? bandOf(v.floor) : 'base';
              const mine = me && v.floor === best;
              const isNext = me ? v.floor === best + 1 : v.floor === 1;
              const done = me ? v.floor <= best : false;
              const name = f ? tc(NAME_KEY[f.game]) : c.entrance;
              const shown = v.players.slice(0, 6);
              return (
                <li key={v.floor} className={`relative flex gap-3 rounded-2xl px-2 py-2 ${mine ? 'bg-[#f5c451]/[0.12] ring-1 ring-[#f5c451]/50' : isNext ? 'bg-white/[0.06] ring-1 ring-white/15' : 'bg-white/[0.025]'}`}>
                  <span className="relative z-[1] flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl font-mono text-[13px] font-black"
                    style={{ background: v.floor ? `color-mix(in srgb, ${BAND_COLOR[band]} 22%, #0a0d2a)` : '#161a3e', color: v.floor ? BAND_COLOR[band] : '#c9d0ee', boxShadow: f?.boss ? `0 0 0 1.5px ${BAND_COLOR[band]}` : undefined }}>
                    {v.floor ? `${v.floor}F` : <span className="text-[10px]">{c.entrance}</span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {f && (done ? <Check size={13} className="shrink-0 text-[#f5c451]" /> : !isNext && <Lock size={12} className="shrink-0 text-white/30" />)}
                      <p className={`truncate text-sm font-black ${done || isNext ? '' : 'text-white/60'}`}>{f ? floorLine(f, name, en) : name}</p>
                      {mine && <span className="shrink-0 rounded-full bg-[#f5c451] px-1.5 text-[10px] font-black text-[#1a1204]">{c.here}</span>}
                      {isNext && <span className="shrink-0 rounded-full bg-white/15 px-1.5 text-[10px] font-black text-white/80">{c.next}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      {shown.length ? shown.map((p) => (
                        <span key={p.nickname} className={`flex items-center gap-1 text-[11px] font-bold ${p.is_me ? 'text-[#ffe9a8]' : 'text-white/70'}`}>
                          <Stone name={p.nickname} size={20} stone={p.stone} />{p.nickname}
                        </span>
                      )) : <span className="text-[11px] text-white/30">{c.empty}</span>}
                      {v.count > shown.length && <span className="text-[11px] font-bold text-white/45">{c.more(v.count - shown.length)}</span>}
                      {v.passed !== null && v.passed > 0 && <span className="ml-auto text-[10px] text-white/35">{c.passed(v.passed)}</span>}
                    </div>
                  </div>
                </li>
              );
            })}
            {!view && range8.map((i) => <li key={i} className="h-14 animate-pulse rounded-2xl bg-white/[0.04]" />)}
          </ol>
        </Section>

        {/* ranking */}
        <Section title={c.ranking} sub={c.rankingSub} id="tower-ranking">
          <ol data-testid="tower-ranking" className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/10">
            {rank && !rank.length && <li className="px-4 py-6 text-center text-sm text-white/45">{c.noRank}</li>}
            {(rank ?? []).map((r) => (
              <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-3 px-3 py-2 ${r.is_me ? 'bg-[#f5c451]/[0.1]' : ''}`}>
                <span className={`w-7 text-center font-mono text-sm font-black ${r.rank <= 3 ? 'text-[#ffe9a8]' : 'text-white/50'}`}>{r.rank <= 3 ? <Trophy size={15} className="mx-auto" /> : r.rank}</span>
                <Stone name={r.nickname} size={30} stone={r.stone} />
                <span className={`min-w-0 flex-1 truncate text-sm font-bold ${r.is_me ? 'text-[#ffe9a8]' : ''}`}>{r.nickname}</span>
                <span className="font-mono text-sm font-black text-[#ffe9a8]">{r.best}F</span>
              </li>
            ))}
            {!rank && range8.slice(0, 4).map((i) => <li key={i} className="h-11 animate-pulse bg-white/[0.03]" />)}
          </ol>
        </Section>

        {/* rewards */}
        <Section title={c.rewards} id="tower-rewards">
          <div className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
            <p className="font-black">{c.icons}</p>
            <p className="text-xs text-white/50">{c.iconsSub}</p>
            <div data-testid="tower-icons" className="mt-3 grid grid-cols-5 gap-x-2 gap-y-3">
              {TOWER_ICON_FLOORS.map((fl) => (
                <div key={fl} className={`flex flex-col items-center gap-1 text-center ${me && best >= fl ? '' : 'opacity-45 grayscale-[.5]'}`}>
                  <TowerIconStone id={`tw-${fl}`} name={me?.nickname ?? 'tower'} size={52} floor={fl} />
                  <span className="text-[10px] font-bold leading-tight text-white/70">{ti(towerIconNameKey(fl))}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
            <p className="font-black">{c.borders}</p>
            <p className="text-xs text-white/50">{c.bordersSub}</p>
            <div data-testid="tower-borders" className="mt-3 grid grid-cols-5 gap-2">
              {[1, 2, 4, 6, 8, 10, 12, 14, 17, 20].map((tier, i) => (
                <div key={i} className={`flex flex-col items-center gap-1 ${me && borderTier(best) >= tier ? '' : 'opacity-60'}`}>
                  <TowerBorderPreview tier={tier} size={50} name={me?.nickname ?? 'tower'} stone={me?.stone ?? null} />
                  <span className="font-mono text-[10px] font-bold text-white/60">{tier * 5}F</span>
                </div>
              ))}
            </div>
            {me && best >= 5 && (
              <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.05] px-3 py-2.5">
                <span className="text-sm font-bold">{c.borderOn}</span>
                <input type="checkbox" checked={borderOn} onChange={toggleBorder} className="h-5 w-5 accent-[#f5c451]" />
              </label>
            )}
          </div>
        </Section>

        {/* rules */}
        <Section title={c.rules}>
          <ul className="space-y-1.5 rounded-2xl bg-white/[0.03] p-4 text-[13px] text-white/75 ring-1 ring-white/10">
            {c.rulesList.map((r) => <li key={r} className="flex gap-2 break-keep"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#f5c451]" />{r}</li>)}
          </ul>
        </Section>

        {/* every floor */}
        <details className="group mt-8 rounded-2xl bg-white/[0.03] ring-1 ring-white/10">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-black">{c.all}<ChevronDown size={18} className="transition group-open:rotate-180" /></summary>
          <ol className="grid gap-x-4 px-4 pb-4 sm:grid-cols-2">
            {FLOORS.map((f) => (
              <li key={f.floor} className={`flex items-baseline gap-2 py-0.5 text-[12px] ${me && f.floor <= best ? 'text-white/45' : 'text-white/80'}`}>
                <span className="w-9 shrink-0 font-mono font-black" style={{ color: BAND_COLOR[bandOf(f.floor)] }}>{c.floorN(f.floor)}</span>
                <span className="truncate">{floorLine(f, tc(NAME_KEY[f.game]), en)}</span>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </main>
  );
}

const range8 = [0, 1, 2, 3, 4, 5, 6, 7];
