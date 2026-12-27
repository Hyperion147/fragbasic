import type { ListedPad } from "@/lib/mousepads/listed";
import {
  formatMousepadValue,
  getCalibratedFeel,
  getMousepadFullName,
  hasMixedFeelScaleFamilies,
  type FeelMetricKey,
} from "@/lib/mousepads";
import type { Mousepad } from "@/types/mousepad";

type ScoreKey =
  FeelMetricKey | "humidityResistance" | "tactical" | "versatility";

export const calibrationNote =
  "These ratings are adjusted to compare glass with other surfaces. Mouse skates, pressure and playing conditions can change how each pad feels.";

function advantage(gap: number) {
  if (gap === 0) return "Tied";
  if (gap < 0.3) return "Very similar";
  if (gap < 0.6) return "Slight advantage";
  if (gap <= 1) return "Clear advantage";
  return "Substantial advantage";
}

export function comparePads<T extends ListedPad>(pads: T[]) {
  const mode = hasMixedFeelScaleFamilies(pads) ? "universal" : "native";
  const rows = pads.map((pad) => {
    const feel = getCalibratedFeel(pad, mode);
    const { control, stoppingPower, microAdjustments, speed } = feel;
    const { humidityResistance } = pad.environment;
    return {
      pad,
      feel,
      scores: {
        ...feel,
        humidityResistance,
        tactical:
          control * 0.45 + stoppingPower * 0.4 + microAdjustments * 0.15,
        versatility:
          microAdjustments * 0.35 +
          control * 0.25 +
          speed * 0.25 +
          humidityResistance * 0.15,
      },
    };
  });

  function metric(key: ScoreKey) {
    // Retain the precision of tenths multiplied by percentage weights.
    if (rows.length < 2)
      throw new Error("A comparison needs at least two pads.");
    const ranked = rows
      .map(({ pad, scores }) => ({
        pad,
        value: Math.round(scores[key] * 1000) / 1000,
      }))
      .sort((a, b) => b.value - a.value);
    const best = ranked[0];
    const gap = (value: number) =>
      Math.round((best.value - value) * 1000) / 1000;
    const difference = gap(ranked[1].value);
    const label = advantage(difference);
    const leader =
      label === "Tied" || label === "Very similar" ? null : best.pad;
    const top = ranked.filter(
      ({ value }) =>
        value === best.value ||
        (label === "Very similar" && advantage(gap(value)) === label),
    );
    return { label, difference, leader, top, ranked };
  }

  // Only presentation components receive adjusted copies. Charts need the originals
  // to show native ratings alongside the cross-surface view.
  const displayPads = rows.map(({ pad, feel }) => ({
    ...pad,
    feel: { ...pad.feel, ...feel },
  }));
  return { mode, rows, metric, displayPads } as const;
}

export type Comparison = ReturnType<typeof comparePads>;
type Result = ReturnType<Comparison["metric"]>;

export function formatResult({ label, leader }: Result) {
  return leader
    ? `${getMousepadFullName(leader)} · ${label.toLowerCase()}`
    : label;
}

export function describeResult(name: string, { label, leader }: Result) {
  if (leader)
    return `${getMousepadFullName(leader)} has a ${label.toLowerCase()} in ${name}.`;
  return `The pads are ${label.toLowerCase()} on ${name}.`;
}

export function getMatchupBadges(left: Mousepad, right: Mousepad) {
  const surfaces = [...new Set([left.surface, right.surface])].map(
    formatMousepadValue,
  );
  const badges = [surfaces.join(" vs ")];
  if (hasMixedFeelScaleFamilies([left, right]))
    return [...badges, "Cross-surface"];
  if (left.surface === "glass" && right.surface === "glass")
    return ["Glass", "Hard surface"];
  if (left.softness === right.softness && left.softness !== "unknown") {
    badges.push(formatMousepadValue(left.softness));
  }
  if (left.category === right.category)
    badges.push(formatMousepadValue(left.category));
  return badges;
}

export function getPadUseCaseSummary(pad: ListedPad) {
  const games = pad.recommendedFor.games.slice(0, 2).map(formatMousepadValue);
  return games.length
    ? `Recommended for ${games.join(" and ")}.`
    : `${formatMousepadValue(pad.surface)} surface with a ${formatMousepadValue(pad.category).toLowerCase()} profile.`;
}

export function getCompareHeroBody({ mode, metric }: Comparison) {
  return [
    describeResult("speed", metric("speed")),
    describeResult("stopping power", metric("stoppingPower")),
    mode === "universal" ? calibrationNote : "",
  ]
    .join(" ")
    .trim();
}

export function getComparisonHighlights(
  left: Mousepad,
  right: Mousepad,
  { metric }: Comparison,
) {
  return [
    { label: "Control", value: formatResult(metric("control")) },
    {
      label: "Micro-corrections",
      value: formatResult(metric("microAdjustments")),
    },
    {
      label: "Matchup type",
      value: `${formatMousepadValue(left.category)} vs ${formatMousepadValue(right.category)}`,
    },
  ];
}

export function getCompareVerdictRows({ metric }: Comparison) {
  return [
    { label: "Control", value: formatResult(metric("control")) },
    { label: "Speed", value: formatResult(metric("speed")) },
    { label: "Stopping power", value: formatResult(metric("stoppingPower")) },
    { label: "Tactical FPS", value: formatResult(metric("tactical")) },
  ];
}

const buyingMetrics = [
  ["control", "control"],
  ["stoppingPower", "stopping power"],
  ["speed", "speed"],
  ["microAdjustments", "micro-adjustments"],
  ["humidityResistance", "humidity resistance"],
] as const;

export function getBuyRecommendation(
  { metric }: Comparison,
  candidate: Mousepad,
) {
  const items = buyingMetrics.flatMap(([key, name]) => {
    const result = metric(key);
    return result.leader === candidate ? [describeResult(name, result)] : [];
  });
  if (candidate.recommendedFor.games.length)
    items.push(getPadUseCaseSummary(candidate));
  if (!items.length)
    items.push("Consider the texture, base firmness, price and availability.");
  return items.slice(0, 4);
}

export function getCompareFaqs(
  left: Mousepad,
  right: Mousepad,
  { mode, metric }: Comparison,
) {
  const a = getMousepadFullName(left);
  const b = getMousepadFullName(right);
  const scale = mode === "universal" ? "cross-surface" : "native";
  function answer(key: ScoreKey, name: string) {
    const result = metric(key);
    const scores = result.ranked.map(
      ({ pad, value }) =>
        `${getMousepadFullName(pad)} scores ${value.toFixed(1)}/10`,
    );
    return `${describeResult(name, result)} On the ${scale} scale, ${scores.join(" and ")}.`;
  }
  const tactical = metric("tactical");
  return [
    {
      q: `${a} vs ${b} — which is better?`,
      a: `${describeResult("versatility", metric("versatility"))} ${mode === "universal" ? calibrationNote : "Consider the balance of glide, stopping power and control that fits your aim."}`,
    },
    { q: `Which is faster, ${a} or ${b}?`, a: answer("speed", "speed") },
    {
      q: `Which has more control, ${a} or ${b}?`,
      a: answer("control", "control"),
    },
    {
      q: `Which has more stopping power, ${a} or ${b}?`,
      a: answer("stoppingPower", "stopping power"),
    },
    {
      q: `Is ${a} or ${b} better for VALORANT and CS2?`,
      a: `${describeResult("tactical FPS suitability", tactical)} The score combines control, stopping power and micro-adjustments.${tactical.leader ? "" : " Texture, base firmness and availability can help you decide."}`,
    },
    {
      q: `Which makes small corrections easier, ${a} or ${b}?`,
      a: answer("microAdjustments", "micro-adjustments"),
    },
  ];
}
