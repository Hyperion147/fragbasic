"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { CMS_NAV } from "@/components/cms67/cms-nav";
import { CmsPageHeader } from "@/components/cms67/cms-page-header";
import { CmsPageSkeleton } from "@/components/cms67/cms-loading";
import { CmsStatusBadge } from "@/components/cms67/cms-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminApiError } from "@/features/admin/api";
import { useAdminAccessories } from "@/features/admin/accessory-hooks";
import { catalogUpdatedAt } from "@/features/admin/catalog-display";
import { fetchCatalogHealth } from "@/features/admin/catalog-health";
import { CatalogHealthPanel } from "@/features/admin/catalog-health-panel";
import {
  useAdminBestPages,
  useAdminComparisons,
  useAdminGuides,
} from "@/features/admin/editorial-hooks";
import { useAdminGlasspads } from "@/features/admin/glasspad-hooks";
import { useAdminMe, useAdminMousepads } from "@/features/admin/hooks";
import { useAdminIems } from "@/features/admin/iem-hooks";

function countStatus(rows: Array<{ status: string }> | undefined) {
  const list = rows ?? [];
  return {
    total: list.length,
    published: list.filter((row) => row.status === "published").length,
    draft: list.filter((row) => row.status === "draft").length,
  };
}

export default function CmsDashboardPage() {
  const router = useRouter();
  const me = useAdminMe();
  const enabled = me.isSuccess;
  const mousepads = useAdminMousepads(enabled);
  const glasspads = useAdminGlasspads(enabled);
  const iems = useAdminIems(enabled);
  const accessories = useAdminAccessories(enabled);
  const comparisons = useAdminComparisons(enabled);
  const bestPages = useAdminBestPages(enabled);
  const guides = useAdminGuides(enabled);
  const health = useQuery({
    queryKey: ["admin", "catalog-health"],
    queryFn: fetchCatalogHealth,
    enabled,
    retry: false,
  });

  useEffect(() => {
    if (me.error instanceof AdminApiError && me.error.status === 401) {
      router.replace("/cms67");
    }
  }, [me.error, router]);

  const listsLoading =
    mousepads.isLoading ||
    glasspads.isLoading ||
    iems.isLoading ||
    accessories.isLoading ||
    comparisons.isLoading ||
    bestPages.isLoading ||
    guides.isLoading;

  if (me.isLoading || (me.isSuccess && listsLoading)) {
    return <CmsPageSkeleton />;
  }

  if (me.isError && !(me.error instanceof AdminApiError && me.error.status === 401)) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not verify session.
      </p>
    );
  }

  const modules = [
    { label: "Mousepads", href: "/cms67/mousepads", ...countStatus(mousepads.data?.mousepads) },
    { label: "Glasspads", href: "/cms67/glasspads", ...countStatus(glasspads.data?.glasspads) },
    { label: "IEMs", href: "/cms67/iems", ...countStatus(iems.data?.iems) },
    { label: "Mouse-skates", href: "/cms67/mouse-skates", ...countStatus(accessories.data?.accessories) },
    { label: "Comparisons", href: "/cms67/comparisons", ...countStatus(comparisons.data?.comparisons) },
    { label: "Best pages", href: "/cms67/best-pages", ...countStatus(bestPages.data?.bestPages) },
    { label: "Guides", href: "/cms67/guides", ...countStatus(guides.data?.guides) },
  ];

  const totals = modules.reduce(
    (acc, module) => ({
      total: acc.total + module.total,
      published: acc.published + module.published,
      draft: acc.draft + module.draft,
    }),
    { total: 0, published: 0, draft: 0 },
  );

  const recent = [
    ...(mousepads.data?.mousepads ?? []).map((row) => ({
      href: `/cms67/mousepads/${row.id}`,
      label: row.name,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Mousepad",
    })),
    ...(glasspads.data?.glasspads ?? []).map((row) => ({
      href: `/cms67/glasspads/${row.id}`,
      label: row.name,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Glasspad",
    })),
    ...(iems.data?.iems ?? []).map((row) => ({
      href: `/cms67/iems/${row.id}`,
      label: row.name,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "IEM",
    })),
    ...(accessories.data?.accessories ?? []).map((row) => ({
      href: `/cms67/mouse-skates/${row.id}`,
      label: row.name,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Mouse-skate",
    })),
    ...(comparisons.data?.comparisons ?? []).map((row) => ({
      href: `/cms67/comparisons/${row.id}`,
      label: row.title,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Comparison",
    })),
    ...(bestPages.data?.bestPages ?? []).map((row) => ({
      href: `/cms67/best-pages/${row.id}`,
      label: row.title,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Best page",
    })),
    ...(guides.data?.guides ?? []).map((row) => ({
      href: `/cms67/guides/${row.id}`,
      label: row.title,
      status: row.status,
      updatedAt: catalogUpdatedAt(row),
      module: "Guide",
    })),
  ]
    .sort((a, b) => {
      const left = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const right = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return right - left;
    })
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow="CMS"
        title="Overview"
        description={`Signed in as ${me.data?.email ?? "admin"}`}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border border-border/80 bg-card/80">
          <CardHeader>
            <CardDescription>Total records</CardDescription>
            <CardTitle className="text-3xl">{totals.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border border-border/80 bg-card/80">
          <CardHeader>
            <CardDescription>Published</CardDescription>
            <CardTitle className="text-3xl">{totals.published}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border border-border/80 bg-card/80">
          <CardHeader>
            <CardDescription>Drafts</CardDescription>
            <CardTitle className="text-3xl">{totals.draft}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border border-border/80 bg-card/80">
          <CardHeader>
            <CardDescription>Catalog health</CardDescription>
            <CardTitle className="text-3xl">
              {health.data ? (health.data.ok ? "OK" : health.data.totals.errors) : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {modules.map((module) => (
          <Card key={module.href} className="border border-border/80 bg-card/80">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{module.label}</CardTitle>
                  <CardDescription>
                    {module.published} published · {module.draft} draft
                  </CardDescription>
                </div>
                <Badge variant="outline">{module.total}</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button size="sm" asChild>
                <Link href={module.href}>Open {module.label}</Link>
              </Button>
              {CMS_NAV.find((item) => item.href === module.href)?.createHref ? (
                <Button size="sm" variant="outline" asChild>
                  <Link href={CMS_NAV.find((item) => item.href === module.href)!.createHref!}>
                    {CMS_NAV.find((item) => item.href === module.href)!.createLabel}
                  </Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ))}
        <Card className="border border-border/80 bg-card/80">
          <CardHeader>
            <CardTitle>Affiliate Links</CardTitle>
            <CardDescription>
              Manage retailer offers, coupon codes, store tags, and click summaries.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" asChild>
              <Link href="/cms67/affiliates">Open affiliate links</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-border/80 bg-card/80">
        <CardHeader>
          <CardTitle>Recent updates</CardTitle>
          <CardDescription>
            Latest catalog and editorial records, ordered by last change.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No records yet.</p>
          ) : (
            recent.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-md border border-border/70 px-3 py-2 hover:bg-muted/50"
              >
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.module}
                    {item.updatedAt
                      ? ` · ${new Date(item.updatedAt).toLocaleString()}`
                      : ""}
                  </p>
                </div>
                <CmsStatusBadge status={item.status} />
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Catalog health</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Schema, image, reference, and source-flag checks.
          </p>
        </div>
        <CatalogHealthPanel compact />
      </div>
    </div>
  );
}
