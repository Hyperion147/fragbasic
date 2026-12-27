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

const MODEL_URL = "/models/iem/v1/iem.glb";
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

type PartPlan = {
  id: IemPartId;
  from: Vector3;
  to: Vector3;
  /** When the part leaves and when it arrives, as a share of the scroll. */
  moves: readonly [number, number];
  /** Where its line starts, on the part itself. */
  dot: Vector3;
  side: "up" | "down" | "right";
  /** How far the label sits from the dot, at a width of 1440. */
  lean: number;
};

// In the order the names appear, from one end of the IEM to the other.
const plans: readonly PartPlan[] = [
  { id: "face", from: at(0, 0, 0), to: at(-2.3, 0, 0), moves: [0.3, 0.52], dot: at(-0.2, 0.1, -0.82), side: "down", lean: -36 },
  { id: "driver", from: at(0.36, 0, 0), to: at(-1.02, 0, -0.02), moves: [0.41, 0.62], dot: at(0, 0, 0.6), side: "up", lean: -96 },
  { id: "shell", from: at(0, 0, 0), to: at(0, 0, 0), moves: [0, 1], dot: at(0.35, -0.25, -0.86), side: "down", lean: -84 },
  { id: "cable", from: at(0, 0, 0), to: at(0, 0, 0.5), moves: [0.26, 0.46], dot: at(0.42, -0.42, 1.36), side: "right", lean: 0 },
  { id: "nozzle", from: at(1.08, -0.1, -0.05), to: at(2, -0.1, -0.05), moves: [0.37, 0.58], dot: at(0.1, 0, -0.3), side: "down", lean: -18 },
  { id: "tip", from: at(1.14, -0.1, -0.05), to: at(3.05, -0.1, -0.05), moves: [0.33, 0.55], dot: at(0.3, 0, -0.6), side: "down", lean: 84 },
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
 * Draws the IEM and takes it apart as the reader scrolls. With `still`, it shows
 * the last frame, with every part named, and never moves.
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

    const parts = plans.map((plan, index) => {
      const node = model.getObjectByName(plan.id);
      if (!node) throw new Error(`The IEM model has no part named ${plan.id}`);
      const line = document.createElementNS(SVG, "path");
      const pin = document.createElementNS(SVG, "circle");
      const number = document.createElementNS(SVG, "text");
      line.setAttribute("pathLength", "1");
      number.textContent = String(index + 1);
      lines.append(line, pin, number);
      return { ...plan, node, line, pin, number, label: labels[plan.id], appears: 0.64 + index * 0.035 };
    });
    undo.push(() => lines.replaceChildren());

    const faded = new Map<Material, Material>();
    eachMesh(parts.find(({ id }) => id === "cable")!.node, (mesh) => {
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
      /** Where the next label along the bottom may start. */
      let nextLeft = 40;

      for (const { part, x, y, labelWidth, labelHeight } of placed) {
        const { appears, label, line, number, pin, side } = part;
        const said = during(progress, appears + 0.04, appears + 0.09, easeOut);
        const pinned = during(progress, appears, appears + 0.02);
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
          left = clamp(up ? 40 : nextLeft, width - labelWidth - 40, x + part.lean * (width / 1440) - 8);
          if (!up) nextLeft = left + labelWidth + 16;
          top = up ? height * 0.235 - 20 : bottomLabels;
          const end = up ? top + labelHeight + 10 : top - 12;
          const bend = up ? y - Math.min(46, (y - end) / 2) : y + Math.min(46, (end - y) / 2);
          path = `M${x} ${y}L${left + 8} ${bend}V${end}`;
        }
        label.style.left = `${left}px`;
        label.style.top = `${top}px`;
        label.style.translate = `0 ${(side === "up" ? -10 : 10) * (1 - said)}px`;
        line.setAttribute("d", path);
        line.style.opacity = "1";
        line.style.strokeDashoffset = String(1 - during(progress, appears, appears + 0.06));
      }
    };

    const draw = (progress: number) => {
      if (Math.abs(progress - drawnAt) < 0.00005) return;
      drawnAt = progress;
      const enter = during(progress, 0, 0.14, easeOut);
      const open = during(progress, 0.26, 0.6);
      const names = during(progress, 0.62, 0.7);
      for (const { node, from, to, moves } of parts) node.position.lerpVectors(from, to, during(progress, ...moves));

      // It turns in as it arrives, then stands side-on so the parts line up.
      pivot.rotation.y = degToRad(transform(progress, [0, 0.14, 0.26, 0.6, 1], [84, 24, 14, -6, -9]));
      pivot.rotation.x = degToRad(transform(progress, [0, 0.14, 0.6], [16, 0, 0]));
      iem.position.set(-0.75 + 0.2 * open, -0.62, 0.35);

      // Step back until the model fits this screen, whole and in parts.
      const halfWidth = lerp(wide ? 3.3 : 2.95, wide ? 3.9 : 3.55, open);
      const halfHeight = lerp(wide ? 2.45 : 2.9, wide ? 3.35 : 3.4, open);
      const boxWidth = width * lerp(wide ? 0.56 : 1, 1, open);
      const boxHeight = lerp(height * (wide ? 1 : 0.72), free.bottom - free.top, wide ? open : names);
      const distance =
        Math.max((halfHeight * height) / boxHeight, (halfWidth * height) / boxWidth) / Math.tan(degToRad(camera.fov / 2));
      const around = degToRad(52);
      const above = degToRad(15);
      camera.position
        .set(-Math.cos(around) * Math.cos(above), Math.sin(above), Math.sin(around) * Math.cos(above))
        .multiplyScalar(distance);
      camera.lookAt(0, 0, 0);
      camera.aspect = width / height;
      const shiftX = width * (wide ? lerp(0.18, 0, open) : lerp(-0.17, -0.035, open));
      const resting = wide ? 0 : height * lerp(0.13, -0.1, open);
      const named = (free.top + free.bottom - height) / 2;
      const shiftY = lerp(resting, named, wide ? open : names) + (1 - enter) * (wide ? 0.12 : 0.1) * height;
      camera.setViewOffset(width, height, -shiftX, -shiftY, width, height);
      renderer.render(scene, camera);

      const leaving = during(progress, 0.25, 0.33);
      whole.style.opacity = String(1 - leaving);
      whole.style.translate = `0 ${-24 * leaving}px`;
      const arriving = during(progress, 0.36, 0.46, easeOut);
      inside.style.opacity = String(arriving);
      inside.style.translate = `0 ${24 * (1 - arriving)}px`;
      drawLabels(progress);
    };
    undo.push(() => {
      for (const element of [whole, inside, ...Object.values(labels)]) element.removeAttribute("style");
    });

    let current = () => 1;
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
