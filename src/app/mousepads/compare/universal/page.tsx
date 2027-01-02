import type { Metadata } from "next";
import { UniversalCompare } from "@/components/compare/universal/universal-compare";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { AiFaq } from "@/components/seo/ai-blocks";
import { toListedPad } from "@/lib/mousepads/listed";
import { mousepadCompareFaqs } from "@/lib/seo-content";
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import {
  getUniversalCompareSeoCopy,
  padItemListItems,
} from "@/lib/seo-page-copy";
import { getPublicPads } from "@/server/catalog/pads";
import { listActiveOffersByTypes } from "@/server/affiliates/repo";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const pads = await getPublicPads();
  const seo = getUniversalCompareSeoCopy(pads.length);

  return buildMetadata({
    title: seo.title,
    description: seo.description,
    path: "/mousepads/compare/universal",
    keywords: [
      ...seoKeywords.comparisons,
      ...seoKeywords.mousepads,
      ...seoKeywords.glasspads,
    ],
  });
}

export default async function UniversalComparePage() {
  const [allMousepads, offersByProduct] = await Promise.all([
    getPublicPads(),
    listActiveOffersByTypes(["mousepad", "glasspad"]),
  ]);
  const seo = getUniversalCompareSeoCopy(allMousepads.length);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildCollectionJsonLd({
          name: seo.title,
          description: seo.description,
          path: "/mousepads/compare/universal",
          itemCount: allMousepads.length,
        })}
      />
      <JsonLd
        data={buildItemListJsonLd({
          name: "FragBasic mousepads and glasspads available to compare",
          description: seo.description,
          path: "/mousepads/compare/universal",
          items: padItemListItems(allMousepads),
        })}
      />
      <JsonLd data={buildFaqJsonLd(mousepadCompareFaqs)} />
      <section className="page-section">
        <div className="mb-6">
          <SiteBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Mousepads", href: "/mousepads" },
              { label: "Compare", href: "/mousepads/compare" },
              { label: "Universal Compare" },
            ]}
          />
        </div>
        <h1 className="page-title-compact mb-6">Compare mousepads side by side.</h1>
        <p className="mb-6 max-w-3xl text-muted-foreground">
          Compare up to three cloth mousepads or glasspads by speed, control,
          stopping power, texture, and humidity resistance. Select your pads below
          to see their specs and feel ratings together.
        </p>
        <UniversalCompare allMousepads={allMousepads.map(toListedPad)} offersByProduct={offersByProduct} />
      </section>

      <section className="page-section border-t border-border">
        <div className="mx-auto max-w-7xl">
          <AiFaq items={mousepadCompareFaqs} />
        </div>
      </section>
    </main>
  );
}
