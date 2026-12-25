import { redirect } from 'next/navigation';

/** EP.3 moved to /puzzle-contest; this path keeps older links working. It was never in search or any list (noindex,
 *  maker only), so there is nothing here to keep but the link itself. */
export default async function SleeplessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/puzzle-contest`);
}
