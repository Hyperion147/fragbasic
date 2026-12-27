import type { Metadata } from "next";
import Image from "@/components/optimized-image";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { ComparisonFallback } from "@/components/compare/comparison-fallback";
import { Disclosure } from "@/components/data-display";
import { JsonLd } from "@/components/json-ld";
import { AiFaq } from "@/components/seo/ai-blocks";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { NextSteps } from "@/components/next-steps";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  curatedIemComparisons,
  getCuratedIemComparison,
} from "@/lib/curated-comparisons";
import {
  formatIemDriverType,
  formatIemRating,
  formatIemSoundSignature,
  getIemFullName,
} from "@/lib/iems";
import { getIemHeadToHeadFaqs, getIemHeadToHeadRows } from "@/lib/iem-head-to-head";
import {
  buildFaqJsonLd,
  buildMetadata,
  seoKeywords,
} from "@/lib/seo";
import { getPublicIemBySlug } from "@/server/catalog/iems";

export const revalidate = 86400;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return curatedIemComparisons.map((comparison) => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comparison = getCuratedIemComparison(slug);

  if (!comparison) {
    notFound();
  }

  const [left, right] = await Promise.all([
    getPublicIemBySlug(comparison.leftSlug),
    getPublicIemBySlug(comparison.rightSlug),
  ]);
  const leftName = left ? getIemFullName(left) : comparison.leftSlug;
  const rightName = right ? getIemFullName(right) : comparison.rightSlug;

  return buildMetadata({
    title: comparison.title,
    description: `${comparison.excerpt} ${leftName} vs ${rightName}: imaging, clarity, comfort, tuning, and which IEM fits VALORANT and CS2.`,
    path: `/iems/compare/${comparison.slug}`,
    keywords: [
      ...seoKeywords.iems,
      ...seoKeywords.comparisons,
      comparison.title,
      `${leftName} vs ${rightName}`,
      `${leftName} vs ${rightName} for valorant`,
      `${leftName} or ${rightName}`,
      `${leftName} vs ${rightName} which is better`,
    ],
  });
}

export default async function IemHeadToHeadPage({ params }: PageProps) {
  const { slug } = await params;
  const comparison = getCuratedIemComparison(slug);

  if (!comparison) {
    notFound();
  }

  const [left, right] = await Promise.all([
    getPublicIemBySlug(comparison.leftSlug),
    getPublicIemBySlug(comparison.rightSlug),
  ]);

  if (!left || !right) {
    return (
      <ComparisonFallback
        title={comparison.title}
        description={`${comparison.excerpt} The published IEM records for this matchup are not available in this environment yet.`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "IEMs", href: "/iems" },
          { label: "Compare", href: "/iems/compare" },
          { label: comparison.title },
        ]}
        catalogHref="/iems"
        catalogLabel="Browse IEMs"
        compareHref="/iems/compare"
      />
    );
  }

  const faqs = getIemHeadToHeadFaqs(left, right);
  const rows = getIemHeadToHeadRows(left, right);
  const leftName = getIemFullName(left);
  const rightName = getIemFullName(right);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JsonLd data={buildFaqJsonLd(faqs)} />
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <SiteBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "IEMs", href: "/iems" },
              { label: "Compare", href: "/iems/compare" },
              { label: comparison.title },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Badge>IEM comparison</Badge>
            {comparison.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
          <h1 className="page-title-compact mt-5 max-w-4xl">
            {leftName} vs {rightName}
          </h1>
          <p className="body-copy mt-4 max-w-2xl">{comparison.excerpt}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/iems/compare?left=${left.slug}&right=${right.slug}`}>
                Open interactive compare
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/iems/${left.slug}`}>{left.shortName} review</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/iems/${right.slug}`}>{right.shortName} review</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="page-section space-y-6">
        <Disclosure title="Product faceoff" defaultOpen>
          <div className="grid gap-4 md:grid-cols-2">
            {[left, right].map((iem) => (
              <article key={iem.slug} className="rounded-xl border border-border bg-card/70 p-4">
                <div className="relative mb-4 aspect-[16/9] overflow-hidden bg-background/70">
                  <Image
                    src={iem.images.main}
                    alt={getIemFullName(iem)}
                    fill
                    sizes="(min-width: 768px) 40vw, 90vw"
                    className="object-cover object-right"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge>
                    {formatIemSoundSignature(iem.soundSignature)}
                  </Badge>
                  <Badge variant="outline">{formatIemDriverType(iem.driverType)}</Badge>
                </div>
                <h2 className="mt-3 text-lg font-semibold">
                  <Link href={`/iems/${iem.slug}`} className="hover:text-primary">
                    {getIemFullName(iem)}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {iem.communitySummary}
                </p>
              </article>
            ))}
          </div>
        </Disclosure>

        <Disclosure title="Rating comparison" defaultOpen>
          <p className="mb-2 text-xs text-muted-foreground md:hidden">
            Swipe sideways to see every column.
          </p>
          <div
            role="region"
            aria-label="IEM rating comparison"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="data-table min-w-[640px]">
              <thead>
                <tr>
                  <th>Trait</th>
                  <th>{leftName}</th>
                  <th>{rightName}</th>
                  <th>Edge</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <td className="font-medium">{row.label}</td>
                    <td>{formatIemRating(row.left)}</td>
                    <td>{formatIemRating(row.right)}</td>
                    <td>{row.result.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Disclosure>

        <Disclosure title="Tuning and fit">
          <div className="grid gap-4 md:grid-cols-2">
            {[left, right].map((iem) => (
              <div key={iem.slug} className="space-y-2 text-sm leading-6">
                <h2 className="font-semibold text-foreground">{getIemFullName(iem)}</h2>
                <p className="text-muted-foreground">{iem.soundProfile.description}</p>
                <p className="text-muted-foreground">{iem.officialReview.verdict}</p>
              </div>
            ))}
          </div>
        </Disclosure>
      </div>

      <div className="page-section border-t border-border">
        <AiFaq items={faqs} />
      </div>

      <NextSteps
        title="After this matchup"
        links={[
          {
            label: "Compare any two IEMs",
            href: `/iems/compare?left=${left.slug}&right=${right.slug}`,
            description: "Swap either side in the interactive IEM compare tool.",
          },
          {
            label: "More IEM matchups",
            href: "/iems/compare",
            description: "Browse other published IEM head-to-heads.",
          },
          {
            label: "IEM database",
            href: "/iems",
            description: "Filter the catalog by tuning, price, and FPS score.",
          },
        ]}
      />
    </main>
  );
}
