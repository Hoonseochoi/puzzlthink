'use client';
// 미리듣기 한 곡: 다른 곡을 누르면 바뀌고, 화면을 떠나거나 다른 앱으로 가면 멈춰요. 누르기 전에는 소리 파일을 받지 않아요.
import { useCallback, useEffect, useRef, useState } from 'react';
import { previewUrl, type Song } from '@/lib/stage/songs';

const load = (a: HTMLAudioElement, s: Song) => { a.loop = true; a.volume = 0.8; a.src = previewUrl(s); };

export function usePreview() {
  const audio = useRef<HTMLAudioElement | null>(null), [on, setOn] = useState<string | null>(null);
  const stop = useCallback(() => { audio.current?.pause(); setOn(null); }, []);
  const toggle = (s: Song) => {
    if (on === s.id) { stop(); return; }
    const a = audio.current ?? (audio.current = new Audio()); load(a, s); setOn(s.id);
    // 곡을 빨리 바꾸면 앞 곡의 play()도 실패로 끝나요: 그때는 지금 곡을 끄지 않아요
    a.play().catch(() => setOn((now) => (now === s.id && a.paused ? null : now)));
  };
  useEffect(() => {
    const away = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); audio.current?.pause(); audio.current = null; };
  }, [stop]);
  return { on, toggle };
}
