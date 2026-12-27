import { formatIemSoundSignature, getIemFullName } from "@/lib/iems";
import type { Iem } from "@/types/iem";

export type IemPartId = "face" | "driver" | "shell" | "cable" | "nozzle" | "tip";

export type IemPart = {
  id: IemPartId;
  name: string;
  description: string;
  /** What the catalog lists for the example IEM. Left out when nothing is listed. */
  detail?: string;
};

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
  /** The IEM whose details are on the labels. */
  example: string;
  parts: IemPart[];
  top: TopIem[];
};

const TOP_COUNT = 6;
const LONGEST_DETAIL = 40;

/** Labels have room for a few words, so a long or missing entry is left out. */
export function shortDetail(value: string | undefined) {
  const text = value?.replace(/\s*\([^)]*\)/g, "").trim() ?? "";
  if (!text || text.length > LONGEST_DETAIL || /^(not listed|unknown|n\/a)$/i.test(text)) return undefined;
  return text;
}

export function buildIemParts({ specs, ratings }: Pick<Iem, "specs" | "ratings">): IemPart[] {
  const shell = [shortDetail(specs.shellMaterial), shortDetail(specs.weightPerEarpiece)?.replace(/^~\s*/, "about ")]
    .filter(Boolean)
    .join(", ");
  return [
    { id: "face", name: "Faceplate", description: "The outside you see. It covers the parts inside." },
    { id: "driver", name: "Driver", description: "Makes the sound.", detail: shortDetail(specs.driver) },
    { id: "shell", name: "Shell", description: "Holds it together and rests in your ear.", detail: shell || undefined },
    {
      id: "cable",
      name: "Cable",
      description: specs.detachableCable ? "Unplugs, so you can replace it." : "Fixed to the shell.",
      detail: shortDetail(specs.connector),
    },
    { id: "nozzle", name: "Nozzle", description: "Carries the sound to your ear.", detail: shortDetail(specs.nozzleMaterial) },
    {
      id: "tip",
      name: "Ear tip",
      description: "Seals your ear. The fit changes comfort and bass.",
      detail: ratings.comfort > 0 ? `Comfort ${ratings.comfort.toFixed(1)}` : undefined,
    },
  ];
}

/** Undefined while no IEM is published, so the page leaves the section out. */
export function buildIemStory(iems: readonly Iem[]): IemStoryData | undefined {
  const ranked = [...iems].sort(
    (a, b) =>
      b.ratings.fps - a.ratings.fps ||
      b.ratings.fragbasic - a.ratings.fragbasic ||
      a.slug.localeCompare(b.slug, "en"),
  );
  const [best] = ranked;
  if (!best) return undefined;

  return {
    total: iems.length,
    example: getIemFullName(best),
    parts: buildIemParts(best),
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
