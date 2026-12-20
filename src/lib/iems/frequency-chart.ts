import type { IemFrequencyPoint } from "@/types/iem";

type FrequencyChartScale = {
  minHz: number;
  maxHz: number;
  minDb: number;
  maxDb: number;
  chartWidth: number;
  chartHeight: number;
  left: number;
  top: number;
};

export function buildFrequencyPath(points: IemFrequencyPoint[], scale: FrequencyChartScale) {
  const coordinates = points.map((point) => ({
    x: frequencyX(point.hz, scale),
    y: frequencyY(point.db, scale),
  }));

  if (!coordinates.length) {
    return "";
  }

  if (coordinates.length === 1) {
    return `M ${coordinates[0].x.toFixed(1)} ${coordinates[0].y.toFixed(1)}`;
  }

  return coordinates.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    }

    const previous = coordinates[index - 1];
    const previousControl = coordinates[Math.max(0, index - 2)];
    const next = coordinates[Math.min(coordinates.length - 1, index + 1)];
    const smoothing = 0.18;
    const controlOne = {
      x: previous.x + (point.x - previousControl.x) * smoothing,
      y: previous.y + (point.y - previousControl.y) * smoothing,
    };
    const controlTwo = {
      x: point.x - (next.x - previous.x) * smoothing,
      y: point.y - (next.y - previous.y) * smoothing,
    };

    return `${path} C ${controlOne.x.toFixed(1)} ${controlOne.y.toFixed(1)}, ${controlTwo.x.toFixed(1)} ${controlTwo.y.toFixed(1)}, ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  }, "");
}

export function frequencyX(hz: number, scale: Pick<FrequencyChartScale, "minHz" | "maxHz" | "chartWidth" | "left">) {
  const min = Math.log10(scale.minHz);
  const max = Math.log10(scale.maxHz);
  const value = Math.log10(Math.max(scale.minHz, Math.min(scale.maxHz, hz)));

  return scale.left + ((value - min) / (max - min)) * scale.chartWidth;
}

export function frequencyY(db: number, scale: Pick<FrequencyChartScale, "minDb" | "maxDb" | "chartHeight" | "top">) {
  const normalized = (Math.max(scale.minDb, Math.min(scale.maxDb, db)) - scale.minDb) / (scale.maxDb - scale.minDb);

  return scale.top + scale.chartHeight - normalized * scale.chartHeight;
}

export function formatFrequencyTick(hz: number) {
  if (hz >= 1000) {
    return `${hz / 1000}k`;
  }

  return hz.toString();
}
