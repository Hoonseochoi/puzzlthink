// Web Worker for the 벽바둑 "매우 어려움" and "1위 스타일" AIs: runs the search off the main thread so the board stays responsive.
import { engineSearch } from './wallgoEngine';
import type { HellRequest } from './wallgoHell';
import { type StyleResult, styleSearch } from './wallgoStyle';

self.onmessage = (event: MessageEvent<{ id: number; request: HellRequest; style: boolean }>) => {
  const { id, request, style } = event.data;
  let result: StyleResult = null;
  try { result = style ? styleSearch(request) : engineSearch(request); } catch { result = null; }
  self.postMessage({ id, result });
};
