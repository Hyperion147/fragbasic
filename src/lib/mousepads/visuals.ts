import type { Mousepad, MousepadCategory, MousepadColorway } from "@/types/mousepad";
import { getCalibratedFeel, type FeelScaleMode, type FeelSource } from "./calibration";

export const MOUSEPAD_GRAPH_COLOR = "#7c3aed";

/** Series colors by position on a comparison chart. Chosen to stay apart under color-vision deficiency. */
export const MOUSEPAD_SERIES_COLORS = [
  MOUSEPAD_GRAPH_COLOR,
  "var(--fit-usable-fg)", // amber
  "var(--fit-good-fg)", // sky
] as const;

export const SPEED_CONTROL_ZONES = [
  { label: "Very controlled", shortLabel: "Very ctrl", start: 0, end: 18 },
  { label: "Controlled", shortLabel: "Control", start: 18, end: 36 },
  { label: "Balanced control", shortLabel: "Bal ctrl", start: 36, end: 52 },
  { label: "Balanced speed", shortLabel: "Bal speed", start: 52, end: 68 },
  { label: "Fast", shortLabel: "Fast", start: 68, end: 84 },
  { label: "Very fast / glass", shortLabel: "Glass fast", start: 84, end: 100 },
] as const;

const speedControlBasePosition: Record<MousepadCategory, number> = {
  mud: 14,
  control: 30,
  "balanced-control": 44,
  "balanced-speed": 59,
  speed: 74,
  glass: 92,
};

const speedControlRange: Record<MousepadCategory, { min: number; max: number }> = {
  mud: { min: 0, max: 18 },
  control: { min: 18, max: 36 },
  "balanced-control": { min: 36, max: 52 },
  "balanced-speed": { min: 52, max: 68 },
  speed: { min: 68, max: 84 },
  glass: { min: 84, max: 100 },
};

export function getDefaultColorway(mousepad?: Pick<Mousepad, "visuals">): MousepadColorway {
  if (!mousepad?.visuals?.colorways?.length) {
    return {
      name: "Default",
      slug: "default",
      color: "#4b5563",
      available: true,
    };
  }

  return (
    mousepad.visuals.colorways.find(
      (colorway) => colorway.slug === mousepad.visuals.defaultColorway
    ) ?? mousepad.visuals.colorways[0]
  );
}

export function getColorwayBySlug(mousepad: Pick<Mousepad, "visuals"> | undefined, slug?: string) {
  if (!mousepad?.visuals?.colorways?.length) {
    return getDefaultColorway(mousepad);
  }

  if (!slug) {
    return getDefaultColorway(mousepad);
  }

  return (
    mousepad.visuals.colorways.find((colorway) => colorway.slug === slug) ??
    getDefaultColorway(mousepad)
  );
}

export function getFeaturedColorwaySlug(mousepad?: Pick<Mousepad, "slug" | "visuals">) {
  if (!mousepad) return undefined;

  if (mousepad.slug === "artisan-zero-soft") return "orange";
  if (mousepad.slug === "pulsar-lgg-hyperion-soft") return "midnight";

  return mousepad.visuals.defaultColorway;
}

export function getMousepadChartColors(seriesIndex = 0) {
  const color = MOUSEPAD_SERIES_COLORS[seriesIndex % MOUSEPAD_SERIES_COLORS.length];

  return {
    solid: color,
    fill: color,
    stroke: color,
  };
}

export function getMousepadSpeedControlPosition(mousepad: FeelSource, mode: FeelScaleMode = "universal") {
  const {
    speed,
    control,
    stoppingPower,
    staticFriction,
    dynamicFriction,
    microAdjustments,
  } = getCalibratedFeel(mousepad, mode);

  const frictionAverage = (staticFriction + dynamicFriction) / 2;
  const feelAdjustment =
    (speed - control) * 2.5 +
    (5 - stoppingPower) * 0.9 +
    (5 - frictionAverage) * 1.2 +
    (microAdjustments - 5) * 0.35;

  const position = speedControlBasePosition[mousepad.category] + feelAdjustment;
  const range = speedControlRange[mousepad.category];

  return clamp(position, range.min, range.max);
}

export function getSpeedControlZoneLabel(position: number) {
  return (
    SPEED_CONTROL_ZONES.find(
      (zone) => position >= zone.start && position < zone.end
    )?.label ?? "Very fast / glass"
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
