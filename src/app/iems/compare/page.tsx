import type { Metadata } from "next";

import Link from "@/components/link";

import { IemCompare } from "@/components/iems/iem-compare";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { SiteSection } from "@/components/SiteSection";
import { Badge } from "@/components/ui/badge";
import { AiFaq } from "@/components/seo/ai-blocks";
import { curatedIemComparisons } from "@/lib/curated-comparisons";
import { getPublicIems } from "@/server/catalog/iems";
import { listActiveOffersByType } from "@/server/affiliates/repo";
import { iemCompareFaqs } from "@/lib/seo-content";
import {
  buildFaqJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";

export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: "Compare Gaming IEMs Side by Side",
  description:
    "Compare two gaming IEMs side by side for FPS imaging, clarity, soundstage, comfort, tuning, and value. Find the better IEM for VALORANT and CS2.",
  path: "/iems/compare",
  keywords: [
    ...seoKeywords.iems,
    ...seoKeywords.comparisons,
    ...seoKeywords.questions,
  ],
});

export default async function IemComparePage() {
  const [iems, offersByProduct] = await Promise.all([
    getPublicIems(),
    listActiveOffersByType("iem"),
  ]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd data={buildFaqJsonLd(iemCompareFaqs)} />
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="max-w-5xl">
            <SiteBreadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "IEMs", href: "/iems" },
                { label: "Compare" },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Badge>IEM compare</Badge>
              <Badge variant="outline">Two at a time</Badge>
            </div>
            <h1 className="page-title-compact mt-5">
              Compare two IEMs side by side.
            </h1>
          </div>
        </div>
      </section>

      <section className="page-section">
        <SiteSection>
          <div className="mb-6">
            <p className="compact-label">Published matchups</p>
            <h2 className="panel-title mt-2">Popular IEM head-to-heads</h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {curatedIemComparisons.map((comparison) => (
                <li key={comparison.slug}>
                  <Link
                    href={`/iems/compare/${comparison.slug}`}
                    className="block rounded-xl border border-border bg-card/70 p-4 transition-colors hover:border-foreground/20"
                  >
                    <p className="font-semibold text-foreground">{comparison.title}</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {comparison.excerpt}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <IemCompare iems={iems} offersByProduct={offersByProduct} />
        </SiteSection>
      </section>

      <section className="page-section border-t border-border">
        <SiteSection>
          <AiFaq items={iemCompareFaqs} />
        </SiteSection>
      </section>
    </main>
  );
}
