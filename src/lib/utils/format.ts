import type { MousepadSize } from "@/types/mousepad";

const VALUE_LABELS: Record<string, string> = {
  cs2: "CS2",
  valorant: "VALORANT",
  "general-fps": "General FPS",
  apex: "Apex Legends",
  fortnite: "Fortnite",
  warzone: "Warzone",
};

export function formatValue(value: string): string {
  const mapped = VALUE_LABELS[value];
  if (mapped) return mapped;

  return value
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Avoid phrases like "controlled control" when the feel label already names control. */
export function formatControlPhrase(label: string) {
  return /control/i.test(label) ? label : `${label} control`;
}

/** Alias kept for compatibility with existing imports from mousepads lib */
export const formatMousepadValue = formatValue;

export function formatPrice(price?: number): string {
  if (!price) {
    return "Price unknown";
  }

  return `Rs ${price.toLocaleString("en-IN")}`;
}

export function formatSize(
  size?: Pick<MousepadSize, "label" | "width" | "height" | "thickness" | "unit">
): string {
  if (!size) return "Unknown";

  return `${size.label} - ${size.width} x ${size.height}${size.unit}`;
}
