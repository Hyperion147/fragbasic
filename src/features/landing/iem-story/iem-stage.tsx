"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/optimized-image";
import { iemParts, type IemPartId, type IemStoryData } from "./iem-story-data";
import styles from "./iem-story.module.css";

const NEAR = "200px 0px";

function whenScrolled(callback: () => void) {
  if (window.scrollY > 0) {
    callback();
    return () => {};
  }
  const onScroll = () => {
    window.removeEventListener("scroll", onScroll);
    callback();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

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
    const cancelWait = whenScrolled(() => observer.observe(target));
    return () => {
      cancelWait();
      run += 1;
      observer.disconnect();
      motion.removeEventListener("change", start);
      stop?.();
    };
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
