import type {
  IndiaAvailability,
  MousepadCategory,
  MousepadSurface,
} from "@/types/mousepad";
import {
  getMousepadCompany,
  getMousepadFullName,
} from "../mousepads";
import type { ListedPad } from "./listed";
import { formatValue } from "../utils/format";

export const ALL_FILTER_VALUE = "all" as const;

export type MousepadFilterValue = typeof ALL_FILTER_VALUE;

// Re-export category and related types so consumers can import them from the main barrel
export type {
  IndiaAvailability,
  MousepadCategory,
  MousepadSurface,
} from "@/types/mousepad";

export type MousepadSortKey =
  | "control"
  | "speed"
  | "stopping-power"
  | "micro-adjustments"
  | "humidity-resistance";

export interface MousepadFilters {
  brand: string | MousepadFilterValue;
  category: MousepadCategory | MousepadFilterValue;
  surface: MousepadSurface | MousepadFilterValue;
  indiaAvailability: IndiaAvailability | MousepadFilterValue;
  sort: MousepadSortKey;
}

export interface FilterOption<T extends string> {
  label: string;
  value: T;
}

const companyOrder = [
  "Artisan",
  "LGG",
  "SteelSeries",
  "Xraypad",
  "Zowie",
] as const;

type MainCompany = (typeof companyOrder)[number];

const mainCompanies = new Set(companyOrder);

const categoryOrder: MousepadCategory[] = [
  "mud",
  "control",
  "balanced-control",
  "balanced-speed",
  "speed",
  "glass",
];

export function getMousepadBrandOptions(
  pads: ListedPad[]
): FilterOption<string>[] {
  const companies = new Set(pads.map((pad) => getMousepadCompany(pad)));

  const mainOptions = companyOrder
    .filter((company) => companies.has(company))
    .map((company) => ({
      label: company,
      value: company,
    }));

  const hasGlass = pads.some((pad) => pad.category === "glass");
  const hasOther = pads.some((pad) => {
    const comp = getMousepadCompany(pad);
    return !isMainCompany(comp) && pad.category !== "glass";
  });

  const options: FilterOption<string>[] = [...mainOptions];

  if (hasGlass) {
    options.push({ label: "Glasspads", value: "Glasspads" });
  }

  if (hasOther) {
    options.push({ label: "Others", value: "Others" });
  }

  return options;
}

export function getMousepadCategoryOptions(
  pads: ListedPad[]
): FilterOption<MousepadCategory>[] {
  const categories = new Set(pads.map((pad) => pad.category));

  return categoryOrder
    .filter((category) => categories.has(category))
    .map((category) => ({
      label: formatValue(category),
      value: category,
    }));
}

const surfaceOrder: MousepadSurface[] = ["cloth", "hybrid", "glass", "hard"];

export function getMousepadSurfaceOptions(
  pads: ListedPad[]
): FilterOption<MousepadSurface>[] {
  const surfaces = new Set(pads.map((pad) => pad.surface));

  return surfaceOrder
    .filter((surface) => surfaces.has(surface))
    .map((surface) => ({
      label: formatValue(surface),
      value: surface,
    }));
}

const availabilityOrder: IndiaAvailability[] = [
  "available",
  "limited",
  "import-only",
  "unavailable",
  "unknown",
];

export function getMousepadAvailabilityOptions(
  pads: ListedPad[]
): FilterOption<IndiaAvailability>[] {
  const availability = new Set(pads.map((pad) => pad.availability.india));

  return availabilityOrder
    .filter((value) => availability.has(value))
    .map((value) => ({
      label: formatValue(value),
      value,
    }));
}

export function getGlasspadBrandOptions(
  pads: ListedPad[]
): FilterOption<string>[] {
  return Array.from(new Set(pads.map((pad) => getMousepadCompany(pad))))
    .sort((left, right) => left.localeCompare(right))
    .map((brand) => ({
      label: brand,
      value: brand,
    }));
}

export function getDefaultMousepadFilters(): MousepadFilters {
  return {
    brand: ALL_FILTER_VALUE,
    category: ALL_FILTER_VALUE,
    surface: ALL_FILTER_VALUE,
    indiaAvailability: ALL_FILTER_VALUE,
    sort: "control",
  };
}

export function filterMousepads<T extends ListedPad>(
  pads: T[],
  filters: MousepadFilters
): T[] {
  return [...pads]
    .filter((pad) => {
      if (filters.brand !== ALL_FILTER_VALUE) {
        const company = getMousepadCompany(pad);
        if (filters.brand === "Glasspads") {
          if (pad.category !== "glass") {
            return false;
          }
        } else if (filters.brand === "Others") {
          if (isMainCompany(company) || pad.category === "glass") {
            return false;
          }
        } else if (company !== filters.brand) {
          return false;
        }
      }

      if (
        filters.category !== ALL_FILTER_VALUE &&
        pad.category !== filters.category
      ) {
        return false;
      }

      if (
        filters.surface !== ALL_FILTER_VALUE &&
        pad.surface !== filters.surface
      ) {
        return false;
      }

      if (
        filters.indiaAvailability !== ALL_FILTER_VALUE &&
        pad.availability.india !== filters.indiaAvailability
      ) {
        return false;
      }

      return true;
    })
    .sort((left, right) => {
      const scoreDifference =
        getMousepadSortValue(right, filters.sort) -
        getMousepadSortValue(left, filters.sort);

      if (scoreDifference !== 0) {
        return scoreDifference;
      }

      return getMousepadFullName(left).localeCompare(getMousepadFullName(right));
    });
}

function getMousepadSortValue(mousepad: ListedPad, sort: MousepadSortKey) {
  switch (sort) {
    case "speed":
      return mousepad.feel.speed;
    case "stopping-power":
      return mousepad.feel.stoppingPower;
    case "micro-adjustments":
      return mousepad.feel.microAdjustments;
    case "humidity-resistance":
      return mousepad.environment.humidityResistance;
    case "control":
    default:
      return mousepad.feel.control;
  }
}

function isMainCompany(company: string): company is MainCompany {
  return mainCompanies.has(company as MainCompany);
}
