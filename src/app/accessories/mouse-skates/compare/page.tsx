import type { Metadata } from "next";

import { MouseSkateCompare } from "@/components/accessories/mouse-skates/mouse-skate-compare";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { buildFaqJsonLd, buildMetadata, seoKeywords } from "@/lib/seo";
import { mouseSkateCompareFaqs } from "@/lib/seo-content";
import { getPublicMouseSkates } from "@/server/catalog/accessories";
import { listActiveOffersByType } from "@/server/affiliates/repo";

export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: "Compare Mouse Skates Side by Side",
  description:
    "Compare up to three FPS mouse skates side by side across contact material, construction, thickness, cloth and glass surface compatibility, and evidence-backed glide characteristics.",
  path: "/accessories/mouse-skates/compare",
  keywords: [
    ...seoKeywords.skates,
    ...seoKeywords.comparisons,
    ...seoKeywords.questions,
  ],
});

export default async function CompareMouseSkatesPage() {
  const [skates, offersByProduct] = await Promise.all([
    getPublicMouseSkates(),
    listActiveOffersByType("skate"),
  ]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd data={buildFaqJsonLd(mouseSkateCompareFaqs)} />

      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-6 lg:px-8">
          <SiteBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Mouse Skates", href: "/accessories/mouse-skates" },
              { label: "Compare" },
            ]}
          />

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-heading text-2xl font-semibold leading-tight text-foreground md:text-3xl">
                  Compare Mouse Skates
                </h1>
                <p className="font-mono text-xs text-muted-foreground">
                  Up to 3 skates · {skates.length} available
                </p>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                Compare material, construction, pad surface compatibility, and
                observed glide traits side by side.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-7 lg:px-8">
        <MouseSkateCompare skates={skates} offersByProduct={offersByProduct} />
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-7 md:px-6 lg:px-8">
          <div className="rounded-xl border border-border bg-card/55 p-4 sm:p-5">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Mouse skate comparison guide
            </h2>
            <div className="mt-3.5 grid gap-4 md:grid-cols-2">
              {mouseSkateCompareFaqs.map((item) => (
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
          </div>
        </div>
      </section>
    </main>
  );
}
