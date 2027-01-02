import Link from "@/components/link";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { MousepadComparison } from "@/types/comparison";
import { comparePads } from "@/lib/compare";
import { formatControlPhrase, formatFeelLabel } from "@/lib/mousepads";
import type { Mousepad } from "@/types/mousepad";
import { CheckPriceButton } from "@/components/affiliates/check-price-button";
import { affiliateProductKey, padAffiliateProductType, type AffiliateOfferMap } from "@/lib/affiliates/types";

type Props = {
    comparison: MousepadComparison;
    left: Mousepad;
    right: Mousepad;
    offersByProduct?: AffiliateOfferMap;
};

export function ComparisonCard({ comparison, left, right, offersByProduct = {} }: Props) {
    const [first, second] = comparePads([left, right]).displayPads;

    return (
        <Card className="group h-full border-border bg-card/95 p-5 transition-all duration-200 hover:border-primary/45 hover:shadow-lg hover:shadow-black/10">
            <Link href={`/mousepads/compare/${comparison.slug}`} className="block">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <Badge className="text-black">Published matchup</Badge>
                    <Badge variant="outline">{comparison.tags[0]}</Badge>
                </div>
                <div className="grid gap-3 rounded-md md:grid-cols-[1fr_auto_1fr] md:items-center">
                    <PadSummary
                        brand={left.brand}
                        name={left.name}
                        topMetric={formatControlPhrase(formatFeelLabel(first.feel.control, "control"))}
                        secondMetric={`${formatFeelLabel(
                            first.feel.stoppingPower,
                            "stoppingPower",
                        )} stopping`}
                    />
                    <div className="compact-label text-center">
                        vs
                    </div>
                    <PadSummary
                        brand={right.brand}
                        name={right.name}
                        topMetric={`${formatFeelLabel(second.feel.speed, "speed")} glide`}
                        secondMetric={`${formatFeelLabel(
                            second.feel.microAdjustments,
                            "microAdjustments",
                        )} corrections`}
                        align="right"
                    />
                </div>

                <p className="text-sm leading-6 text-muted-foreground">
                    {comparison.excerpt}
                </p>
            </Link>

            <div className="mt-4 flex flex-wrap gap-2">
                <CheckPriceButton offers={offersByProduct[affiliateProductKey(padAffiliateProductType(left.category), left.slug)]} />
                <CheckPriceButton offers={offersByProduct[affiliateProductKey(padAffiliateProductType(right.category), right.slug)]} />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
                <div className="flex flex-wrap gap-2">
                    {comparison.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                            {tag}
                        </Badge>
                    ))}
                </div>
                <Link href={`/mousepads/compare/${comparison.slug}`} className="inline-flex items-center gap-2 font-medium text-foreground">
                    Open comparison
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
        </Card>
    );
}

function PadSummary({
    brand,
    name,
    topMetric,
    secondMetric,
    align = "left",
}: {
    brand: string;
    name: string;
    topMetric: string;
    secondMetric: string;
    align?: "left" | "right";
}) {
    return (
        <div className={align === "right" ? "text-left md:text-right" : ""}>
            <p className="text-sm text-muted-foreground">{brand}</p>
            <p className="text-base font-semibold">{name}</p>
            <div
                className={[
                    "mt-3 flex flex-wrap gap-2",
                    align === "right" ? "md:justify-end" : "",
                ].join(" ")}
            >
                <Badge className="text-black">{topMetric}</Badge>
                <Badge variant="outline">{secondMetric}</Badge>
            </div>
        </div>
    );
}
