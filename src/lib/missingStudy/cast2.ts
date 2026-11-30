// The people of 「퍼즐 저택 살인사건」 (퍼즐 크라임 EP.2), public part: names, roles and one first-impression line each.
// Nothing here says who did what: that is in the private episode file. Shared with the episode list (lib/puzzleCrime)
// and the faces (components/puzzleMansion/Cast), so it stays small.
import type { Character, Ep2CharId } from './types';

export const CHARACTERS2: (Character & { id: Ep2CharId })[] = [
  { id: 'choi', name: '최회장', role: '퍼즐그룹 회장', age: 67, color: '#b8862f', suspect: false, blurb: '퍼즐 완구로 그룹을 일군 창업주. 방마다 자기가 만든 퍼즐 자물쇠를 달았다.' },
  { id: 'kim', name: '김변호사', role: '고문변호사', age: 52, color: '#3d5a8a', suspect: true, blurb: '은테 안경, 커프스 단추, 누구에게나 존댓말. 회장의 오랜 조언자.' },
  { id: 'park', name: '박비서', role: '수행비서', age: 34, color: '#b3364a', suspect: true, blurb: '검은 정장, 붉은 립스틱. 일 처리가 칼 같다. 어젯밤 차를 몰고 시내로 나갔다.' },
  { id: 'son', name: '최도련님', role: '회장의 아들', age: 31, color: '#6b7d4a', suspect: true, initial: '도', blurb: '사람 좋게 웃는 망나니. 도박빚이 있다는 소문.' },
  { id: 'ahn', name: '안가정부', role: '가정부', age: 63, color: '#8a6d55', suspect: true, blurb: '23년째 이 집 살림을 맡았다. 괘종시계 종소리로 하루를 산다.' },
  { id: 'lee', name: '이형사', role: '형사 (전화)', color: '#5a6470', suspect: false, blurb: '폭설로 정오에야 도착한다. 사진을 보내면 소견을 준다.' },
];
export const CAST2 = Object.fromEntries(CHARACTERS2.map((c) => [c.id, c])) as Record<Ep2CharId, Character>;
