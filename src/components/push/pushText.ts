import type { PushMe } from '@/lib/push/device';

const en12 = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
/** "하루 두 번까지, 밤 9시부터 아침 8시에는 …" from the numbers the database really uses. */
export function hours(m: Pick<PushMe, 'cap' | 'quietFrom' | 'quietTo'>, locale: 'ko' | 'en'): string {
  return locale === 'en' ? `Up to ${m.cap} a day, never between ${en12(m.quietFrom)} and ${en12(m.quietTo)} Korean time.`
    : `알림은 하루 ${m.cap}번까지, 밤 ${m.quietFrom - 12}시부터 아침 ${m.quietTo}시에는 보내지 않아요.`;
}
