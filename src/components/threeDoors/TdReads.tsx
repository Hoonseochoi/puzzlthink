// 3개의 문's 읽을거리: the five 운과 확률 articles (src/content/game-theory/articles/three-doors-real-runs, three-doors-odds,
// monty-hall-problem, what-is-luck, three-doors-lucky-icons); the first one takes the full width. On the game page under the guide's heading (GameArticle `extra`) and at the
// end of /three-doors/guide. Server component; titles are kept here (not read from the registry) so the game page
// does not pull every article module in. The Play app hides article links, so the whole card goes with them.
import { BookOpen, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';

export const TD_READS = [
  { slug: 'three-doors-real-runs', ko: ['1등은 16판 만에 나왔어요: 실제 기록 13,961판', '최다 도전 2,020판, 확률 분포, 거의 아무도 못 본 문 디자인 10종까지'], en: ['First place took 16 runs: 13,961 real runs', 'The 2,020-run player, the real odds, and all ten door designs'] },
  { slug: 'three-doors-odds', ko: ['3개의 문 확률표', '1~40번째 방까지, 로또·동전·벼락과 비교한 확률표와 계산기'], en: ['Three Doors odds table', 'Rooms 1 to 40 next to lotteries, coins and lightning, with a calculator'] },
  { slug: 'monty-hall-problem', ko: ['몬티홀 문제', '사회자가 문을 열어 주면 바꾸는 게 왜 2/3일까? 1,000판 시뮬레이터'], en: ['The Monty Hall problem', 'Why switching wins 2/3 once the host opens a door, with a simulator'] },
  { slug: 'what-is-luck', ko: ['운이 좋다는 건 무엇일까', '평균 2개의 방, 도박사의 오류, 핫핸드, 판 수와 최고 기록'], en: ['What does it mean to be lucky?', 'An average of 2 rooms, the gambler’s fallacy, the hot hand and records'] },
  { slug: 'three-doors-lucky-icons', ko: ['행운 아이콘은 얼마나 희귀할까', '1/3,325는 평균 몇 판? 지옥의 네잎클로버까지 기하분포로 계산'], en: ['How rare are the lucky icons?', 'How many runs 1 in 3,325 takes, Hell Clover included'] },
] as const;

export default function TdReads({ locale, className = '' }: { locale: string; className?: string }) {
  const en = locale === 'en';
  return (
    <aside data-play-hide="articles" className={`rounded-[18px] border border-(--accent)/25 bg-(--accent)/[0.05] p-4 sm:p-5 ${className}`}>
      <p className="flex items-center gap-2 text-[15px] font-black"><BookOpen size={16} className="text-(--accent)" />{en ? 'Read more: luck and probability' : '읽을거리: 운과 확률'}</p>
      <p className="mt-1 break-keep text-[12.5px] leading-5 text-white/50">{en ? 'The maths behind the doors, worked out and playable.' : '문 뒤의 수학을 직접 계산하고, 직접 돌려 볼 수 있게 썼어요.'}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {TD_READS.map((r) => {
          const [title, line] = r[en ? 'en' : 'ko'];
          return (
            <li key={r.slug} className="sm:first:col-span-2">
              <Link href={`/game-theory/${r.slug}`} className="group flex h-full items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 transition hover:border-(--accent)/50">
                <span className="min-w-0 flex-1">
                  <span className="block break-keep text-[14px] font-black text-white/90 group-hover:text-(--accent)">{title}</span>
                  <span className="mt-0.5 block break-keep text-[12px] leading-5 text-white/50">{line}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-white/35 group-hover:text-(--accent)" />
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
