import type { HeroStack } from "./pad-hero-data";

/*
 * The hero is drawn at an angle: x runs down to the right, y down to the left
 * and z up. Every number is rounded so the server and the browser agree.
 */
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

export type Point = readonly [number, number];

const round = (value: number) => Math.round(value * 10) / 10;

export function project(x: number, y: number, z = 0): Point {
  return [round((x - y) * COS), round((x + y) * SIN - z)];
}

const at = ([x, y]: Point) => `${x} ${y}`;

/** Lays text on the floor, reading up to the right. */
export function floorText(x: number, y: number) {
  const [left, top] = project(x, y);
  return `matrix(${round(COS * 100) / 100} ${-SIN} ${round(COS * 100) / 100} ${SIN} ${left} ${top})`;
}

type Slab = { top: string; left: string; right: string };

/** A flat box with round corners, drawn as its top and its two near sides. */
export function slab(x: number, y: number, z: number, width: number, depth: number, height: number, radius: number): Slab {
  const p = (px: number, py: number, pz = z + height) => project(x + px, y + py, pz);
  const corner = (from: Point, control: Point, to: Point): Point => [
    round((from[0] + 2 * control[0] + to[0]) / 4),
    round((from[1] + 2 * control[1] + to[1]) / 4),
  ];
  const [w, d, r] = [width, depth, radius];
  const top = `M${at(p(r, 0))}L${at(p(w - r, 0))}Q${at(p(w, 0))} ${at(p(w, r))}L${at(p(w, d - r))}Q${at(p(w, d))} ${at(p(w - r, d))}L${at(p(r, d))}Q${at(p(0, d))} ${at(p(0, d - r))}L${at(p(0, r))}Q${at(p(0, 0))} ${at(p(r, 0))}Z`;

  // The outline is widest halfway round the side corners, and folds at the front one.
  const farLeft = corner(p(r, d), p(0, d), p(0, d - r));
  const front = corner(p(w, d - r), p(w, d), p(w - r, d));
  const farRight = corner(p(w, r), p(w, 0), p(w - r, 0));
  const down = (point: Point): Point => [point[0], round(point[1] + height)];
  const middle = (a: Point, b: Point): Point => [round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2)];
  const leftIn = middle(p(0, d), p(r, d));
  const frontLeft = middle(p(w - r, d), p(w, d));
  const frontRight = middle(p(w, d), p(w, d - r));
  const rightIn = middle(p(w, 0), p(w, r));

  return {
    top,
    left: `M${at(farLeft)}V${down(farLeft)[1]}Q${at(down(leftIn))} ${at(down(p(r, d)))}L${at(down(p(w - r, d)))}Q${at(down(frontLeft))} ${at(down(front))}V${front[1]}Z`,
    right: `M${at(front)}V${down(front)[1]}Q${at(down(frontRight))} ${at(down(p(w, d - r)))}L${at(down(p(w, r)))}Q${at(down(rightIn))} ${at(down(farRight))}V${farRight[1]}Z`,
  };
}

export const PAD_WIDTH = 128;
export const PAD_DEPTH = 112;
const PITCH = 158;
/** The tallest stack keeps to this height however large the catalog grows. */
const MAX_STACK = 196;

export type PlacedPad = { slug: string; color: string; glass: boolean; z: number; height: number };
export type PlacedStack = { id: string; label: readonly string[]; y: number; pads: PlacedPad[] };

/** Control stands at the front, so no stack hides the one behind it. */
export function placeStacks(stacks: readonly HeroStack[]): PlacedStack[] {
  const drawn = (pad: HeroStack["pads"][number]) => pad.thickness * (pad.glass ? 1.75 : 2.15);
  const gap = (pad: HeroStack["pads"][number]) => (pad.glass ? 0.75 : 1.4);
  const tallest = Math.max(1, ...stacks.map(({ pads }) => pads.reduce((sum, pad) => sum + drawn(pad) + gap(pad), 0)));
  const fit = Math.min(1, MAX_STACK / tallest);

  return stacks.map((stack, index) => {
    let z = 1;
    return {
      id: stack.id,
      label: stack.label,
      y: (stacks.length - 1 - index) * PITCH,
      pads: stack.pads.map((pad) => {
        const height = round(drawn(pad) * fit);
        const placed = { slug: pad.slug, color: pad.color, glass: pad.glass, z: round(z), height };
        z += (drawn(pad) + gap(pad)) * fit;
        return placed;
      }),
    };
  });
}

export const FLOOR = { x: -26, y: -26, width: PAD_WIDTH + 118, depth: PITCH * 4 + PAD_DEPTH + 52 } as const;
