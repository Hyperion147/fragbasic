import Link from "@/components/link";

import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { Button } from "@/components/ui/button";
import type { BreadcrumbTrail } from "@/lib/seo";

export function ComparisonFallback({
  title,
  description,
  breadcrumbs,
  catalogHref,
  catalogLabel,
  compareHref,
}: {
  title: string;
  description: string;
  breadcrumbs: BreadcrumbTrail;
  catalogHref: string;
  catalogLabel: string;
  compareHref: string;
}) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="border-b border-border bg-background">
        <div className="page-hero">
          <div className="max-w-3xl">
            <SiteBreadcrumbs items={breadcrumbs} />
            <h1 className="page-title-compact mt-4">{title}</h1>
            <p className="body-copy mt-4 max-w-2xl">{description}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link href={compareHref}>Open the compare hub</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={catalogHref}>{catalogLabel}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
