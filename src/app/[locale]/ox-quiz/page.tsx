import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import OxGame from '@/components/oxQuiz/OxGame';

// STAGE 1 (prototype): not linked, not indexed. Title screen, guide and metadata come in stage 2.
export const metadata: Metadata = { title: 'OX:실력과운', robots: { index: false, follow: false } };

export default async function OxQuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OxGame />;
}
