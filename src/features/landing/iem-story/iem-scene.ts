import { clamp, cubicBezier, scroll, springValue, transform } from "motion";
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { IemPartId } from "./iem-story-data";

const MODEL_URL = "/models/iem/v2/iem.glb";
/** Matches the breakpoint in iem-story.module.css. */
const WIDE = 900;
const SVG = "http://www.w3.org/2000/svg";

export type IemStageElements = {
  section: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  lines: SVGSVGElement;
  whole: HTMLElement;
  inside: HTMLElement;
  labels: Record<IemPartId, HTMLElement>;
};

/**
 * The scroll, from the section arriving (0) to the next one covering it (1).
 * It opens, names the parts, closes the same way back, and fades out.
 */
const OPENS = [0.146, 0.362] as const;
const NAMES = 0.37;
const NAME_STEP = 0.017;
const NAMES_LEAVE = [0.66, 0.7] as const;
const CLOSES = [0.68, 0.815] as const;
const FADES = [0.845, 0.96] as const;
/** Every part is out and named. The version without motion shows this frame. */
const NAMED = 0.62;

const easeInOut = cubicBezier(0.65, 0, 0.35, 1);
const easeOut = cubicBezier(0.22, 1, 0.36, 1);
const { degToRad, lerp } = MathUtils;

/** Goes from 0 to 1 while the scroll goes from start to end. */
function during(progress: number, start: number, end: number, ease = easeInOut) {
  return ease(clamp(0, 1, (progress - start) / (end - start)));
}

/** The model was built with z up. Three has y up. */
function at(x: number, y: number, z: number) {
  return new Vector3(x, z, -y);
}

type Piece = {
  /** The name of the node in the model. */
  node: string;
  from: Vector3;
  to: Vector3;
  /** When it leaves and arrives, as a share of the opening. */
  moves: readonly [number, number];
};

// Everything in front of the shell leaves through its mouth, nearest first.
const pieces: readonly Piece[] = [
  { node: "cable", from: at(0, 0, 0), to: at(0, 0, 0.5), moves: [0, 0.4] },
  { node: "face", from: at(0, 0, 0), to: at(-4.65, 0, 0), moves: [0.04, 0.56] },
  { node: "tip", from: at(1.14, -0.1, -0.05), to: at(3, -0.1, -0.05), moves: [0.08, 0.5] },
  { node: "board", from: at(0.085, 0, 0), to: at(-3.85, 0, 0), moves: [0.13, 0.66] },
  { node: "filter", from: at(1.485, -0.1, -0.05), to: at(2.72, -0.1, -0.05), moves: [0.15, 0.58] },
  { node: "driver", from: at(0.36, 0, 0), to: at(-3.05, 0, 0), moves: [0.2, 0.74] },
  { node: "nozzle", from: at(1.08, -0.1, -0.05), to: at(1.95, -0.1, -0.05), moves: [0.2, 0.65] },
  { node: "magnet", from: at(0.36, 0, 0), to: at(-2.68, 0, 0), moves: [0.25, 0.79] },
  { node: "coil", from: at(0.36, 0, 0), to: at(-2.36, 0, 0), moves: [0.29, 0.83] },
  { node: "cone", from: at(0.36, 0, 0), to: at(-2.08, 0, 0), moves: [0.33, 0.87] },
  { node: "ring", from: at(0.36, 0, 0), to: at(-1.76, 0, 0), moves: [0.37, 0.91] },
  { node: "armatures", from: at(0.7, 0.05, -0.22), to: at(-0.85, 0, -0.72), moves: [0.46, 0.97] },
  { node: "piezo", from: at(0.74, -0.02, 0.3), to: at(-1.02, 0, 0.72), moves: [0.48, 0.98] },
  { node: "piezo-2", from: at(0.8, -0.02, 0.3), to: at(-0.74, 0, 0.72), moves: [0.5, 1] },
];

type Name = {
  id: IemPartId;
  /** Where its line starts: a node, and a point on it. */
  node: string;
  dot: Vector3;
  side: "up" | "down" | "right";
  /** How far the label sits from the dot, at a width of 1440. */
  lean: number;
};

// In the order they appear, from one end of the IEM to the other.
const names: readonly Name[] = [
  { id: "face", node: "face", dot: at(-0.2, 0.1, -0.82), side: "down", lean: -36 },
  { id: "board", node: "board", dot: at(0, -0.05, 0.78), side: "up", lean: -60 },
  { id: "driver", node: "coil", dot: at(0, 0, 0.24), side: "up", lean: -40 },
  { id: "armatures", node: "armatures", dot: at(0, -0.1, -0.2), side: "down", lean: -40 },
  { id: "piezo", node: "piezo", dot: at(0, 0, 0.29), side: "up", lean: -30 },
  { id: "shell", node: "shell", dot: at(0.35, -0.25, -0.86), side: "down", lean: -20 },
  { id: "cable", node: "cable", dot: at(0.42, -0.42, 1.36), side: "right", lean: 0 },
  { id: "nozzle", node: "nozzle", dot: at(0.1, 0, -0.3), side: "down", lean: 10 },
  { id: "tip", node: "tip", dot: at(0.3, 0, -0.6), side: "down", lean: 84 },
];

/** A dark studio: one large soft light, a thin strip, and violet from behind. */
function buildRoom() {
  const room = new Scene();
  room.background = new Color(0x0b0a12);
  const panel = (position: Vector3, width: number, height: number, color: string, power: number) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    );
    mesh.position.copy(position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(at(-5, -3.5, 4.5), 5, 2.6, "#fff8ff", 9);
  panel(at(3.5, -5.5, 3.5), 1.4, 6, "#e9e6ff", 8);
  panel(at(-3.5, -5, -3), 7, 1.1, "#7a4bff", 9);
  panel(at(4, 5, 3), 6, 3, "#7440ff", 6);
  panel(at(-5, 5.5, 0.8), 5, 6, "#cfc6ff", 1.5);
  panel(at(-6, 4, 4), 3, 2, "#ffffff", 4);
  panel(at(-6, 1.5, 0.3), 0.9, 5, "#ffffff", 5);
  return room;
}

function light(color: string, power: number, position: Vector3) {
  const lamp = new DirectionalLight(color, power);
  lamp.position.copy(position);
  return lamp;
}

/** The cable fades into the dark instead of ending in a cut. */
function fadeOut(material: Material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vUp;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vUp;")
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor *= smoothstep(-1.75, -.5, vUp);");
  };
}

function eachMesh(root: Object3D, visit: (mesh: Mesh) => void) {
  root.traverse((node) => {
    if (node instanceof Mesh) visit(node);
  });
}

function disposeAll(root: Object3D) {
  eachMesh(root, ({ geometry, material }) => {
    geometry.dispose();
    for (const one of [material].flat()) one.dispose();
  });
}

/**
 * Draws the IEM, takes it apart as the reader scrolls, and puts it back together.
 * With `still`, it shows every part named, and never moves.
 * Rejects when the browser cannot draw it. Resolves to a function that stops it.
 */
export async function startIemScene(
  { section, stage, canvas, lines, whole, inside, labels }: IemStageElements,
  { still, onLost }: { still: boolean; onLost: () => void },
): Promise<() => void> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const undo: (() => void)[] = [() => renderer.dispose()];
  const stop = () => {
    for (const step of undo.splice(0).reverse()) step();
  };

  try {
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new Scene();
    const room = buildRoom();
    const generator = new PMREMGenerator(renderer);
    const environment = generator.fromScene(room, 0.015);
    scene.environment = environment.texture;
    generator.dispose();
    disposeAll(room);
    undo.push(() => environment.dispose());
    scene.add(light("#fff6ff", 1.6, at(-5, -4, 5)), light("#7c4dff", 1.5, at(4, 5, 2)));

    const { scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL);
    undo.push(() => disposeAll(model));

    const camera = new PerspectiveCamera(22, 1, 1, 60);
    const pivot = new Group();
    const iem = new Group();
    iem.add(model);
    pivot.add(iem);
    scene.add(pivot);

    const find = (name: string) => {
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`The IEM model has no part named ${name}`);
      return node;
    };
    const moving = pieces.map((piece) => ({ ...piece, node: find(piece.node) }));
    const parts = names.map((name, index) => {
      const line = document.createElementNS(SVG, "path");
      const pin = document.createElementNS(SVG, "circle");
      const number = document.createElementNS(SVG, "text");
      line.setAttribute("pathLength", "1");
      number.textContent = String(index + 1);
      lines.append(line, pin, number);
      return { ...name, node: find(name.node), line, pin, number, label: labels[name.id], appears: NAMES + index * NAME_STEP };
    });
    undo.push(() => lines.replaceChildren());

    const faded = new Map<Material, Material>();
    eachMesh(find("cable"), (mesh) => {
      const material = mesh.material as Material;
      if (!faded.has(material)) {
        const copy = material.clone();
        fadeOut(copy);
        faded.set(material, copy);
      }
      mesh.material = faded.get(material)!;
    });
    undo.push(() => faded.forEach((_, original) => original.dispose()));

    let width = 0;
    let height = 0;
    let wide = true;
    let drawnAt = -1;
    /** The part of the stage the names leave free for the model. */
    let free = { top: 0, bottom: 0 };
    /** Labels along the bottom start on one line, whatever their length. */
    let bottomLabels = 0;

    const measure = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      wide = width >= WIDE;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      lines.setAttribute("viewBox", `0 0 ${width} ${height}`);
      bottomLabels = height * 0.945 - Math.max(...parts.filter(({ side }) => side === "down").map(({ label }) => label.offsetHeight));
      free = wide
        ? { top: 0, bottom: Math.min(height, bottomLabels / 0.855) }
        : { top: inside.offsetTop + inside.offsetHeight, bottom: labels.face.offsetTop + (labels.face.offsetParent as HTMLElement).offsetTop };
      if (free.bottom - free.top < 120) free = { top: 0, bottom: height };
      drawnAt = -1;
    };

    const point = new Vector3();
    const drawLabels = (progress: number) => {
      const placed = parts.map((part) => {
        part.node.localToWorld(point.copy(part.dot)).project(camera);
        return {
          part,
          x: (point.x * 0.5 + 0.5) * width,
          y: (-point.y * 0.5 + 0.5) * height,
          labelWidth: part.label.offsetWidth,
          labelHeight: part.label.offsetHeight,
        };
      });
      /** Where the next label along each edge may start. */
      const nextLeft = { up: 40, down: 40 };
      /** The room the labels still to come need along each edge. */
      const needed = { up: 0, down: 0 };
      for (const { part, labelWidth } of placed) if (part.side !== "right") needed[part.side] += labelWidth + 16;
      /** Labels along the top stop short of the cable. */
      const limit = { up: placed.find(({ part }) => part.id === "cable")!.x, down: width - 24 };
      const stays = 1 - during(progress, ...NAMES_LEAVE);

      for (const { part, x, y, labelWidth, labelHeight } of placed) {
        const { appears, label, line, number, pin, side } = part;
        const said = during(progress, appears + 0.03, appears + 0.065, easeOut) * stays;
        const pinned = during(progress, appears, appears + 0.015) * stays;
        label.style.opacity = String(said);
        pin.setAttribute("cx", String(x));
        pin.setAttribute("cy", String(y));
        pin.setAttribute("r", wide ? "3.5" : "10");
        pin.style.opacity = String(pinned);
        number.setAttribute("x", String(x));
        number.setAttribute("y", String(y + 4.2));
        number.style.opacity = String(wide ? 0 : pinned);

        if (!wide) {
          // On a phone the names are a list, and each part carries its number.
          line.style.opacity = "0";
          label.style.translate = `0 ${12 * (1 - said)}px`;
          label.style.left = "";
          label.style.top = "";
          continue;
        }

        let left: number;
        let top: number;
        let path: string;
        if (side === "right") {
          left = Math.min(x + Math.min(150, height * 0.17), width - labelWidth - 40);
          top = y - 12;
          path = `M${x} ${y}H${left - 14}`;
        } else {
          const up = side === "up";
          left = clamp(nextLeft[side], limit[side] - needed[side], x + part.lean * (width / 1440) - 8);
          nextLeft[side] = left + labelWidth + 16;
          needed[side] -= labelWidth + 16;
          top = up ? height * 0.235 - 20 : bottomLabels;
          const end = up ? top + labelHeight + 10 : top - 12;
          const bend = up ? y - Math.min(46, (y - end) / 2) : y + Math.min(46, (end - y) / 2);
          path = `M${x} ${y}L${left + 8} ${bend}V${end}`;
        }
        label.style.left = `${left}px`;
        label.style.top = `${top}px`;
        label.style.translate = `0 ${(side === "up" ? -10 : 10) * (1 - said)}px`;
        line.setAttribute("d", path);
        line.style.opacity = String(stays);
        line.style.strokeDashoffset = String(1 - during(progress, appears, appears + 0.045));
      }
    };

    const draw = (progress: number) => {
      if (Math.abs(progress - drawnAt) < 0.00005) return;
      drawnAt = progress;
      const enter = during(progress, 0, 0.09, easeOut);
      const closed = during(progress, ...CLOSES, (t) => t);
      /** Closing is the opening played backwards. */
      const apart = during(progress, ...OPENS, (t) => t) - closed;
      const open = easeInOut(apart);
      /** The view widens ahead of the parts, so none of them leaves the screen. */
      const view = during(apart, 0, 0.6);
      const named = during(progress, 0.36, 0.42) * (1 - during(progress, 0.66, 0.74));
      const ending = easeInOut(closed);
      const fading = during(progress, ...FADES, (t) => t);
      for (const { node, from, to, moves } of moving) {
        node.position.lerpVectors(from, to, during(apart, ...moves));
        // Parts that end up above or below the others clear the shell first.
        const [leaves, arrives] = moves;
        node.position.y = lerp(from.y, to.y, during(apart, lerp(leaves, arrives, 0.45), arrives));
      }

      // It turns in as it arrives, then stands side-on so the parts line up.
      const whole3d = transform(progress, [0, 0.09, OPENS[0], CLOSES[0], 1], [84, 24, 14, 14, 34]);
      pivot.rotation.y = degToRad(lerp(whole3d, transform(progress, [OPENS[1], CLOSES[0]], [-6, -9]), open));
      pivot.rotation.z = degToRad(-6 * view);
      pivot.rotation.x = degToRad(transform(progress, [0, 0.09], [16, 0]));
      iem.position.set(lerp(-0.75, 0.4, view), -0.62, 0.35);

      // Step back until the model fits this screen, whole and in parts.
      const halfWidth = lerp(wide ? 3.3 : 2.95, wide ? 4.3 : 4.9, view);
      const halfHeight = lerp(wide ? 2.45 : 2.9, wide ? 3.35 : 3.4, view);
      const boxWidth = width * lerp(wide ? lerp(0.56, 0.72, ending) : 1, 1, view);
      const boxHeight = lerp(height * (wide ? 1 : 0.72), free.bottom - free.top, wide ? view : named);
      const distance =
        Math.max((halfHeight * height) / boxHeight, (halfWidth * height) / boxWidth) / Math.tan(degToRad(camera.fov / 2)) *
        (1 + 0.18 * fading);
      const around = degToRad(52);
      const above = degToRad(15);
      camera.position
        .set(-Math.cos(around) * Math.cos(above), Math.sin(above), Math.sin(around) * Math.cos(above))
        .multiplyScalar(distance);
      camera.lookAt(0, 0, 0);
      camera.aspect = width / height;
      const shiftX = width * (wide ? lerp(lerp(0.18, 0, ending), 0, view) : lerp(-0.17, -0.027, view));
      const resting = wide ? 0 : height * lerp(lerp(0.13, 0.02, ending), -0.1, view);
      const middle = (free.top + free.bottom - height) / 2;
      const shiftY = lerp(resting, middle, wide ? view : named) + ((1 - enter) * (wide ? 0.12 : 0.1) - 0.16 * fading) * height;
      camera.setViewOffset(width, height, -shiftX, -shiftY, width, height);
      renderer.render(scene, camera);

      stage.style.opacity = String(1 - fading);
      const leaving = during(progress, 0.14, 0.2);
      whole.style.opacity = String(1 - leaving);
      whole.style.translate = `0 ${-24 * leaving}px`;
      const arriving = during(progress, 0.22, 0.3, easeOut);
      inside.style.opacity = String(arriving * (1 - during(progress, ...NAMES_LEAVE)));
      inside.style.translate = `0 ${24 * (1 - arriving)}px`;
      drawLabels(progress);
    };
    undo.push(() => {
      for (const element of [stage, whole, inside, ...Object.values(labels)]) element.removeAttribute("style");
    });

    let current = () => NAMED;
    if (!still) {
      // Motion reads the scroll. The spring takes the steps out of a mouse wheel.
      const smooth = springValue<number>(0, { stiffness: 170, damping: 32, mass: 0.6, restDelta: 0.0002 });
      current = () => smooth.get();
      undo.push(() => smooth.destroy());
      undo.push(smooth.on("change", draw));
      undo.push(scroll((progress: number) => smooth.set(progress), { target: section, offset: ["start 0.7", "end end"] }));
    }

    const resize = new ResizeObserver(() => {
      measure();
      draw(current());
    });
    resize.observe(stage);
    undo.push(() => resize.disconnect());

    canvas.addEventListener("webglcontextlost", onLost);
    undo.push(() => canvas.removeEventListener("webglcontextlost", onLost));

    measure();
    draw(current());
    return stop;
  } catch (error) {
    stop();
    throw error;
  }
}
