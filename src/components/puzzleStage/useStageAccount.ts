'use client';
// 로그인한 회원이면 계정에 남은 등급과 보상을 받아 와서, 이 기기의 기록과 합쳐요. 작업실에 들어갈 때마다 새로 받아서 방금 친 판의 것도 보여요.
import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { readMine } from '@/lib/stage/account';
import { STAGE_ACCOUNT_OPEN } from '@/lib/stage/open';
import { mendBests, setAccountRewards, setAccountWins } from './stageStore';

export default function useStageAccount(studio: boolean, onLoad: () => void) {
  const uid = useAuth().user?.id, done = useRef(onLoad);
  useEffect(() => { done.current = onLoad; });
  useEffect(() => {
    if (!STAGE_ACCOUNT_OPEN) return;
    let alive = true;
    void (uid ? readMine() : Promise.resolve({ wins: [], rewards: [], bests: [] })).then((mine) => {
      if (!alive || !mine) return;
      setAccountWins(mine.wins); setAccountRewards(mine.rewards); mendBests(mine.bests); done.current();
    });
    return () => { alive = false; };
  }, [uid, studio]);
}
