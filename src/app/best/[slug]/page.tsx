import { EditorialNote } from "@/components/editorial-note";
import { NextSteps } from "@/components/next-steps";
import type { Metadata } from "next";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";

import { BestCatalogGuide } from "@/components/best/best-catalog-guide";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MetricCell } from "@/components/data-display";
import { JsonLd } from "@/components/json-ld";
import { AiDefinition, AiFaq, AiSpecTable } from "@/components/seo/ai-blocks";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { getEditorialBestPage } from "@/lib/best-page-guides";
import {
    getBestPageIemPicks,
    getBestPageSkatePicks,
} from "@/lib/best-pages";
import {
    getBestPagePicksForDisplay,
    getBestPageFaqs,
    getBestPageSeoCopy,
} from "@/lib/seo-page-copy";
import {
    formatEnvironmentLabel,
    formatFeelLabel,
    formatMousepadValue,
    getMousepadFullName,
} from "@/lib/mousepads";
import {
    buildCollectionJsonLd,
    buildFaqJsonLd,
    buildItemListJsonLd,
    buildMetadata,
    seoKeywords,
} from "@/lib/seo";
import {
    getPublicBestPageBySlug,
    getPublicBestPageSlugs,
} from "@/server/catalog/best-pages";
import { getPublicMouseSkates } from "@/server/catalog/accessories";
import { getPublicIems } from "@/server/catalog/iems";
import { getPublicPads } from "@/server/catalog/pads";
import { CheckPriceButton } from "@/components/affiliates/check-price-button";
import { listActiveOffersByType, listActiveOffersByTypes } from "@/server/affiliates/repo";
import { affiliateProductKey, padAffiliateProductType } from "@/lib/affiliates/types";
import type { PublicAffiliateOffer } from "@/lib/affiliates/types";

export const revalidate = 86400;

type Props = {
    params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
    return (await getPublicBestPageSlugs()).map((slug) => ({
        slug,
    }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const page = await getPublicBestPageBySlug(slug);

    if (!page) {
        notFound();
    }

    const editorial = getEditorialBestPage(page.slug);
    if (editorial) {
        return buildMetadata({
            title: editorial.seoTitle,
            description: editorial.seoDescription,
            path: `/best/${page.slug}`,
            keywords: [
                ...page.keywords,
                ...editorial.keywords,
                ...seoKeywords.bestLists,
                ...seoKeywords.questions,
            ],
        });
    }

    if (page.productType === "iem" || page.productType === "mouse-skate") {
        return buildMetadata({
            title: page.title,
            description: page.description,
            path: `/best/${page.slug}`,
            keywords: [
                ...page.keywords,
                ...seoKeywords.bestLists,
                ...seoKeywords.questions,
            ],
        });
    }

    const picks = getBestPagePicksForDisplay(page, await getPublicPads());
    const seo = getBestPageSeoCopy(page, picks);

    return buildMetadata({
        title: seo.title,
        description: seo.description,
        path: `/best/${page.slug}`,
        keywords: [
            ...page.keywords,
            ...seoKeywords.bestLists,
            ...seoKeywords.questions,
            "best gaming mousepads",
            "fps mousepad guide",
            `best ${page.badge.toLowerCase()} mousepads`,
            `best ${page.badge.toLowerCase()} mousepad`,
            `best mousepads for ${page.badge.toLowerCase()}`,
            `${page.badge.toLowerCase()} mousepad india`,
        ],
    });
}

export default async function BestMousepadsPage({ params }: Props) {
    const { slug } = await params;
    const page = await getPublicBestPageBySlug(slug);

    if (!page) {
        notFound();
    }

    if (page.productType === "iem") {
        const [iems, offersByProduct] = await Promise.all([
            getPublicIems(),
            listActiveOffersByType("iem"),
        ]);
        const picks = getBestPageIemPicks(page, iems);
        const editorial = getEditorialBestPage(page.slug);
        return (
            <BestCatalogGuide
                page={page}
                productType="iem"
                picks={picks}
                faqs={editorial?.faqs ?? getBestFaqs(page.title, page.badge, page.thesis)}
                offersByProduct={offersByProduct}
            />
        );
    }

    if (page.productType === "mouse-skate") {
        const [skates, offersByProduct] = await Promise.all([
            getPublicMouseSkates(),
            listActiveOffersByType("skate"),
        ]);
        const picks = getBestPageSkatePicks(page, skates);
        const editorial = getEditorialBestPage(page.slug);
        return (
            <BestCatalogGuide
                page={page}
                productType="mouse-skate"
                picks={picks}
                faqs={editorial?.faqs ?? getBestFaqs(page.title, page.badge, page.thesis)}
                offersByProduct={offersByProduct}
            />
        );
    }

    const [pads, offersByProduct] = await Promise.all([
        getPublicPads(),
        listActiveOffersByTypes(["mousepad", "glasspad"]),
    ]);
    const picks = getBestPagePicksForDisplay(page, pads);
    const topPick = picks[0]?.mousepad;
    const editorial = getEditorialBestPage(page.slug);
    const bestFaqs = editorial?.faqs ?? getBestPageFaqs(page, picks);
    const seo = editorial
        ? { title: editorial.seoTitle, description: editorial.seoDescription }
        : getBestPageSeoCopy(page, picks);

    return (
        <main className="min-h-screen bg-background text-foreground">
            <JsonLd data={buildFaqJsonLd(bestFaqs)} />
            <JsonLd
                data={buildCollectionJsonLd({
                    name: seo.title,
                    description: seo.description,
                    path: `/best/${page.slug}`,
                    itemCount: picks.length,
                })}
            />
            <JsonLd
                data={buildItemListJsonLd({
                    name: page.title,
                    description: page.description,
                    path: `/best/${page.slug}`,
                    items: picks.map((pick) => ({
                        name: getMousepadFullName(pick.mousepad),
                        url: `/mousepads/${pick.mousepad.slug}`,
                    })),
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
                                <Badge className="text-black">
                                    {page.badge}
                                </Badge>
                                <Badge variant="outline">Best mousepads</Badge>
                                <Badge variant="outline">
                                    {picks.length} picks
                                </Badge>
                            </div>

                            <p className="compact-label mt-5">
                                {page.eyebrow}
                            </p>

                            <h1 className="page-title mt-4">
                                {page.slug === "glasspads"
                                    ? "Best Glass Mousepads"
                                    : page.slug === "valorant-mousepads"
                                      ? "Best Mousepads for VALORANT"
                                      : page.title}
                            </h1>
<EditorialNote createdAt={page.createdAt} updatedAt={page.updatedAt} />

                            <div className="mt-6 flex flex-wrap gap-3">
                                <Button asChild>
                                    <Link href="#picks">
                                        See the picks
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                                <Button variant="outline" asChild>
                                    <Link href="/mousepads/compare/universal">
                                        Compare these pads
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        {topPick ? (
                            <aside className="border-l border-border pl-6">
                                <p className="compact-label">
                                    First pick
                                </p>
                                <h2 className="panel-title mt-3">
                                    {getMousepadFullName(topPick)}
                                </h2>
                                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                                    {picks[0].reason}
                                </p>
                                <div className="mt-6 grid grid-cols-2 gap-3">
                                    <MiniStat
                                        label="Control"
                                        value={formatFeelLabel(
                                            topPick.feel.control,
                                            "control",
                                        )}
                                    />
                                    <MiniStat
                                        label="Glide"
                                        value={formatFeelLabel(
                                            topPick.feel.speed,
                                            "speed",
                                        )}
                                    />
                                    <MiniStat
                                        label="Humidity"
                                        value={formatEnvironmentLabel(
                                            topPick.environment
                                                .humidityResistance,
                                        )}
                                    />
                                    <MiniStat
                                        label="Corrections"
                                        value={formatFeelLabel(
                                            topPick.feel.microAdjustments,
                                            "microAdjustments",
                                        )}
                                    />
                                </div>
                            </aside>
                        ) : null}
                    </div>
                </div>
            </section>

            <section className="page-section space-y-6">
                <AiDefinition
                    heading={
                        page.slug === "glasspads"
                            ? "What is the best glass mousepad?"
                            : page.slug === "valorant-mousepads"
                              ? "What is the best mousepad for VALORANT?"
                              : `What is the best mousepad for ${page.badge}?`
                    }
                    definition={`${page.description} ${page.thesis}${
                        page.slug === "speed-mousepads" &&
                        picks.some((pick) => pick.mousepad.category === "glass")
                            ? " This ranking also lists the fastest community-backed glasspads in the catalog for players who want a hard-surface speed option."
                            : ""
                    }`}
                    bottomLine={`${picks[0] ? `${getMousepadFullName(picks[0].mousepad)} is the safest default (${picks[0].bestFor})` : page.thesis}`}
                />
                <AiSpecTable
                    heading={`${page.title}: picks at a glance`}
                    rows={picks.map((pick, index) => ({
                        feature: `#${index + 1} ${getMousepadFullName(pick.mousepad)}`,
                        value: `${pick.reason} Best for: ${pick.bestFor}`,
                    }))}
                />
                <AiFaq items={bestFaqs} />
            </section>

            <section
                id="picks"
                className="page-section scroll-mt-24 soft-divider-top"
            >
                <div className="max-w-4xl">
                    <Badge variant="outline">Curated shortlist</Badge>
                    <h2 className="section-title mt-4">
                        The picks that fit the story.
                    </h2>
                    <p className="body-copy mt-4 max-w-2xl">
                        These are selected from the tracked FragBasic database
                        and ranked for the page theme, not by brand hype or raw
                        spec sheet numbers.
                    </p>
                </div>

                <div className="mt-10 soft-panel">
                    {picks.map((pick, index) => (
                        <PickRow
                            key={pick.slug}
                            pick={pick}
                            index={index}
                            offers={offersByProduct[affiliateProductKey(padAffiliateProductType(pick.mousepad.category), pick.slug)]}
                        />
                    ))}
                </div>
            </section>

            <NextSteps
                title="After this shortlist"
                links={[
                    {
                        label: "Compare the top picks",
                        href: picks.length >= 2
                            ? `/mousepads/compare/universal?pads=${picks.slice(0, 3).map((pick) => pick.slug).join(",")}`
                            : "/mousepads/compare/universal",
                        description: "Open Universal Compare with the leading pads from this list.",
                    },
                    {
                        label: "Other best lists",
                        href: "/best",
                        description: "See control, speed, glass, CS2, and humidity-focused shortlists.",
                    },
                    {
                        label: "Pair it with these skates",
                        href: "/accessories/mouse-skates",
                        description: "Match skate material and shape to the pad surface you choose.",
                    },
                    {
                        label: "Take the 30-second finder",
                        href: "/mousepads/finder",
                        description: "Answer a few feel questions and get three matching pads.",
                    },
                ]}
            />

            <section className="page-section border-t border-border">
                <EditorialNote createdAt={page.createdAt} updatedAt={page.updatedAt} variant="details" />
            </section>
        </main>
    );
}

function PickRow({
    pick,
    index,
    offers,
}: {
    pick: ReturnType<typeof getBestPagePicksForDisplay>[number];
    index: number;
    offers?: PublicAffiliateOffer[];
}) {
    const pad = pick.mousepad;

    return (
        <article className="grid gap-5 px-4 py-5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] last:shadow-none lg:grid-cols-[72px_180px_1fr_360px] lg:items-center">
            <div>
                <Badge className="text-black">#{index + 1}</Badge>
            <p className="compact-label mt-3 font-mono">
                {pick.label}
            </p>
            </div>

            <Link
                href={`/mousepads/${pad.slug}`}
                className="relative block aspect-[4/3] overflow-hidden bg-background/70 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_5%,transparent)]"
            >
                <Image
                    src={pad.images.main}
                    alt={getMousepadFullName(pad)}
                    fill
                    sizes="180px"
                    className="object-contain p-4"
                />
            </Link>

            <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                        {formatMousepadValue(pad.category)}
                    </Badge>
                    <Badge variant="outline">{formatMousepadValue(pad.surface)}</Badge>
                </div>

                <Link
                    href={`/mousepads/${pad.slug}`}
                    className="panel-title mt-3 block text-foreground hover:text-primary"
                >
                    {getMousepadFullName(pad)}
                </Link>

                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {pick.reason}
                </p>

                <p className="mt-3 text-sm leading-6 text-foreground">
                    <span className="font-semibold">Best for: </span>
                    {pick.bestFor}
                </p>
                <div className="mt-3">
                    <CheckPriceButton offers={offers} />
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <MetricCell
                    label="Stopping power"
                    hint={formatFeelLabel(pad.feel.stoppingPower, "stoppingPower")}
                    value={pad.feel.stoppingPower}
                />
                <MetricCell
                    label="Glide"
                    hint={formatFeelLabel(pad.feel.speed, "speed")}
                    value={pad.feel.speed}
                    tone="alt"
                />
                <MetricCell
                    label="Micro-adjustments"
                    hint={formatFeelLabel(
                        pad.feel.microAdjustments,
                        "microAdjustments",
                    )}
                    value={pad.feel.microAdjustments}
                    tone="muted"
                />
                <MetricCell
                    label="Humidity"
                    hint={formatEnvironmentLabel(
                        pad.environment.humidityResistance,
                    )}
                    value={pad.environment.humidityResistance}
                />
            </div>
        </article>
    );
}

function getBestFaqs(title: string, badge: string, thesis: string) {
    return [
        {
            q: `What is the best mousepad for ${badge}?`,
            a: `${title} picks balance stopping power, micro-adjustments, and comfort. ${thesis}`,
        },
        {
            q: `Should I pick control or speed for ${badge}?`,
            a: `Pick control if you overflick or hold angles; pick balanced-control if you clear wide or track fast. The picks table above lists which pads suit each style.`,
        },
        {
            q: `How were these ${badge} picks chosen?`,
            a: `Picks are ranked from the tracked FragBasic database for the page theme — feel data and FPS use case, not brand hype. Each pick lists best-for and reasoning.`,
        },
        {
            q: `What if I play in a humid room?`,
            a: `Check the humidity rating on each pick's review page. High humidity resistance matters more than the broad control/speed label for sweaty hands.`,
        },
    ];
}

function MiniStat({ label, value }: { label: string; value: string }) {
    return (
        <div className="pt-3 soft-divider-top">
            <p className="compact-label">
                {label}
            </p>
            <p className="mt-1 text-base font-semibold leading-6">{value}</p>
        </div>
    );
}
