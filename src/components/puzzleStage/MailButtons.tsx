'use client';
// 메일 보내기: 메일 앱 열기와 주소 복사. 메일 앱이 없는 PC와 카카오톡 안에서는 열기 단추가 안 듣는 일이 있어서 복사가 늘 같이 있어요.
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Copy, Mail } from 'lucide-react';
import { copyText } from '@/lib/kakaoShare';
import { STAGE_MAIL } from '@/lib/stage/share';

const SOFT = 'flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-(--soft) text-sm font-black text-(--cool) active:scale-[.98]';
/** 글을 복사하고 잠깐 「복사했어요」를 보여 주는 단추 */
export function CopyButton({ text, label, className = '' }: { text: string; label: string; className?: string }) {
  const t = useTranslations('PuzzleStage'), [done, setDone] = useState(false);
  const copy = async () => { if (!(await copyText(text))) return; setDone(true); window.setTimeout(() => setDone(false), 1800); };
  return <button type="button" aria-live="polite" className={`${SOFT} ${className}`} onClick={() => void copy()}>{done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{done ? t('copied') : label}</button>;
}
/** form: 메일에 붙여 넣을 양식. 있으면 양식 복사도 나와요. */
export default function MailButtons({ subject, body, form }: { subject: string; body: string; form?: string }) {
  const t = useTranslations('PuzzleStage');
  return (
    <>
      <p className="mt-3 select-all rounded-xl bg-(--paper) px-3 py-2.5 text-center font-black">{STAGE_MAIL}</p>
      <a href={`mailto:${STAGE_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`} className="mt-2.5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-(--main) text-[17px] font-black text-white active:scale-[.98]"><Mail size={20} aria-hidden />{t('makeMail')}</a>
      <div className="mt-2 flex gap-2"><CopyButton text={STAGE_MAIL} label={t('makeAddr')} />{form && <CopyButton text={form} label={t('makeForm')} />}</div>
    </>
  );
}
