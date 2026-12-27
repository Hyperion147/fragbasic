import type { Metadata } from "next";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import {
    ArrowRight,
    Crosshair,
    Gauge,
    Headphones,
    IndianRupee,
    Mouse,
    Shield,
    Sparkles,
    Target,
    ThermometerSun,
    Zap,
} from "lucide-react";

import { MouseSkateMedia } from "@/components/accessories/mouse-skates/mouse-skate-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { getBestPageProductType } from "@/lib/best-page-guides";
import {
    getBestPageIemPicks,
    getBestPagePicks,
    getBestPageSkatePicks,
} from "@/lib/best-pages";
import { getIemFullName } from "@/lib/iems";
import { getMousepadFullName } from "@/lib/mousepads";
import { buildCollectionJsonLd, buildMetadata, seoKeywords } from "@/lib/seo";
import { getPublicMouseSkates } from "@/server/catalog/accessories";
import { getPublicBestPages, type PublicBestPage } from "@/server/catalog/best-pages";
import { getPublicIems } from "@/server/catalog/iems";
import { getPublicPads } from "@/server/catalog/pads";
import type { MouseSkate } from "@/types/accessory";
import type { Iem } from "@/types/iem";
import type { Mousepad } from "@/types/mousepad";

export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
    title: `Best FPS Gear Guides 2026`,
    description:
        "Best FPS mousepads, mouse skates, and gaming IEMs for 2026, including CS2 pads and India budget IEMs ranked from the live FragBasic catalog.",
    path: "/best",
    keywords: [
        ...seoKeywords.bestLists,
        ...seoKeywords.mousepads,
        ...seoKeywords.iems,
        ...seoKeywords.skates,
        ...seoKeywords.games,
        ...seoKeywords.questions,
    ],
});

const pageIcons: Record<string, typeof Sparkles> = {
    "control-mousepads": Shield,
    "speed-mousepads": Zap,
    "valorant-mousepads": Crosshair,
    "cs2-mousepads": Target,
    glasspads: Sparkles,
    "humidity-resistant-mousepads": ThermometerSun,
    "mouse-skates": Mouse,
    "gaming-iems": Headphones,
    "budget-iems-india": IndianRupee,
};

const pageTone: Record<string, string> = {
    "control-mousepads": "Brake feel",
    "speed-mousepads": "Fast glide",
    "valorant-mousepads": "Tac precision",
    "cs2-mousepads": "Rifle control",
    glasspads: "Hard surface",
    "humidity-resistant-mousepads": "Climate stable",
    "mouse-skates": "Pad match",
    "gaming-iems": "FPS imaging",
    "budget-iems-india": "India budget",
};

type Catalogs = {
    mousepads: Mousepad[];
    iems: Iem[];
    skates: MouseSkate[];
};

function firstPick(page: PublicBestPage, catalogs: Catalogs) {
    const productType = getBestPageProductType(page);
    if (productType === "iem") {
        const pick = getBestPageIemPicks(page, catalogs.iems)[0];
        return pick
            ? {
                name: getIemFullName(pick.iem),
                href: `/iems/${pick.iem.slug}`,
                image: pick.iem.images.main,
                skate: null,
            }
            : null;
    }
    if (productType === "mouse-skate") {
        const pick = getBestPageSkatePicks(page, catalogs.skates)[0];
        return pick
            ? {
                name: `${pick.skate.brand} ${pick.skate.name}`,
                href: `/accessories/mouse-skates/${pick.skate.slug}`,
                image: null,
                skate: pick.skate,
            }
            : null;
    }
    const pick = getBestPagePicks(page, catalogs.mousepads)[0];
    return pick
        ? {
            name: getMousepadFullName(pick.mousepad),
            href: `/mousepads/${pick.mousepad.slug}`,
            image: pick.mousepad.images.main,
            skate: null,
        }
        : null;
}

export default async function BestPage() {
    const [pages, mousepads, iems, skates] = await Promise.all([
        getPublicBestPages(),
        getPublicPads(),
        getPublicIems(),
        getPublicMouseSkates(),
    ]);
    const catalogs = { mousepads, iems, skates };
    const featured = pages.slice(0, 3).map((page) => ({
        page,
        pick: firstPick(page, catalogs),
    }));

    return (
        <main className="min-h-screen bg-background text-foreground">
            <JsonLd
                data={buildCollectionJsonLd({
                    name: "FragBasic Best Gear Guides",
                    description:
                        "Best-pick guides for FPS mousepads, mouse skates, and gaming IEMs, ranked from the FragBasic catalog.",
                    path: "/best",
                    itemCount: pages.length,
                })}
            />
            <section className="relative overflow-hidden border-b border-border">
                <div className="absolute inset-x-0 top-0 h-px bg-[color:var(--brand-hover)] shadow-[0_0_28px_var(--brand-glow)]" />
                <div className="page-hero">
                    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,0.58fr)] lg:items-end">
                        <div className="max-w-5xl">
                            <SiteBreadcrumbs
                                items={[
                                    { label: "Home", href: "/" },
                                    { label: "Best" },
                                ]}
                            />
                            <div className="flex flex-wrap gap-2">
                                <Badge className="text-black">Best picks</Badge>
                                <Badge variant="outline">{pages.length} guide paths</Badge>
                                <Badge variant="outline">FPS focused</Badge>
                            </div>

                            <h1 className="page-title mt-5">
                                Find the right kind of best.
                            </h1>

                            <p className="body-copy mt-5 max-w-3xl">
                                Gear is only best after you know what it needs to
                                solve: stopping, tracking, skate-to-pad match,
                                FPS imaging, or an India budget. Start with the
                                problem, then pick the product.
                            </p>

                            <div className="mt-6 flex flex-wrap gap-3">
                                <Button asChild>
                                    <Link href="/mousepads/compare/universal">
                                        Visit Universal Compare
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="relative min-h-[320px] overflow-hidden soft-panel p-5">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="compact-label">
                                        Current routes
                                    </p>
                                    <p className="mt-2 text-2xl font-semibold">
                                        {pages.length}
                                    </p>
                                </div>
                                <Gauge className="size-9 text-primary" />
                            </div>

                            <div className="mt-8 grid gap-3">
                                {featured.map(({ page, pick }, index) => (
                                    <Link
                                        key={page.slug}
                                        href={`/best/${page.slug}`}
                                        className="group grid grid-cols-[72px_1fr_auto] items-center gap-4 soft-surface p-3 transition-colors hover:bg-background/90"
                                    >
                                        <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-card">
                                            {pick?.skate ? (
                                                <MouseSkateMedia skate={pick.skate} size="sm" />
                                            ) : pick?.image ? (
                                                <Image
                                                    src={pick.image}
                                                    alt={pick.name}
                                                    fill
                                                    sizes="72px"
                                                    className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : null}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="compact-label">
                                                {String(index + 1).padStart(2, "0")}
                                            </p>
                                            <p className="truncate text-sm font-semibold text-foreground">
                                                {page.title}
                                            </p>
                                        </div>
                                        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section
                id="guides"
                className="page-section"
            >
                <div className="max-w-4xl">
                    <Badge variant="outline">Choose a lane</Badge>
                    <h2 className="section-title mt-4">
                        {pages.length} shortlists, {pages.length} different reasons to care.
                    </h2>
                </div>

                <div className="mt-10 soft-panel">
                    {pages.map((page, index) => {
                        const Icon = pageIcons[page.slug] ?? Sparkles;
                        const pick = firstPick(page, catalogs);

                        return (
                            <Link
                                key={page.slug}
                                href={`/best/${page.slug}`}
                                className="group grid gap-4 px-4 py-4 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] transition-colors last:shadow-none hover:bg-foreground/[0.035] md:grid-cols-[72px_1fr_180px_260px_auto] md:items-center"
                            >
                                <div className="flex items-center gap-3 md:block">
                                    <span className="flex size-10 items-center justify-center bg-background/80 text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
                                        <Icon className="size-5" />
                                    </span>
                                    <p className="compact-label font-mono md:mt-2">
                                        {String(index + 1).padStart(2, "0")}
                                    </p>
                                </div>

                                <div className="min-w-0">
                                    <h3 className="panel-title">
                                        {page.title}
                                    </h3>
                                    <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">
                                        {page.hero}
                                    </p>
                                </div>

                                <Badge variant="outline" className="w-fit">
                                    {pageTone[page.slug] ?? page.badge}
                                </Badge>

                                <div className="min-w-0">
                                    <p className="compact-label">
                                        First pick
                                    </p>
                                    <p className="mt-1 truncate text-sm font-medium">
                                        {pick ? pick.name : "Open shortlist"}
                                    </p>
                                </div>

                                <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                            </Link>
                        );
                    })}
                </div>
            </section>
        </main>
    );
}
