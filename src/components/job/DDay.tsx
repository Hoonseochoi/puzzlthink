'use client';

import { useEffect, useState } from 'react';

/** 'D-12', '오늘', '진행 중' or '지남' for a day or a span (Korean time), filled in after the page loads. */
export default function DDay({ from, to = from }: { from: string; to?: string }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const left = Math.round((Date.parse(from) - Date.parse(now)) / 864e5);
    queueMicrotask(() => setText(now > to ? '지남' : left > 0 ? `D-${left}` : from === to ? '오늘' : '진행 중'));
  }, [from, to]);
  return <span className={`inline-block h-fit min-w-12 rounded-full px-2 py-1 text-center font-mono text-[11.5px] font-black ${text === '지남' ? 'bg-black/[0.06] text-black/45' : text ? 'bg-[#17201e] text-white' : ''}`}>{text}</span>;
}
