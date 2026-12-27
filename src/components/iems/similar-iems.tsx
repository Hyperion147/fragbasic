import Link from "@/components/link";
import { ArrowRight, Scale } from "lucide-react";

import { IemCard } from "@/components/iems/iem-card";
import { Button } from "@/components/ui/button";
import { getIemFullName } from "@/lib/iems";
import type { Iem } from "@/types/iem";

export function SimilarIems({
  source,
  similar,
}: {
  source: Iem;
  similar: Iem[];
}) {
  if (similar.length === 0) return null;

  return (
    <section aria-labelledby="similar-iems-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="compact-label">Similar picks / Compare next</p>
          <h2 id="similar-iems-heading" className="section-title mt-2">
            IEMs close to {getIemFullName(source)}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Matched on sound signature, FPS score, and price band so you can
            keep comparing instead of leaving after one review.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/iems">
            Browse all IEMs
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {similar.map((iem) => (
          <div key={iem.slug} className="flex h-full flex-col gap-3">
            <IemCard iem={iem} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/iems/compare?left=${source.slug}&right=${iem.slug}`}>
                <Scale className="size-4" />
                Compare with this IEM
              </Link>
            </Button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href={`/iems/compare?left=${source.slug}`}>
            Compare this IEM
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/iems">Back to the IEM database</Link>
        </Button>
      </div>
    </section>
  );
}
