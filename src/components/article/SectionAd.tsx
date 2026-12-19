// Small banners between the sections of long reading pages (owner 12/19: "공략, 규칙 사이사이 광고가 작은것들이 종종"):
// game guides (/<game>/guide, the logic-puzzle guides, the guide part of game pages), game theory, the board-game
// encyclopedia, the sudoku lab, survival-show pages and the dev blog.
//   - one under the 목차 card, before the first section (the gap readers scroll through first);
//   - then one every 2 sections (sectionAdSpots), sharing that rhythm with the page's in-article unit, so units are
//     always two sections apart (more than a phone screen) and never after the last section, which a CTA, link list
//     or closing unit follows.
// A thin unit of the existing 'inline' placement, fixed 100px tall (320x100-style) so nothing jumps when it fills.
// The space above it is padding on the unit itself (.ad-slot), so an unfilled unit collapses with its gap
// (globals.css); the next section keeps its own top margin.
import AdSlot from '@/components/AdSlot';

export default function SectionAd({ className = 'pt-14' }: { className?: string }) {
  return <AdSlot placement="inline" tone="dark" thin size="w-full h-[100px] rounded-xl" className={className} />;
}

/**
 * Indices (0-based) of the sections an ad goes after, in a run of `count` sections: after every 2nd section (the 2nd,
 * 4th, …), never after the last one. With `closing` (another unit follows the run, right after its last section or
 * after one short list), the last spot also stays 2 sections before the end, so that unit is not one section away.
 * The first spot usually takes the page's in-article unit and the others a SectionAd. Assumes an ad (the 목차 one, or
 * a unit above the run) sits just before the first section.
 */
export function sectionAdSpots(count: number, { closing = false }: { closing?: boolean } = {}): number[] {
  const every = 2;
  const spots: number[] = [];
  for (let i = every - 1; i < count - (closing ? every : 1); i += every) spots.push(i);
  return spots;
}
