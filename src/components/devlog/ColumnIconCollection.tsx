"use client";

// 「○○님의 아이콘 컬렉션」 at the bottom of a 고수 칼럼: every profile icon the column's player owns now
// (column_subject_icons: icon ids and which one is on, no user id), grouped like the 아이콘 컬렉션 page, the one they
// have on outlined. Names only: how an icon is earned stays on /icons, as it is for everyone.
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type ColumnIcon, loadColumnSubjectIcons } from '@/lib/columnSubjects';
import { Stone } from '@/components/StoneAvatar';
import { parseIcon } from '@/components/ProfileIcons';
import { useIconLabel } from '@/components/useIconLabel';
import ColumnStone from './ColumnStone';

type Group = 'top' | 'mission' | 'game' | 'badge';
const GROUPS: Group[] = ['top', 'mission', 'game', 'badge'];
const GROUP_OF: Record<string, Group> = {
  piece: 'top', hell: 'top', open: 'top', crown: 'top', m2048: 'top',
  mission: 'mission',
  hard: 'badge', friendWin: 'badge', openWin: 'badge', hellClear: 'badge', play: 'badge',
};
const T = {
  ko: {
    title: (n: string) => `${n}님의 아이콘 컬렉션`,
    count: (k: number) => `아이콘 ${k}개 보유`,
    worn: '사용 중',
    lead: '지금 가지고 있는 프로필 아이콘이에요. 테두리가 있는 아이콘이 지금 쓰고 있는 거예요.',
    group: { top: '왕관 · 대회', mission: 'HIDDEN MISSION', game: '게임 아이콘', badge: '배지' } as Record<Group, string>,
    loading: '아이콘을 불러오는 중이에요.',
    none: '지금은 보여 드릴 아이콘이 없어요.',
    all: '모든 아이콘과 얻는 법 보기',
  },
  en: {
    title: (n: string) => `${n}'s icon collection`,
    count: (k: number) => `${k} icon${k === 1 ? '' : 's'}`,
    worn: 'On now',
    lead: 'The profile icons this player owns now. The outlined one is the icon they have on.',
    group: { top: 'Crowns & contests', mission: 'HIDDEN MISSION', game: 'Game icons', badge: 'Badges' } as Record<Group, string>,
    loading: 'Loading the icons.',
    none: 'No icons to show right now.',
    all: 'See every icon and how to get it',
  },
};

export default function ColumnIconCollection({ slug, nickname, locale }: { slug: string; nickname: string; locale: string }) {
  const t = T[locale === 'en' ? 'en' : 'ko'];
  const label = useIconLabel();
  const [icons, setIcons] = useState<ColumnIcon[] | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadColumnSubjectIcons(slug).then((r) => { if (alive) setIcons(r); });
    return () => { alive = false; };
  }, [slug]);

  // Only ids this build can draw (an icon added after this deploy waits for the next one).
  const shown = (icons ?? []).filter((x) => parseIcon(x.icon) !== null);
  const groups = GROUPS.map((g) => ({ g, items: shown.filter((x) => (GROUP_OF[parseIcon(x.icon)!.kind] ?? 'game') === g) })).filter((x) => x.items.length > 0);

  return (
    <section id="icons" className="mt-16 scroll-mt-20">
      <h2 className="flex items-start gap-2.5 text-2xl font-black tracking-[-0.03em] sm:text-[28px]">
        <span className="mt-0.5 shrink-0"><ColumnStone slug={slug} nickname={nickname} size={32} /></span>
        <span className="min-w-0 break-keep">{t.title(nickname)}</span>
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-(--accent)/15 px-3 py-1 text-[13px] font-black text-(--accent)">{icons ? t.count(shown.length) : '…'}</span>
        <p className="break-keep text-[14px] leading-6 text-white/55">{t.lead}</p>
      </div>
      <div className="mt-6 min-h-[160px] rounded-[20px] border border-white/10 bg-white/[0.03] p-4 sm:p-5">
        {icons === undefined && <p className="py-12 text-center text-[13px] font-bold text-white/40">{t.loading}</p>}
        {icons !== undefined && shown.length === 0 && <p className="py-12 text-center text-[13px] font-bold text-white/40">{t.none}</p>}
        {groups.map(({ g, items }, gi) => (
          <div key={g} className={gi ? 'mt-5 border-t border-white/[0.07] pt-4' : ''}>
            <p className={`text-[11px] font-black tracking-[0.12em] ${g === 'mission' ? 'font-mono text-[#c9b6ff]' : 'text-white/45'}`}>{t.group[g]} <span className="font-mono text-white/30">{items.length}</span></p>
            <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {items.map((x) => {
                const name = label(x.icon);
                // inside the HIDDEN MISSION group the label's 'HIDDEN MISSION · ' prefix is the group title already
                const short = g === 'mission' ? name.replace(/^HIDDEN MISSION\s*·\s*/i, '') : name;
                return (
                  <li key={x.icon} title={x.equipped ? `${name} · ${t.worn}` : name}
                    className={`relative flex flex-col items-center rounded-xl border px-1 pb-2 pt-2.5 ${x.equipped ? 'border-(--accent) bg-(--accent)/10 shadow-[0_0_16px_color-mix(in_srgb,var(--accent)_35%,transparent)]' : 'border-white/10 bg-white/[0.035]'}`}>
                    {x.equipped && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-(--accent) text-black" aria-label={t.worn}><Check size={10} strokeWidth={3} /></span>}
                    <Stone name={name} size={44} icon={x.icon} cover={false} border={0} />
                    <span className="mt-1.5 line-clamp-2 break-keep text-center text-[10.5px] font-bold leading-tight text-white/75">{short}</span>
                    {x.equipped && <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-black text-(--accent)">{t.worn}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-right"><Link href="/icons" className="text-[12px] font-bold text-white/45 underline-offset-4 hover:text-white hover:underline">{t.all} →</Link></p>
    </section>
  );
}
