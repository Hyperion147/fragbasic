import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";

import { MouseSkateBrowser } from "@/components/accessories/mouse-skates/mouse-skate-browser";
import { JsonLd } from "@/components/json-ld";
import { AiFaq } from "@/components/seo/ai-blocks";
import { PopularSearches } from "@/components/seo/related-links";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Button } from "@/components/ui/button";
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import { mouseSkateFaqs, mouseSkateLinkGroups } from "@/lib/seo-content";
import { getPublicMouseSkates } from "@/server/catalog/accessories";

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: "Mouse Skates Catalog & Specs",
  description:
    "Browse and compare FPS mouse skates by brand, material, shape, dimensions, thickness, and cloth, hybrid, or glass mousepad compatibility.",
  path: "/accessories/mouse-skates",
  keywords: [
    ...seoKeywords.skates,
    ...seoKeywords.questions,
    ...seoKeywords.comparisons,
  ],
});

export default async function MouseSkatesPage() {
  const skates = await getPublicMouseSkates();
  const brandCount = new Set(skates.map((skate) => skate.brand)).size;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildCollectionJsonLd({
          name: "FragBasic Mouse Skates Catalog",
          description:
            "Browse and compare mouse skates by brand, material, shape, dimensions, thickness, and mousepad surface compatibility.",
          path: "/accessories/mouse-skates",
          itemCount: skates.length,
        })}
      />
      <JsonLd data={buildFaqJsonLd(mouseSkateFaqs)} />

      <section className="border-b border-border bg-background">
        <div className="w-full px-4 py-5 md:px-6 md:py-6 lg:px-8 xl:px-10">
          <SiteBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Mouse Skates" },
            ]}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-heading text-2xl font-semibold leading-tight text-foreground md:text-3xl">
                  Mouse Skates
                </h1>
                <p className="font-mono text-xs text-muted-foreground">
                  {skates.length} skate{skates.length === 1 ? "" : "s"} ·{" "}
                  {brandCount} brand{brandCount === 1 ? "" : "s"}
                </p>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                Filter by brand, material, shape, pad surface, and fit — or select up to 3 skates to compare side by side.
              </p>
            </div>

            <div className="shrink-0">
              <Button variant="outline" size="sm" asChild className="h-9">
                <Link href="/accessories/mouse-skates/compare">
                  <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                  Compare skates
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full px-4 py-5 md:px-6 md:py-6 lg:px-8 xl:px-10">
        <MouseSkateBrowser skates={skates} />
      </section>

      <section className="page-section border-t border-border">
        <div className="space-y-6">
          <AiFaq items={mouseSkateFaqs} />
          <PopularSearches
            title="Popular mouse skate searches"
            description="Jump directly to cloth, glass, dot, or specific skate specifications and comparisons."
            groups={mouseSkateLinkGroups}
          />
        </div>
      </section>
    </main>
  );
}
