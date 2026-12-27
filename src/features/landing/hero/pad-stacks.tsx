import { Fragment, memo } from "react";
import { mixHex } from "./color";
import type { HeroMatch } from "./pad-hero-data";
import {
  FLOOR,
  floorText,
  PAD_DEPTH,
  PAD_WIDTH,
  project,
  slab,
  type PlacedPad,
  type PlacedStack,
  type Point,
} from "./stack-geometry";
import styles from "./pad-hero.module.css";

const SHADE = "#05040a";
const VIEW = { x: 540, y: 104, width: 900, height: 668 } as const;
const STACKS = { x: 1102, y: 290, scale: 0.8 } as const;
const PARTS = { x: 1140, y: 592, scale: 0.86 } as const;
const PART_WIDTH = 190;
const PART_DEPTH = 162;
const LIFT = 66;
const SURFACE = { z: LIFT + 17, height: 8 } as const;
const SKATES_Z = 150;
const skates = [
  [62, 30, 66, 15, 7.5],
  [62, 117, 66, 15, 7.5],
  [50, 66, 18, 30, 9],
  [122, 66, 18, 30, 9],
] as const;

type Frame = { x: number; y: number; scale: number };

const place = ({ x, y, scale }: Frame) => `translate(${x} ${y}) scale(${scale})`;

function inFrame(frame: Frame, x: number, y: number, z = 0): Point {
  const [left, top] = project(x, y, z);
  const round = (value: number) => Math.round(value * 10) / 10;
  return [round(frame.x + left * frame.scale), round(frame.y + top * frame.scale)];
}

const partPoints = {
  skates: inFrame(PARTS, 140, 66, SKATES_Z + 3),
  surface: inFrame(PARTS, PART_WIDTH, 30, SURFACE.z + 4),
  base: inFrame(PARTS, PART_WIDTH, 30, 9),
};

const partLabels = {
  skates: partPoints.skates[1] - 6,
  surface: partPoints.surface[1] - 4,
  base: partPoints.base[1] + 6,
};

const LABEL_X = 1320;

/** Where a part's label belongs, as a share of the drawing. */
export function labelPosition(part: keyof typeof partLabels) {
  return {
    left: `${((LABEL_X - VIEW.x) / VIEW.width) * 100}%`,
    top: `${((partLabels[part] - VIEW.y) / VIEW.height) * 100}%`,
  };
}

type SlabProps = {
  x?: number;
  y?: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  radius: number;
  color: string;
  edge?: number;
  left?: number;
  right?: number;
  pattern?: string;
};

function Slab({ x = 0, y = 0, z, width, depth, height, radius, color, edge = 0.3, left = 0.34, right = 0.55, pattern }: SlabProps) {
  const paths = slab(x, y, z, width, depth, height, radius);
  return (
    <>
      <path d={paths.left} fill={mixHex(color, SHADE, left)} />
      <path d={paths.right} fill={mixHex(color, SHADE, right)} />
      <path d={paths.top} fill={color} stroke={mixHex(color, "#ffffff", edge)} />
      {pattern ? <path d={paths.top} fill={`url(#${pattern})`} /> : null}
    </>
  );
}

const StackedPad = memo(function StackedPad({ pad, y, state }: { pad: PlacedPad; y: number; state: "top" | "also" | "rest" }) {
  return (
    <>
      {state === "top" ? (
        <path d={slab(0, y, pad.z, PAD_WIDTH, PAD_DEPTH, 0, 10).top} fill="#8b5cf6" fillOpacity=".55" />
      ) : null}
      <g className={styles.pad} data-state={state}>
        <Slab
          y={y}
          z={pad.z}
          width={PAD_WIDTH}
          depth={PAD_DEPTH}
          height={pad.height}
          radius={10}
          color={pad.color}
          {...(pad.glass ? { edge: 0.55, left: 0.12, right: 0.42 } : {})}
        />
      </g>
    </>
  );
});

function FloorLabel({ stack, active }: { stack: PlacedStack; active: boolean }) {
  const y = stack.y + PAD_DEPTH;
  const past = y - (stack.pads.length > 9 ? 42 : 25);
  const [first, second] = stack.label;
  return (
    <g className={styles.floorLabel} data-active={active}>
      <text className={styles.floorCount} transform={floorText(PAD_WIDTH + 38, y)}>
        {stack.pads.length}
      </text>
      <text transform={floorText(PAD_WIDTH + (second ? 27 : 38), past)}>{first}</text>
      {second ? <text transform={floorText(PAD_WIDTH + 43, past)}>{second}</text> : null}
    </g>
  );
}

/** A dotted line from the gap in the stack to the pad that came out of it. */
function Connector({ pad, y }: { pad: PlacedPad; y: number }) {
  const from = inFrame(STACKS, PAD_WIDTH, y + 12, pad.z + pad.height / 2);
  const edge = inFrame(STACKS, PAD_WIDTH + 104, y - 14);
  const front = edge[0] < 960;
  const to = front
    ? inFrame(PARTS, 2, PART_DEPTH - 12, SURFACE.z + 5)
    : inFrame(PARTS, 0, Math.min(110, Math.max(0, (PARTS.x - edge[0]) * 0.67)), SURFACE.z);
  const bend = front
    ? `${edge[0] + 60} ${edge[1] + 35} ${to[0] - 70} ${to[1] + 4}`
    : `${edge[0] + 20} ${edge[1] + 40} ${to[0] - 10} ${to[1] - 50}`;
  return (
    <g className={styles.connector}>
      <path d={`M${from.join(" ")}L${edge.join(" ")}C${bend} ${to.join(" ")}`} />
      <circle cx={from[0]} cy={from[1]} r="3.5" />
    </g>
  );
}

function OpenedPad({ match }: { match: HeroMatch }) {
  const pillars = [
    [8, PART_DEPTH - 8],
    [PART_WIDTH - 8, PART_DEPTH - 8],
    [PART_WIDTH - 8, 8],
  ] as const;
  return (
    <g className={styles.opened}>
      <g transform={place(PARTS)}>
        <Slab z={0} width={PART_WIDTH} depth={PART_DEPTH} height={17} radius={15} color="#34313d" pattern="hero-grip" />
        <g className={styles.pillars}>
          {pillars.map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${project(x, y, 17).join(" ")}L${project(x, y, SURFACE.z).join(" ")}`} />
          ))}
        </g>
        <g className={styles.surfaceLayer}>
          <Slab
            z={SURFACE.z}
            width={PART_WIDTH}
            depth={PART_DEPTH}
            height={SURFACE.height}
            radius={15}
            color={match.color}
            edge={0.45}
            pattern={match.woven ? "hero-weave" : undefined}
          />
          {skates.map(([x, y, width, depth, radius]) => (
            <path
              key={`${x}-${y}`}
              d={slab(x, y, SURFACE.z + SURFACE.height, width, depth, 0, radius - 1).top}
              fill={SHADE}
              opacity=".38"
            />
          ))}
        </g>
        <g className={styles.skates}>
          {skates.map(([x, y, width, depth, radius]) => (
            <Slab
              key={`${x}-${y}`}
              x={x}
              y={y}
              z={SKATES_Z}
              width={width}
              depth={depth}
              height={5}
              radius={radius}
              color="#eceaf6"
              edge={0.6}
              left={0.22}
              right={0.45}
            />
          ))}
        </g>
      </g>
      <g className={styles.leaders}>
        {(Object.keys(partPoints) as (keyof typeof partPoints)[]).map((part) => (
          <Fragment key={part}>
            <path d={`M${partPoints[part].join(" ")}L${LABEL_X - 8} ${partLabels[part]}`} />
            <circle cx={partPoints[part][0]} cy={partPoints[part][1]} r="3" />
          </Fragment>
        ))}
      </g>
    </g>
  );
}

type Props = { stacks: PlacedStack[]; found: readonly string[]; match?: HeroMatch };

/** Every pad in the catalog, stacked by feel. Decorative: the same facts are in the text. */
export function PadStacks({ stacks, found, match }: Props) {
  const home = stacks.find((stack) => stack.pads.some((pad) => pad.slug === match?.slug));
  const chosen = home?.pads.find((pad) => pad.slug === match?.slug);
  return (
    <svg className={styles.drawing} viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
      <defs>
        <filter id="hero-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="24" />
        </filter>
        <pattern id="hero-weave" width="5" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 .5L2.5 1.5L0 2.5M2.5 1.5L5 .5M2.5 1.5L5 2.5" stroke="#fff" strokeOpacity=".2" strokeWidth=".6" fill="none" />
        </pattern>
        <pattern id="hero-grip" width="12" height="7" patternUnits="userSpaceOnUse">
          <ellipse cx="3" cy="1.75" rx="1.6" ry=".9" fill="#fff" fillOpacity=".13" />
          <ellipse cx="9" cy="5.25" rx="1.6" ry=".9" fill="#fff" fillOpacity=".13" />
        </pattern>
      </defs>
      <g transform={place(STACKS)}>
        <path
          d={slab(FLOOR.x + 5, FLOOR.y + 5, -24, FLOOR.width, FLOOR.depth, 0, 20).top}
          fill="#6d3df0"
          filter="url(#hero-glow)"
          opacity=".6"
        />
        <Slab {...FLOOR} z={-14} height={14} radius={20} color="#17151f" edge={0.16} left={0.25} right={0.5} />
        {stacks.toReversed().map((stack) => (
          <g key={stack.id}>
            <path
              className={styles.plate}
              data-active={stack === home}
              d={slab(-7, stack.y - 7, 0, PAD_WIDTH + 14, PAD_DEPTH + 14, 0, 13).top}
            />
            {stack.pads.map((pad) => (
              <StackedPad
                key={pad.slug}
                pad={pad}
                y={stack.y}
                state={pad.slug === match?.slug ? "top" : found.includes(pad.slug) ? "also" : "rest"}
              />
            ))}
            <FloorLabel stack={stack} active={stack === home} />
          </g>
        ))}
      </g>
      {match && home && chosen ? (
        <g key={match.slug} className={styles.detail}>
          <Connector pad={chosen} y={home.y} />
          <OpenedPad match={match} />
        </g>
      ) : null}
    </svg>
  );
}
