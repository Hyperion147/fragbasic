"use client";

import { RegionalPrice } from "@/components/regional-price";
import { indiaPrice } from "@/lib/pricing/prices";
import Link from "@/components/link";
import { ChevronDown, Scale, SearchX } from "lucide-react";
import Image from "@/components/optimized-image";
import { MetricCell } from "@/components/data-display";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatConfidenceLabel } from "@/lib/mousepads/calibration";
import { getBrandName } from "@/lib/brands";
import { formatValue } from "@/lib/utils/format";
import { feels, type FinderMatch } from "@/lib/mousepads/finder";
import { LiveResults, ResultsStatus, useFinder } from "./finder-live";
import { MatchesHeading } from "./finder-navigation";
import { FinderShortlist, SavePad } from "./finder-shortlist";
import styles from "./finder.module.css";

const rupees = new Intl.NumberFormat("en-IN", { currency: "INR", style: "currency", maximumFractionDigits: 0 });

function ResultCard({ match, rank, budget }: { match: FinderMatch; rank: number; budget: number | null }) {
  const { pad, feel, reasons, tradeoff } = match;
  const inr = indiaPrice(`pad/${pad.slug}`, pad.price.inr);
  const url = `/mousepads/${pad.slug}`;
  return (
    <Card className={styles.result}>
      <div className={styles.product}>
        <Image alt="" src={pad.images.main} fill sizes="(max-width: 550px) 100vw, 180px" className={styles.productImage} />
        <span className={styles.rank} aria-hidden="true">{String(rank).padStart(2, "0")}</span>
      </div>
      <div className={styles.resultBody}>
        <div className={styles.productMeta}>
          <span>{getBrandName(pad.brand)} · {formatValue(pad.surface)}</span>
          <strong>{budget !== null && inr ? rupees.format(inr) : <RegionalPrice product={`pad/${pad.slug}`} inr={pad.price.inr} usd={pad.price.usd} />}</strong>
        </div>
        <h3><Link href={url}>{pad.name}<span className="sr-only"> by {getBrandName(pad.brand)}, product profile</span></Link></h3>
        <p className={styles.reason}>{reasons.join(" ")}</p>
        <div className={styles.actions}>
          <div className={styles.metrics} aria-label="Feel ratings">
            <MetricCell label="Glide" value={feel.speed} />
            <MetricCell label="Stopping power" value={feel.stoppingPower} tone="alt" />
          </div>
          <SavePad slug={pad.slug} name={pad.name} />
        </div>
        <details className={styles.notes}>
          <summary>Tradeoffs &amp; evidence <ChevronDown size={15} aria-hidden="true" /></summary>
          <p>{tradeoff || "This profile has no recorded tradeoff."}</p>
          <p>Feel ratings · {formatConfidenceLabel(pad.feel.ratingConfidence)}</p>
          <Link href={url}>Read the full profile</Link>
        </details>
      </div>
    </Card>
  );
}

export function FinderResults({ products }: { products: { slug: string; name: string }[] }) {
  const { matches, count, prefs } = useFinder();
  const total = products.length;
  const compare = new URLSearchParams({ pads: matches.map(({ pad }) => pad.slug).join(",") });
  return (
    <section aria-labelledby="matches" className={styles.results}>
      <div className={styles.resultsHeading}>
        <div>
          <MatchesHeading criteria={JSON.stringify(prefs)} />
          <ResultsStatus>{count ? `${feels[prefs.feel]} glide · Showing ${matches.length} of ${count} eligible pads` : "0 eligible pads"}</ResultsStatus>
        </div>
        {matches.length > 1 && <Button asChild variant="secondary"><Link href={`/mousepads/compare/universal?${compare}`}><Scale size={17} aria-hidden="true" /> Compare these {matches.length}</Link></Button>}
      </div>
      <FinderShortlist products={products}>
        <LiveResults>
          {matches.length > 0 ? (
            <ol className={styles.list} aria-label="Mousepads ranked by fit">
              {matches.map((match, index) => <li key={match.pad.slug}><ResultCard budget={prefs.budget} match={match} rank={index + 1} /></li>)}
            </ol>
          ) : (
            <div className={styles.empty}>
              <SearchX aria-hidden="true" size={28} />
              <h3>{total ? "No pads meet these limits" : "The catalog is empty"}</h3>
              <p>{!total ? "Picks will appear here when mousepads are published." : prefs.invalidBudget
                ? "Use a positive whole number for your budget." : "Try a higher budget, another surface, or a wider availability setting."}</p>
              {total > 0 && <a href="#preferences">Adjust preferences</a>}
            </div>
          )}
        </LiveResults>
      </FinderShortlist>
      <details className={styles.method}>
        <summary>How are these ranked? <ChevronDown size={16} aria-hidden="true" /></summary>
        <p>We first apply your price, surface and availability limits. A budget excludes pads without a recorded INR price. Glide, control and stopping power carry the most weight. Selected games, sensitivity, texture and humidity refine the order.</p>
        <p>{prefs.surface === "any" ? "Glide and stop use the catalog’s cross-surface scale so cloth and glass can be compared together." : "With a single surface selected, glide and stop use its native feel ratings."} Prices and stock reflect catalog entries. <Link href="/editorial-policy">Editorial methodology</Link></p>
      </details>
    </section>
  );
}
