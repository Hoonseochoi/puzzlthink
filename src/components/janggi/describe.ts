import { type Action, type JanggiState, HANJA, cellName } from '@/lib/janggi';

export function describeAction(t: (key: string, values?: Record<string, string | number>) => string, before: JanggiState, action: Action, player: string) {
  if (action.kind === 'drop') return t('logDrop', { player, piece: HANJA[action.type], cell: cellName(action.to) });
  const piece = before.board[action.from]!;
  const captured = before.board[action.to];
  return captured
    ? t('logCapture', { player, piece: HANJA[piece.type], target: HANJA[captured.type], cell: cellName(action.to) })
    : t('logMove', { player, piece: HANJA[piece.type], cell: cellName(action.to) });
}
