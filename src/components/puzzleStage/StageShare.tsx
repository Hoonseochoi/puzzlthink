'use client';
// 공유 단추 한 묶음: 카카오톡 · X · 스레드 (사이트 공통 단추), 아래에 링크 복사 · 다른 앱으로 · 이미지 저장.
import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ImageDown, Link2, Share2, X } from 'lucide-react';
import SocialShareButtons from '@/components/ui/SocialShareButtons';
import { copyText, countShareEvent, tagged } from '@/lib/kakaoShare';

const never = () => () => {};
/** 카카오톡·인스타그램 같은 앱 안의 브라우저: 파일 받기가 막혀 있는 곳이 많아서, 그림을 띄우고 길게 눌러 저장하게 해요. */
const inApp = () => /KAKAOTALK|Instagram|FBAN|FBAV|Barcelona|NAVER\(inapp|Line\/|; wv\)/i.test(navigator.userAgent);
const asDataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });

export default function StageShare({ url, text, image, picture, fileName = 'puzzlstage.png', className = '' }: {
  /** 사이트 안 주소 (/ko/…) */ url: string; text: string;
  /** 카카오톡 카드에 넣을 그림 (사이트 안 주소) */ image: string;
  /** 결과 그림을 그려 주는 함수. 없으면 저장 단추도 없어요 */ picture?: () => Promise<Blob>; fileName?: string; className?: string;
}) {
  const t = useTranslations('PuzzleStage'), sheet = useSyncExternalStore(never, () => 'share' in navigator, () => false);
  const [copied, setCopied] = useState(false), [busy, setBusy] = useState(false), [shown, setShown] = useState<string | null>(null), [failed, setFailed] = useState(false);
  const abs = () => new URL(url, window.location.origin).href;
  const copy = async () => { if (!(await copyText(`${text}\n${abs()}`))) return; countShareEvent('copied', 'play', url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const native = async () => { try { await navigator.share({ title: 'PUZZLSTAGE', text, url: tagged(abs(), 'play', 'native') }); countShareEvent('native', 'play', url); } catch { /* 창을 닫았어요 */ } };
  const save = async () => {
    if (!picture || busy) return;
    setBusy(true); setFailed(false);
    try {
      const blob = await picture();
      if (inApp()) { setShown(await asDataUrl(blob)); return; }
      const file = new File([blob], fileName, { type: 'image/png' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); } catch (e) { if ((e as DOMException)?.name !== 'AbortError') setShown(await asDataUrl(blob)); }
        return;
      }
      const a = document.createElement('a'), src = URL.createObjectURL(blob); a.href = src; a.download = fileName; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(src), 4000);
    } catch { setFailed(true); } finally { setBusy(false); }
  };
  const small = 'flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-white px-1 text-xs font-black text-(--cool) shadow-sm active:scale-[.98] disabled:opacity-60';
  return (
    <div className={className}>
      <SocialShareButtons kakao url={url} text={text} game="PUZZLSTAGE" imageUrl={image} />
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => void copy()} aria-live="polite" className={small} data-stage-share="copy">{copied ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}{t(copied ? 'copied' : 'shareCopy')}</button>
        {sheet && <button type="button" onClick={() => void native()} className={small} data-stage-share="native"><Share2 size={15} aria-hidden />{t('shareMore')}</button>}
        {picture && <button type="button" onClick={() => void save()} disabled={busy} className={small} data-stage-share="picture"><ImageDown size={15} aria-hidden />{t('sharePicture')}</button>}
      </div>
      {failed && <p role="status" className="mt-2 text-[13px] font-bold text-(--sub)">{t('sharePictureFailed')}</p>}
      {shown && (
        <div role="dialog" aria-modal="true" aria-label={t('sharePicture')} className="fixed inset-0 z-[10001] flex flex-col items-center justify-center gap-4 bg-black/85 p-5" onClick={() => setShown(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 방금 그린 그림 */}
          <img src={shown} alt={text} className="max-h-[70dvh] w-full max-w-[420px] rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
          <p className="text-[15px] font-bold text-white">{t('sharePictureHold')}</p>
          <button type="button" className="flex h-12 items-center gap-1.5 rounded-full bg-white px-6 text-[15px] font-black text-black"><X size={17} aria-hidden />{t('close')}</button>
        </div>)}
    </div>
  );
}
