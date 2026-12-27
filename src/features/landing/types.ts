import type { PadHeroData } from "@/features/landing/hero/pad-hero-data";
import type { IemStoryData } from "@/features/landing/iem-story/iem-story-data";
import type { Mousepad } from "@/types/mousepad";
import type { Iem } from "@/types/iem";

export type ComparisonPreview = {
  slug: string;
  leftName: string;
  rightName: string;
  leftImage: string;
  rightImage: string;
  tags: string[];
  leftColor: string;
  rightColor: string;
};

export type LandingProps = {
  padHero: PadHeroData;
  /** Left out while no IEM is published. */
  iemStory?: IemStoryData;
  mousepadCount: number;
  glasspadCount: number;
  bestPageCount: number;
  iemCount: number;
  comparisons: ComparisonPreview[];
  latestAdded?: Mousepad[];
  latestAddedIems?: Iem[];
};
