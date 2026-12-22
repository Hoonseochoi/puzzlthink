// The three 큐브 columns as cards (server component): on the game page above its guide, and at the end of each column.
import { Link } from '@/i18n/routing';

/** Opens the game straight in practice. */
export const CUBE_PRACTICE = '/puzzle-cube?mode=practice#play';
export const CUBE_COLUMNS = [
  { slug: 'guide', path: '/puzzle-cube/guide', ko: ['큐브 맞추는 법', '처음부터 끝까지 8단계. 새로 익힐 공식은 여섯 가지쯤이에요.'], en: ['How to solve a cube', 'Eight steps from start to finish, with only about six formulas to learn.'] },
  { slug: 'formulas', path: '/puzzle-cube/formulas', ko: ['큐브 공식', '기호 읽는 법, 입문 공식, 그다음에 외울 마지막 층 공식까지.'], en: ['Cube formulas', 'Reading the notation, the beginner set, and the last-layer cases to learn next.'] },
  { slug: 'kinds', path: '/puzzle-cube/kinds', ko: ['큐브 종류', '2×2부터 7×7, 피라밍크스, 메가밍크스, 스큐브, 스퀘어-1, 모양이 변하는 큐브까지.'], en: ['Kinds of cubes', 'From 2×2 to 7×7, Pyraminx, Megaminx, Skewb, Square-1 and the shape-shifters.'] },
] as const;

export default function CubeColumns({ locale, except }: { locale: string; except?: string }) {
  const en = locale === 'en';
  return (
    <nav aria-label={en ? 'Cube articles' : '큐브 칼럼'} className="mt-10">
      <p className="text-[17px] font-black">{en ? 'Cube articles' : '큐브 칼럼'}</p>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {CUBE_COLUMNS.filter((c) => c.slug !== except).map((c) => (
          <li key={c.slug}>
            <Link href={c.path} className="block h-full rounded-[18px] border border-white/10 bg-white/[0.04] p-4 transition hover:border-(--accent)/60">
              <span className="block font-black text-white/90">{c[en ? 'en' : 'ko'][0]} <span className="text-(--accent)">→</span></span>
              <span className="mt-1 block break-keep text-[13px] leading-6 text-white/55">{c[en ? 'en' : 'ko'][1]}</span>
            </Link>
          </li>
        ))}
        {except && <li><Link href={CUBE_PRACTICE} className="block h-full rounded-[18px] border border-(--accent)/40 bg-(--accent)/10 p-4 transition hover:border-(--accent)"><span className="block font-black text-white/90">{en ? 'Practise with GUIDE ON' : 'GUIDE ON으로 연습하기'} <span className="text-(--accent)">→</span></span><span className="mt-1 block break-keep text-[13px] leading-6 text-white/55">{en ? 'The cube shows you the next turn, right in your browser.' : '브라우저에서 바로, 큐브가 다음에 돌릴 곳을 알려 줘요.'}</span></Link></li>}
      </ul>
    </nav>
  );
}
