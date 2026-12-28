'use client';
// 곡 신청 안내: AI 로 만든 노래를 메일로 받아요. 저작권 안내가 맨 앞이고, 맨 아래에 노래 만드는 법이 있어요.
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, Disc3, ShieldAlert, Users } from 'lucide-react';
import { makePath, previewImage } from '@/lib/stage/share';
import ComposerStone from './ComposerIcon';
import MailButtons, { CopyButton } from './MailButtons';
import StageShare from './StageShare';

const PROMPTS = ['1', '2', '3'] as const;
export default function StageMake({ onBack }: { onBack: () => void }) {
  const t = useTranslations('PuzzleStage'), en = useLocale() === 'en', form = t('mailBody');
  const card = 'mt-3 rounded-2xl bg-white p-4 shadow-sm', h2 = 'mt-8 text-xl font-black';
  return (
    <div className="mx-auto w-full max-w-md px-5 pb-12 pt-3 text-[15px] leading-relaxed">
      <button type="button" onClick={onBack} className="-ml-2 flex h-11 items-center gap-0.5 pr-3 text-sm font-black text-(--sub)"><ChevronLeft size={20} aria-hidden />{t('toStage')}</button>
      <h1 className="mt-1 text-pretty text-[26px] font-black leading-tight">{t('makeTitle')}</h1>
      <p className="mt-2 text-pretty text-(--sub)">{t('makeLead')}</p>

      <section className="mt-5 rounded-2xl border-2 border-[#c22b55] bg-white p-4">
        <h2 className="flex items-start gap-2 text-[17px] font-black leading-snug text-[#b3224a]"><ShieldAlert size={22} className="mt-px shrink-0" aria-hidden />{t('makeRights')}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-[#c22b55]">{(['makeRule1', 'makeRule2', 'makeRule3', 'makeRule4'] as const).map((k) => <li key={k} className="text-pretty">{t(k)}</li>)}</ul>
      </section>

      <h2 className={h2}>{t('makeSend')}</h2>
      <div className={card}>
        <ol className="list-decimal space-y-1 pl-5 font-medium">{(['makeSend1', 'makeSend2', 'makeSend3'] as const).map((k) => <li key={k} className="text-pretty">{t(k)}</li>)}</ol>
        <MailButtons subject={t('mailSubject')} body={form} form={form} />
        <p className="mt-2.5 text-pretty text-[13px] text-(--sub)">{t('makeMailHint')}</p>
      </div>

      <h2 className={h2}>{t('makeGift')}</h2>
      <ul className={`${card} space-y-3`}>
        {([['makeGift1', <Disc3 key="i" size={20} />], ['makeGift2', <Users key="i" size={20} />], ['makeGift3', <ComposerStone key="i" id="gift" name="" size={44} />]] as const).map(([k, icon]) => <li key={k} className="flex items-center gap-3 font-bold"><span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--soft) text-(--cool)">{icon}</span>{t(k)}</li>)}
      </ul>

      <h2 className={h2}>{t('makeHow')}</h2>
      <p className="mt-1 text-pretty text-(--sub)">{t('makeHowLead')}</p>
      <ol className="mt-3 space-y-2">
        {(['makeHow1', 'makeHow2', 'makeHow3', 'makeHow4'] as const).map((k, i) => <li key={k} className="flex gap-3 rounded-2xl bg-white p-3.5 shadow-sm"><b aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6a22b8] text-sm text-white">{i + 1}</b><span className="text-pretty pt-0.5">{t(k)}</span></li>)}
      </ol>
      <h3 className="mt-6 text-[17px] font-black">{t('makePrompts')}</h3>
      {PROMPTS.map((n) => (
        <div key={n} className={card}>
          <p className="font-black">{t(`prompt${n}Name`)}</p>
          <p className="mt-1.5 select-text rounded-xl bg-(--paper) p-3 text-sm leading-relaxed">{t(`prompt${n}`)}</p>
          <CopyButton text={t(`prompt${n}`)} label={t('makeCopyPrompt')} className="mt-2 w-full" />
        </div>))}
      <p className="mt-3 text-pretty text-[13px] text-(--sub)">{t('makeOther')}</p>

      <h2 className={h2}>{t('makeShare')}</h2>
      <StageShare url={makePath(en)} text={t('makeShareText')} image={previewImage(null)} className="mt-3" />
    </div>
  );
}
