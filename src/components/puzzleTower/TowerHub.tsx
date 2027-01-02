'use client';

// 퍼즐의 탑's page (/puzzle-tower): the tower art, my best floor and rank, the next floor and its start button, the tower
// view (TowerClimb: my floor and the storeys round it, scrolling through the whole tower), the ranking, the rewards
// (10 icons, 20 borders), the rules and the whole floor list.
import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Clock, Crown, Play, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import SideStickyAd from '@/components/SideStickyAd';
import { useAuth } from '@/components/AuthProvider';
import GameUpdates from '@/components/GameUpdates';
import PuzzlePieceNote from '@/components/PuzzlePieceNote';
import { Stone } from '@/components/StoneAvatar';
import KeyArtStage from '@/components/titleScreen/KeyArtStage';
import { type TowerMe, type TowerRankRow, towerMe, towerRanking, towerSetBorder } from '@/lib/puzzleTower/api';
import { askTowerTribute } from '@/lib/puzzleTower/tribute';
import { FLOORS, NAME_KEY, TOWER_TOP, bandOf, borderTier, floorOf, GAME_COLOR, shownLimitSec, towerSlug } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, BAND_NAME, challengeText, clockText, floorFeel, floorLine, floorSpec } from '@/lib/puzzleTower/floorText';
import TowerSky from './TowerSky';
import TowerArt from './TowerArt';
import TowerClimb from './TowerClimb';
import { TOWER_ICON_FLOORS, TowerIconStone, towerIconNameKey } from './TowerIcons';
import { TowerBorderPreview } from './TowerBorderPreview';
import { refreshTowerBorders } from './TowerBorder';

const COPY = {
  ko: {
    summits: [
      { href: '/devlog/killer-tower-100#key-speech', kicker: '첫 번째 정복', name: '킬러님', title: '킬러님의 소감 및 비법', sub: '454번 도전' },
      { href: '/devlog/muna-tower-100#key-speech', kicker: '두 번째 정복', name: '무나님', title: '무나님의 소감 및 등반 기록', sub: '613번 도전' },
      { href: '/devlog/s0-0n-tower-100', kicker: '세 번째 정복', name: 's0_0n님', title: 's0_0n님의 등반 기록', sub: '450번 도전' },
      { href: '/devlog/daramjwi17-tower-100', kicker: '네 번째 정복', name: '행복한 다람쥐17님', title: '행복한 다람쥐17님의 등반 기록', sub: '700번 도전' },
      { href: '/devlog/hkr-clone-tower-100', kicker: '다섯 번째 정복', name: '현경렬클론님', title: '현경렬클론님의 등반 기록', sub: '535번 도전' },
      { href: '/devlog/candinable-tower-100', kicker: '여섯 번째 정복', name: '캔디너블님', title: '캔디너블님의 등반 기록', sub: '417번 도전' },
      { href: '/devlog/caramel-tower-100', kicker: '일곱 번째 정복', name: '카라멜님', title: '카라멜님의 등반 기록', sub: '590번 도전' },
    ],
    summitF: '100층 · ',
    kicker: 'PUZZLTHINK ORIGINAL', title: '퍼즐의 탑', lead: '100층, 31가지 게임. 한 층에 한 판, 힌트 없이 실력만으로.',
    my: '내 최고 층', rank: '랭킹', climbing: '오르는 사람', climbers: (n: number) => `${n}명`, none: '아직 오르지 않았어요', limit: '제한',
    go: (n: number) => `${n}층 도전`, signin: '로그인하고 오르기', top: '정상 정복!',
    view: '탑의 지금', viewSub: '내 층을 가운데로, 층마다 선 사람들. 스크롤해서 탑 전체를 둘러보고, 층을 누르면 모두 보여요.', next: '다음 층',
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
    summits: [
      { href: '/devlog/killer-tower-100#key-speech', kicker: 'FIRST', name: '킬러', title: "킬러's words and secrets", sub: '454 tries' },
      { href: '/devlog/muna-tower-100#key-speech', kicker: 'SECOND', name: '무나', title: "무나's words and climb", sub: '613 tries' },
      { href: '/devlog/s0-0n-tower-100', kicker: 'THIRD', name: 's0_0n', title: "s0_0n's climb", sub: '450 tries' },
      { href: '/devlog/daramjwi17-tower-100', kicker: 'FOURTH', name: '행복한 다람쥐17', title: "행복한 다람쥐17's climb", sub: '700 tries' },
      { href: '/devlog/hkr-clone-tower-100', kicker: 'FIFTH', name: '현경렬클론', title: "현경렬클론's climb", sub: '535 tries' },
      { href: '/devlog/candinable-tower-100', kicker: 'SIXTH', name: '캔디너블', title: "캔디너블's climb", sub: '417 tries' },
      { href: '/devlog/caramel-tower-100', kicker: 'SEVENTH', name: '카라멜', title: "카라멜's climb", sub: '590 tries' },
    ],
    summitF: 'FLOOR 100 · ',
    kicker: 'PUZZLTHINK ORIGINAL', title: 'Puzzle Tower', lead: '100 floors, 31 games. One game per floor, no hints, skill only.',
    my: 'My best floor', rank: 'Rank', climbing: 'Climbing', climbers: (n: number) => `${n}`, none: 'Not started yet', limit: 'Limit',
    go: (n: number) => `Climb ${n}F`, signin: 'Sign in to climb', top: 'Summit reached!',
    view: 'The tower now', viewSub: 'My floor in the middle and who stands on each floor. Scroll through the whole tower; tap a floor to see everyone.', next: 'Next floor',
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

function Section({ title, sub, children, id, right }: { title: string; sub?: string; children: ReactNode; id?: string; right?: ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-20">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[19px] font-black tracking-[-0.02em]"><span aria-hidden className="h-4 w-1 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)]" />{title}</h2>
          {sub && <p className="mt-1 break-keep text-[12.5px] leading-relaxed text-white/50">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="mt-4">{children}</div>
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
  const [rank, setRank] = useState<TowerRankRow[] | null>(null);
  const [borderOn, setBorderOn] = useState(true);

  useEffect(() => {
    if (!auth.ready) return;
    let alive = true;
    (async () => {
      const m = auth.user ? (await towerMe()).data : null;
      if (!alive) return;
      setMe(m); setBorderOn(!m?.border_off);
      if (m && m.best >= TOWER_TOP && auth.user) askTowerTribute(auth.user.id); // until they answered about the column
      const r = await towerRanking(50);
      if (!alive) return;
      setRank(r.data ?? []);
    })();
    return () => { alive = false; };
  }, [auth.ready, auth.user]);

  const best = me?.best ?? 0;
  const next = best < TOWER_TOP ? floorOf(best + 1) : null;
  const goHref = next ? `/puzzle-tower/play/${towerSlug(next.game)}` : '/puzzle-tower';
  // the tower view opens on my floor (signed out: the entrance), once we know where that is
  const focus = !auth.ready ? null : auth.user ? (me ? best : null) : 0;
  const toggleBorder = async () => {
    const on = !borderOn;
    setBorderOn(on);
    await towerSetBorder(on);
    refreshTowerBorders();
  };

  return (
    <main className="relative min-h-screen bg-[#090c2a] pb-24 text-[#eef0f6]">
      <TowerSky />
      <div className="relative mx-auto max-w-3xl px-5 pt-5 sm:px-8 sm:pt-8">
        <SideStickyAd clear />
        <div className="mb-4 flex justify-end"><GameUpdates game="puzzle_tower" /></div>
        {/* hero */}
        <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-10">
          <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px]">
            <div aria-hidden className="absolute inset-x-[8%] bottom-[-6%] h-[26%] rounded-[50%] bg-[radial-gradient(50%_50%,rgba(143,124,255,.45),transparent)] blur-md" />
            <KeyArtStage loop={10} className="aspect-square w-full overflow-hidden rounded-[30px] shadow-[0_30px_60px_-24px_rgba(0,0,0,.8),0_0_0_1px_rgba(245,196,81,.22)]"><TowerArt id="hub" /></KeyArtStage>
          </div>
          <div className="text-center sm:text-left">
            <p className="text-[11px] font-black tracking-[0.34em] text-[#c9d4ff]">{c.kicker}</p>
            <h1 className="mt-1.5 bg-[linear-gradient(180deg,#fffbe8,#f5c451_60%,#c4851a)] bg-clip-text text-[46px] font-black leading-[1.05] tracking-[-0.04em] text-transparent drop-shadow-[0_4px_24px_rgba(245,196,81,.25)] sm:text-[56px]">{c.title}</h1>
            <p className="mx-auto mt-2.5 max-w-[30ch] break-keep text-[14.5px] leading-relaxed text-white/70 sm:mx-0">{c.lead}</p>
            {/* my standing */}
            <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-2xl bg-white/[0.05] ring-1 ring-white/10 backdrop-blur-sm">
              {[
                [c.my, me ? `${best}F` : '—', 'text-[#ffe9a8]', 'tower-best'],
                [c.rank, me?.rank ? `#${me.rank}` : '—', 'text-white', ''],
                [c.climbing, me ? c.climbers(me.climbers) : '—', 'text-white/85', ''],
              ].map(([label, value, cls, tid]) => (
                <div key={label} className="px-2 py-3 text-center">
                  <p className="text-[10.5px] font-bold text-white/45">{label}</p>
                  <p className={`mt-0.5 font-mono text-[22px] font-black leading-none ${cls}`} data-testid={tid || undefined}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* the players who cleared floor 100, in order: the column about each climb (devlog <slug>-tower-100). Two to a row
            on phones too, with the short name, so that they do not push the way in down the page; an odd last one takes the whole row */}
        <div className="mt-6 grid grid-cols-2 gap-2" data-testid="tower-climber-banners">
          {c.summits.map((b, i) => (
            <Link key={b.href} href={b.href}
              className="group relative flex min-w-0 items-center last:odd:col-span-2 gap-2.5 overflow-hidden rounded-2xl bg-[linear-gradient(100deg,rgba(245,196,81,.2),rgba(143,124,255,.14)_55%,rgba(255,255,255,.04))] px-2.5 py-2 ring-1 ring-[#f5c451]/40 transition hover:ring-[#f5c451]/70">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(180deg,#fff1c2,#f5b83d)] text-[#2a1903]">
                <Crown size={15} />
                <span aria-hidden className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1a1f58] font-mono text-[9px] font-black text-[#ffe9a8] ring-1 ring-[#f5c451]/70">{i + 1}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10.5px] font-black text-[#f5c451] sm:tracking-[0.08em]"><span className="hidden sm:inline">{c.summitF}</span>{b.kicker}<span className="hidden font-bold tracking-normal text-white/50 sm:inline"> · {b.sub}</span></span>
                <span className="hidden truncate text-[14.5px] font-black leading-snug text-[#fff6d6] sm:block">{b.title}</span>
                <span className="block break-keep text-[13px] font-black leading-[1.25] text-[#fff6d6] sm:hidden">{b.name}</span>
                <span className="block text-[10.5px] font-bold text-white/50 sm:hidden">{b.sub}</span>
              </span>
              <ChevronRight size={17} className="hidden shrink-0 text-[#ffe9a8] transition sm:block group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>

        {/* the next floor and the way in */}
        {next && (
          <div className="relative mt-7 overflow-hidden rounded-t-[44px] rounded-b-[26px] p-[1.5px] shadow-[0_24px_50px_-28px_rgba(245,196,81,.55)]" data-testid="tower-preview"
            style={{ background: `linear-gradient(180deg, ${BAND_COLOR[bandOf(next.floor)]}aa, rgba(245,196,81,.35) 40%, rgba(255,255,255,.08))` }}>
            <div className="relative overflow-hidden rounded-t-[43px] rounded-b-[25px] bg-[radial-gradient(120%_90%_at_50%_0%,rgba(255,196,106,.18),transparent_60%),linear-gradient(180deg,#1a1f58,#0b0e2c)] px-5 pb-5 pt-6 text-center">
              <p className="text-[10.5px] font-black tracking-[0.3em]" style={{ color: BAND_COLOR[bandOf(next.floor)] }}>{c.next.toUpperCase()} · {BAND_NAME[en ? 'en' : 'ko'][bandOf(next.floor)]}{next.boss ? ' · BOSS' : ''}</p>
              <p className="mt-2 flex items-baseline justify-center gap-2.5">
                <span className="font-mono text-[44px] font-black leading-none text-[#ffe9a8] drop-shadow-[0_0_18px_rgba(245,196,81,.5)]">{next.floor}<span className="text-[0.55em]">F</span></span>
                <span className="text-[22px] font-black" style={{ color: GAME_COLOR[next.game] }}>{tc(NAME_KEY[next.game])}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-bold">
                {floorSpec(next, en) && <span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-white/85">{floorSpec(next, en)}</span>}
                <span className="flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-white/85"><Clock size={12} />{c.limit} {clockText(shownLimitSec(next), en)}</span>
                {next.challenge && <span className="rounded-full bg-[#ff7a59]/20 px-2.5 py-1 text-[#ffb59e] ring-1 ring-[#ff7a59]/40">{challengeText(next.challenge, next.limitSec, en)}</span>}
              </div>
              <p className="mt-2.5 break-keep text-[13px] text-white/55">{floorFeel(next, en)}</p>
              {auth.ready && (auth.user ? (
                <Link href={goHref} data-testid="tower-go" className="ka-cta relative mt-5 flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(180deg,#fff1c2,#f5b83d)] py-4 text-[17px] font-black text-[#2a1903] shadow-[0_12px_32px_-10px_#f5b83d,inset_0_-3px_0_rgba(150,90,10,.35)]"><Play size={19} className="fill-current" />{c.go(next.floor)}</Link>
              ) : (
                <button type="button" onClick={auth.signIn} className="ka-cta relative mt-5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(180deg,#fff1c2,#f5b83d)] py-4 text-[17px] font-black text-[#2a1903] shadow-[0_12px_32px_-10px_#f5b83d,inset_0_-3px_0_rgba(150,90,10,.35)]"><Play size={19} className="fill-current" />{c.signin}</button>
              ))}
            </div>
          </div>
        )}
        <PuzzlePieceNote game="puzzle_tower" className="mx-auto mt-4 max-w-[420px]" />
        {me && !next && <p className="mt-7 flex items-center justify-center gap-2 rounded-full bg-[#f5c451]/15 py-4 font-black text-[#ffe9a8] ring-1 ring-[#f5c451]/40"><Crown size={18} />{c.top}</p>}

        {/* the tower: my floor and the storeys round it */}
        <Section title={c.view} sub={c.viewSub} id="tower-view">
          <TowerClimb focus={focus} signedIn={!!auth.user} />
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

        {/* One ad between the rewards (a clear band under their last row and the border switch) and the rules (text
            only, then the floor list's toggle further down). */}
        <AdBand placement="list" tone="dark" className="pt-28" />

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
