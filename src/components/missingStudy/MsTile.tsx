// Home / catalog tile for 「사라진 퍼즐 작가의 서재」: the lamp-lit study with the author's phone glowing on the desk.
import { Portrait } from './Characters';
import { StudyArt } from './StudyArt';
import { Pic, SCENE } from './Art';

export function MsTile() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1a1410]">
      <div className="absolute inset-x-0 -top-[18%] h-[150%]"><Pic src={SCENE.study} fallback={<StudyArt />} className="h-full w-full object-cover" /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#1a1410] via-transparent to-transparent" />
      <span className="absolute bottom-[8%] right-[6%] overflow-hidden rounded-full bg-[#e0a43a]/30 ring-2 ring-[#e0a43a]"><Portrait id="doha" size={44} expr="think" /></span>
      <span className="absolute bottom-[10%] left-[7%] rounded-md bg-[#d0473f] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white">퍼즐 크라임 EP.1</span>
    </div>
  );
}
