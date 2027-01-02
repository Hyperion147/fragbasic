import { RegionalPrice } from "@/components/regional-price";
import { catalogOffer, storeLinks } from "@/lib/pricing/prices";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Layers,
  MessageSquareText,
  ShieldAlert,
  Wrench,
} from "lucide-react";

import { MouseSkateDetailWorkspace } from "@/components/accessories/mouse-skates/mouse-skate-detail-workspace";
import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  buildMouseSkateCompareHref,
  formatMouseSkateEdgeProfile,
  formatMouseSkateMaterial,
  formatMouseSkateShape,
  formatMouseSkateSourceType,
  getApprovedMouseSkateImage,
  getMouseSkateDimensionsSummary,
  getMouseSkateEffectiveSurfaceFit,
  getMouseSkateEvidenceSummary,
  getMouseSkateFullName,
  getMouseSkateSourceGroup,
  getRelatedMouseSkates,
} from "@/lib/accessories/mouse-skates";
import {
  buildFaqJsonLd,
  buildMetadata,
  buildProductJsonLd,
  seoKeywords,
} from "@/lib/seo";
import { safeExternalUrl } from "@/lib/validation/catalog";
import {
  getPublicMouseSkateBySlug,
  getPublicMouseSkateSlugs,
  getPublicMouseSkates,
} from "@/server/catalog/accessories";
import { WhereToBuy } from "@/components/affiliates/where-to-buy";
import { listActiveOffersForProduct } from "@/server/affiliates/repo";
import type {
  MouseSkate,
  MouseSkatePerformanceProfile,
  MouseSkateSource,
} from "@/types/accessory";
import { cn } from "@/lib/utils";

export const revalidate = 86400;

type Props = {
  params: Promise<{ slug: string }>;
};

const PERFORMANCE_TRAITS: ReadonlyArray<{
  key: keyof Omit<MouseSkatePerformanceProfile, "evidenceBasis">;
  label: string;
}> = [
  { key: "glide", label: "Glide character" },
  { key: "initialFriction", label: "Initial friction" },
  { key: "dynamicFriction", label: "Dynamic friction" },
  { key: "stoppingControl", label: "Stopping control" },
  { key: "smoothness", label: "Smoothness" },
  { key: "breakIn", label: "Break-in behavior" },
  { key: "durability", label: "Durability" },
  { key: "noise", label: "Noise" },
  { key: "clothSuitability", label: "Cloth pad suitability" },
  { key: "glassSuitability", label: "Glass pad suitability" },
];

export async function generateStaticParams() {
  return (await getPublicMouseSkateSlugs()).map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const skate = await getPublicMouseSkateBySlug(slug);

  if (!skate) {
    notFound();
  }

  const fullName = getMouseSkateFullName(skate);
  const approvedImage = getApprovedMouseSkateImage(skate);
  const metaDescription =
    skate.description ||
    skate.communitySummary ||
    skate.notes ||
    `${fullName} mouse skate specifications, material construction, surface compatibility, and side-by-side comparison.`;

  return buildMetadata({
    title: `${fullName} Specs & Comparison`,
    description: metaDescription,
    path: `/accessories/mouse-skates/${skate.slug}`,
    image: approvedImage?.src,
    keywords: [
      ...seoKeywords.skates,
      fullName,
      `${fullName} specs`,
      `${fullName} skates`,
      `${fullName} comparison`,
      `${skate.name} mouse skates`,
      `${skate.brand} mouse skates`,
      `are ${skate.name} good for glass`,
      `${skate.name} vs`,
      ...(skate.material ? [`${formatMouseSkateMaterial(skate.material)} mouse skates`] : []),
      ...(skate.shape ? [`${skate.shape} mouse skates`] : []),
    ],
  });
}

export default async function MouseSkatePage({ params }: Props) {
  const { slug } = await params;
  const [skate, allSkates, offers] = await Promise.all([
    getPublicMouseSkateBySlug(slug),
    getPublicMouseSkates(),
    listActiveOffersForProduct("skate", slug),
  ]);

  if (!skate) {
    notFound();
  }

  const fullName = getMouseSkateFullName(skate);
  const approvedImage = getApprovedMouseSkateImage(skate);
  const evidence = getMouseSkateEvidenceSummary(skate);
  const relatedSkates = getRelatedMouseSkates(skate, allSkates, 4);
  const faqs = buildSkateFaqs(skate);

  const profile = skate.performanceProfile ?? null;
  const hasAnyProfileTrait = PERFORMANCE_TRAITS.some(({ key }) =>
    Boolean(profile?.[key]?.trim()),
  );

  const constructionRows = buildConstructionRows(skate);
  const reviewAndCommunitySources = (skate.sources ?? []).filter(
    (source) => source.type === "review" || source.type === "reddit",
  );
  const manufacturerSources = (skate.sources ?? []).filter(
    (source) => source.type === "official" || source.type === "store",
  );

  const stores = storeLinks(`skate/${skate.slug}`);
  const listedOffer = catalogOffer(`skate/${skate.slug}`);
  const schemaOffer =
    "price" in listedOffer
      ? listedOffer
      : skate.availability?.priceInr
        ? { price: skate.availability.priceInr }
        : {};
  const officialManufacturerUrl = skateSourceUrl(skate.specs?.manufacturerUrl);
  const summaryForSchema =
    skate.description || skate.communitySummary || skate.notes || `${fullName} mouse skates`;

  const updatedDate =
    skate.updatedAt && !Number.isNaN(Date.parse(skate.updatedAt))
      ? new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeZone: "UTC",
        }).format(new Date(skate.updatedAt))
      : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildProductJsonLd({
          name: fullName,
          description: summaryForSchema,
          path: `/accessories/mouse-skates/${skate.slug}`,
          image: approvedImage?.src,
          brand: skate.brand,
          ...schemaOffer,
          category: "Mouse Skates",
          review: {
            name: `${fullName} overview`,
            body: summaryForSchema,
            author: "FragBasic",
            authorUrl: "https://fragbasic.com/editorial-policy#who",
            positiveNotes: skate.bestFor ?? [],
            negativeNotes: skate.avoidIf ?? [],
          },
        })}
      />
      <JsonLd data={buildFaqJsonLd(faqs)} />

      {/* Above-the-fold product summary, variants, key specs & compare action */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-7 lg:px-8">
          <SiteBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Mouse Skates", href: "/accessories/mouse-skates" },
              { label: fullName },
            ]}
          />

          <div className="mt-4">
            <MouseSkateDetailWorkspace skate={skate} />
            {stores.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <RegionalPrice product={`skate/${skate.slug}`} details />
                {stores.map(({ label, url }) => (
                  <a key={label} href={url} target="_blank" rel="noopener noreferrer"
                    className="text-brand-hover underline underline-offset-4">{label}</a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-7 md:px-6 md:py-9 lg:px-8">
        <WhereToBuy offers={offers} />
        {/* Section 1: Performance Characteristics & Evidence */}
        <section aria-labelledby="performance-evidence-heading" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="performance-evidence-heading"
                className="font-heading text-lg font-semibold text-foreground sm:text-xl"
              >
                Performance characteristics &amp; evidence
              </h2>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-muted-foreground sm:text-sm">
                {evidence.disclosure}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
              <span className="rounded border border-border bg-card/70 px-2 py-1">
                {manufacturerSources.length} spec/retailer
              </span>
              <span className="rounded border border-border bg-card/70 px-2 py-1">
                {evidence.counts.review} review{evidence.counts.review === 1 ? "" : "s"}
              </span>
              <span className="rounded border border-border bg-card/70 px-2 py-1">
                {evidence.counts.reddit} community
              </span>
            </div>
          </div>

          {hasAnyProfileTrait ? (
            <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2">
              {PERFORMANCE_TRAITS.map(({ key, label }) => {
                const value = profile?.[key]?.trim() ?? null;
                return (
                  <div key={key} className="bg-card/75 px-4 py-3.5">
                    <dt className="text-xs font-medium text-muted-foreground">
                      {label}
                    </dt>
                    <dd
                      className={cn(
                        "mt-1 text-sm leading-6",
                        value ? "text-foreground" : "text-muted-foreground italic",
                      )}
                    >
                      {value ?? "Not yet verified"}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-5 text-sm text-muted-foreground">
              Qualitative glide, friction, break-in, noise, and durability characteristics
              have not been verified from published sources for {fullName} yet.
            </div>
          )}

          {/* Construction details vs Community & Review observations */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Manufacturer & Construction specs */}
            <div className="rounded-xl border border-border bg-card/65 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
                  <Wrench className="size-4 text-muted-foreground" aria-hidden="true" />
                  Construction &amp; manufacturer specs
                </h3>
                <Badge variant="outline" className="text-[11px] text-muted-foreground">
                  Spec-sourced
                </Badge>
              </div>

              {constructionRows.length > 0 ? (
                <dl className="mt-3.5 divide-y divide-border/70 text-sm">
                  {constructionRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[145px_minmax(0,1fr)] sm:gap-3"
                    >
                      <dt className="text-xs font-medium text-muted-foreground sm:pt-0.5">
                        {row.label}
                      </dt>
                      <dd className="text-sm leading-5 text-foreground">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  Detailed construction layers and packaging specifications have not been
                  verified yet.
                </p>
              )}

              {officialManufacturerUrl ? (
                <div className="mt-4 border-t border-border/70 pt-3">
                  <a
                    href={officialManufacturerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-hover transition-colors hover:text-foreground"
                  >
                    Official manufacturer product page
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              ) : null}
            </div>

            {/* Independent reviews, community observations & caveats */}
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card/65 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
                  <MessageSquareText
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  Reviews, community &amp; caveats
                </h3>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[11px]",
                    evidence.needsIndependentReview
                      ? "border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] text-[var(--fit-usable-fg)]"
                      : "text-muted-foreground",
                  )}
                >
                  {evidence.needsIndependentReview
                    ? "Independent review needed"
                    : "Community & reviews"}
                </Badge>
              </div>

              {skate.communitySummary ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Community &amp; reviewer observations
                  </p>
                  <p className="text-sm leading-6 text-foreground">
                    {skate.communitySummary}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-border/80 bg-muted/30 p-3 text-xs leading-5 text-muted-foreground">
                  No independent comparative reviews or community consensus summary have
                  been verified yet. Treat performance notes above as manufacturer or
                  retailer claims until external testing is recorded.
                </div>
              )}

              {reviewAndCommunitySources.some(
                (source) => Boolean(source.note || source.testingConditions),
              ) ? (
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Source-specific observations &amp; test context
                  </p>
                  <ul className="space-y-2">
                    {reviewAndCommunitySources
                      .filter((source) => Boolean(source.note || source.testingConditions))
                      .map((source) => (
                        <li
                          key={`${source.label}-${source.url ?? "no-url"}`}
                          className="rounded-lg border border-border/70 bg-background/60 p-2.5 text-xs leading-5"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-foreground">
                              {source.label}
                            </span>
                            <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {formatMouseSkateSourceType(source.type)}
                            </span>
                          </div>
                          {source.note ? (
                            <p className="mt-1 text-muted-foreground">{source.note}</p>
                          ) : null}
                          {source.testingConditions ? (
                            <TestingConditionsRow
                              conditions={source.testingConditions}
                            />
                          ) : null}
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null}

              {skate.notes ? (
                <div className="mt-auto rounded-lg border border-[var(--fit-usable-border)] bg-[var(--fit-usable-bg)] p-3 text-xs leading-5 text-[var(--fit-usable-fg)]">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                    Research &amp; data caveat
                  </p>
                  <p className="mt-1">{skate.notes}</p>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Section 2: Advantages & Limitations */}
        <section
          aria-label="Advantages and limitations"
          className="grid gap-4 md:grid-cols-2"
        >
          <div className="rounded-xl border border-border bg-card/65 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
              <Check
                className="size-4 text-[var(--fit-excellent-fg)]"
                aria-hidden="true"
              />
              Where it makes sense
            </h2>
            {(skate.bestFor ?? []).length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {skate.bestFor.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground"
                  >
                    <Check
                      className="mt-1 size-4 shrink-0 text-[var(--fit-excellent-fg)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                No specific use-case strengths have been verified yet.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card/65 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
              <ShieldAlert
                className="size-4 text-[var(--fit-avoid-fg)]"
                aria-hidden="true"
              />
              Limitations &amp; trade-offs
            </h2>
            {(skate.avoidIf ?? []).length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {skate.avoidIf.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground"
                  >
                    <ShieldAlert
                      className="mt-1 size-4 shrink-0 text-[var(--fit-avoid-fg)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                No specific trade-offs or incompatibilities have been recorded yet.
              </p>
            )}
          </div>
        </section>

        {/* Section 3: Product Sources & Availability */}
        <section
          aria-labelledby="sources-heading"
          className="rounded-xl border border-border bg-card/65 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="sources-heading"
              className="flex items-center gap-2 font-heading text-base font-semibold text-foreground"
            >
              <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
              Sources ({(skate.sources ?? []).length})
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {updatedDate ? <span>Catalog updated {updatedDate}</span> : null}
              <Link
                href="/editorial-policy"
                className="underline underline-offset-4 transition-colors hover:text-foreground"
              >
                Editorial policy &amp; disclosures
              </Link>
            </div>
          </div>

          {(skate.sources ?? []).length > 0 ? (
            <ul className="mt-4 divide-y divide-border/70">
              {skate.sources.map((source) => (
                <SourceListItem
                  key={`${source.label}-${source.url ?? "no-url"}`}
                  source={source}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              No external sources have been attached to this catalog record yet.
            </p>
          )}

          {(skate.availability?.retailers ?? []).length > 0 ? (
            <div className="mt-4 border-t border-border/70 pt-3.5">
              <p className="text-xs font-medium text-muted-foreground">
                Observed regional listings
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {skate.availability!.retailers!.map((retailer) => {
                  const href = skateSourceUrl(retailer.url);
                  const label = `${retailer.name} (${retailer.region.toUpperCase()})`;
                  return href ? (
                    <a
                      key={`${retailer.name}-${retailer.url}`}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:text-brand-hover"
                    >
                      {label}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      key={retailer.name}
                      className="inline-flex items-center rounded-md border border-border bg-background/80 px-2.5 py-1 text-xs text-muted-foreground"
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 4: Related Mouse Skates */}
        {relatedSkates.length > 0 ? (
          <section aria-labelledby="related-skates-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="related-skates-heading"
                  className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground sm:text-xl"
                >
                  <Layers className="size-4 text-brand-hover" aria-hidden="true" />
                  Related mouse skates
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  Matched by verified product family, alternative form factor, contact
                  material, or pad surface compatibility.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/accessories/mouse-skates">Browse full catalog</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedSkates.map(({ skate: entry, reason }) => {
                const entryFullName = getMouseSkateFullName(entry);
                const dims = getMouseSkateDimensionsSummary(entry);
                const directCompareHref = buildMouseSkateCompareHref([
                  skate.slug,
                  entry.slug,
                ]);

                return (
                  <article
                    key={entry.slug}
                    className="group/skate-card flex h-full flex-col rounded-xl border border-border bg-card/70 p-3.5 transition-colors hover:border-foreground/20 hover:bg-card"
                  >
                    <div className="flex items-start gap-3">
                      <Link
                        href={`/accessories/mouse-skates/${entry.slug}`}
                        className="shrink-0"
                        aria-label={`View ${entryFullName}`}
                      >
                        <MouseSkateMedia skate={entry} size="sm" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-medium text-muted-foreground">
                          {entry.brand}
                        </p>
                        <h3 className="mt-0.5 line-clamp-2 font-heading text-sm font-semibold leading-snug text-foreground">
                          <Link
                            href={`/accessories/mouse-skates/${entry.slug}`}
                            className="transition-colors hover:text-brand-hover"
                          >
                            {entry.name}
                          </Link>
                        </h3>
                      </div>
                    </div>

                    <p className="mt-2.5 rounded-md border border-border/70 bg-background/70 px-2.5 py-1.5 text-xs leading-4 text-muted-foreground">
                      {reason}
                    </p>

                    <p className="mt-2.5 font-mono text-[11px] text-muted-foreground">
                      {[
                        formatMouseSkateMaterial(entry.material),
                        formatMouseSkateShape(entry.shape),
                        dims.thickness,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <Link
                        href={directCompareHref}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand-hover"
                      >
                        <ArrowLeftRight className="size-3" aria-hidden="true" />
                        Compare
                      </Link>
                      <Link
                        href={`/accessories/mouse-skates/${entry.slug}`}
                        className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        Specs →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Section 5: Grounded FAQ */}
        <section
          aria-labelledby="skate-faq-heading"
          className="rounded-xl border border-border bg-card/55 p-4 sm:p-5"
        >
          <h2
            id="skate-faq-heading"
            className="font-heading text-base font-semibold text-foreground"
          >
            Common questions about {fullName}
          </h2>
          <div className="mt-3.5 grid gap-4 md:grid-cols-2">
            {faqs.map((item) => (
              <div key={item.q} className="space-y-1">
                <h3 className="text-sm font-semibold leading-5 text-foreground">
                  {item.q}
                </h3>
                <p className="text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

// Preserve original source attribution when a cited shop page has disappeared
// or points to another model. Current product listings are shown separately.
function skateSourceUrl(value: unknown) {
  const href = safeExternalUrl(value);
  if (!href) return;
  const { hostname, pathname } = new URL(href);
  if (hostname === "ghostglides.com" && pathname.endsWith("/edgerunner-cyclone-universal-dots")) return;
  if (hostname === "shop.x-raypad.com" && [
    "/shop/x-raypad-obsidian-pro-air-u-pe-universal-dot-mouse-skates-less-noise/",
    "/shop/obsidian-diy-mouse-skates-universal-0-8mm-ptfe-dots/",
    "/shop/obsidian-air-diy-mouse-skates-universal-dots/",
    "/shop/x-raypad-obsidian-air-diy-mouse-skates-universal-d6-0mm-dots-quiet-control/",
    "/shop/jade-diy-mouse-skates-universal-0-8mm-ptfe-dots/",
    "/shop/xraypad-jade-air-diy-mouse-skates-universal-dots-green-dots/",
  ].includes(pathname)) return;
  if (hostname === "us.maxgaming.com" && pathname.endsWith("/jade-air-mouse-skates-universal-donuts")) return;
  if (hostname === "esptiger.com" && pathname.endsWith("/arc-1-ptfe-skates-razer-deathadder")) return;
  return href;
}

function SourceListItem({ source }: { source: MouseSkateSource }) {
  const safeUrl = skateSourceUrl(source.url);
  const group = getMouseSkateSourceGroup(source.type);
  const badgeClass =
    group === "review"
      ? "border-[var(--fit-good-border)] bg-[var(--fit-good-bg)] text-[var(--fit-good-fg)]"
      : group === "community"
        ? "border-brand/35 bg-[color:color-mix(in_srgb,var(--brand)_10%,transparent)] text-foreground"
        : "border-border bg-muted/40 text-muted-foreground";

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span
          className={cn(
            "inline-flex rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none",
            badgeClass,
          )}
        >
          {formatMouseSkateSourceType(source.type)}
        </span>
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-brand-hover hover:text-brand-hover"
          >
            <span>{source.label}</span>
            <ExternalLink className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
          </a>
        ) : (
          <span className="font-medium text-foreground">{source.label}</span>
        )}
        {source.accessedAt ? (
          <span className="ml-auto font-mono text-[11px] text-muted-foreground">
            Checked {source.accessedAt}
          </span>
        ) : null}
      </div>
      {source.note ? (
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{source.note}</p>
      ) : null}
      {source.testingConditions ? (
        <TestingConditionsRow conditions={source.testingConditions} />
      ) : null}
    </li>
  );
}

function TestingConditionsRow({
  conditions,
}: {
  conditions: NonNullable<MouseSkateSource["testingConditions"]>;
}) {
  const chips = [
    conditions.pad ? `Pad: ${conditions.pad}` : null,
    conditions.surfaceType ? `Surface: ${conditions.surfaceType}` : null,
    conditions.mouse ? `Mouse: ${conditions.mouse}` : null,
    typeof conditions.dotCount === "number" ? `${conditions.dotCount} dots` : null,
    conditions.duration ? `Duration: ${conditions.duration}` : null,
    conditions.disclosure ? `Disclosure: ${conditions.disclosure}` : null,
  ].filter((item): item is string => Boolean(item));

  if (chips.length === 0) return null;

  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip}
          className="rounded border border-border/80 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

function buildConstructionRows(skate: MouseSkate): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [];
  const edge = formatMouseSkateEdgeProfile(skate.construction?.edgeProfile);

  if (skate.materialDetail) {
    rows.push({ label: "Material detail", value: skate.materialDetail });
  }
  if (edge) {
    rows.push({ label: "Edge profile", value: edge });
  }
  if (skate.construction?.dampingLayer) {
    rows.push({ label: "Damping layer", value: skate.construction.dampingLayer });
  }
  if (skate.construction?.coreReinforcement) {
    rows.push({
      label: "Core reinforcement",
      value: skate.construction.coreReinforcement,
    });
  }
  if (skate.construction?.surfaceFinish) {
    const finish = skate.construction.surfaceFinish.trim();
    rows.push({
      label: "Surface finish",
      value: finish.charAt(0).toUpperCase() + finish.slice(1),
    });
  }
  if (typeof skate.construction?.layers === "number") {
    rows.push({ label: "Layer count", value: `${skate.construction.layers} layers` });
  }
  if (typeof skate.construction?.protectiveFilm === "boolean") {
    rows.push({
      label: "Protective film",
      value: skate.construction.protectiveFilm ? "Yes (remove before use)" : "No",
    });
  }
  if (skate.construction?.notes) {
    rows.push({ label: "Construction notes", value: skate.construction.notes });
  }
  if (skate.specs?.packagingNotes) {
    rows.push({ label: "Packaging", value: skate.specs.packagingNotes });
  }
  if (skate.specs?.officialDescription) {
    rows.push({ label: "Official summary", value: skate.specs.officialDescription });
  }

  return rows;
}

function buildSkateFaqs(skate: MouseSkate) {
  const fullName = getMouseSkateFullName(skate);
  const material = formatMouseSkateMaterial(skate.material);
  const glassFit = getMouseSkateEffectiveSurfaceFit(skate, "glass");
  const clothFit = getMouseSkateEffectiveSurfaceFit(skate, "cloth");
  const dims = getMouseSkateDimensionsSummary(skate);

  return [
    {
      q: `Are ${fullName} suitable for glass mousepads?`,
      a: skate.performanceProfile?.glassSuitability
        ? `${skate.performanceProfile.glassSuitability}${
            glassFit ? ` (Glass fit: ${glassFit}.)` : ""
          }`
        : glassFit
          ? `${fullName} are listed as ${glassFit} for glass mousepads based on verified specifications.`
          : `Glass mousepad suitability for ${fullName} has not been verified yet.`,
    },
    {
      q: `What material and shape are ${fullName}?`,
      a: skate.material
        ? `${fullName} use ${material}${
            skate.materialDetail ? ` (${skate.materialDetail})` : ""
          }${skate.shape ? ` in a ${formatMouseSkateShape(skate.shape).toLowerCase()} format` : ""}${
            dims.compact ? ` (${dims.compact})` : ""
          }.`
        : `The exact contact material for ${fullName} has not been disclosed or verified yet.${
            skate.notes ? ` ${skate.notes}` : ""
          }`,
    },
    {
      q: `How do ${fullName} perform on cloth pads?`,
      a: skate.performanceProfile?.clothSuitability
        ? `${skate.performanceProfile.clothSuitability}${
            clothFit ? ` (Cloth fit: ${clothFit}.)` : ""
          }`
        : clothFit
          ? `${fullName} are listed as ${clothFit} for cloth mousepads.`
          : `Cloth pad behavior for ${fullName} has not been verified yet.`,
    },
    {
      q: `Who should consider ${fullName}?`,
      a:
        (skate.bestFor ?? []).length > 0 || (skate.avoidIf ?? []).length > 0
          ? `${
              (skate.bestFor ?? []).length > 0
                ? `Best suited for: ${(skate.bestFor ?? []).join("; ")}. `
                : ""
            }${
              (skate.avoidIf ?? []).length > 0
                ? `Watch out for: ${(skate.avoidIf ?? []).join("; ")}.`
                : ""
            }`.trim()
          : `Compare ${fullName} side by side with verified alternatives before deciding.`,
    },
  ];
}
