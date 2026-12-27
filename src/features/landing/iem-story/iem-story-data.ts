import { formatIemSoundSignature, getIemFullName } from "@/lib/iems";
import type { Iem, IemDriverType } from "@/types/iem";

export type IemPartId =
  | "face"
  | "board"
  | "driver"
  | "armatures"
  | "piezo"
  | "shell"
  | "cable"
  | "nozzle"
  | "tip";

export type IemPart = { id: IemPartId; name: string; description: string };

export type TopIem = {
  slug: string;
  name: string;
  signature: string;
  image: string;
  inr?: number;
  usd?: number;
  fps: number;
};

export type IemStoryData = {
  total: number;
  /** How many of them mix driver types, like the one in the story. */
  mixed: number;
  top: TopIem[];
};

const TOP_COUNT = 6;
const MIXED: readonly IemDriverType[] = ["hybrid", "tribrid", "quadbrid"];

/** The model is an illustrated hybrid, so this describes the kind of part and no product. */
export const iemParts: readonly IemPart[] = [
  { id: "face", name: "Faceplate", description: "The outside you see." },
  { id: "board", name: "Circuit board", description: "Splits the sound by driver." },
  { id: "driver", name: "Dynamic driver", description: "Moves air for the bass." },
  { id: "armatures", name: "Balanced armatures", description: "Handle mids and highs." },
  { id: "piezo", name: "Piezo tweeters", description: "Add the highest notes." },
  { id: "shell", name: "Shell", description: "Rests in your ear." },
  { id: "cable", name: "Cable", description: "Often easy to replace." },
  { id: "nozzle", name: "Nozzle and filter", description: "Guides sound, blocks dirt." },
  { id: "tip", name: "Ear tip", description: "Seals your ear for bass." },
];

/** Undefined while no IEM is published, so the page leaves the section out. */
export function buildIemStory(iems: readonly Iem[]): IemStoryData | undefined {
  const ranked = [...iems].sort(
    (a, b) =>
      b.ratings.fps - a.ratings.fps ||
      b.ratings.fragbasic - a.ratings.fragbasic ||
      a.slug.localeCompare(b.slug, "en"),
  );
  if (!ranked.length) return undefined;

  return {
    total: iems.length,
    mixed: iems.filter(({ driverType }) => MIXED.includes(driverType)).length,
    top: ranked.slice(0, TOP_COUNT).map((iem) => ({
      slug: iem.slug,
      name: getIemFullName(iem),
      signature: formatIemSoundSignature(iem.soundSignature),
      image: iem.images.main,
      inr: iem.buying.priceInr,
      usd: iem.buying.priceUsd,
      fps: iem.ratings.fps,
    })),
  };
}
