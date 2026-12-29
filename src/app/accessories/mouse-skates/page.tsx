import type { Metadata } from "next";
import Link from "@/components/link";
import { ArrowLeftRight, Trophy } from "lucide-react";

import { MouseSkateBrowser } from "@/components/accessories/mouse-skates/mouse-skate-browser";
import { JsonLd } from "@/components/json-ld";
import { AiFaq } from "@/components/seo/ai-blocks";
import { PopularSearches } from "@/components/seo/related-links";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { SiteSection } from "@/components/SiteSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import { mouseSkateLinkGroups } from "@/lib/seo-content";
import {
  getMouseSkateCatalogFaqs,
  getMouseSkateCatalogSeoCopy,
  skateItemListItems,
} from "@/lib/seo-page-copy";
import { getPublicMouseSkates } from "@/server/catalog/accessories";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const skates = await getPublicMouseSkates();
  const seo = getMouseSkateCatalogSeoCopy(skates.length);

  return buildMetadata({
    title: seo.title,
    description: seo.description,
    path: "/accessories/mouse-skates",
    keywords: [
      ...seoKeywords.skates,
      ...seoKeywords.questions,
      ...seoKeywords.comparisons,
    ],
  });
}

export default async function MouseSkatesPage() {
  const skates = await getPublicMouseSkates();
  const brandCount = new Set(skates.map((skate) => skate.brand)).size;
  const seo = getMouseSkateCatalogSeoCopy(skates.length);
  const faqs = getMouseSkateCatalogFaqs();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildCollectionJsonLd({
          name: seo.title,
          description: seo.description,
          path: "/accessories/mouse-skates",
          itemCount: skates.length,
        })}
      />
      <JsonLd
        data={buildItemListJsonLd({
          name: "FragBasic mouse skates catalog",
          description: seo.description,
          path: "/accessories/mouse-skates",
          items: skateItemListItems(skates),
        })}
      />
      <JsonLd data={buildFaqJsonLd(faqs)} />

      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="max-w-5xl">
            <SiteBreadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Mouse Skates" },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Badge>Mouse skate database</Badge>
              <Badge variant="outline">
                {skates.length} skate{skates.length === 1 ? "" : "s"} tracked
              </Badge>
              <Badge variant="outline">
                {brandCount} brand{brandCount === 1 ? "" : "s"}
              </Badge>
            </div>

            <h1 className="page-title mt-5 max-w-5xl">
              Browse mouse skates by material, shape, and pad surface.
            </h1>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/best/mouse-skates">
                  <Trophy aria-hidden="true" />
                  Best mouse skates
                </Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/accessories/mouse-skates/compare">
                  <ArrowLeftRight aria-hidden="true" />
                  Compare skates
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section">
        <SiteSection>
          <MouseSkateBrowser skates={skates} />
        </SiteSection>
      </section>

      <section className="page-section border-t border-border">
        <SiteSection>
          <div className="space-y-6">
            <AiFaq items={faqs} />
            <PopularSearches
              title="Popular mouse skate searches"
              description="Jump directly to cloth, glass, dot, or specific skate specifications and comparisons."
              groups={mouseSkateLinkGroups}
            />
          </div>
        </SiteSection>
      </section>
    </main>
  );
}
