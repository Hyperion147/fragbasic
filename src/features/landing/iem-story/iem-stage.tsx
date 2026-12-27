"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/optimized-image";
import { iemParts, type IemPartId, type IemStoryData } from "./iem-story-data";
import styles from "./iem-story.module.css";

/** Starts loading the model when it is this close, so it is ready on arrival. */
const NEAR = "50% 0px";

/** The section is close to the top, so the page itself gets to load first. */
function whenIdle(callback: () => void) {
  let cancel = () => window.removeEventListener("load", wait);
  function wait() {
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(callback, { timeout: 2000 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = window.setTimeout(callback, 200);
      cancel = () => window.clearTimeout(id);
    }
  }
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait);
  return () => cancel();
}

/**
 * Without scripts, or when the 3D view cannot run, the section is a picture and
 * the same list of parts. The scroll version is an extra on top of that.
 */
export function IemStage({ total, mixed }: Pick<IemStoryData, "total" | "mixed">) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const whole = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const labels = useRef<Partial<Record<IemPartId, HTMLElement>>>({});
  const [state, setState] = useState<"waiting" | "live" | "plain">("waiting");

  const plain = state === "plain";

  useEffect(() => {
    if (plain || !section.current) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    let run = 0;

    const start = async () => {
      const mine = ++run;
      stop?.();
      stop = undefined;
      try {
        const { startIemScene } = await import("./iem-scene");
        if (mine !== run) return;
        const next = await startIemScene(
          {
            section: section.current!,
            stage: stage.current!,
            canvas: canvas.current!,
            lines: lines.current!,
            whole: whole.current!,
            inside: inside.current!,
            labels: labels.current as Record<IemPartId, HTMLElement>,
          },
          { still: motion.matches, onLost: () => setState("plain") },
        );
        if (mine !== run) return next();
        stop = next;
        setState("live");
      } catch {
        if (mine === run) setState("plain");
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void start();
        motion.addEventListener("change", start);
      },
      { rootMargin: NEAR },
    );
    const target = section.current;
    const cancelWait = whenIdle(() => observer.observe(target));
    return () => {
      cancelWait();
      run += 1;
      observer.disconnect();
      motion.removeEventListener("change", start);
      stop?.();
    };
    // Only "plain" ends the 3D view. Going live must not restart it.
  }, [plain]);

  return (
    <section ref={section} className={styles.story} data-state={state} aria-labelledby="iem-story-title">
      <div ref={stage} className={styles.stage}>
        <div className={styles.glow} aria-hidden="true" />
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <svg ref={lines} className={styles.lines} aria-hidden="true" />
        <div ref={whole} className={styles.whole}>
          <h2 id="iem-story-title">
            Then hear <span>them coming.</span>
          </h2>
          <p>{total} IEMs, scored for imaging, clarity and comfort.</p>
        </div>
        <Image
          className={styles.picture}
          src="/models/iem/v2/still.webp"
          alt="An IEM taken apart into its faceplate, circuit board, drivers, shell, cable, nozzle and ear tip"
          width={1314}
          height={692}
          sizes="(min-width: 900px) 900px, 100vw"
        />
        <div ref={inside} className={styles.inside}>
          <h2>What’s inside</h2>
          <p>
            An illustrated hybrid IEM.
            {mixed > 0 ? ` ${mixed} of our ${total} IEMs mix driver types like this.` : null}
          </p>
        </div>
        <ol className={styles.parts}>
          {iemParts.map(({ id, name, description }) => (
            <li
              key={id}
              ref={(element) => {
                if (element) labels.current[id] = element;
              }}
            >
              <h3>{name}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
