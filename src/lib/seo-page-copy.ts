import { getMouseSkateFullName } from "@/lib/accessories/mouse-skates";
import { getBestPagePicks, type BestPagePickWithMousepad } from "@/lib/best-pages";
import { formatFeelLabel, getMousepadFullName } from "@/lib/mousepads";
import type { BestPagePickInput } from "@/schemas/best-page";
import type { MouseSkate } from "@/types/accessory";
import type { Mousepad, MousepadGame } from "@/types/mousepad";

const GAME_LABELS: Record<MousepadGame, string> = {
  valorant: "VALORANT",
  cs2: "CS2",
  apex: "Apex Legends",
  quake: "Quake",
  overwatch: "Overwatch",
  fortnite: "Fortnite",
  "general-fps": "general FPS",
};

export type FaqItem = { q: string; a: string };

export type PageSeoCopy = {
  title: string;
  description: string;
};

function pickNames(picks: BestPagePickWithMousepad[], limit = 2) {
  const names = picks
    .slice(0, limit)
    .map((pick) => getMousepadFullName(pick.mousepad));

  if (names.length === 0) return "the ranked shortlist";
  if (names.length === 1) return names[0];
  return `${names[0]} and ${names[1]}`;
}

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/**
 * Community-backed glasspads that can appear on ranked lists. Estimated
 * placeholder scores stay in the catalog and are never promoted here.
 */
export function getRankedGlasspads(pads: readonly Mousepad[]) {
  return pads
    .filter(
      (pad) =>
        pad.category === "glass" && pad.feel.ratingConfidence !== "estimated",
    )
    .slice()
    .sort((left, right) => {
      if (right.feel.speed !== left.feel.speed) {
        return right.feel.speed - left.feel.speed;
      }
      return getMousepadFullName(left).localeCompare(getMousepadFullName(right));
    });
}

function glasspadPickCopy(pad: Mousepad): BestPagePickInput {
  const games = pad.recommendedFor.games
    .slice(0, 3)
    .map((game) => GAME_LABELS[game])
    .join(", ");

  return {
    slug: pad.slug,
    label: "Community glass",
    reason: `${getMousepadFullName(pad)} is a community-backed glasspad with ${formatFeelLabel(pad.feel.speed, "speed").toLowerCase()} glide (${pad.feel.speed.toFixed(1)}/10) and ${formatFeelLabel(pad.feel.stoppingPower, "stoppingPower").toLowerCase()} stopping power.`,
    bestFor: games
      ? `Players comparing glass speed and stopping for ${games}.`
      : "Players comparing glass speed, stopping power, and humidity consistency.",
  };
}

/**
 * Adds up to five published, community-backed glasspads that are not already
 * on the page. Used by the glasspads ranking and the speed ranking.
 */
export function appendMissingGlasspadPicks(
  picks: BestPagePickWithMousepad[],
  pads: readonly Mousepad[],
  limit = 5,
): BestPagePickWithMousepad[] {
  const seen = new Set(picks.map((pick) => pick.slug));
  const extras: BestPagePickWithMousepad[] = [];

  for (const pad of getRankedGlasspads(pads)) {
    if (seen.has(pad.slug)) continue;
    extras.push({ ...glasspadPickCopy(pad), mousepad: pad });
    seen.add(pad.slug);
    if (extras.length >= limit) break;
  }

  return extras.length > 0 ? [...picks, ...extras] : picks;
}

export function getBestPagePicksForDisplay(
  page: { slug: string; pickSlugs: BestPagePickInput[] },
  pads: readonly Mousepad[],
): BestPagePickWithMousepad[] {
  const picks = getBestPagePicks(page, pads);

  if (page.slug === "glasspads" || page.slug === "speed-mousepads") {
    return appendMissingGlasspadPicks(picks, pads, 5);
  }

  return picks;
}

export function getBestPageSeoCopy(
  page: { slug: string; title: string; description: string },
  picks: BestPagePickWithMousepad[],
): PageSeoCopy {
  const count = picks.length;
  const names = pickNames(picks);

  if (page.slug === "glasspads") {
    return {
      title: `Best Glass Mousepad 2026: ${count} Ranked Picks`,
      description: `${count} ranked glass mousepads for FPS in 2026. Compare speed, stopping power, humidity, and skates. Top picks: ${names}.`,
    };
  }

  if (page.slug === "valorant-mousepads") {
    return {
      title: "Best Mousepad for VALORANT: 2026 Ranked",
      description: `${count} ranked VALORANT mousepads for 2026: stopping power, micro-adjustments, and humidity. Top picks: ${names}.`,
    };
  }

  return {
    title: page.title,
    description: `${page.description} ${count} picks including ${names}, ranked by feel and FPS use case.`,
  };
}

export function getBestPageFaqs(
  page: { slug: string; title: string; badge: string; thesis: string },
  picks: BestPagePickWithMousepad[],
): FaqItem[] {
  const top = picks[0] ? getMousepadFullName(picks[0].mousepad) : null;
  const count = picks.length;

  if (page.slug === "glasspads") {
    return [
      {
        q: "What is the best glass mousepad?",
        a: top
          ? `${top} is the first pick on this ${count}-pad glass ranking. ${page.thesis}`
          : page.thesis,
      },
      {
        q: "Are glass mousepads good for VALORANT and CS2?",
        a: "Glasspads can work in VALORANT and CS2 if you brake with your hand and do not rely on the pad to stop the mouse. Control-leaning glass is the safer entry point; very fast glass rewards tracking more than tac-FPS stopping.",
      },
      {
        q: "Do glasspads need special mouse skates?",
        a: "Yes. Pure PTFE wears quickly on glass, so hardened PTFE, UHMWPE, or glass-rated dots are the usual pairing. Skate choice changes speed, noise, and stopping power more on glass than on cloth.",
      },
      {
        q: "Are glasspads good in humid rooms?",
        a: "Yes. Glass does not absorb sweat or humidity the way cloth does, so glide stays consistent. Dust and skin oils still need regular wiping.",
      },
    ];
  }

  if (page.slug === "valorant-mousepads") {
    return [
      {
        q: "What is the best mousepad for VALORANT?",
        a: top
          ? `${top} is the safest default on this ${count}-pad VALORANT list. ${page.thesis}`
          : page.thesis,
      },
      {
        q: "Should I pick a control or speed pad for VALORANT?",
        a: "Most VALORANT players are better served by balanced-control or control pads. Stopping power, micro-adjustments, and repeatable counter-strafes matter more than raw glide.",
      },
      {
        q: "How were these VALORANT mousepad picks chosen?",
        a: "Picks are ranked from the tracked FragBasic database for VALORANT: feel data and tac-FPS use case, not brand hype. Each pick lists best-for notes and reasoning.",
      },
      {
        q: "What if I play VALORANT in a humid room?",
        a: "Check the humidity rating on each pick. High humidity resistance matters more than the broad control or speed label when sweat changes cloth friction.",
      },
    ];
  }

  return [
    {
      q: `What is the best mousepad for ${page.badge}?`,
      a: `${page.title} picks balance stopping power, micro-adjustments, and comfort. ${page.thesis}`,
    },
    {
      q: `Should I pick control or speed for ${page.badge}?`,
      a: "Pick control if you overflick or hold angles; pick balanced-control if you clear wide or track fast. The picks table above lists which pads suit each style.",
    },
    {
      q: `How were these ${page.badge} picks chosen?`,
      a: "Picks are ranked from the tracked FragBasic database for the page theme — feel data and FPS use case, not brand hype. Each pick lists best-for and reasoning.",
    },
    {
      q: "What if I play in a humid room?",
      a: "Check the humidity rating on each pick's review page. High humidity resistance matters more than the broad control/speed label for sweaty hands.",
    },
  ];
}

export function getUniversalCompareSeoCopy(padCount: number): PageSeoCopy {
  return {
    title: "Mousepad Comparison Tool: Speed & Friction",
    description: `Compare 2-3 of ${padCount} mousepads and glasspads side by side on speed, control, stopping power, friction, texture, humidity, and India availability.`,
  };
}

export function getMouseSkateCatalogSeoCopy(skateCount: number): PageSeoCopy {
  return {
    title: "Best Mouse Skates for Cloth & Glass Pads",
    description: `Compare ${plural(skateCount, "mouse skate")} for cloth and glass pads by material, shape, thickness, and durability. PTFE, hardened PTFE, UHMWPE, dots, and full-size feet.`,
  };
}

export function getMouseSkateCatalogFaqs(): FaqItem[] {
  return [
    {
      q: "What are the best mouse skates?",
      a: "The best mouse skates match your pad. PTFE is the common cloth baseline, hardened PTFE and UHMWPE last longer on glass, and dots let you tune contact area. Faster is not automatically better.",
    },
    {
      q: "What are the best mouse skates for a cloth pad?",
      a: "On cloth, full-size PTFE or hardened PTFE feet are the simple default. Dots also work if you want to change contact area. Match thickness so the sensor still tracks cleanly.",
    },
    {
      q: "What are the best mouse skates for a glass mousepad?",
      a: "Use hardened PTFE, UHMWPE, or glass-rated dots. Pure PTFE wears faster on glass, and glass skates should not be used on a glass pad.",
    },
    {
      q: "Do mouse skates actually matter?",
      a: "Yes, especially on glass and hard pads. Material, shape, and contact area change glide, stopping feedback, noise, and durability. On cloth the difference is smaller.",
    },
    {
      q: "Are dot skates better than full-size skates?",
      a: "Dot skates let you tune contact area and are cheap to replace. Full-size skates are more consistent and easier to install. Dots are popular on glass; full-size feet are simpler for most cloth setups.",
    },
    {
      q: "Can mouse skates scratch a glass pad?",
      a: "A clean skate on a clean pad should not scratch glass, but trapped dust or a damaged edge can. Wipe the pad, check skate edges, and avoid glass-on-glass pairings.",
    },
  ];
}

export function skateItemListItems(skates: readonly MouseSkate[]) {
  return skates.map((skate) => ({
    name: getMouseSkateFullName(skate),
    url: `/accessories/mouse-skates/${skate.slug}`,
  }));
}

export function padItemListItems(pads: readonly Mousepad[]) {
  return pads.map((pad) => ({
    name: getMousepadFullName(pad),
    url: `/mousepads/${pad.slug}`,
  }));
}
