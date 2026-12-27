import { EditorialNote } from "@/components/editorial-note";
import { NextSteps } from "@/components/next-steps";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import { ArrowRight } from "lucide-react";

import { CheckPriceButton } from "@/components/affiliates/check-price-button";
import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { MetricCell } from "@/components/data-display";
import { JsonLd } from "@/components/json-ld";
import { RegionalPrice } from "@/components/regional-price";
import { AiDefinition, AiFaq, AiSpecTable } from "@/components/seo/ai-blocks";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatMouseSkateMaterial,
  formatMouseSkateShape,
} from "@/lib/accessories/mouse-skates";
import type { BestPageFaq } from "@/lib/best-page-guides";
import type { BestPagePickWithIem, BestPagePickWithSkate } from "@/lib/best-pages";
import {
  formatIemScoreLabel,
  formatIemSoundSignature,
  getIemFullName,
} from "@/lib/iems";
import { indiaPriceNote } from "@/lib/pricing/prices";
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
} from "@/lib/seo";
import type { PublicBestPage } from "@/server/catalog/best-pages";
import { affiliateProductKey } from "@/lib/affiliates/types";
import type { PublicAffiliateOffer } from "@/lib/affiliates/types";

type CatalogGuideProps = {
  page: PublicBestPage;
  faqs: BestPageFaq[];
  offersByProduct: Record<string, PublicAffiliateOffer[]>;
} & (
  | { productType: "iem"; picks: BestPagePickWithIem[] }
  | { productType: "mouse-skate"; picks: BestPagePickWithSkate[] }
);

export function BestCatalogGuide(props: CatalogGuideProps) {
  const { page, faqs, offersByProduct } = props;
  const pickCount = props.picks.length;
  const topName =
    props.productType === "iem"
      ? props.picks[0]
        ? getIemFullName(props.picks[0].iem)
        : null
      : props.picks[0]
        ? `${props.picks[0].skate.brand} ${props.picks[0].skate.name}`
        : null;
  const catalogHref =
    props.productType === "iem" ? "/iems" : "/accessories/mouse-skates";
  const compareHref =
    props.productType === "iem"
      ? "/iems/compare"
      : "/accessories/mouse-skates/compare";
  const catalogLabel =
    page.slug === "budget-iems-india"
      ? "Best budget IEMs"
      : props.productType === "iem"
        ? "Best gaming IEMs"
        : "Best mouse skates";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildCollectionJsonLd({
          name: page.title,
          description: page.description,
          path: `/best/${page.slug}`,
          itemCount: pickCount,
        })}
      />
      <JsonLd data={buildFaqJsonLd(faqs)} />
      <JsonLd
        data={buildItemListJsonLd({
          name: page.title,
          description: page.description,
          path: `/best/${page.slug}`,
          items: props.picks.map((pick) =>
            props.productType === "iem"
              ? {
                  name: getIemFullName((pick as BestPagePickWithIem).iem),
                  url: `/iems/${pick.slug}`,
                }
              : {
                  name: `${(pick as BestPagePickWithSkate).skate.brand} ${(pick as BestPagePickWithSkate).skate.name}`,
                  url: `/accessories/mouse-skates/${pick.slug}`,
                },
          ),
        })}
      />
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.55fr)] lg:items-end">
            <div className="max-w-5xl">
              <SiteBreadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Best", href: "/best" },
                  { label: page.title },
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <Badge className="text-black">{page.badge}</Badge>
                <Badge variant="outline">{catalogLabel}</Badge>
                <Badge variant="outline">{pickCount} picks</Badge>
              </div>
              <p className="compact-label mt-5">{page.eyebrow}</p>
              <h1 className="page-title mt-4">{page.title}</h1>
              <EditorialNote createdAt={page.createdAt} updatedAt={page.updatedAt} />
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="#picks">
                    See the picks
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href={compareHref}>Compare these products</Link>
                </Button>
              </div>
            </div>
            {props.picks[0] ? (
              <aside className="border-l border-border pl-6">
                <p className="compact-label">First pick</p>
                <h2 className="panel-title mt-3">{topName}</h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {props.picks[0].reason}
                </p>
                {props.productType === "iem" ? (
                  <IemMiniStats pick={props.picks[0]} />
                ) : (
                  <SkateMiniStats pick={props.picks[0]} />
                )}
              </aside>
            ) : null}
          </div>
        </div>
      </section>

      <section className="page-section space-y-6">
        <AiDefinition
          heading={faqs[0]?.q ?? `What is ${page.title}?`}
          definition={`${page.description} ${page.thesis}`}
          bottomLine={
            topName
              ? `${topName} is the safest default (${props.picks[0].bestFor})`
              : page.thesis
          }
        />
        <AiSpecTable
          heading={`${page.title}: picks at a glance`}
          rows={props.picks.map((pick, index) => ({
            feature: `#${index + 1} ${
              props.productType === "iem"
                ? getIemFullName((pick as BestPagePickWithIem).iem)
                : `${(pick as BestPagePickWithSkate).skate.brand} ${(pick as BestPagePickWithSkate).skate.name}`
            }`,
            value: `${pick.reason} Best for: ${pick.bestFor}`,
          }))}
        />
        <AiFaq items={faqs} />
      </section>

      <section id="picks" className="page-section scroll-mt-24 soft-divider-top">
        <div className="max-w-4xl">
          <Badge variant="outline">Curated shortlist</Badge>
          <h2 className="section-title mt-4">The picks that fit the story.</h2>
          <p className="body-copy mt-4 max-w-2xl">
            These are selected from the tracked FragBasic database and ranked for
            the page theme, not by brand hype or raw spec sheet numbers.
          </p>
        </div>
        <div className="mt-10 soft-panel">
          {props.productType === "iem"
            ? props.picks.map((pick, index) => (
                <IemPickRow
                  key={pick.slug}
                  pick={pick}
                  index={index}
                  offers={offersByProduct[affiliateProductKey("iem", pick.slug)]}
                />
              ))
            : props.picks.map((pick, index) => (
                <SkatePickRow
                  key={pick.slug}
                  pick={pick}
                  index={index}
                  offers={offersByProduct[affiliateProductKey("skate", pick.slug)]}
                />
              ))}
        </div>
      </section>

      <NextSteps
        title="After this shortlist"
        links={[
          {
            label: "Compare products",
            href: compareHref,
            description: "Open the catalog compare tool for this product type.",
          },
          {
            label: "Other best lists",
            href: "/best",
            description: "See mousepad, skate, IEM, CS2, and humidity-focused shortlists.",
          },
          {
            label: "Open the full catalog",
            href: catalogHref,
            description: "Browse every published product behind this shortlist.",
          },
        ]}
      />

      <section className="page-section border-t border-border">
        <EditorialNote
          createdAt={page.createdAt}
          updatedAt={page.updatedAt}
          variant="details"
        />
      </section>
    </main>
  );
}

function IemMiniStats({ pick }: { pick: BestPagePickWithIem }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3">
      <MiniStat label="FPS" value={`${pick.iem.ratings.fps.toFixed(1)}/10`} />
      <MiniStat label="Imaging" value={`${pick.iem.ratings.imaging.toFixed(1)}/10`} />
      <MiniStat label="Soundstage" value={`${pick.iem.ratings.soundstage.toFixed(1)}/10`} />
      <MiniStat label="Clarity" value={`${pick.iem.ratings.clarity.toFixed(1)}/10`} />
    </div>
  );
}

function SkateMiniStats({ pick }: { pick: BestPagePickWithSkate }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3">
      <MiniStat label="Material" value={formatMouseSkateMaterial(pick.skate.material)} />
      <MiniStat label="Shape" value={formatMouseSkateShape(pick.skate.shape)} />
      <MiniStat
        label="Cloth"
        value={pick.skate.surfaceFit?.cloth ?? "Unknown"}
      />
      <MiniStat
        label="Glass"
        value={pick.skate.surfaceFit?.glass ?? "Unknown"}
      />
    </div>
  );
}

function IemPickRow({
  pick,
  index,
  offers,
}: {
  pick: BestPagePickWithIem;
  index: number;
  offers?: PublicAffiliateOffer[];
}) {
  const iem = pick.iem;
  return (
    <article className="grid gap-5 px-4 py-5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] last:shadow-none lg:grid-cols-[72px_180px_1fr_360px] lg:items-center">
      <div>
        <Badge className="text-black">#{index + 1}</Badge>
        <p className="compact-label mt-3 font-mono">{pick.label}</p>
      </div>
      <Link
        href={`/iems/${iem.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-background/70 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
      >
        <Image
          src={iem.images.main}
          alt={getIemFullName(iem)}
          fill
          sizes="180px"
          className="object-contain p-4"
        />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{formatIemSoundSignature(iem.soundSignature)}</Badge>
          <Badge variant="outline">FPS {iem.ratings.fps.toFixed(1)}</Badge>
        </div>
        <Link
          href={`/iems/${iem.slug}`}
          className="panel-title mt-3 block text-foreground hover:text-primary"
        >
          {getIemFullName(iem)}
        </Link>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{pick.reason}</p>
        <p className="mt-3 text-sm leading-6 text-foreground">
          <span className="font-semibold">Best for: </span>
          {pick.bestFor}
        </p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {indiaPriceNote(`iem/${iem.slug}`, iem.buying?.priceInr)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <RegionalPrice product={`iem/${iem.slug}`} inr={iem.buying?.priceInr} usd={iem.buying?.priceUsd} />
          <CheckPriceButton offers={offers} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCell
          label="FPS"
          hint={formatIemScoreLabel(iem.ratings.fps)}
          value={iem.ratings.fps}
        />
        <MetricCell
          label="Imaging"
          hint={formatIemScoreLabel(iem.ratings.imaging)}
          value={iem.ratings.imaging}
          tone="alt"
        />
        <MetricCell
          label="Soundstage"
          hint={formatIemScoreLabel(iem.ratings.soundstage)}
          value={iem.ratings.soundstage}
          tone="muted"
        />
        <MetricCell
          label="Clarity"
          hint={formatIemScoreLabel(iem.ratings.clarity)}
          value={iem.ratings.clarity}
        />
      </div>
    </article>
  );
}

function SkatePickRow({
  pick,
  index,
  offers,
}: {
  pick: BestPagePickWithSkate;
  index: number;
  offers?: PublicAffiliateOffer[];
}) {
  const skate = pick.skate;
  const name = `${skate.brand} ${skate.name}`;
  return (
    <article className="grid gap-5 px-4 py-5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] last:shadow-none lg:grid-cols-[72px_180px_1fr_360px] lg:items-center">
      <div>
        <Badge className="text-black">#{index + 1}</Badge>
        <p className="compact-label mt-3 font-mono">{pick.label}</p>
      </div>
      <Link
        href={`/accessories/mouse-skates/${skate.slug}`}
        className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-background/70 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
      >
        <MouseSkateMedia skate={skate} size="lg" variant="inline" />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{formatMouseSkateMaterial(skate.material)}</Badge>
          <Badge variant="outline">{formatMouseSkateShape(skate.shape)}</Badge>
        </div>
        <Link
          href={`/accessories/mouse-skates/${skate.slug}`}
          className="panel-title mt-3 block text-foreground hover:text-primary"
        >
          {name}
        </Link>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{pick.reason}</p>
        <p className="mt-3 text-sm leading-6 text-foreground">
          <span className="font-semibold">Best for: </span>
          {pick.bestFor}
        </p>
        <div className="mt-3">
          <CheckPriceButton offers={offers} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FitCell label="Cloth" value={skate.surfaceFit?.cloth} />
        <FitCell label="Hybrid" value={skate.surfaceFit?.hybrid} />
        <FitCell label="Glass" value={skate.surfaceFit?.glass} />
        <FitCell label="Plastic" value={skate.surfaceFit?.plastic} />
      </div>
    </article>
  );
}

function FitCell({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="pt-3 soft-divider-top">
      <p className="compact-label">{label}</p>
      <p className="mt-1 text-base font-semibold capitalize leading-6">
        {value ?? "Unknown"}
      </p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="pt-3 soft-divider-top">
      <p className="compact-label">{label}</p>
      <p className="mt-1 text-base font-semibold capitalize leading-6">{value}</p>
    </div>
  );
}
