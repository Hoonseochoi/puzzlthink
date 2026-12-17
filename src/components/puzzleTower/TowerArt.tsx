import { towerSvg } from './towerSvg';

// 퍼즐의 탑 key art: the round stone tower under the galaxy night (towerSvg.ts draws it; the link preview uses the same
// picture). Server HTML; KeyArtStage restarts its one-shot animations by remounting it. `still` drops every animation.
export default function TowerArt({ still = false, id = 'tw' }: { still?: boolean; id?: string }) {
  return <div className="h-full w-full" aria-hidden dangerouslySetInnerHTML={{ __html: towerSvg({ id, still }) }} />;
}
