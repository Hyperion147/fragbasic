"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Copy, Scale, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { CatalogQuerySync, replaceCatalogUrl } from "@/components/catalog-query-sync";
import { Button } from "@/components/ui/button";

import { CompareSummaryCards } from "@/components/compare/universal/compare-summary-cards";
import { MousepadSelector } from "@/components/compare/universal/mousepad-selector";
import { SelectedMousepadStrip } from "@/components/compare/universal/selected-mousepad-strip";
import { UniversalProductGrid } from "@/components/compare/universal/universal-product-grid";
import { Badge } from "@/components/ui/badge";

function ChartSkeleton() {
    return (
        <div
            className="h-[22rem] w-full animate-pulse rounded-md border border-border bg-card/60 sm:h-[28rem]"
            aria-hidden="true"
        />
    );
}

const MultiFeelChart = dynamic(
    () =>
        import("@/components/compare/universal/multi-feel-chart").then(
            (mod) => mod.MultiFeelChart,
        ),
    { ssr: false, loading: () => <ChartSkeleton /> },
);

const MultiPositionChart = dynamic(
    () =>
        import("@/components/compare/universal/multi-position-chart").then(
            (mod) => mod.MultiPositionChart,
        ),
    { ssr: false, loading: () => <ChartSkeleton /> },
);

const MultiEnvironmentChart = dynamic(
    () =>
        import("@/components/compare/universal/multi-environment-chart").then(
            (mod) => mod.MultiEnvironmentChart,
        ),
    { ssr: false, loading: () => <ChartSkeleton /> },
);
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { IconTooltip } from "@/components/ui/tooltip";
import { calibrationNote, comparePads } from "@/lib/compare";
import {
    MOUSEPAD_COMPARE_EVENT,
    MOUSEPAD_COMPARE_LIMIT,
    MOUSEPAD_COMPARE_STORAGE_KEY,
    writeStoredCompareSlugs,
} from "@/lib/compare-selection";
import type { ListedPad } from "@/lib/mousepads/listed";
import type { AffiliateOfferMap } from "@/lib/affiliates/types";

type Props = {
    allMousepads: ListedPad[];
    offersByProduct?: AffiliateOfferMap;
};

const MAX_SELECTED = 3;
const emptySearchParams = new URLSearchParams();

export function UniversalCompare({ allMousepads, offersByProduct = {} }: Props) {
    const [urlParams, setUrlParams] = useState<URLSearchParams | null>(null);
    const searchParams = urlParams ?? emptySearchParams;

    const padsParam = searchParams.get("pads");
    const hasPadsParam = searchParams.has("pads");
    const didCheckStoredSelection = useRef(false);

    const availableSlugs = useMemo(
        () => new Set(allMousepads.map((mousepad) => mousepad.slug)),
        [allMousepads],
    );

    const urlSelectedSlugs = useMemo(() => {
        if (padsParam === null) {
            return [];
        }

        return padsParam
            .split(",")
            .map((slug) => slug.trim())
            .filter(Boolean)
            .slice(0, MAX_SELECTED)
            .filter((slug) => availableSlugs.has(slug));
    }, [availableSlugs, padsParam]);

    const [query, setQuery] = useState("");
    const selectedSlugs = useMemo(
        () => (hasPadsParam ? urlSelectedSlugs : []),
        [hasPadsParam, urlSelectedSlugs],
    );

    const selectedMousepads = useMemo(
        () =>
            selectedSlugs
                .map((slug) =>
                    allMousepads.find((mousepad) => mousepad.slug === slug),
                )
                .filter(
                    (mousepad): mousepad is ListedPad => mousepad !== undefined,
                ),
        [allMousepads, selectedSlugs],
    );

    const canCompare = selectedMousepads.length >= 2;
    const comparison = comparePads(selectedMousepads);

    const replaceUrl = useCallback((slugs: string[]) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("pads", slugs.join(","));

        writeStoredCompareSlugs(
            MOUSEPAD_COMPARE_STORAGE_KEY,
            MOUSEPAD_COMPARE_EVENT,
            slugs,
            MOUSEPAD_COMPARE_LIMIT,
        );

        const nextQuery = params.toString();
        replaceCatalogUrl(nextQuery ? `?${nextQuery}` : "/mousepads/compare/universal");
    }, [searchParams]);

    useEffect(() => {
        if (!urlParams || hasPadsParam || didCheckStoredSelection.current) {
            return;
        }

        didCheckStoredSelection.current = true;

        try {
            const stored = window.localStorage.getItem(MOUSEPAD_COMPARE_STORAGE_KEY);
            const parsed = stored ? JSON.parse(stored) : null;
            const storedSlugs = Array.isArray(parsed)
                ? parsed
                      .filter((slug): slug is string => typeof slug === "string")
                      .filter((slug) => availableSlugs.has(slug))
                      .slice(0, MAX_SELECTED)
                : [];

            if (storedSlugs.length > 0) {
                replaceUrl(storedSlugs);
            }
        } catch {
        }
    }, [availableSlugs, hasPadsParam, replaceUrl, urlParams]);

    function handleAdd(mousepad: ListedPad) {
        if (
            selectedSlugs.includes(mousepad.slug) ||
            selectedSlugs.length >= MAX_SELECTED
        ) {
            return;
        }

        const next = [...selectedSlugs, mousepad.slug];
        replaceUrl(next);
        setQuery("");
    }

    function handleRemove(slug: string) {
        const next = selectedSlugs.filter((item) => item !== slug);
        replaceUrl(next);
    }

    const [copied, setCopied] = useState(false);
    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    };

    const selectionCount = selectedSlugs.length;

    return (
        <div className="space-y-4 sm:space-y-6">
            <CatalogQuerySync onChange={setUrlParams} />
            <Card className="border-border bg-card">
                <CardHeader className="p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                            <Badge className="text-black">
                                Universal compare
                            </Badge>
                            <Badge variant="outline">Up to three pads</Badge>
                            <Badge variant="outline" className="font-mono">
                                {selectionCount}/3 selected
                            </Badge>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {selectionCount > 0 && (
                                <>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            replaceUrl([]);
                                        }}
                                    >
                                        Clear all
                                    </Button>
                                    <IconTooltip label="Clear comparison set">
                                        <Button
                                            size="icon-sm"
                                            variant="ghost"
                                            onClick={() => {
                                                replaceUrl([]);
                                            }}
                                            aria-label="Clear comparison set"
                                        >
                                            <X className="size-4" />
                                        </Button>
                                    </IconTooltip>
                                </>
                            )}
                            {canCompare && (
                                <IconTooltip label={copied ? "Link copied" : "Copy link to this set"}>
                                    <Button
                                        size="icon-sm"
                                        variant="outline"
                                        onClick={handleCopyLink}
                                        aria-label={copied ? "Link copied" : "Copy link to this set"}
                                    >
                                        <Copy className="size-4" />
                                    </Button>
                                </IconTooltip>
                            )}
                        </div>
                    </div>
                    <CardTitle className="page-title-compact mt-4">
                        Build your own mousepad matchup.
                    </CardTitle>
                    <p className="mt-3 rounded-lg border border-sky-300/40 bg-sky-400/10 px-3 py-2 text-xs leading-5 text-sky-100 sm:mt-4 sm:px-4 sm:py-3 sm:text-sm sm:leading-6">
                        {comparison.mode === "universal" ? calibrationNote :
                            "Feel ratings are relative to similar surfaces. Skates, humidity and wear can change how a pad feels on your desk."}
                    </p>
                </CardHeader>
            </Card>

            <MousepadSelector
                allMousepads={allMousepads}
                selectedSlugs={selectedSlugs}
                query={query}
                maxSelected={MAX_SELECTED}
                onQueryChange={setQuery}
                onAdd={handleAdd}
            />

            {selectedMousepads.length > 0 ? (
                <SelectedMousepadStrip
                    mousepads={comparison.displayPads}
                    onRemove={handleRemove}
                />
            ) : null}

            {canCompare ? (
                <>
                    <CompareDisclosure title="Summary" defaultOpen>
                        <CompareSummaryCards comparison={comparison} />
                    </CompareDisclosure>
                    <CompareDisclosure title="Selected products">
                        <UniversalProductGrid mousepads={comparison.displayPads} offersByProduct={offersByProduct} />
                    </CompareDisclosure>
                    <CompareDisclosure title="Feel chart" defaultOpen>
                        <MultiFeelChart mousepads={selectedMousepads} />
                    </CompareDisclosure>
                    <CompareDisclosure title="Position chart">
                        <MultiPositionChart mode={comparison.mode} mousepads={selectedMousepads} />
                    </CompareDisclosure>
                    <CompareDisclosure title="Desk conditions">
                        <MultiEnvironmentChart mousepads={selectedMousepads} />
                    </CompareDisclosure>
                </>
            ) : (
                <Card className="border-border bg-card">
                    <CardHeader>
                        <CardTitle className="panel-title">
                            {selectionCount === 0
                                ? "Select 2–3 mousepads above to start comparing"
                                : "Add one more mousepad to start comparing"}
                        </CardTitle>
                        <CardDescription>
                            {selectionCount === 0
                                ? "Use the search below, or load one of these popular starter sets for a quick comparison."
                                : "Universal comparison becomes useful once at least two pads are in the set."}
                        </CardDescription>
                    </CardHeader>

                    {selectionCount === 0 && (
                        <CardContent className="pb-4">
                            <div className="flex flex-wrap gap-2">
                                {[
                                    {
                                        label: "Classic balanced",
                                        slugs: [
                                            "artisan-zero-soft",
                                            "pulsar-lgg-hyperion-soft",
                                            "lgg-saturn-pro-soft",
                                        ] as const,
                                    },
                                    {
                                        label: "Control focus",
                                        slugs: [
                                            "lgg-saturn-pro-soft",
                                            "artisan-type-99-soft",
                                            "zowie-g-sr-iii",
                                        ] as const,
                                    },
                                    {
                                        label: "Speed & tracking",
                                        slugs: [
                                            "artisan-raiden-soft",
                                            "lgg-neptune-pro-soft",
                                            "wallhack-sp-005",
                                        ] as const,
                                    },
                                ].map((preset) => (
                                    <Button
                                        key={preset.label}
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            const valid = preset.slugs.filter(
                                                (s) => availableSlugs.has(s),
                                            );
                                            replaceUrl(valid);
                                        }}
                                    >
                                        {preset.label}
                                    </Button>
                                ))}
                            </div>
                        </CardContent>
                    )}

                    <CardContent className="grid gap-3 p-4 sm:p-6 md:grid-cols-3">
                        <HintCard
                            icon={<SlidersHorizontal className="size-4" />}
                            title="Feel breakdown"
                            body="See glide, control, stopping, start feel, moving friction, and small corrections together."
                        />
                        <HintCard
                            icon={<Scale className="size-4" />}
                            title="Glide lane"
                            body="Read the set from controlled on the left to faster, easier glide on the right."
                        />
                        <HintCard
                            icon={<ShieldCheck className="size-4" />}
                            title="Desk conditions"
                            body="Check humidity, sweat, and dust or hair handling without digging through a table."
                        />
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

function HintCard({
    icon,
    title,
    body,
}: {
    icon: React.ReactNode;
    title: string;
    body: string;
}) {
    return (
        <div className="rounded-md soft-surface px-4 py-4">
            <div className="inline-flex rounded-full bg-card p-2 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
                {icon}
            </div>
            <p className="mt-3 font-medium text-foreground">{title}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {body}
            </p>
        </div>
    );
}

function CompareDisclosure({
    title,
    children,
    defaultOpen = false,
}: {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <details
            open={isOpen}
            onToggle={(event) => setIsOpen(event.currentTarget.open)}
            className="group data-panel"
        >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-3 py-2.5 text-sm font-semibold text-foreground sm:px-5 sm:py-3">
                <h2 className="inline text-sm font-semibold">{title}</h2>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="p-2 shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent)] sm:p-4">{isOpen ? children : null}</div>
        </details>
    );
}
