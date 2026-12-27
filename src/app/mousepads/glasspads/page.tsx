import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { MousepadBrowser } from "@/components/mousepads/mousepad-browser";
import { SiteSection } from "@/components/SiteSection";
import { AiFaq } from "@/components/seo/ai-blocks";
import { PopularSearches } from "@/components/seo/related-links";
import { getGlasspadBrandOptions } from "@/lib/mousepads";
import { toListedPad } from "@/lib/mousepads/listed";
import { glasspadFaqs, glasspadLinkGroups } from "@/lib/seo-content";
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import { getPublicLatestAddedFor } from "@/server/catalog/latest-added";
import { getPublicGlasspads } from "@/server/catalog/pads";

export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: "Glass Mousepad Database & Reviews",
  description:
    "Compare glass mousepads by speed, control, surface finish, skate compatibility, and humidity resistance for VALORANT, CS2, and tracking FPS.",
  path: "/mousepads/glasspads",
  keywords: [
    ...seoKeywords.glasspads,
    ...seoKeywords.bestLists,
    ...seoKeywords.comparisons,
    ...seoKeywords.questions,
  ],
});

const glasspadNotes = [
  {
    q: "Are glasspads good for FPS games?",
    a: "Glasspads are strong for tracking-heavy FPS games because they offer very low friction, consistent glide, and excellent humidity resistance. Tactical FPS players should check whether they can handle the lower stopping power.",
  },
  {
    q: "How are they different from cloth?",
    a: "Glass mousepads use a hard surface that stays fast and easy to clean. Cloth mousepads usually provide more natural stopping power, softness, and surface feedback under the hand.",
  },
  {
    q: "Do glasspads need special skates?",
    a: "Glasspads work best with skates suited to hard surfaces. Skate choice changes speed, noise, stopping power, and comfort more noticeably than it does on many cloth pads.",
  },
];

export default async function GlasspadsPage() {
  const [glasspads, latestAdded] = await Promise.all([
    getPublicGlasspads(),
    getPublicLatestAddedFor("glasspads"),
  ]);
  const brands = getGlasspadBrandOptions(glasspads);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd
        data={buildCollectionJsonLd({
          name: "FragBasic Glass Mousepad Database",
          description:
            "Browse dedicated glass mousepads with fast surfaces, glass-specific tradeoffs, and FPS-focused buying notes.",
          path: "/mousepads/glasspads",
          itemCount: glasspads.length,
        })}
      />
      <JsonLd data={buildFaqJsonLd(glasspadFaqs)} />
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="max-w-5xl">
            <SiteBreadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Mousepads", href: "/mousepads" },
                { label: "Glasspads" },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Badge className="text-black">Glasspad database</Badge>
              <Badge variant="outline">
                {glasspads.length} model{glasspads.length === 1 ? "" : "s"} tracked
              </Badge>
              <Badge variant="outline">Hard surface</Badge>
            </div>

            <h1 className="page-title mt-5 max-w-5xl">
              Browse dedicated glass mousepads in one place.
            </h1>
          </div>
        </div>
      </section>

      <section className="page-section">
        <SiteSection>
          <MousepadBrowser
            mousepads={glasspads.map(toListedPad)}
            brands={brands}
            categories={[]}
            catalog="glasspads"
            latestAddedSlugs={latestAdded}
          />
        </SiteSection>
      </section>

      <section className="page-section border-t border-border">
        <SiteSection>
          <div className="space-y-6">
            <AiFaq items={[...glasspadNotes, ...glasspadFaqs.slice(3)]} />
            <PopularSearches
              title="Popular glasspad searches"
              description="Go from the glass-vs-cloth question to a specific review, matchup, or skate recommendation."
              groups={glasspadLinkGroups}
            />
          </div>
        </SiteSection>
      </section>
    </main>
  );
}
