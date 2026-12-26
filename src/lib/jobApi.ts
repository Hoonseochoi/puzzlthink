// 취업띵크: the mock-exam ranking on the server (job_mock_* in supabase/migrations/20280101002800_job_mock.sql). Members
// only: a guest's results stay in the browser. Every call may fail (not signed in, offline, the functions not there
// yet); the exam itself never waits for one.
import { getSupabase } from './supabase';

export type JobRankRow = { rank: number; nickname: string; stone: string | null; score: number; total: number; sec: number; me: boolean };
export type JobBoard = { players: number; average: number | null; rows: JobRankRow[]; me: JobRankRow | null };
/** counted: this sitting is the one in the ranking (the first of this mock). fast: too quick to be ranked. */
export type JobMockResult = { score: number; total: number; sec: number; flag: 'fast' | null; counted: boolean; rank: number | null; players: number };
export type JobMockPast = { mock: string; at: string; score: number; total: number; sections: number[]; sec: number; counted: boolean };

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T | null> {
  try {
    const db = getSupabase();
    if (!db) return null;
    const { data, error } = await db.rpc(name, args);
    return error ? null : (data as T);
  } catch { return null; }
}
export const jobMockStart = (mock: string) => rpc<string>('job_mock_start', { p_mock: mock });
export const jobMockFinish = (run: string, answers: number[]) => rpc<JobMockResult>('job_mock_finish', { p_run: run, p_answers: answers });
export const jobMockBoard = (mock: string) => rpc<JobBoard>('job_mock_board', { p_mock: mock });
/** An address of a mock's PDF that works for one minute (private bucket job-pdf, members only: migration
 * 20280101003000_job_pdf_bucket.sql). Null: not signed in, or the file is not there. */
export async function jobPdfUrl(file: string, name: string): Promise<string | null> {
  try {
    const { data, error } = (await getSupabase()?.storage.from('job-pdf').createSignedUrl(file, 60)) ?? { data: null, error: true };
    if (error || !data) return null;
    const url = new URL(data.signedUrl);
    url.searchParams.set('download', name); // the library's own option encodes a Korean name twice
    return url.href;
  } catch { return null; }
}
export const jobMockMine = () => rpc<JobMockPast[]>('job_mock_mine');
