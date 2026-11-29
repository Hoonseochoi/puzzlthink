import { redirect } from 'next/navigation';

/** 유리 블록 mode lives on the 블록쌓기 page (?v=glass); this path keeps its ranking and records links working. */
export default async function BlockGlassPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === 'string') q.set(k, v);
  q.set('v', 'glass');
  redirect(`/${locale}/block-stack?${q.toString()}`);
}
