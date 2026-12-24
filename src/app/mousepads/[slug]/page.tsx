import { RegionalPrice } from "@/components/regional-price";
import { indiaOffer, indiaPriceNote, storeLinks } from "@/lib/pricing/prices";
import { EditorialNote } from "@/components/editorial-note";
import { safeExternalUrl } from "@/lib/validation/catalog";
import type { Metadata } from "next";
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleOff,
  Dot,
  Grid2x2,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { ClientShareButton } from "@/components/ClientShareButton"
import { JsonLd } from "@/components/json-ld"
import { AiDefinition, AiFaq, AiSpecTable } from "@/components/seo/ai-blocks"
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs"

import { getRelatedComparisons } from "@/lib/comparisons"
import { getBrandName } from "@/lib/brands"
import {
  formatEnvironmentLabel,
  formatFeelLabel,
  getMousepadFullName,
} from "@/lib/mousepads"
import { formatControlPhrase, formatValue } from "@/lib/utils/format"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MousepadFeelChart } from "@/components/mousepads/mousepad-feel-chart"
import { MousepadSpecGrid } from "@/components/mousepads/mousepad-spec-grid"
import { MousepadImageGallery } from "@/components/mousepads/mousepad-image-gallery"
import { AddPadToCompareButton } from "@/components/compare/add-to-compare-button"
import { NextSteps } from "@/components/next-steps"
import {
  RelatedAlternatives,
  type RelatedAlternativeGroup,
} from "@/components/mousepads/related-alternatives"
import type { Mousepad } from "@/types/mousepad"
import {
  buildFaqJsonLd,
  buildProductJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import { getPublicComparisons } from "@/server/catalog/comparisons";
import {
  getPublicPadBySlug,
  getPublicPadSlugs,
  getPublicPads,
} from "@/server/catalog/pads";
import { WhereToBuy } from "@/components/affiliates/where-to-buy";
import { listActiveOffersForProduct } from "@/server/affiliates/repo";

export const revalidate = 300;

type PageProps = {
  params: Promise<{
    slug: string
  }>
}

export async function generateStaticParams() {
  return (await getPublicPadSlugs()).map((slug) => ({
    slug,
  }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const pad = await getPublicPadBySlug(slug)

  if (!pad) {
    notFound()
  }

  return buildMetadata({
    title: `${getMousepadFullName(pad)} Review & Specs`,
    description: pad.communityConsensus.summary,
    path: `/mousepads/${pad.slug}`,
    keywords: [
      ...seoKeywords.mousepads,
      ...(pad.category === "glass" ? seoKeywords.glasspads : []),
      `${pad.brand} ${pad.name}`,
      `${pad.brand} ${pad.name} review`,
      `${pad.brand} ${pad.name} specs`,
      `${pad.brand} ${pad.name} mousepad`,
      `${pad.name} mousepad`,
      `${pad.name} review`,
      `${pad.name} specs`,
      `${pad.name} price in india`,
      `${pad.name} vs`,
      `${pad.name} vs artisan zero`,
      `is ${pad.name} good for valorant`,
      `is ${pad.name} good for cs2`,
      `is ${pad.name} good for fps`,
      `${pad.brand} mousepad`,
      `${pad.brand} mousepad india`,
      `${pad.brand} ${pad.name} review reddit`,
      `${pad.name} speed`,
      `${pad.name} control`,
      `${pad.name} humidity`,
    ],
    image: pad.images.main,
  })
}

export default async function MousepadPage({ params }: PageProps) {
  const { slug } = await params
  const [allMousepads, comparisons, offers] = await Promise.all([
    getPublicPads(),
    getPublicComparisons(),
    listActiveOffersForProduct("mousepad", slug),
  ])
  const pad = allMousepads.find((mousepad) => mousepad.slug === slug)

  if (!pad) notFound()

  const relatedComparisons = getRelatedComparisons(pad.slug, comparisons)
  const relatedAlternativeGroups = getRelatedAlternativeGroups(
    pad,
    allMousepads
  )
  const publishedComparison = relatedComparisons[0]
  const productDescription = getHeroSummary(pad)

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildProductJsonLd({
          name: `${pad.brand} ${pad.name}`,
          description: productDescription,
          path: `/mousepads/${pad.slug}`,
          image: pad.images.main,
          brand: pad.brand,
          ...indiaOffer(`pad/${pad.slug}`),
          category: `${formatValue(pad.category)} mousepad`,
          review: {
            name: `${pad.brand} ${pad.name} review`,
            body: productDescription,
            author: "FragBasic",
            authorUrl: "https://fragbasic.fun/editorial-policy#who",
            positiveNotes: pad.communityConsensus.strengths,
            negativeNotes: pad.communityConsensus.weaknesses,
          },
        })}
      />
      <JsonLd data={buildFaqJsonLd(getAiFaqs(pad))} />
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="mx-auto max-w-7xl grid gap-8 md:grid-cols-[1.05fr_0.95fr]">
            <div className="order-2 space-y-6 md:order-1">
              <SiteBreadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Mousepads", href: "/mousepads" },
                  { label: `${pad.brand} ${pad.name}` },
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <Badge className="text-black">{formatValue(pad.category)}</Badge>
                <Badge variant="outline">{formatValue(pad.softness)}</Badge>
                <Badge variant="outline">{formatValue(pad.surface)}</Badge>
                {pad.category === "glass" && pad.glassSurfaceFinish ? (
                  <Badge variant="outline" className="border-sky-300/70 bg-sky-200/10 text-sky-100">
                    {pad.glassSurfaceFinish === "unknown"
                      ? "Finish unknown"
                      : `${formatValue(pad.glassSurfaceFinish)} glass`}
                  </Badge>
                ) : null}
                <Badge variant="outline">{formatValue(pad.base)} base</Badge>
                <Badge variant="outline">{pad.sources.length} sources</Badge>
              </div>

              <div>
                <p className="compact-label">
                  {getBrandName(pad.brand)}
                </p>

                <h1 className="page-title mt-3 max-w-4xl">
                  {getMousepadFullName(pad)}
                </h1>
<EditorialNote createdAt={pad.createdAt} updatedAt={pad.updatedAt} tested={pad.personal.tested} confidence={pad.feel.ratingConfidence} />

                <p className="body-copy mt-4 max-w-2xl">
                  {productDescription}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <HeroStat
                  label="Glide speed"
                  value={formatFeelLabel(pad.feel.speed, "speed")}
                />
                <HeroStat
                  label="Aim control"
                  value={formatFeelLabel(pad.feel.control, "control")}
                />
                <HeroStat
                  label="Stopping"
                  value={formatFeelLabel(pad.feel.stoppingPower, "stoppingPower")}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <HighlightCard
                  label="Best for"
                  value={pad.recommendedFor.games.map(formatValue).join(", ")}
                />
                <HighlightCard
                  label="Humidity fit"
                  value={`${formatEnvironmentLabel(
                    pad.environment.humidityResistance
                  )} handling`}
                />
                <HighlightCard
                  label={pad.category === "glass" ? "Glass finish" : "Price"}
                  value={
                    pad.category === "glass" && pad.glassSurfaceFinish
                      ? pad.glassSurfaceFinish === "unknown"
                        ? "Not clearly disclosed yet"
                        : `${formatValue(pad.glassSurfaceFinish)} surface`
                      : <RegionalPrice product={`pad/${pad.slug}`} inr={pad.price.inr} usd={pad.price.usd} />
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href={publishedComparison ? `/mousepads/compare/${publishedComparison.slug}` : "/mousepads/compare"}>
                    {publishedComparison ? "Read comparison" : "Browse comparisons"}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>

                <Button variant="outline" asChild>
                  <Link href="/mousepads">
                    <Grid2x2 className="size-4" />
                    Browse all pads
                  </Link>
                </Button>

                <ClientShareButton href={`/mousepads/${pad.slug}`} label="Share pad" iconOnly />
                <AddPadToCompareButton slug={pad.slug} />
              </div>
            </div>

            <Card className="order-1 overflow-hidden border-border bg-card/95 p-5 shadow-lg shadow-black/10 md:order-2">
              <MousepadImageGallery
                brand={pad.brand}
                name={pad.name}
                image={pad.images.main}
              />
            </Card>
          </div>
        </div>
      </section>

      <div className="page-section">
        <div className="mx-auto max-w-7xl space-y-6">
          <AiDefinition
            heading={`What is ${getMousepadFullName(pad)}?`}
            definition={productDescription}
            bottomLine={getBottomLine(pad)}
          />
          <AiSpecTable
            heading={`${getMousepadFullName(pad)} specs at a glance`}
            rows={getAiSpecRows(pad)}
          />
          <AiFaq items={getAiFaqs(pad)} />
        </div>
      </div>

      <div className="page-section">
        <div className="mx-auto max-w-7xl grid gap-6 md:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <ProductDisclosure title="Feel chart" defaultOpen>
              <MousepadFeelChart pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Specifications">
              <MousepadSpecGrid pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Surface and daily use">
              <SurfaceAndUseCard pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Community notes">
              <CommunityNotesCard pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Tested experience">
              <PersonalNotes pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Sources">
              <SourcesCard pad={pad} />
            </ProductDisclosure>
          </div>

          <aside className="space-y-6">
            <ProductDisclosure title="Recommendation" defaultOpen>
              <RecommendationCard pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Availability">
              <AvailabilityCard pad={pad} />
            </ProductDisclosure>
            <WhereToBuy offers={offers} />
            <ProductDisclosure title="Colorways">
              <ColorwaysCard pad={pad} />
            </ProductDisclosure>
            <ProductDisclosure title="Compare this pad">
              <CompareLinksCard
                pad={pad}
                comparisonSlug={publishedComparison?.slug}
                relatedCount={relatedComparisons.length}
              />
            </ProductDisclosure>
          </aside>
        </div>
      </div>

      <section className="page-section border-t border-border">
        <div className="mx-auto max-w-7xl">
          <RelatedAlternatives
            source={pad}
            groups={relatedAlternativeGroups}
            publicPads={allMousepads}
          />
        </div>
      </section>

      <NextSteps
        title="Compare next"
        links={[
          {
            label: pad.category === "glass" ? "Skates for glass pads" : "Mouse skates for this surface",
            href: pad.category === "glass" ? "/accessories/mouse-skates?surface=glass" : "/accessories/mouse-skates?surface=cloth",
            description: "Match skate material to the pad before you buy.",
          },
          {
            label: "IEMs for the same games",
            href: "/iems?sort=fps",
            description: "Pair this pad with imaging-focused IEMs for footsteps and positioning.",
          },
          {
            label: "Best lists",
            href: "/best",
            description: "See ranked pads for VALORANT, CS2, control, speed, and humidity.",
          },
          {
            label: "30-second finder",
            href: "/mousepads/finder",
            description: "Get three alternatives matched to your aim style.",
          },
        ]}
      />

      <div className="page-section border-t border-border">
        <div className="mx-auto max-w-7xl">
          <EditorialNote
            createdAt={pad.createdAt}
            updatedAt={pad.updatedAt}
            tested={pad.personal.tested}
            confidence={pad.feel.ratingConfidence}
            variant="details"
          />
        </div>
      </div>
    </main>
  )
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-border bg-card/35 px-4 py-3 backdrop-blur-sm">
      <p className="compact-label">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold leading-7 text-foreground">{value}</p>
    </div>
  )
}

function HighlightCard({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="border-l border-border bg-background/50 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-medium leading-6 text-foreground">
        {value}
      </p>
    </div>
  )
}

function ProductDisclosure({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details
      open={defaultOpen}
      className="group data-panel"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-semibold text-foreground sm:px-5">
        {title}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="p-3 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] sm:p-4">{children}</div>
    </details>
  )
}

function RecommendationCard({ pad }: { pad: Mousepad }) {
  return (
    <Card className="bg-card p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-4 text-primary" />
        <p className="text-sm text-muted-foreground">Best for</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {pad.recommendedFor.games.map((game) => (
          <Badge key={game} className="text-black">
            {formatValue(game)}
          </Badge>
        ))}
      </div>

      <div className="mt-5 space-y-3 text-sm text-muted-foreground">
        <p>
          Aim style:{" "}
          <span className="text-foreground">
            {pad.recommendedFor.aimStyles.map(formatValue).join(", ")}
          </span>
        </p>

        <p>
          Sensitivity:{" "}
          <span className="text-foreground">
            {pad.recommendedFor.sensitivity.map(formatValue).join(", ")}
          </span>
        </p>
      </div>
    </Card>
  )
}

function AvailabilityCard({ pad }: { pad: Mousepad }) {
  const stores = storeLinks(`pad/${pad.slug}`)
  return (
    <Card className="border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">Availability</p>

      <h3 className="mt-2 text-xl font-semibold">
        {formatValue(pad.availability.india)} in India
      </h3>

      <p className="mt-3 text-sm text-muted-foreground">
        <span className="text-foreground"><RegionalPrice product={`pad/${pad.slug}`} inr={pad.price.inr} usd={pad.price.usd} details /></span>
      </p>

      {stores.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {stores.map(({ label, url }) => (
            <Badge key={label} variant="outline" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer">{label}</a>
            </Badge>
          ))}
        </div>
      ) : null}

      {pad.availability.notes ? (
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {pad.availability.notes}
        </p>
      ) : null}
    </Card>
  )
}

function ColorwaysCard({ pad }: { pad: Mousepad }) {
  return (
    <Card className="border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">Colorways</p>

      <div className="mt-4 space-y-3">
        {pad.visuals.colorways.map((colorway) => (
          <div
            key={colorway.slug}
            className="flex items-center justify-between gap-3 rounded-2xl soft-surface p-3"
          >
            <div className="flex items-center gap-3">
              <span
                className="size-5 rounded-full border border-border"
                style={{ backgroundColor: colorway.color }}
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {colorway.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {colorway.available ? "Available" : "Unavailable"}
                </p>
              </div>
            </div>

            {pad.visuals.defaultColorway === colorway.slug ? (
              <Badge variant="outline">Default</Badge>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  )
}

function CompareLinksCard({
  pad,
  comparisonSlug,
  relatedCount,
}: {
  pad: Mousepad
  comparisonSlug?: string
  relatedCount: number
}) {
  return (
    <Card className="bg-card p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <p className="text-sm text-muted-foreground">Compare this pad</p>
      </div>

      <h3 className="mt-2 text-xl font-semibold">
        See where {pad.name} fits
      </h3>

      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {relatedCount > 0
          ? `${relatedCount} related comparison${relatedCount > 1 ? "s" : ""} found for this mousepad.`
          : "No direct comparisons are published yet, but you can still explore the compare hub."}
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild className="w-full">
          <Link href={comparisonSlug ? `/mousepads/compare/${comparisonSlug}` : "/mousepads/compare"}>
            {comparisonSlug ? "Open related comparison" : "Visit compare hub"}
          </Link>
        </Button>
        <AddPadToCompareButton slug={pad.slug} label="Add to compare set" />
      </div>
    </Card>
  )
}

function SurfaceAndUseCard({ pad }: { pad: Mousepad }) {
  return (
    <Card className="bg-card p-5 md:p-6">
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Use case</p>
        <h2 className="panel-title">
          What to expect day to day
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl soft-surface p-4">
          <p className="text-sm font-medium text-foreground">Texture and comfort</p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {formatValue(pad.texture.feel)} surface, {pad.texture.noiseLevel} noise,
            {formatEnvironmentLabel(pad.texture.skinComfort)} skin comfort and{" "}
            {pad.texture.sleeveFriendly ? "good sleeve compatibility." : "less sleeve-friendly behavior."}
          </p>
        </div>

        <div className="rounded-2xl soft-surface p-4">
          <p className="text-sm font-medium text-foreground">Environment fit</p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {formatEnvironmentLabel(pad.environment.humidityResistance)} humidity
            handling, {formatEnvironmentLabel(pad.environment.sweatResistance)}{" "}
            sweat handling, {formatEnvironmentLabel(pad.environment.dustHairResistance)}{" "}
            dust and hair handling, and{" "}
            {pad.environment.washable ? "washable for easier maintenance." : "not ideal for regular washing."}
          </p>
        </div>
      </div>

      {pad.avoidIf?.length ? (
        <div className="mt-6 rounded-md soft-surface p-4">
          <p className="text-sm font-medium text-foreground">Maybe skip it if</p>

          <ul className="mt-4 space-y-3">
            {pad.avoidIf.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                <CircleOff className="mt-0.5 size-4 text-destructive" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  )
}

function CommunityNotesCard({ pad }: { pad: Mousepad }) {
  const consensus = pad.communityConsensus

  return (
    <Card className="bg-card p-5 md:p-6">
      <p className="text-sm text-muted-foreground">Community Notes</p>

      <h2 className="panel-title mt-1">
        What the community says
      </h2>

      <p className="mt-4 text-sm leading-7 text-muted-foreground">
        {consensus.summary}
      </p>

      {consensus.commonComparisons?.length ? (
        <div className="mt-5">
          <p className="compact-label mb-2">
            Commonly compared to
          </p>
          <div className="flex flex-wrap gap-2">
            {consensus.commonComparisons.map((c) => (
              <Badge key={c} variant="outline" className="text-xs">
                {c}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl soft-surface p-4">
          <p className="font-medium text-foreground flex items-center gap-2">
            <Check className="size-4 text-primary" /> Strengths
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {consensus.strengths.map((strength) => (
              <li key={strength} className="flex items-start gap-2">
                • {strength}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl soft-surface p-4">
          <p className="font-medium text-foreground flex items-center gap-2">
            Weaknesses
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {consensus.weaknesses.map((weakness) => (
              <li key={weakness} className="flex items-start gap-2">
                • {weakness}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  )
}

function PersonalNotes({ pad }: { pad: Mousepad }) {
  return (
    <Card className="bg-card p-5 md:p-6">
      <p className="text-sm text-muted-foreground">Personal notes</p>

      <h2 className="panel-title mt-1">
        Tested experience
      </h2>

      <p className="mt-4 leading-7 text-muted-foreground">
        {pad.personal.notes || "Personal testing notes will be added later."}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl soft-surface p-4">
          <p className="font-medium text-foreground">Pros</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {(pad.personal.pros || []).map((pro) => (
              <li key={pro} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 text-primary" />
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl soft-surface p-4">
          <p className="font-medium text-foreground">Cons</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {(pad.personal.cons || []).map((con) => (
              <li key={con} className="flex items-start gap-2">
                <Dot className="mt-0.5 size-4 text-muted-foreground" />
                <span>{con}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  )
}

function SourcesCard({ pad }: { pad: Mousepad }) {
  return (
    <Card className="bg-card p-5 md:p-6">
      <p className="text-sm text-muted-foreground">Sources</p>

      <h2 className="panel-title mt-1">
        Where this information comes from
      </h2>

      <div className="mt-5 space-y-3">
        <p className="text-sm text-muted-foreground">
          Built from firsthand notes, community consensus, and source links for
          quick verification.
        </p>
        {pad.sources.map((source) => (
          <div
            key={`${source.label}-${source.url ?? source.type}`}
            className="rounded-2xl soft-surface p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {source.label}
                </p>
                <p className="compact-label mt-1">
                  {source.type}
                </p>
              </div>

              {safeExternalUrl(source.url) ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={safeExternalUrl(source.url) ?? "#sources"} target="_blank" rel="noreferrer">
                    Open
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function getBottomLine(pad: Mousepad) {
  if (pad.avoidIf?.length) {
    return `Check the surface and base against your preferences. Consider another option if: ${pad.avoidIf.join("; ")}.`
  }
  const games = pad.recommendedFor.games.slice(0, 2).map(formatValue).join(" and ")
  return `Choose ${pad.brand} ${pad.name} if you play ${games} and want ${formatControlPhrase(
    formatFeelLabel(pad.feel.control, "control")
  ).toLowerCase()} with ${formatEnvironmentLabel(
    pad.environment.humidityResistance
  ).toLowerCase()} humidity handling. Skip it if you want a faster tracking-first glide.`
}

function getAiSpecRows(pad: Mousepad) {
  return [
    { feature: "Category", value: `${formatValue(pad.category)} / ${formatValue(pad.surface)}` },
    {
      feature: "Speed / Control / Stopping",
      value: `${formatFeelLabel(pad.feel.speed, "speed")} glide, ${formatControlPhrase(
        formatFeelLabel(pad.feel.control, "control")
      ).toLowerCase()}, ${formatFeelLabel(
        pad.feel.stoppingPower,
        "stoppingPower"
      ).toLowerCase()} stopping power.`,
    },
    {
      feature: "Best for",
      value: `${pad.recommendedFor.games.map(formatValue).join(", ")} — ${pad.recommendedFor.aimStyles
        .map(formatValue)
        .join(", ")} aim, ${pad.recommendedFor.sensitivity.map(formatValue).join("/")} sensitivity.`,
    },
    {
      feature: "Humidity / daily use",
      value: `${formatEnvironmentLabel(pad.environment.humidityResistance)} humidity handling, ${formatValue(
        pad.texture.feel
      ).toLowerCase()} texture.`,
    },
    {
      feature: "Price",
      value: <RegionalPrice product={`pad/${pad.slug}`} inr={pad.price.inr} usd={pad.price.usd} />,
    },
  ]
}

function getAiFaqs(pad: Mousepad) {
  const fullName = `${pad.brand} ${pad.name}`
  const games = pad.recommendedFor.games.map(formatValue).join(", ")
  return [
    {
      q: `Is ${fullName} good for ${pad.recommendedFor.games.slice(0, 1).map(formatValue).join("") || "FPS"}?`,
      a: `${fullName} suits ${games} players who want ${formatControlPhrase(
        formatFeelLabel(pad.feel.control, "control")
      ).toLowerCase()}. It is listed for ${pad.recommendedFor.aimStyles
        .map(formatValue)
        .join(", ")} aim styles at ${pad.recommendedFor.sensitivity.map(formatValue).join("/")} sensitivity.`,
    },
    {
      q: `How does ${fullName} handle humidity?`,
      a: `${fullName} has ${formatEnvironmentLabel(
        pad.environment.humidityResistance
      ).toLowerCase()} humidity handling with a ${formatValue(
        pad.texture.feel
      ).toLowerCase()} texture. Humid-room players should weigh this above the broad category label.`,
    },
    {
      q: `Who should skip ${fullName}?`,
      a:
        pad.avoidIf?.[0] ??
        `Skip ${fullName} if you want maximum glide speed — this pad prioritizes control and stopping over effortless tracking.`,
    },
    {
      q: `What is the price of ${fullName} in India?`,
      a: indiaPriceNote(`pad/${pad.slug}`, pad.price.inr),
    },
  ]
}

function getHeroSummary(pad: Mousepad) {
  return pad.communityConsensus.summary
}

function getRelatedAlternativeGroups(
  pad: Mousepad,
  allMousepads: Mousepad[]
): RelatedAlternativeGroup[] {
  const related = pad.relatedAlternatives

  if (!related) {
    return []
  }

  return [
    {
      label: "Similar feeling",
      description: "Closest in overall glide, control, and use case.",
      mousepads: resolveRelatedMousepads(
        pad,
        related.similarFeeling,
        allMousepads
      ),
    },
    {
      label: "More control",
      description: "Slower or more planted options with extra stopping power.",
      mousepads: resolveRelatedMousepads(
        pad,
        related.moreControl,
        allMousepads
      ),
    },
    {
      label: "More speed",
      description: "Faster options when you want less friction and easier glide.",
      mousepads: resolveRelatedMousepads(pad, related.moreSpeed, allMousepads),
    },
  ]
}

function resolveRelatedMousepads(
  source: Mousepad,
  slugs: string[],
  allMousepads: Mousepad[]
) {
  return slugs
    .filter((slug) => slug !== source.slug)
    .map((slug) => allMousepads.find((mousepad) => mousepad.slug === slug))
    .filter((mousepad): mousepad is Mousepad => Boolean(mousepad))
}
