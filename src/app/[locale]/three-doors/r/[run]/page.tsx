// A shared 3개의 문 run: the friend's rooms and odds, and a button that drops the visitor straight into the first room.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { BookOpen, DoorOpen, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { HellStoneArt, PutStone } from '@/components/threeDoors/TdArt';
import { TdScene } from '@/components/threeDoors/TdParts';
import { beaten, coinStreak, fmtOneIn, fmtPercent, oneIn, topPercent } from '@/lib/threeDoors';
import { fetchTdCard } from '@/lib/threeDoorsServer';
import { SITE_URL, pageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string; run: string }> };

function copy(en: boolean, rooms: number, nick: string | null) {
  const x = fmtOneIn(oneIn(rooms), en);
  const pct = fmtPercent(topPercent(rooms));
  return en ? {
    who: nick ? `${nick} got through` : 'Your friend got through',
    big: `${rooms} ${rooms === 1 ? 'room' : 'rooms'}`,
    odds: rooms === 0 ? 'and met the hell stone in the first room' : `1 in ${x} · top ${pct}%`,
    title: `${nick ?? 'A friend'} got through ${rooms} rooms in Three Doors · 1 in ${x}`,
    desc: `Two lucky stones, one hell stone behind three doors. ${rooms} rooms in a row has 1 in ${x} odds. How far can you get?`,
    cta: 'Take the challenge', about: 'What is Three Doors?', read: 'How rare is that? The odds table', coin: (k: number) => `as rare as ${k} heads in a row`,
    beat: (w: string) => `rarer than ${w}`,
  } : {
    who: nick ? `${nick}님은` : '친구는',
    big: `${rooms}번째 방까지`,
    odds: rooms === 0 ? '첫 번째 방에서 헬 바둑알을 만났어요' : `통과했어요 · 1/${x} 확률 · 상위 ${pct}%`,
    title: `${nick ? `${nick}님은` : '친구는'} 3개의 문 ${rooms}번째 방까지 갔어요 · 1/${x} 확률`,
    desc: `문 3개 중 2개는 퍼띵 바둑알, 1개는 헬 바둑알. ${rooms}개의 방 연속 통과는 1/${x} 확률이에요. 너는 몇 번째 방까지 갈 수 있어?`,
    cta: '나도 도전하기', about: '3개의 문이 뭐예요?', read: '얼마나 희귀한 기록일까? 확률표', coin: (k: number) => `동전 앞면 ${k}번 연속만큼 희귀`,
    beat: (w: string) => `${w}보다 희귀`,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, run } = await params;
  const card = await fetchTdCard(run);
  if (!card) return {};
  const en = locale === 'en';
  const c = copy(en, card.rooms, card.nickname);
  const base = pageMetadata({ locale, path: `/three-doors/r/${run}`, title: c.title, description: c.desc, noIndex: true });
  const image = { url: `${SITE_URL}/api/three-doors/${run}?l=${en ? 'en' : 'ko'}`, width: 1200, height: 630, alt: c.title };
  return { ...base, openGraph: { ...base.openGraph, images: [image] }, twitter: { ...base.twitter, images: [image.url] } };
}

export default async function SharedRunPage({ params }: Props) {
  const { locale, run } = await params;
  setRequestLocale(locale);
  const card = await fetchTdCard(run);
  if (!card) notFound();
  const en = locale === 'en';
  const n = card.rooms;
  const c = copy(en, n, card.nickname);
  const beat = beaten(n);
  const coins = coinStreak(n);
  return (
    <main className="min-h-screen bg-[#0b0806] px-4 pb-16 pt-10 text-white" style={{ backgroundImage: 'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(255,190,90,.22), transparent 70%)' }}>
      <div className="mx-auto max-w-md text-center">
        <p className="font-mono text-[11px] font-black tracking-[0.3em] text-[#ffcf7a]">{en ? 'THREE DOORS · LUCK TEST' : '3개의 문 · 운 테스트'}</p>
        <div className="mx-auto mt-5 w-[220px]"><TdScene /></div>
        <div className="mx-auto -mt-3 flex w-fit items-center gap-2">{n === 0 ? <HellStoneArt size={44} /> : <PutStone size={44} />}</div>
        <p className="mt-4 text-lg font-black text-white/80">{c.who}</p>
        <p className="text-[56px] font-black leading-none tracking-[-0.05em]">{c.big}</p>
        <p className="mt-2 text-[17px] font-black text-[#ffe27a]">{c.odds}</p>
        {n > 0 && (
          <ul className="mt-3 space-y-1 text-[13px] font-bold text-white/65">
            {coins >= 1 && <li>🪙 {c.coin(coins)}</li>}
            {beat && <li>🎰 {c.beat(beat[en ? 'en' : 'ko'])}</li>}
          </ul>
        )}
        <Link href={{ pathname: '/three-doors', hash: 'play' }} className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd25e] py-4 text-[18px] font-black text-[#2a1c00] shadow-[0_8px_30px_rgba(255,200,80,.35)]">
          <Play size={20} fill="currentColor" />{c.cta}
        </Link>
        <Link href="/three-doors" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-white/60 hover:text-white"><DoorOpen size={16} />{c.about}</Link>
        <Link href="/game-theory/three-doors-odds" data-play-hide="articles" className="mt-2 flex items-center justify-center gap-1.5 text-[13px] font-bold text-white/50 hover:text-white"><BookOpen size={15} />{c.read}</Link>
      </div>
    </main>
  );
}
