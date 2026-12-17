'use client';

// 퍼즐의 탑's tower view: the floors drawn as the storeys of the round stone tower, my floor in the middle. My storey is
// the widest and lit, with a "여기" marker and my stone large; storeys narrow and dim the farther they are from mine, so
// the tower seems to recede up and down. Each storey shows its game, its size and challenge (locked floors above the next
// one keep those hidden and show only the game), and who stands on it. The view scrolls: more floors load as it nears
// either end (tower_view with a new centre), a button brings my floor back, and tapping a storey opens a sheet with
// everyone on it (tower_floor). Floors I have passed are lit warm, the ones above are dark. Signed out, it opens on the
// entrance.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronsDown, ChevronsUp, Crown, Lock, Play, Users, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Stone } from '@/components/StoneAvatar';
import { type TowerPlayer, type TowerViewFloor, towerFloor, towerView } from '@/lib/puzzleTower/api';
import { NAME_KEY, TOWER_TOP, type TowerFloor, bandOf, floorOf, GAME_COLOR, towerSlug } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, BAND_NAME, challengeText, floorFeel, floorLine, floorSpec } from '@/lib/puzzleTower/floorText';

const COPY = {
  ko: {
    here: '여기', mine: '내 층', next: '다음 층', entrance: '입구', summit: '정상', locked: '잠긴 층', back: '내 층으로',
    entranceSub: '아직 1층을 넘지 못한 사람들', empty: '아무도 없어요', more: (n: number) => `+${n}명`, people: (n: number) => `${n}명`,
    passed: (n: number) => `${n}명 통과`, here2: '이 층에 선 사람', moreBtn: '더 보기', go: (n: number) => `${n}층 도전`, close: '닫기',
    loading: '불러오는 중', hidden: '명예의 전당을 숨긴 사람은 목록에 나오지 않아요.', challenge: '도전 과제',
    top: '꼭대기', bottom: '탑의 입구',
  },
  en: {
    here: 'You', mine: 'My floor', next: 'Next floor', entrance: 'Entrance', summit: 'Summit', locked: 'Locked', back: 'My floor',
    entranceSub: 'Still on their way to 1F', empty: 'Nobody here', more: (n: number) => `+${n}`, people: (n: number) => `${n}`,
    passed: (n: number) => `${n} passed`, here2: 'Standing on this floor', moreBtn: 'More', go: (n: number) => `Climb ${n}F`, close: 'Close',
    loading: 'Loading', hidden: 'Players who hide from the hall of fame are not listed.', challenge: 'Challenge',
    top: 'The summit', bottom: 'The way in',
  },
};

/** Width (% of the view) and opacity of a storey by its distance from my floor: the tower recedes. */
const WIDTH = [100, 93, 87, 82, 78, 75];
const FADE = [1, 0.95, 0.88, 0.8, 0.74, 0.68];
const wOf = (d: number) => WIDTH[Math.min(d, WIDTH.length - 1)];
const oOf = (d: number) => FADE[Math.min(d, FADE.length - 1)];

/** A row of arches drawn on a storey's inside (lit warm on floors passed, cold above). */
const archBg = (lit: boolean) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='30' height='60' preserveAspectRatio='none'><path d='M5 60V20a10 10 0 0 1 20 0v40' fill='${lit ? '#ffc46a' : '#8f9bff'}' fill-opacity='${lit ? 0.07 : 0.035}' stroke='${lit ? '#ffe2a8' : '#c9d0ff'}' stroke-opacity='${lit ? 0.13 : 0.07}' stroke-width='1.5'/></svg>`,
)}")`;
const ARCH_LIT = archBg(true);
const ARCH_DARK = archBg(false);
/** Moonlit stone round each storey: shadow left, light right (the tower art's wall). */
const STONE = 'linear-gradient(90deg,#4d4f80 0%,#9fa1c6 20%,#e9e4d6 58%,#f3eee0 80%,#a3a5c8 100%)';
const LEDGE = 'linear-gradient(90deg,#55578a 0%,#b5b6d4 22%,#fbf6e8 62%,#fbf6e8 82%,#b5b6d4 100%)';

type State = 'done' | 'mine' | 'next' | 'locked' | 'entrance';

export default function TowerClimb({ focus, signedIn, onReady }: { focus: number | null; signedIn: boolean; onReady?: () => void }) {
  const en = useLocale() === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const tc = useTranslations('Common');
  const [floors, setFloors] = useState<Record<number, TowerViewFloor>>({});
  const [range, setRange] = useState<[number, number] | null>(null);
  const [busy, setBusy] = useState<'up' | 'down' | null>(null);
  const [mineVisible, setMineVisible] = useState(true);
  const [sheet, setSheet] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const mineRef = useRef<HTMLLIElement | null>(null);
  const keep = useRef<number | null>(null); // scrollHeight before floors were added above
  const centred = useRef(false);

  const merge = (list: TowerViewFloor[]) => {
    setFloors((m) => { const n = { ...m }; for (const v of list) n[v.floor] = v; return n; });
    setRange((r) => {
      const fl = list.map((v) => v.floor);
      if (!fl.length) return r;
      const lo = Math.min(...fl), hi = Math.max(...fl);
      return r ? [Math.min(r[0], lo), Math.max(r[1], hi)] : [lo, hi];
    });
  };

  // the first window: five floors either side of mine (or of the entrance)
  useEffect(() => {
    if (focus === null) return;
    let alive = true;
    centred.current = false;
    (async () => {
      const r = await towerView(focus, 8);
      if (!alive) return;
      setFloors({}); setRange(null);
      merge(r.data?.floors ?? []);
    })();
    return () => { alive = false; };
  }, [focus]);

  // open centred on my floor
  useLayoutEffect(() => {
    if (centred.current || !range || !box.current || !mineRef.current) return;
    const b = box.current, el = mineRef.current;
    b.scrollTop = el.offsetTop - (b.clientHeight - el.clientHeight) / 2;
    centred.current = true;
    onReady?.();
  }, [range, onReady]);

  // floors added above push the list down: keep what was on screen in place
  useLayoutEffect(() => {
    if (keep.current === null || !box.current) return;
    box.current.scrollTop += box.current.scrollHeight - keep.current;
    keep.current = null;
  }, [floors]);

  const loadUp = useCallback(async () => {
    if (!range || busy || range[1] >= TOWER_TOP) return;
    setBusy('up');
    const r = await towerView(Math.min(TOWER_TOP, range[1] + 6), 8);
    if (box.current) keep.current = box.current.scrollHeight;
    merge(r.data?.floors ?? []);
    setBusy(null);
  }, [range, busy]);
  const loadDown = useCallback(async () => {
    if (!range || busy || range[0] <= 0) return;
    setBusy('down');
    const r = await towerView(Math.max(0, range[0] - 6), 8);
    merge(r.data?.floors ?? []);
    setBusy(null);
  }, [range, busy]);

  // load more as either end comes near
  const topSentinel = useRef<HTMLDivElement>(null);
  const bottomSentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = box.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => {
      if (!centred.current) return;
      for (const e of es) {
        if (!e.isIntersecting) continue;
        if (e.target === topSentinel.current) loadUp();
        if (e.target === bottomSentinel.current) loadDown();
      }
    }, { root, rootMargin: '160px 0px' });
    if (topSentinel.current) io.observe(topSentinel.current);
    if (bottomSentinel.current) io.observe(bottomSentinel.current);
    return () => io.disconnect();
  }, [loadUp, loadDown]);

  // is my floor on screen (else the "my floor" button shows)
  const [mineEl, setMineEl] = useState<HTMLLIElement | null>(null);
  useEffect(() => {
    const root = box.current;
    if (!root || !mineEl || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setMineVisible(e.isIntersecting), { root, threshold: 0.3 });
    io.observe(mineEl);
    return () => io.disconnect();
  }, [mineEl]);
  const toMine = () => {
    const b = box.current, el = mineRef.current;
    if (b && el) b.scrollTo({ top: el.offsetTop - (b.clientHeight - el.clientHeight) / 2, behavior: 'smooth' });
  };

  const me = focus ?? 0;
  const list = range ? Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[1] - i).filter((n) => floors[n]) : [];
  const stateOf = (n: number): State => {
    if (n === 0 && !(signedIn && me === 0)) return 'entrance';
    if (signedIn && n === me) return 'mine';
    if (n <= (signedIn ? me : 0)) return n === 0 ? 'entrance' : 'done';
    if (n === (signedIn ? me : 0) + 1) return 'next';
    return 'locked';
  };

  return (
    <div className="relative">
      <div ref={box} data-testid="tower-view"
        className="relative h-[560px] overflow-y-auto overscroll-contain [mask-image:linear-gradient(transparent,#000_5%,#000_95%,transparent)] [scrollbar-width:none] sm:h-[640px] [&::-webkit-scrollbar]:hidden">
        {/* the tower's light: a soft column behind the storeys */}
        <div aria-hidden className="pointer-events-none absolute inset-x-[12%] inset-y-0 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(143,124,255,.16),transparent_70%)]" />
        <div ref={topSentinel} className="h-1" />
        {range && range[1] >= TOWER_TOP ? <Summit label={c.top} /> : range && (
          <p className="flex items-center justify-center gap-1.5 py-5 text-[11px] font-bold text-white/40"><ChevronsUp size={14} />{busy === 'up' ? c.loading : '…'}</p>
        )}
        <ol className="mx-auto flex max-w-[560px] flex-col items-center px-2 pb-2">
          {list.map((n) => {
            const v = floors[n], st = stateOf(n), d = Math.abs(n - me);
            return (
              <Storey key={n} v={v} f={floorOf(n)} st={st} d={d} en={en} c={c} tc={tc}
                liRef={st === 'mine' || (!signedIn && n === 0) ? (el) => { mineRef.current = el; if (el !== mineEl) setMineEl(el); } : undefined}
                onOpen={() => setSheet(n)} />
            );
          })}
          {!range && Array.from({ length: 7 }, (_, i) => (
            <li key={i} className="mt-2 h-16 animate-pulse rounded-[20px] bg-white/[0.05]" style={{ width: `${wOf(Math.abs(i - 3))}%` }} />
          ))}
        </ol>
        {range && range[0] <= 0 ? <Plinth label={c.bottom} /> : range && (
          <p className="flex items-center justify-center gap-1.5 py-5 text-[11px] font-bold text-white/40"><ChevronsDown size={14} />{busy === 'down' ? c.loading : '…'}</p>
        )}
        <div ref={bottomSentinel} className="h-1" />
      </div>
      {range && !mineVisible && (
        <button type="button" onClick={toMine} data-testid="tower-to-mine"
          className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] px-4 py-2 text-[13px] font-black text-[#2a1903] shadow-[0_8px_24px_-6px_rgba(245,184,61,.8)]">
          {signedIn ? c.back : c.entrance}
        </button>
      )}
      {sheet !== null && <FloorSheet n={sheet} st={stateOf(sheet)} signedIn={signedIn} en={en} c={c} tc={tc} onClose={() => setSheet(null)} />}
    </div>
  );
}

type Copy = (typeof COPY)['ko'];
type Tc = ReturnType<typeof useTranslations>;

/** The game and its details as a storey shows them; locked floors show the game only. */
function detail(f: TowerFloor, st: State, en: boolean, c: Copy) {
  if (st === 'locked') return { spec: c.locked, ch: f.challenge ? '???' : null };
  return { spec: floorSpec(f, en) || null, ch: challengeText(f.challenge, f.limitSec, en) };
}

function Storey({ v, f, st, d, en, c, tc, liRef, onOpen }: {
  v: TowerViewFloor; f: TowerFloor | null; st: State; d: number; en: boolean; c: Copy; tc: Tc;
  liRef?: (el: HTMLLIElement | null) => void; onOpen: () => void;
}) {
  const mine = st === 'mine';
  const lit = st === 'done' || mine || st === 'entrance';
  const band = v.floor ? bandOf(v.floor) : 'base';
  const col = BAND_COLOR[band];
  const name = f ? tc(NAME_KEY[f.game]) : c.entrance;
  const info = f ? detail(f, st, en, c) : null;
  const players = v.players;
  const shown = mine ? players.slice(0, 4) : players.slice(0, 3);
  const rest = Math.max(0, v.count - shown.length);
  return (
    <li ref={liRef} data-floor={v.floor} data-state={st} className="relative" style={{ width: `${wOf(d)}%`, opacity: oOf(d), marginTop: mine ? 22 : d === 1 ? 10 : 6 }}>
      {/* the ledge above the storey, a little wider than it */}
      <div aria-hidden className="relative -mx-[2.5%] h-[7px] rounded-full shadow-[0_3px_0_-1px_rgba(233,196,106,.55),0_6px_10px_rgba(0,0,0,.45)]" style={{ background: LEDGE }} />
      {mine && (
        <span className="absolute -left-1 top-[-14px] z-[2] flex items-center gap-1 rounded-full bg-[linear-gradient(180deg,#fff3c4,#f5c451)] px-2.5 py-0.5 text-[11px] font-black text-[#2a1903] shadow-[0_4px_14px_rgba(245,196,81,.6)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2a1903]" />{c.here} · {c.mine}
        </span>
      )}
      <button type="button" onClick={onOpen} data-testid={`tower-floor-${v.floor}`}
        className={`block w-full rounded-b-[22px] text-left transition active:scale-[.99] ${mine ? 'p-[6px] shadow-[0_0_0_2px_#f5c451,0_0_44px_rgba(245,196,81,.45)]' : 'p-[4px]'}`}
        style={{ background: STONE }}>
        <div className={`relative overflow-hidden rounded-b-[18px] rounded-t-[6px] ${mine ? 'px-3.5 py-3.5' : d <= 2 ? 'px-3 py-2.5' : 'px-2.5 py-2'}`}
          style={{
            backgroundImage: `${mine ? 'radial-gradient(120% 130% at 50% 115%, rgba(255,196,106,.5), transparent 62%),' : lit ? 'radial-gradient(110% 120% at 50% 120%, rgba(255,186,90,.2), transparent 60%),' : ''} linear-gradient(90deg, rgba(0,0,0,.38), transparent 26%, transparent 74%, rgba(0,0,0,.3)), ${lit ? ARCH_LIT : ARCH_DARK}, linear-gradient(180deg, ${lit ? '#241b3d, #15112f' : '#141434, #0b0b24'})`,
            backgroundSize: 'auto, auto, 30px 100%, auto',
          }}>
          <div className="flex items-center gap-2.5">
            <Plaque n={v.floor} col={col} boss={!!f?.boss} big={mine} entrance={c.entrance} dim={st === 'locked'} />
            <div className="min-w-0 flex-1">
              <p className={`flex items-center gap-1.5 font-black ${mine ? 'text-[16px]' : 'text-[13.5px]'}`}>
                {st === 'done' && <Check size={13} className="shrink-0 text-[#f5c451]" />}
                {st === 'locked' && <Lock size={12} className="shrink-0 text-white/35" />}
                <span className="truncate" style={{ color: f ? (st === 'locked' ? 'rgba(255,255,255,.7)' : GAME_COLOR[f.game]) : '#fff' }}>{name}</span>
                {st === 'next' && <span className="shrink-0 rounded-full bg-[#46d3b4]/20 px-1.5 text-[10px] font-black text-[#7ff0d4] ring-1 ring-[#46d3b4]/50">{c.next}</span>}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] font-bold text-white/55">
                {f ? (
                  <>
                    {info?.spec && <span className="truncate">{info.spec}</span>}
                    {info?.ch && <span className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-black ${st === 'locked' ? 'bg-white/10 text-white/50' : 'bg-[#ff7a59]/20 text-[#ffb59e] ring-1 ring-[#ff7a59]/40'}`}>{info.ch}</span>}
                  </>
                ) : <span>{c.entranceSub}</span>}
              </p>
            </div>
            {v.count > 0 && !mine && <span className="flex shrink-0 items-center gap-0.5 text-[10.5px] font-bold text-white/45"><Users size={11} />{c.people(v.count)}</span>}
          </div>
          {shown.length > 0 && (
            <div className={`flex flex-wrap items-center ${mine ? 'mt-3 gap-x-2.5 gap-y-1.5' : 'mt-1.5 gap-x-2 gap-y-1'}`}>
              {shown.map((p) => <Person key={p.nickname} p={p} big={mine && p.is_me} small={!mine && d >= 3} />)}
              {rest > 0 && <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10.5px] font-black text-white/70">{c.more(rest)}</span>}
            </div>
          )}
        </div>
      </button>
    </li>
  );
}

function Plaque({ n, col, boss, big, entrance, dim }: { n: number; col: string; boss: boolean; big: boolean; entrance: string; dim: boolean }) {
  return (
    <span className={`relative flex shrink-0 flex-col items-center justify-center rounded-t-full rounded-b-lg font-mono font-black ${big ? 'h-[60px] w-[52px] text-[17px]' : 'h-11 w-10 text-[13px]'}`}
      style={{ background: n ? `linear-gradient(180deg, color-mix(in srgb, ${col} ${dim ? 14 : 28}%, #0a0d2a), #0a0d2a)` : 'linear-gradient(180deg,#3a2a55,#120f30)', color: n ? col : '#ffe9a8', boxShadow: `inset 0 0 0 1.5px ${n ? col : '#f5c451'}${boss ? '' : '66'}` }}>
      {boss && <Crown size={big ? 13 : 10} className="absolute -top-0.5" style={{ color: col }} />}
      {n ? <span className={boss ? 'mt-2' : ''}>{n}<span className="text-[0.7em]">F</span></span> : <span className="text-[10px] font-black">{entrance}</span>}
    </span>
  );
}

function Person({ p, big, small }: { p: TowerPlayer; big?: boolean; small?: boolean }) {
  return (
    <span className={`flex min-w-0 items-center gap-1 ${big ? 'rounded-full bg-[#f5c451]/15 py-0.5 pl-0.5 pr-2.5 ring-1 ring-[#f5c451]/50' : ''}`}>
      <Stone name={p.nickname} size={big ? 38 : small ? 18 : 22} stone={p.stone} />
      <span className={`max-w-[92px] truncate font-bold ${big ? 'text-[14px] text-[#ffe9a8]' : p.is_me ? 'text-[11px] text-[#ffe9a8]' : small ? 'text-[10px] text-white/60' : 'text-[11px] text-white/75'}`}>{p.nickname}</span>
    </span>
  );
}

function Summit({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center pt-6" aria-label={label}>
      <svg viewBox="0 0 120 92" className="w-[110px]" aria-hidden>
        <defs>
          <radialGradient id="tc-glow"><stop offset="0" stopColor="#fff8dc" stopOpacity=".9" /><stop offset=".4" stopColor="#f5c451" stopOpacity=".35" /><stop offset="1" stopColor="#f5c451" stopOpacity="0" /></radialGradient>
          <radialGradient id="tc-dome" cx="66%" cy="30%" r="80%"><stop offset="0" stopColor="#fffaf0" /><stop offset=".55" stopColor="#c3c2dc" /><stop offset="1" stopColor="#4d4f80" /></radialGradient>
          <linearGradient id="tc-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe6" /><stop offset="1" stopColor="#c48a1e" /></linearGradient>
        </defs>
        <circle cx="60" cy="22" r="22" fill="url(#tc-glow)" />
        <path d="M60 10L62.6 19.4L72 22L62.6 24.6L60 34L57.4 24.6L48 22L57.4 19.4Z" fill="url(#tc-gold)" stroke="#fff" strokeWidth="1" />
        <path d="M57 50L60 32L63 50Z" fill="url(#tc-gold)" />
        <rect x="55" y="48" width="10" height="9" rx="1.5" fill="url(#tc-gold)" />
        <path d="M28 90A32 34 0 0 1 92 90Z" fill="url(#tc-dome)" />
        {[-0.6, -0.2, 0.2, 0.6].map((s) => <path key={s} d={`M60 57Q${60 + 32 * s * 0.62} 66 ${60 + 32 * s} 90`} fill="none" stroke="#e9c46a" strokeWidth="1" strokeOpacity=".8" />)}
      </svg>
    </div>
  );
}

function Plinth({ label }: { label: string }) {
  return (
    <div className="relative mx-auto -mt-1 w-full max-w-[600px] pb-8" aria-label={label}>
      <div className="mx-auto h-[22px] w-full rounded-[50%] shadow-[inset_0_-2px_0_rgba(233,196,106,.7),0_10px_24px_rgba(0,0,0,.5)]" style={{ background: LEDGE }} />
      <div aria-hidden className="mx-auto -mt-2 h-8 w-[120%] -translate-x-[8%] rounded-[50%] bg-[radial-gradient(50%_50%,rgba(201,194,255,.22),transparent)]" />
    </div>
  );
}

/** Everyone on one floor, with the floor's details (and the way in, when it is my next floor). */
function FloorSheet({ n, st, signedIn, en, c, tc, onClose }: { n: number; st: State; signedIn: boolean; en: boolean; c: Copy; tc: Tc; onClose: () => void }) {
  const f = floorOf(n);
  const [data, setData] = useState<TowerViewFloor | null>(null);
  const [more, setMore] = useState(false);
  const PAGE = 60;
  useEffect(() => {
    let alive = true;
    towerFloor(n, PAGE, 0).then((r) => { if (alive && r.data) { setData(r.data); setMore(r.data.players.length >= PAGE); } });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { alive = false; window.removeEventListener('keydown', esc); };
  }, [n, onClose]);
  const loadMore = async () => {
    if (!data) return;
    const r = await towerFloor(n, PAGE, data.players.length);
    if (r.data) { setData({ ...data, players: [...data.players, ...r.data.players] }); setMore(r.data.players.length >= PAGE); }
  };
  const band = n ? bandOf(n) : 'base';
  const locked = st === 'locked';
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#02030f]/70 backdrop-blur-[2px] sm:items-center" onClick={onClose} role="dialog" aria-modal data-testid="tower-sheet">
      <div onClick={(e) => e.stopPropagation()} className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-[linear-gradient(180deg,#171d52,#0b0e2c)] p-5 pb-8 text-[#eef0f6] ring-1 ring-white/10 sm:rounded-[28px]">
        <div className="flex items-start gap-3">
          <Plaque n={n} col={BAND_COLOR[band]} boss={!!f?.boss} big entrance={c.entrance} dim={locked} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black tracking-[0.25em]" style={{ color: BAND_COLOR[band] }}>{n ? `${BAND_NAME[en ? 'en' : 'ko'][band].toUpperCase()}${f?.boss ? ' · BOSS' : ''}` : c.entrance.toUpperCase()}</p>
            <p className="text-lg font-black" style={{ color: f ? GAME_COLOR[f.game] : '#fff' }}>{f ? tc(NAME_KEY[f.game]) : c.entrance}</p>
            <p className="text-[13px] font-bold text-white/75">{f ? (locked ? `${c.locked}${f.challenge ? ` · ${c.challenge} ???` : ''}` : floorLine(f, tc(NAME_KEY[f.game]), en)) : c.entranceSub}</p>
            {f && !locked && <p className="mt-0.5 break-keep text-xs text-white/50">{floorFeel(f, en)}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={c.close} className="rounded-full bg-white/10 p-1.5 text-white/70"><X size={16} /></button>
        </div>
        <div className="mt-4 flex gap-2 text-[12px] font-bold">
          <span className="flex items-center gap-1 rounded-full bg-white/[0.07] px-3 py-1.5"><Users size={13} />{data ? c.people(data.count) : '…'}</span>
          {data?.passed != null && <span className="rounded-full bg-white/[0.07] px-3 py-1.5 text-white/70">{c.passed(data.passed)}</span>}
        </div>
        <p className="mt-4 text-[11px] font-black tracking-[0.2em] text-white/45">{c.here2.toUpperCase()}</p>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
          {!data && Array.from({ length: 4 }, (_, i) => <li key={i} className="h-8 animate-pulse rounded-full bg-white/[0.05]" />)}
          {data && !data.players.length && <li className="col-span-2 py-3 text-center text-sm text-white/40">{c.empty}</li>}
          {data?.players.map((p) => (
            <li key={p.nickname} className={`flex min-w-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 ${p.is_me ? 'bg-[#f5c451]/15 ring-1 ring-[#f5c451]/50' : ''}`}>
              <Stone name={p.nickname} size={30} stone={p.stone} />
              <span className={`truncate text-[13px] font-bold ${p.is_me ? 'text-[#ffe9a8]' : 'text-white/85'}`}>{p.nickname}</span>
            </li>
          ))}
        </ul>
        {more && <button type="button" onClick={loadMore} className="mt-3 w-full rounded-full bg-white/[0.07] py-2 text-sm font-bold text-white/75">{c.moreBtn}</button>}
        {data && data.count > data.players.length && !more && <p className="mt-3 text-center text-[11px] text-white/35">{c.hidden}</p>}
        {st === 'next' && signedIn && f && (
          <Link href={`/puzzle-tower/play/${towerSlug(f.game)}`} className="ka-cta relative mt-5 flex items-center justify-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 font-black text-[#2a1903]">
            <Play size={17} />{c.go(n)}
          </Link>
        )}
      </div>
    </div>
  );
}
