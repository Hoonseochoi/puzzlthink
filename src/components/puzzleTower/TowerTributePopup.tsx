'use client';

// 퍼즐의 탑, floor 100: "we would like to write a column about your climb: is this the nickname and icon to use?"
// The nickname can be edited (or left as it is) and any owned icon picked; both are the player's own on the whole site, and
// the popup says so. "Later" asks again the next day, "no thanks" never again. When the column is out, ColumnSubjectPopup
// tells the player. Mounted once in the layout; it makes no call unless this device noted a player at the top (tribute.ts).
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Crown, Loader2, PenLine, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { STONE_COLORS, Stone, refreshStoneChoices } from '@/components/StoneAvatar';
import { parseIcon } from '@/components/ProfileIcons';
import { useIconLabel } from '@/components/useIconLabel';
import { getSupabase } from '@/lib/supabase';
import { isGamePath } from '@/lib/siteBus';
import { NICKNAME_REFUSED, isNicknameRefused, isNicknameTaken } from '@/lib/stats';
import { TRIBUTE_EVENT, tributeAnswered, tributeDue, tributeLater, tributeMe, tributeSave } from '@/lib/puzzleTower/tribute';

const FIRST_CHECK_MS = 6000; // after the clear's stars and the new-icon popup
const RETRY_MS = 1500;
const MAX_TRIES = 200;
// Pages that are a game in progress though they are not a catalogue game (as ColumnSubjectPopup skips them).
const SKIP = ['/job', '/recap', '/hell', '/missing-study', '/puzzle-crime', '/puzzle-mansion'];

const COPY = {
  ko: {
    badge: '퍼즐의 탑 100층', title: '100층 정복을 축하드려요!',
    lead: '감사의 선물로 등반 이야기를 담은 헌정 칼럼을 써 드릴게요.', ask: '칼럼에 실릴 닉네임과 아이콘, 이걸로 하시겠어요?',
    name: '닉네임', nameHint: '그대로 두셔도 돼요. 바꾸면 퍼즐띵크 전체에서 이 닉네임과 아이콘을 쓰게 돼요.', icon: '아이콘',
    records: '칼럼에는 층별 도전 횟수와 걸린 시간 같은 등반 기록이 실려요.',
    ok: '이걸로 할게요', later: '나중에', no: '칼럼은 사양할게요', close: '닫기',
    short: '닉네임은 두 글자 이상이어야 해요.', taken: '이미 누가 쓰고 있는 닉네임이에요.', failed: '저장하지 못했어요. 잠시 후 다시 눌러 주세요.',
    done: '잘 받았어요. 고생 많으셨어요!', doneSub: '정성껏 써서, 칼럼이 나오면 여기 퍼즐띵크에서 알려 드릴게요.', bye: '확인',
    noTitle: '알겠어요. 100층 정복, 정말 축하드려요!', noSub: '마음이 바뀌면 contact@puzzlthink.com으로 알려 주세요.',
  },
  en: {
    badge: 'PUZZLE TOWER · FLOOR 100', title: 'Congratulations on floor 100!',
    lead: 'As a thank-you, we would like to write a tribute column about your climb.', ask: 'Is this the nickname and icon to use in it?',
    name: 'Nickname', nameHint: 'You can keep it as it is. If you change it, the new nickname and icon are used everywhere on PUZZLTHINK.', icon: 'Icon',
    records: 'The column shows your climb: tries per floor, times and the like.',
    ok: 'Use these', later: 'Later', no: 'No column, thanks', close: 'Close',
    short: 'A nickname needs at least two characters.', taken: 'That nickname is already in use.', failed: 'Could not save. Please try again in a moment.',
    done: 'Got it. What a climb!', doneSub: 'We will write it with care and tell you here on PUZZLTHINK when it is out.', bye: 'OK',
    noTitle: 'Understood. Congratulations on floor 100!', noSub: 'If you change your mind, write to contact@puzzlthink.com.',
  },
};

type Offer = { uid: string; nickname: string; stone: string | null; icons: string[] };

export default function TowerTributePopup() {
  const path = usePathname();
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [tick, setTick] = useState(0);
  const [offer, setOffer] = useState<Offer | null>(null);
  const skip = !path.startsWith('/puzzle-tower') && (isGamePath(path) || SKIP.some((p) => path === p || path.startsWith(`${p}/`)));

  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(TRIBUTE_EVENT, on);
    return () => window.removeEventListener(TRIBUTE_EVENT, on);
  }, []);

  useEffect(() => {
    if (!ready || !uid || skip || !tributeDue(uid)) return;
    let alive = true;
    let timer = 0;
    let tries = 0;
    const busy = () => !!document.querySelector('[role="dialog"][aria-modal="true"]');
    const wait = () => { if (++tries <= MAX_TRIES) timer = window.setTimeout(check, RETRY_MS); };
    const check = async () => {
      if (!alive || !tributeDue(uid)) return;
      if (busy()) { wait(); return; }
      const [me, opts] = await Promise.all([tributeMe(), getSupabase()?.rpc('my_stone_options')]);
      if (!alive || !me) return; // offline: asked again on the next page
      if (me.state !== 'ask') { tributeAnswered(); return; }
      if (busy()) { wait(); return; }
      const d = (opts?.data ?? {}) as { chosen?: string | null; earned?: unknown };
      const icons = Array.isArray(d.earned) ? (d.earned as string[]).filter((s) => parseIcon(s)) : [];
      setOffer({ uid, nickname: me.nickname ?? '', stone: d.chosen ?? null, icons });
    };
    timer = window.setTimeout(check, FIRST_CHECK_MS);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [ready, uid, skip, tick]);

  if (!offer || offer.uid !== uid) return null;
  return <TributeDialog offer={offer} onClose={() => setOffer(null)} />;
}

export function TributeDialog({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const l = useLocale() === 'en' ? 'en' : 'ko';
  const c = COPY[l];
  const tr = useTranslations('Records');
  const label = useIconLabel();
  const { saveNickname } = useAuth();
  const [name, setName] = useState(offer.nickname);
  const [stone, setStone] = useState(offer.stone);
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);

  const later = () => { tributeLater(offer.uid); onClose(); };
  const send = async (wants: boolean) => {
    if (busy) return;
    const wanted = name.trim();
    if (wants && wanted.length < 2) { setError(c.short); return; }
    setBusy(wants ? 'yes' : 'no'); setError('');
    const failed = await tributeSave(wants, wanted, stone);
    if (failed && !failed.includes('not_top')) {
      setBusy(null);
      setError(isNicknameTaken(failed) ? c.taken : isNicknameRefused(failed) ? NICKNAME_REFUSED[l] : failed.includes('nickname_length') ? c.short : c.failed);
      return;
    }
    tributeAnswered();
    if (wants) {
      if (wanted !== offer.nickname) await saveNickname(wanted); // the name in the header, rooms and rankings
      refreshStoneChoices();
    }
    setBusy(null); setAnswer(wants ? 'yes' : 'no');
  };

  const option = (s: string, text: string) => (
    <li key={s}>
      <button type="button" onClick={() => setStone(s)} disabled={!!busy} aria-pressed={stone === s} aria-label={text} title={text}
        className={`relative flex w-full items-center justify-center rounded-2xl py-2.5 transition active:scale-95 ${stone === s ? 'bg-[#ffcc4d]/20 ring-2 ring-[#ffcc4d]' : 'bg-white/[0.06] ring-1 ring-white/10 hover:bg-white/10'}`}>
        <Stone name={name} size={42} stone={s} cover={false} border={0} />
        {stone === s && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ffcc4d] text-[#2a1d05]"><Check size={10} strokeWidth={4} /></span>}
      </button>
    </li>
  );
  const stoneText = !stone ? '' : parseIcon(stone) ? label(stone) : tr(`stoneColor.${stone}`);

  return (
    <div data-testid="tower-tribute" className="fixed inset-0 z-[116] flex flex-col items-center overflow-y-auto overscroll-contain bg-black/80 p-4 backdrop-blur-sm [&>div]:my-auto [&>div]:shrink-0" role="dialog" aria-modal="true" aria-labelledby="tower-tribute-title">
      <div className="hall-pop relative w-full max-w-sm overflow-clip rounded-[28px] border border-[#f5c451]/40 bg-[linear-gradient(180deg,#1b2260,#0e1238_55%,#0a0d2a)] px-5 pb-5 pt-7 text-center text-white shadow-[0_0_120px_rgba(245,196,81,.28),inset_0_1px_0_rgba(255,255,255,.12)]">
        <span className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#ffcc4d]/20 blur-3xl" />
        <button type="button" onClick={answer ? onClose : later} aria-label={c.close} className="absolute right-3 top-3 z-10 p-1.5 text-white/45 hover:text-white"><X size={18} /></button>
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#ffe9a8,#f5b83d)] px-3 py-1 text-[11px] font-black text-[#2a1903]"><Crown size={12} />{c.badge}</span>
        <h2 id="tower-tribute-title" className="relative mt-3 break-keep text-[22px] font-black leading-tight tracking-[-0.03em]">{answer === 'yes' ? c.done : answer === 'no' ? c.noTitle : c.title}</h2>

        {answer ? (
          <>
            {answer === 'yes' && (
              <div className="relative mt-5 flex flex-col items-center gap-2">
                <Stone name={name} size={84} stone={stone ?? undefined} />
                <p className="text-lg font-black text-[#ffe9a8]">{name.trim()}</p>
              </div>
            )}
            <p className="relative mt-3 break-keep text-[13px] leading-5 text-white/70">{answer === 'yes' ? c.doneSub : c.noSub}</p>
            <button type="button" onClick={onClose} data-testid="tribute-bye" className="relative mt-5 w-full rounded-[14px] bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-[15px] font-black text-[#2a1903]">{c.bye}</button>
          </>
        ) : (
          <>
            <p className="relative mt-2 break-keep text-[13px] leading-5 text-white/75">{c.lead}</p>
            <p className="relative mt-1 break-keep text-[13.5px] font-black leading-5 text-[#ffe9a8]">{c.ask}</p>

            <div className="relative mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3 text-left ring-1 ring-white/10">
              <span className="flex h-[68px] w-[68px] shrink-0 items-center justify-center"><Stone name={name} size={60} stone={stone ?? undefined} /></span>
              <label className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[11px] font-bold text-white/55"><PenLine size={11} />{c.name}</span>
                <input value={name} onChange={(e) => { setName(e.target.value); setError(''); }} maxLength={16} disabled={!!busy} data-testid="tribute-name"
                  className="mt-1 w-full rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-base font-black text-white outline-none focus:border-[#ffcc4d]" />
              </label>
            </div>
            {error && <p role="alert" className="relative mt-2 break-keep text-xs font-bold text-[#ff9d8a]">{error}</p>}
            <p className="relative mt-2 break-keep text-[11.5px] leading-[1.5] text-white/55">{c.nameHint}</p>

            <p className="relative mt-4 flex items-baseline justify-between gap-2 text-left text-[11px] font-bold text-white/55"><span>{c.icon}</span><span className="truncate text-[#ffe9a8]">{stoneText}</span></p>
            <ul className="relative mt-1.5 grid max-h-[176px] grid-cols-5 gap-2 overflow-y-auto overscroll-contain p-0.5">
              {offer.icons.map((s) => option(s, label(s)))}
              {STONE_COLORS.map((s) => option(s, tr(`stoneColor.${s}`)))}
            </ul>

            <p className="relative mt-3 break-keep text-[11.5px] leading-[1.5] text-white/45">{c.records}</p>
            <button type="button" onClick={() => send(true)} disabled={!!busy} data-testid="tribute-ok"
              className="relative mt-3 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-[15px] font-black text-[#2a1903] shadow-[0_10px_30px_rgba(245,184,61,.3)] disabled:opacity-60">
              {busy === 'yes' && <Loader2 size={16} className="animate-spin" />}{c.ok}
            </button>
            <div className="relative mt-1.5 flex justify-center gap-2 text-[12.5px] font-bold">
              <button type="button" onClick={later} disabled={!!busy} className="px-3 py-2 text-white/65 hover:text-white">{c.later}</button>
              <button type="button" onClick={() => send(false)} disabled={!!busy} data-testid="tribute-no" className="px-3 py-2 text-white/45 hover:text-white">{c.no}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
