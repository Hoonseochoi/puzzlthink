// 계정에 남은 것 읽기: 내가 받은 보상, 그리고 보상마다 「획득한 사람들」. 서버가 확인한 판만 들어 있어요 (20280101005000_stage_icons.sql).
// STAGE_ACCOUNT_OPEN 을 켜기 전에는 아무것도 묻지 않아요.
import { getSupabase } from '@/lib/supabase';
import { STAGE_ACCOUNT_OPEN } from './open';

export type Earner = { nickname: string; stone: string | null; earned_at: string };
/** 한 번에 받는 사람 수 */
export const EARNERS_PAGE = 20;
/** 먼저 얻은 순서로 `from`번째부터. 못 읽으면 null. */
export async function readEarners(reward: string, from: number): Promise<{ rows: Earner[]; total: number } | null> {
  if (!STAGE_ACCOUNT_OPEN) return { rows: [], total: 0 };
  const { data, error } = await (getSupabase()?.rpc('stage_reward_earners', { p_reward: reward, p_from: from, p_limit: EARNERS_PAGE }) ?? { data: null, error: true });
  if (error || !Array.isArray(data)) return null;
  const rows = data as (Earner & { total: number })[];
  return { rows, total: rows[0]?.total ?? from };
}
/** 로그인한 회원이 받은 보상의 이름표들 ('skin:royal', 'icon:st-5s'). 못 읽으면 null. */
export async function readMine(): Promise<string[] | null> {
  const { data, error } = await (getSupabase()?.rpc('stage_my_rewards') ?? { data: null, error: true });
  return error || !Array.isArray(data) ? null : (data as string[]);
}
