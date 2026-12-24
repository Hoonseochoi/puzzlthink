// Where the ads of /shows go. The page is built from the registries, so its length changes with every new game or
// article: the spots are worked out from the blocks' heights instead of being fixed by hand. An ad may stand before any
// block marked `spot`; walking down the page, one is placed as soon as the last is a full screen behind, so two bands
// are never on screen together. Phones and desktops have different heights and get their own answer.

/** Room kept free around the ad: over it to the nearest link, under it to the next block's first link (see `under`). */
export const AD_OVER = 'pt-[134px]';
/** Ad bottom to next ad top: more than the tallest phones (932px) and a maximised 1080p window (about 970px). */
const GAP = { phone: 960, desk: 1000 } as const;
/** AdBand's own height with AD_OVER (label and card included). */
const OVER_PX = 152;

export type Block = {
  key: string;
  /** Rough height in px at 375 and 1440 wide. */
  phone: number; desk: number;
  /** An ad may stand before this block; the class is the room under it, so that with the block's own heading the first
   *  link is about 150px away. */
  spot?: string;
};

/** The class for the AdBand before each block that gets one (hidden, so never requested, where the plan leaves it out). */
export function planAds(blocks: Block[]): Map<string, string> {
  const out = new Map<string, string>();
  let phone: number = GAP.phone, desk: number = GAP.desk; // the first spot is always taken: the hero is a screen of its own
  for (const b of blocks) {
    if (b.spot) {
      const p = phone + OVER_PX >= GAP.phone, d = desk + OVER_PX >= GAP.desk;
      if (p || d) out.set(b.key, `${AD_OVER} ${b.spot} ${p && d ? '' : p ? 'lg:hidden' : 'hidden lg:block'}`);
      const under = Number(/pb-\[(\d+)px\]/.exec(b.spot)?.[1] ?? 0);
      phone = p ? under : phone; desk = d ? under : desk;
    }
    phone += b.phone; desk += b.desk;
  }
  return out;
}
