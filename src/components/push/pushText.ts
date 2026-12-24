import type { AdKind } from '@/lib/push/askRules';
import type { PushMe } from '@/lib/push/device';

type Lang = 'ko' | 'en';
const en12 = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
/** "하루 두 번까지, 밤 9시부터 아침 8시에는 …" from the numbers the database really uses. */
export function hours(m: Pick<PushMe, 'cap' | 'quietFrom' | 'quietTo'>, locale: Lang): string {
  return locale === 'en' ? `Up to ${m.cap} a day, never between ${en12(m.quietFrom)} and ${en12(m.quietTo)} Korean time.`
    : `알림은 하루 ${m.cap}번까지, 밤 ${m.quietFrom - 12}시부터 아침 ${m.quietTo}시에는 보내지 않아요.`;
}

/** The two ad kinds in words: the content of the consent. */
export const AD_WHAT: Record<Lang, Record<AdKind, string>> = {
  ko: { news: '새 게임 소식', episode: '퍼즐 크라임 다음 편 소식' },
  en: { news: 'news of new games', episode: 'word of the next Puzzle Crime episode' },
};
export const AD_CONSENT: Record<Lang, string> = { ko: '[선택] 광고성 정보 수신동의', en: '[Optional] Consent to advertising messages' };
/** Who, what, how, and the way out: shown wherever an ad kind is turned on, and stored with the answer (push_news_log.wording). */
export function adWords(kinds: readonly AdKind[], locale: Lang): string {
  const what = kinds.map((k) => AD_WHAT[locale][k]);
  return locale === 'en'
    ? `PUZZLTHINK sends ${what.join(' and ')} (advertising) by web and app push. Everything else works the same without it, and you can stop at any time, free of charge, in notification settings or with the “Stop advertising messages” button on the notification.`
    : `PUZZLTHINK가 ${what.join('과 ')}(광고성 정보)을 웹·앱 푸시로 보내요. 동의하지 않아도 게임은 그대로 할 수 있어요. 알림 설정이나 알림에 있는 ‘광고성 정보 수신거부’ 버튼으로 언제든 무료로 그만 받을 수 있어요.`;
}
/** What was on the screen when this one kind was agreed to. */
export const adWording = (kind: AdKind, shown: readonly AdKind[], locale: Lang) => `${AD_WHAT[locale][kind]}: ${AD_CONSENT[locale]} ${adWords(shown, locale)}`;
export const kstDate = (iso: string | null, locale: Lang) => new Date(iso ?? Date.now()).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
