import { ArrowRight } from "lucide-react";
import Link from "@/components/link";
import Image from "@/components/optimized-image";
import { RegionalPrice } from "@/components/regional-price";
import { Button } from "@/components/ui/button";
import type { IemStoryData } from "./iem-story-data";
import styles from "./iem-story.module.css";

export function TopIems({ total, top }: Pick<IemStoryData, "total" | "top">) {
  return (
    <section className={styles.top} aria-labelledby="top-iems-title">
      <h2 id="top-iems-title">Top IEMs for FPS</h2>
      <p>Ranked by FPS score, out of 10.</p>
      <ol>
        {top.map(({ slug, name, signature, image, inr, usd, fps }) => (
          <li key={slug}>
            <Image src={image} alt="" width={56} height={56} sizes="56px" />
            <div>
              <h3>
                <Link href={`/iems/${slug}`}>{name}</Link>
              </h3>
              <p>{signature}</p>
            </div>
            <span className={styles.price}>
              <RegionalPrice product={`iem/${slug}`} inr={inr} usd={usd} />
            </span>
            <strong>
              <span className="sr-only">FPS score </span>
              {fps.toFixed(1)}
            </strong>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <Button asChild className={styles.primary}>
          <Link href="/iems?sort=fps">
            See all {total} IEMs
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline" className={styles.secondary}>
          <Link href="/iems/compare">Compare IEMs</Link>
        </Button>
      </div>
    </section>
  );
}
