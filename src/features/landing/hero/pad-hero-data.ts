import { indiaPrice } from "@/lib/pricing/prices";
import {
  getColorwayBySlug,
  getFeaturedColorwaySlug,
  getMousepadFullName,
} from "@/lib/mousepads";
import {
  feels,
  findMousepads,
  games,
  readFinderPreferences,
  textures,
  type FinderMatch,
} from "@/lib/mousepads/finder";
import { getLightness, mixHex } from "./color";
import { heroBudgets, heroChoiceKey } from "./hero-choice";
import type {
  Mousepad,
  MousepadBase,
  MousepadCategory,
  MousepadSoftness,
  MousepadSurface,
} from "@/types/mousepad";

export type HeroOption = { value: string; label: string };

export type HeroPad = {
  slug: string;
  color: string;
  glass: boolean;
  /** Drawn height in millimetres. */
  thickness: number;
};

export type HeroStack = {
  id: string;
  /** One or two short lines, printed on the floor. */
  label: readonly string[];
  /** From the slowest glide to the fastest. */
  pads: HeroPad[];
};

export type HeroMatch = {
  slug: string;
  name: string;
  price?: number;
  thickness?: number;
  color: string;
  surface: string;
  /** Cloth and hybrid tops are drawn with a weave. */
  woven: boolean;
  base: string;
  /** On the scale the finder shows, where cloth and glass can be compared. */
  stoppingPower: number;
  control: number;
  speed: number;
};

export type PadHeroData = {
  total: number;
  feels: HeroOption[];
  games: HeroOption[];
  stacks: HeroStack[];
  /** The finder's own answer for every choice in the hero, best match first. */
  answers: Record<string, string[]>;
  matches: Record<string, HeroMatch>;
};

const stackGroups: readonly {
  id: string;
  label: readonly string[];
  categories: readonly MousepadCategory[];
}[] = [
  { id: "control", label: ["Control"], categories: ["mud", "control"] },
  { id: "balanced-control", label: ["Balanced", "control"], categories: ["balanced-control"] },
  { id: "balanced-speed", label: ["Balanced", "speed"], categories: ["balanced-speed"] },
  { id: "speed", label: ["Speed"], categories: ["speed"] },
  { id: "glass", label: ["Glass"], categories: ["glass"] },
];

const surfaceNames: Record<MousepadSurface, string> = {
  cloth: "cloth",
  hybrid: "hybrid",
  glass: "glass",
  hard: "hard surface",
};

const baseNames: Record<MousepadBase, string> = {
  poron: "Poron",
  rubber: "rubber",
  silicone: "silicone",
  polyurethane: "polyurethane",
  unknown: "",
};

// Glass is always "hard", which describes the pad and not what is under it.
const softnessNames: Record<MousepadSoftness, string> = {
  xsoft: "Extra soft",
  soft: "Soft",
  mid: "Medium",
  firm: "Firm",
  hard: "",
  unknown: "",
};

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getThickness(pad: Mousepad) {
  return pad.sizes.find((size) => size.thickness)?.thickness;
}

/** The pad's catalog color, lifted where it would vanish into the dark floor. */
export function getDrawnColor(pad: Mousepad) {
  const raw = getColorwayBySlug(pad, getFeaturedColorwaySlug(pad)).color;
  const color = /^#[0-9a-f]{6}$/i.test(raw) ? raw.toLowerCase() : "#4b5563";
  if (pad.category === "glass") {
    return mixHex(mixHex(color, "#aebcf5", 0.62), "#1a1730", 0.18);
  }
  return getLightness(color) < 0.2 ? mixHex(color, "#8f8aa6", 0.24) : color;
}

function toMatch({ pad, feel }: FinderMatch<Mousepad>): HeroMatch {
  const base = [softnessNames[pad.softness], baseNames[pad.base]].filter(Boolean).join(" ");
  return {
    slug: pad.slug,
    name: getMousepadFullName(pad),
    price: indiaPrice(`pad/${pad.slug}`, pad.price.inr),
    thickness: getThickness(pad),
    color: getDrawnColor(pad),
    surface: `${textures[pad.texture.feel]} ${surfaceNames[pad.surface]}`,
    woven: pad.surface === "cloth" || pad.surface === "hybrid",
    base: pad.base === "unknown" ? "Not listed" : capitalize(base),
    stoppingPower: feel.stoppingPower,
    control: feel.control,
    speed: feel.speed,
  };
}

/**
 * Everything the hero draws, worked out on the server. The browser receives the
 * finder's answers and a few fields for each match, not the whole catalog.
 */
export function buildPadHero(pads: readonly Mousepad[]): PadHeroData {
  const stacks = stackGroups.map(({ id, label, categories }) => ({
    id,
    label,
    pads: pads
      .filter((pad) => categories.includes(pad.category))
      .sort((a, b) => a.feel.speed - b.feel.speed || a.slug.localeCompare(b.slug, "en"))
      .map((pad) => ({
        slug: pad.slug,
        color: getDrawnColor(pad),
        glass: pad.category === "glass",
        thickness: getThickness(pad) ?? (pad.category === "glass" ? 2.5 : 4),
      })),
  }));

  const answers: PadHeroData["answers"] = {};
  const matches: PadHeroData["matches"] = {};
  for (const feel of Object.keys(feels)) {
    for (const game of ["", ...Object.keys(games)]) {
      for (const budget of heroBudgets) {
        const found = findMousepads(pads, readFinderPreferences({ feel, game, budget })).matches;
        answers[heroChoiceKey({ feel, game, budget })] = found.map(({ pad }) => pad.slug);
        for (const match of found) matches[match.pad.slug] ??= toMatch(match);
      }
    }
  }

  const toOptions = (labels: Record<string, string>) =>
    Object.entries(labels).map(([value, label]) => ({ value, label }));

  return {
    total: pads.length,
    feels: toOptions(feels),
    games: toOptions(games),
    stacks,
    answers,
    matches,
  };
}
