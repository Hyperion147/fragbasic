import type { Metadata } from "next";
import type { ComponentType } from "react";
import Link from "next/link";
import { ArrowRight, Gauge, Layers3, ShieldCheck } from "lucide-react";

import { SkateSpectrum } from "@/components/accessories/mouse-skates/skate-spectrum";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { AiFaq } from "@/components/seo/ai-blocks";
import { PopularSearches } from "@/components/seo/related-links";
import { formatMouseSkateMaterial } from "@/lib/accessories/mouse-skates";
import { mouseSkateFaqs, mouseSkateLinkGroups } from "@/lib/seo-content";
import { buildFaqJsonLd, buildMetadata, seoKeywords } from "@/lib/seo";
import { getPublicMouseSkates } from "@/server/catalog/accessories";
import type { MouseSkateMaterial } from "@/types/accessory";

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
    title: "Mouse Skates Database & Buying Guide",
    description:
        "Compare mouse skates by material, speed, control, stopping power, durability, and glasspad fit. Find the best PTFE and UHMWPE skates.",
    path: "/accessories/mouse-skates",
    keywords: [
        ...seoKeywords.skates,
        ...seoKeywords.questions,
        ...seoKeywords.comparisons,
    ],
});

const materialNotes: Array<{
    material: MouseSkateMaterial;
    title: string;
    body: string;
}> = [
    {
        material: "ptfe",
        title: "PTFE",
        body: "Fastest and smoothest feel on cloth or hybrid pads. Standard PTFE wears faster on hard surfaces, so it is usually not the first glasspad pick.",
    },
    {
        material: "hardened-ptfe",
        title: "Hardened PTFE",
        body: "More control, stopping feedback, and durability than pure speed PTFE. This is the safer middle ground for cloth, hybrid, and many glass setups.",
    },
    {
        material: "uhmwpe",
        title: "UHMWPE / U-PE",
        body: "Durability and damped control first. Xraypad uses it on Obsidian Pro Air for glass-focused, quieter, slower glide.",
    },
    {
        material: "glass",
        title: "Glass",
        body: "Very durable and very smooth on compatible cloth pads, but surface pairing matters. Avoid glass skates on glasspads.",
    },
    {
        material: "titanium",
        title: "Titanium",
        body: "A specialized durability option. Treat it as a tuning part for hard surfaces rather than a normal PTFE replacement.",
    },
];

export default async function MouseSkatesPage() {
    const skates = await getPublicMouseSkates();
    const fastSlowSkates = [...skates].sort(
        (left, right) => right.ratings.speed - left.ratings.speed,
    );
    const averageSpeed = skates.length
        ? (skates.reduce((total, skate) => total + skate.ratings.speed, 0) / skates.length).toFixed(1)
        : "0";
    const glassOptions = skates.filter((skate) => skate.surfaceFit.glass === "excellent" || skate.surfaceFit.glass === "good").length;

    return (
        <main className="min-h-screen bg-background text-foreground">
            <JsonLd data={buildFaqJsonLd(mouseSkateFaqs)} />
            <section className="relative overflow-hidden border-b border-border">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(139,92,246,0.18),transparent_28%),radial-gradient(circle_at_8%_100%,rgba(168,85,247,0.08),transparent_32%)]" />
                <div className="page-hero relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
                    <div className="max-w-4xl">
                        <SiteBreadcrumbs
                            items={[
                                { label: "Home", href: "/" },
                                { label: "Accessories" },
                                { label: "Mouse Skates" },
                            ]}
                        />
                        <div className="flex flex-wrap gap-2">
                            <Badge className="bg-sky-300 text-slate-950">
                                Accessories
                            </Badge>
                            <Badge variant="outline">
                                {skates.length} skate
                                {skates.length === 1 ? "" : "s"} tracked
                            </Badge>
                        </div>

                        <h1 className="page-title mt-5">
                            Mouse skates ranked from fast to slow.
                        </h1>
                        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                            Compare glide, control, stopping power, durability, and surface fit in one side-by-side spectrum.
                        </p>
                        <div className="mt-7 flex flex-wrap gap-3">
                            <Link
                                href="/accessories/mouse-skates/browse"
                                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_32px_rgba(139,92,246,0.24)] transition hover:bg-brand-hover"
                            >
                                Browse skates
                                <ArrowRight className="size-4" />
                            </Link>
                            <Link
                                href="/accessories/mouse-skates/compare"
                                className="inline-flex items-center gap-2 rounded-full border border-border bg-background/40 px-5 py-3 text-sm font-semibold text-foreground transition hover:border-brand/50 hover:bg-card"
                            >
                                Compare skates
                                <ArrowRight className="size-4" />
                            </Link>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-1">
                        <HeroStat icon={Gauge} label="Average speed" value={averageSpeed} />
                        <HeroStat icon={ShieldCheck} label="Glasspad picks" value={String(glassOptions)} />
                        <HeroStat icon={Layers3} label="Materials" value={String(new Set(skates.map((skate) => skate.material)).size)} />
                    </div>
                </div>
            </section>

            <section className="page-section">
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <SectionHeading eyebrow="Glide spectrum" title="Fastest to slowest" />
                    <p className="text-xs text-muted-foreground">Ranked by tested speed rating</p>
                </div>
                <SkateSpectrum skates={fastSlowSkates} />
            </section>

            <section className="page-section border-t border-border">
                <SectionHeading
                    eyebrow="Materials"
                    title="What changes feel"
                    body="Material, hardness, and thickness shape glide before shape or brand ever enters the equation."
                />
                <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                    {materialNotes.map((note) => (
                        <div
                            key={note.material}
                            className="rounded-2xl border border-border bg-card/45 p-4"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-sm font-semibold">
                                    {note.title}
                                </h2>
                                <Badge variant="outline">
                                    {formatMouseSkateMaterial(note.material)}
                                </Badge>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-muted-foreground">
                                {note.body}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="page-section border-t border-border">
                <div className="space-y-6">
                    <AiFaq items={mouseSkateFaqs} />
                    <PopularSearches
                        title="Popular mouse skate searches"
                        description="Find skates by surface, material, speed, or a specific review and comparison."
                        groups={mouseSkateLinkGroups}
                    />
                </div>
            </section>
        </main>
    );
}

function HeroStat({
    icon: Icon,
    label,
    value,
}: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    value: string;
}) {
    return (
        <div className="min-h-24 bg-card/80 px-4 py-4 lg:flex lg:min-h-0 lg:items-center lg:gap-3 lg:px-5 lg:py-5">
            <Icon className="mb-3 size-4 text-brand lg:mb-0 lg:size-5" />
            <div>
                <p className="text-xl font-semibold leading-none lg:text-2xl">{value}</p>
                <p className="mt-2 text-[10px] leading-4 text-muted-foreground lg:text-xs">{label}</p>
            </div>
        </div>
    );
}

function SectionHeading({
    eyebrow,
    title,
    body,
}: {
    eyebrow: string;
    title: string;
    body?: string;
}) {
    return (
        <div>
            <p className="compact-label">
                {eyebrow}
            </p>
            <h2 className="section-title mt-2">
                {title}
            </h2>
            {body ? (
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                    {body}
                </p>
            ) : null}
        </div>
    );
}
