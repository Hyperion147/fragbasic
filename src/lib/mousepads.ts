import { getBrandName } from "@/lib/brands";
import type { Mousepad } from "@/types/mousepad";

// Re-export centralized format helpers so catalog components can import them
// from one place alongside the mousepad helpers.
export {
  formatMousepadValue,
  formatValue,
  formatControlPhrase,
  formatPrice,
  formatSize,
} from "./utils/format";

export function getMousepadFullName(mousepad: Pick<Mousepad, "brand" | "name">) {
  return `${getBrandName(mousepad.brand)} ${mousepad.name}`;
}

export function getMousepadCompany(mousepad: Pick<Mousepad, "brand">) {
  if (mousepad.brand === "Artisan") {
    return "Artisan";
  }

  if (
    mousepad.brand === "LGG" ||
    mousepad.brand === "Lethal Gaming Gear" ||
    mousepad.brand === "Pulsar x LGG"
  ) {
    return "LGG";
  }

  return getBrandName(mousepad.brand);
}

// Re-export everything from the focused submodules for a single import path.
// Consumers can still `import { filterMousepads, getDefaultColorway } from "@/lib/mousepads"`
export * from "./mousepads/filters";
export * from "./mousepads/visuals";
export * from "./mousepads/calibration";
