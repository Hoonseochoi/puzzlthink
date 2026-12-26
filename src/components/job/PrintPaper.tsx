'use client';

import { mockById } from '@/content/job/mocks';
import MockPrint from './MockPrint';

/** Loaded by PrintRoom for members only. */
export default function PrintPaper({ mock }: { mock: string }) {
  const m = mockById(mock);
  return m ? <MockPrint mock={m} /> : null;
}
