import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Disclosure } from "@/components/data-display";

import { BuyRecommendation } from "@/components/compare/buy-recommendation";
import { ComparisonFallback } from "@/components/compare/comparison-fallback";
import { JsonLd } from "@/components/json-ld";
import { CompareFeelRadarLazy as CompareFeelRadar } from "@/components/compare/compare-feel-radar-lazy";
import { CompareHero } from "@/components/compare/compare-hero";
import { FeelMap } from "@/components/compare/feel-map";import { ProductFaceoff } from "@/components/compare/product-faceoff";
import { SpeedControlPosition } from "@/components/compare/speed-control-position";
import { SpecRows } from "@/components/compare/spec-rows";
import { VerdictPanel } from "@/components/compare/verdict-panel";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { NextSteps } from "@/components/next-steps";
import { AiFaq } from "@/components/seo/ai-blocks";
import { getMousepadFullName } from "@/lib/mousepads";
import {
  buildFaqJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import {
  getPublicComparisonBySlug,
  getPublicComparisonPageData,
  getPublicComparisonSlugs,
} from "@/server/catalog/comparisons";
import { comparePads, getCompareFaqs } from "@/lib/compare";
import { padAffiliateProductType } from "@/lib/affiliates/types";
import { CheckPriceButton } from "@/components/affiliates/check-price-button";
import { listActiveOffersForProduct } from "@/server/affiliates/repo";

export const revalidate = 86400;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateStaticParams() {
  return (await getPublicComparisonSlugs()).map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comparison = await getPublicComparisonBySlug(slug);

  if (!comparison) {
    notFound();
  }

  const comparisonData = await getPublicComparisonPageData(slug);
  const leftName = comparisonData
    ? getMousepadFullName(comparisonData.left)
    : comparison.leftSlug;
  const rightName = comparisonData
    ? getMousepadFullName(comparisonData.right)
    : comparison.rightSlug;

  return buildMetadata({
    title: comparison.title,
    description: `${comparison.excerpt} ${leftName} vs ${rightName}: speed, control, stopping power, and which pad fits your FPS aim.`,
    path: `/mousepads/compare/${comparison.slug}`,
    keywords: [
      ...seoKeywords.comparisons,
      comparison.title,
      `${leftName} vs ${rightName}`,
      `${leftName} vs ${rightName} reddit`,
      `${leftName} vs ${rightName} for valorant`,
      `${leftName} vs ${rightName} for cs2`,
      `${leftName} or ${rightName}`,
      `${leftName} vs ${rightName} which is better`,
      `difference between ${leftName} and ${rightName}`,
      `is ${leftName} better than ${rightName}`,
      `${comparisonData?.left.name ?? comparison.leftSlug} vs ${comparisonData?.right.name ?? comparison.rightSlug}`,
      `${comparisonData?.left.brand ?? "glasspad"} vs ${comparisonData?.right.brand ?? "glasspad"} mousepad`,
      "mousepad comparison",
    ],
  });
}

export default async function ComparePage({ params }: PageProps) {
  const { slug } = await params;
  const comparison = await getPublicComparisonBySlug(slug);

  if (!comparison) {
    notFound();
  }

  const comparisonData = await getPublicComparisonPageData(slug);

  if (!comparisonData) {
    return (
      <ComparisonFallback
        title={comparison.title}
        description={`${comparison.excerpt} The published catalog records for this matchup are not available in this environment yet.`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Mousepads", href: "/mousepads" },
          { label: "Compare", href: "/mousepads/compare" },
          { label: comparison.title },
        ]}
        catalogHref="/mousepads/glasspads"
        catalogLabel="Browse glasspads"
        compareHref="/mousepads/compare"
      />
    );
  }

  const { left, right } = comparisonData;
  const result = comparePads([left, right]);
  const faqs = getCompareFaqs(left, right, result);
  const [leftOffers, rightOffers] = await Promise.all([
    listActiveOffersForProduct(padAffiliateProductType(left.category), left.slug),
    listActiveOffersForProduct(padAffiliateProductType(right.category), right.slug),
  ]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd data={buildFaqJsonLd(faqs)} />
      <div className="w-full px-4 pt-6 md:px-6 lg:px-8 xl:px-10">
        <SiteBreadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Mousepads", href: "/mousepads" },
            { label: "Compare", href: "/mousepads/compare" },
            { label: comparison.title },
          ]}
        />
      </div>
      <CompareHero result={result} left={left} right={right} comparisonSlug={comparison.slug} />

      <div className="page-section space-y-6">
        <Disclosure title="Product faceoff" defaultOpen>
          <ProductFaceoff left={result.displayPads[0]} right={result.displayPads[1]} />
          <div className="mt-4 flex flex-wrap gap-3">
            <CheckPriceButton offers={result.displayPads[0].slug === left.slug ? leftOffers : rightOffers} />
            <CheckPriceButton offers={result.displayPads[1].slug === left.slug ? leftOffers : rightOffers} />
          </div>
        </Disclosure>
        <Disclosure title="Feel radar" defaultOpen>
          <CompareFeelRadar left={left} right={right} />
        </Disclosure>
        <Disclosure title="Speed and control position">
          <SpeedControlPosition mode={result.mode} left={left} right={right} />
        </Disclosure>
        <Disclosure title="Feel map">
          <FeelMap left={left} right={right} />
        </Disclosure>
        <Disclosure title="Specifications">
          <SpecRows left={left} right={right} />
        </Disclosure>
        <Disclosure title="Buying recommendation">
          <BuyRecommendation result={result} left={left} right={right} />
        </Disclosure>
        <Disclosure title="Verdict">
          <VerdictPanel result={result} />
        </Disclosure>
      </div>

      <div className="page-section border-t border-border">
        <AiFaq items={faqs} />
      </div>

      <NextSteps
        title="After this matchup"
        links={[
          {
            label: "Build a custom comparison",
            href: `/mousepads/compare/universal?pads=${left.slug},${right.slug}`,
            description: "Add a third pad or swap one side in Universal Compare.",
          },
          {
            label: "More published matchups",
            href: "/mousepads/compare",
            description: "Browse other written head-to-heads.",
          },
          {
            label: "Best lists",
            href: "/best",
            description: "See ranked shortlists if you are still choosing a first pad.",
          },
          {
            label: "Mousepad Finder",
            href: "/mousepads/finder",
            description: "Get three pads matched to your game and aim style.",
          },
        ]}
      />
    </main>
  );
}
