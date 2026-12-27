import Link from "@/components/link";
import { ChevronRight } from "lucide-react";

import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbJsonLd, type BreadcrumbTrail } from "@/lib/seo";

type Props = {
  items: BreadcrumbTrail;
};

export function SiteBreadcrumbs({ items }: Props) {
  return (
    <>
      <JsonLd data={buildBreadcrumbJsonLd(items)} />
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-2 px-0.5 py-1 text-sm"
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <span
              key={`${item.label}-${index}`}
              className="inline-flex items-center gap-2"
            >
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={
                    isLast
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {item.label}
                </span>
              )}
              {!isLast ? (
                <ChevronRight className="size-4 text-muted-foreground" />
              ) : null}
            </span>
          );
        })}
      </nav>
    </>
  );
}
