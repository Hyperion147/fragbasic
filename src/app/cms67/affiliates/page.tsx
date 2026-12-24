"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { CmsConfirmDialog } from "@/components/cms67/cms-confirm-dialog";
import { CmsPageHeader } from "@/components/cms67/cms-page-header";
import { CmsPageSkeleton } from "@/components/cms67/cms-loading";
import { useCmsToast } from "@/components/cms67/cms-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { AdminApiError } from "@/features/admin/api";
import { useAdminMe } from "@/features/admin/hooks";
import { useCmsAuthRedirect } from "@/features/admin/use-cms-auth-redirect";
import {
  AFFILIATE_STORE_PRESETS,
  getAffiliateStorePreset,
} from "@/lib/affiliates/stores";
import {
  AFFILIATE_PRODUCT_TYPES,
  AFFILIATE_REGIONS,
  type AffiliateProductType,
  type AffiliateRegion,
} from "@/lib/affiliates/types";

type OfferRow = {
  id: string;
  productType: AffiliateProductType;
  productSlug: string;
  region: AffiliateRegion;
  storeName: string;
  affiliateUrl: string;
  couponCode: string | null;
  priceAmount: number | null;
  currency: string | null;
  priority: number;
  isActive: boolean;
  clickCount: number;
};

type StoreRow = {
  storeName: string;
  region: AffiliateRegion;
  currency: string;
  affiliateParamName: string | null;
  affiliateParamValue: string | null;
  defaultCouponCode: string | null;
};

type Summary = {
  totals: Record<"7d" | "30d" | "all", number>;
  stores: Record<"7d" | "30d" | "all", Array<{ key: string; clicks: number }>>;
  products: Record<"7d" | "30d" | "all", Array<{ key: string; clicks: number }>>;
  countries: Record<"7d" | "30d" | "all", Array<{ key: string; clicks: number }>>;
};

const emptyForm = {
  productType: "iem" as AffiliateProductType,
  productSlug: "",
  region: "IN" as AffiliateRegion,
  storeName: "Headphone Zone",
  affiliateUrl: "",
  couponCode: "",
  priceAmount: "",
  currency: "INR",
  priority: "100",
  isActive: true,
};

async function adminJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) {
    throw new AdminApiError(response.status, body?.error ?? response.statusText);
  }
  return body as T;
}

export default function CmsAffiliatesPage() {
  const me = useAdminMe();
  const queryClient = useQueryClient();
  const { notify } = useCmsToast();
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterSlug, setFilterSlug] = useState("");
  const [filterRegion, setFilterRegion] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [csv, setCsv] = useState("");
  const [storeDraft, setStoreDraft] = useState<StoreRow | null>(null);
  const [slugHint, setSlugHint] = useState<string | null>(null);
  const [summaryWindow, setSummaryWindow] = useState<"7d" | "30d" | "all">("30d");
  const [deleteTarget, setDeleteTarget] = useState<OfferRow | null>(null);

  const offersQuery = useQuery({
    queryKey: ["admin", "affiliates"],
    queryFn: () => adminJson<{ offers: OfferRow[] }>("/api/admin/affiliates"),
    enabled: me.isSuccess,
    retry: false,
  });
  const storesQuery = useQuery({
    queryKey: ["admin", "affiliates", "stores"],
    queryFn: () => adminJson<{ stores: StoreRow[] }>("/api/admin/affiliates/stores"),
    enabled: me.isSuccess,
    retry: false,
  });
  const summaryQuery = useQuery({
    queryKey: ["admin", "affiliates", "summary"],
    queryFn: () => adminJson<{ summary: Summary }>("/api/admin/affiliates/summary"),
    enabled: me.isSuccess,
    retry: false,
  });
  const offers = useMemo(() => offersQuery.data?.offers ?? [], [offersQuery.data?.offers]);
  const stores = useMemo(() => storesQuery.data?.stores ?? [], [storesQuery.data?.stores]);
  const summary = summaryQuery.data?.summary ?? null;
  const loading =
    me.isLoading ||
    (me.isSuccess &&
      (offersQuery.isLoading || storesQuery.isLoading || summaryQuery.isLoading));

  useCmsAuthRedirect(
    me.error,
    offersQuery.error,
    storesQuery.error,
    summaryQuery.error,
  );

  async function reload() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "affiliates"] }),
    ]);
  }

  const filtered = useMemo(() => {
    return offers.filter((offer) => {
      if (filterType !== "all" && offer.productType !== filterType) return false;
      if (filterRegion !== "all" && offer.region !== filterRegion) return false;
      if (filterSlug && !offer.productSlug.includes(filterSlug.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [offers, filterType, filterRegion, filterSlug]);

  function applyPreset(storeName: string) {
    const preset = getAffiliateStorePreset(storeName);
    const saved = stores.find((store) => store.storeName === storeName);
    setForm((current) => ({
      ...current,
      storeName,
      region: saved?.region ?? preset?.region ?? current.region,
      currency: saved?.currency ?? preset?.currency ?? current.currency,
      couponCode: current.couponCode || saved?.defaultCouponCode || "",
    }));
  }

  async function lookupSlug() {
    if (!form.productSlug.trim()) {
      setSlugHint(null);
      return;
    }
    const data = await adminJson<{ products: Array<{ slug: string; name: string }> }>(
      `/api/admin/affiliates/products?type=${form.productType}&q=${encodeURIComponent(form.productSlug.trim())}`,
    );
    const match = data.products.find((product) => product.slug === form.productSlug.trim());
    setSlugHint(match ? match.name : "No catalog product matches that slug.");
  }

  async function saveOffer() {
    setError(null);
    const payload = {
      productType: form.productType,
      productSlug: form.productSlug.trim(),
      region: form.region,
      storeName: form.storeName.trim(),
      affiliateUrl: form.affiliateUrl.trim(),
      couponCode: form.couponCode.trim() || null,
      priceAmount: form.priceAmount.trim() ? Number(form.priceAmount) : null,
      currency: form.currency.trim() || null,
      priority: Number(form.priority) || 100,
      isActive: form.isActive,
    };
    try {
      if (editingId) {
        await adminJson(`/api/admin/affiliates/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Offer saved", "success");
      } else {
        await adminJson("/api/admin/affiliates", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Offer created", "success");
      }
      setForm(emptyForm);
      setEditingId(null);
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save offer.";
      setError(message);
      notify(message, "error");
    }
  }

  async function toggleOffer(offer: OfferRow) {
    try {
      await adminJson(`/api/admin/affiliates/${offer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      notify(offer.isActive ? "Offer disabled" : "Offer enabled", "success");
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update offer.";
      setError(message);
      notify(message, "error");
    }
  }

  async function removeOffer(id: string) {
    try {
      await adminJson(`/api/admin/affiliates/${id}`, { method: "DELETE" });
      notify("Offer deleted", "success");
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete offer.";
      setError(message);
      notify(message, "error");
    }
  }

  function editOffer(offer: OfferRow) {
    setEditingId(offer.id);
    setForm({
      productType: offer.productType,
      productSlug: offer.productSlug,
      region: offer.region,
      storeName: offer.storeName,
      affiliateUrl: offer.affiliateUrl,
      couponCode: offer.couponCode ?? "",
      priceAmount: offer.priceAmount == null ? "" : String(offer.priceAmount),
      currency: offer.currency ?? "",
      priority: String(offer.priority),
      isActive: offer.isActive,
    });
  }

  async function saveStore() {
    if (!storeDraft) return;
    try {
      await adminJson("/api/admin/affiliates/stores", {
        method: "PUT",
        body: JSON.stringify(storeDraft),
      });
      notify(`Saved ${storeDraft.storeName} tag`, "success");
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save store.";
      setError(message);
      notify(message, "error");
    }
  }

  async function applyStoreTag(storeName: string) {
    try {
      const result = await adminJson<{ updated: number }>("/api/admin/affiliates/apply-tag", {
        method: "POST",
        body: JSON.stringify({ storeName }),
      });
      setError(null);
      await reload();
      const hint = `Updated ${result.updated} offer URL${result.updated === 1 ? "" : "s"} for ${storeName}.`;
      setSlugHint(hint);
      notify(hint, "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not apply store tag.";
      setError(message);
      notify(message, "error");
    }
  }

  async function importCsv() {
    try {
      await adminJson("/api/admin/affiliates/import", {
        method: "POST",
        body: JSON.stringify({ csv }),
      });
      setCsv("");
      notify("Offers imported", "success");
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : "CSV import failed.";
      setError(message);
      notify(message, "error");
    }
  }

  if (loading) return <CmsPageSkeleton rows={6} />;
  if (me.isError || offersQuery.isError || storesQuery.isError || summaryQuery.isError) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not load affiliate links.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow="Partnerships"
        title="Affiliate Links"
        description="Add partner URLs, coupon codes, and store tags without changing code."
      />

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {summary ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Partner-pitch click summary
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use these outbound click totals when emailing stores about a partnership.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {(["7d", "30d", "all"] as const).map((window) => (
              <button
                key={window}
                type="button"
                onClick={() => setSummaryWindow(window)}
                className={`rounded-md border p-4 text-left ${
                  summaryWindow === window
                    ? "border-brand-hover bg-card"
                    : "border-border/80 bg-card/50"
                }`}
              >
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {window === "all" ? "All-time clicks" : `Last ${window}`}
                </p>
                <p className="mt-2 text-2xl font-semibold">{summary.totals[window]}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  IN {summary.countries[window].find((row) => row.key === "IN")?.clicks ?? 0} ·
                  other {summary.countries[window].find((row) => row.key === "other")?.clicks ?? 0}
                </p>
              </button>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <SummaryList
              title={`Stores (${summaryWindow === "all" ? "all-time" : summaryWindow})`}
              rows={summary.stores[summaryWindow]}
            />
            <SummaryList
              title={`Products (${summaryWindow === "all" ? "all-time" : summaryWindow})`}
              rows={summary.products[summaryWindow]}
            />
            <SummaryList
              title={`Country (${summaryWindow === "all" ? "all-time" : summaryWindow})`}
              rows={summary.countries[summaryWindow]}
            />
          </div>
        </section>
      ) : null}

      <Card className="border border-border/80 bg-card/80">
        <CardHeader>
          <CardTitle>{editingId ? "Edit offer" : "Add offer"}</CardTitle>
          <CardDescription>
            Start from a store preset, then confirm the product slug and HTTPS URL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {AFFILIATE_STORE_PRESETS.map((preset) => (
              <Button
                key={preset.storeName}
                type="button"
                size="xs"
                variant="outline"
                onClick={() => applyPreset(preset.storeName)}
              >
                {preset.storeName}
              </Button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="affiliate-product-type">Product type</Label>
              <Select
                value={form.productType}
                onValueChange={(value) =>
                  setForm({ ...form, productType: value as AffiliateProductType })
                }
              >
                <SelectTrigger id="affiliate-product-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AFFILIATE_PRODUCT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliate-product-slug">Product slug</Label>
              <Input
                id="affiliate-product-slug"
                value={form.productSlug}
                onChange={(event) => setForm({ ...form, productSlug: event.target.value })}
                onBlur={() => void lookupSlug()}
              />
              {slugHint ? (
                <span className="block text-xs text-muted-foreground">{slugHint}</span>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliate-store">Store</Label>
              <Input
                id="affiliate-store"
                value={form.storeName}
                onChange={(event) => setForm({ ...form, storeName: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliate-region">Region</Label>
              <Select
                value={form.region}
                onValueChange={(value) =>
                  setForm({ ...form, region: value as AffiliateRegion })
                }
              >
                <SelectTrigger id="affiliate-region" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AFFILIATE_REGIONS.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="affiliate-url">Affiliate URL (https only)</Label>
              <Input
                id="affiliate-url"
                value={form.affiliateUrl}
                onChange={(event) => setForm({ ...form, affiliateUrl: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliate-coupon">Coupon code</Label>
              <Input
                id="affiliate-coupon"
                value={form.couponCode}
                onChange={(event) => setForm({ ...form, couponCode: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Price / currency</Label>
              <div className="flex gap-2">
                <Input
                  aria-label="Price amount"
                  value={form.priceAmount}
                  onChange={(event) => setForm({ ...form, priceAmount: event.target.value })}
                />
                <Input
                  aria-label="Currency"
                  value={form.currency}
                  onChange={(event) => setForm({ ...form, currency: event.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliate-priority">Priority</Label>
              <Input
                id="affiliate-priority"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-border/70 px-3 py-2">
              <Label htmlFor="affiliate-active">Active</Label>
              <Switch
                id="affiliate-active"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void saveOffer()}>
              {editingId ? "Save changes" : "Create offer"}
            </Button>
            {editingId ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex flex-col gap-2 lg:flex-row">
          <Input
            placeholder="Filter slug"
            value={filterSlug}
            onChange={(event) => setFilterSlug(event.target.value)}
            className="lg:max-w-xs"
            aria-label="Filter slug"
          />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full lg:w-40" aria-label="Filter by product type">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {AFFILIATE_PRODUCT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterRegion} onValueChange={setFilterRegion}>
            <SelectTrigger className="w-full lg:w-40" aria-label="Filter by region">
              <SelectValue placeholder="All regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All regions</SelectItem>
              {AFFILIATE_REGIONS.map((region) => (
                <SelectItem key={region} value={region}>
                  {region}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto rounded-md border border-border/80 bg-card/50">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    No offers match these filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((offer) => (
                  <TableRow key={offer.id}>
                    <TableCell className="font-mono text-xs">
                      {offer.productType}/{offer.productSlug}
                    </TableCell>
                    <TableCell>{offer.storeName}</TableCell>
                    <TableCell>{offer.region}</TableCell>
                    <TableCell>{offer.clickCount}</TableCell>
                    <TableCell>
                      <Badge variant={offer.isActive ? "default" : "secondary"}>
                        {offer.isActive ? "active" : "inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button size="xs" variant="ghost" onClick={() => editOffer(offer)}>
                        Edit
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => void toggleOffer(offer)}
                      >
                        {offer.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setDeleteTarget(offer)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <Card className="border border-border/80 bg-card/80">
        <CardHeader>
          <CardTitle>Store tags and coupons</CardTitle>
          <CardDescription>
            When a store approves a partner tag, save it here and apply it to every offer
            for that store.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {stores.map((store) => (
              <div key={store.storeName} className="rounded-md border border-border/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{store.storeName}</p>
                  <Badge variant="outline">
                    {store.region} · {store.currency}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {store.affiliateParamName || "ref"}={store.affiliateParamValue || "not set"}
                  {store.defaultCouponCode ? ` · coupon ${store.defaultCouponCode}` : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="xs" variant="outline" onClick={() => setStoreDraft(store)}>
                    Edit tag
                  </Button>
                  <Button size="xs" onClick={() => void applyStoreTag(store.storeName)}>
                    Apply to offers
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {storeDraft ? (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="store-param-name">Param name</Label>
                <Input
                  id="store-param-name"
                  value={storeDraft.affiliateParamName ?? ""}
                  onChange={(event) =>
                    setStoreDraft({ ...storeDraft, affiliateParamName: event.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="store-param-value">Param value / tag</Label>
                <Input
                  id="store-param-value"
                  value={storeDraft.affiliateParamValue ?? ""}
                  onChange={(event) =>
                    setStoreDraft({ ...storeDraft, affiliateParamValue: event.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="store-default-coupon">Default coupon</Label>
                <Input
                  id="store-default-coupon"
                  value={storeDraft.defaultCouponCode ?? ""}
                  onChange={(event) =>
                    setStoreDraft({ ...storeDraft, defaultCouponCode: event.target.value })
                  }
                />
              </div>
              <div className="flex items-end gap-2">
                <Button type="button" onClick={() => void saveStore()}>
                  Save store
                </Button>
                <Button type="button" variant="outline" onClick={() => setStoreDraft(null)}>
                  Close
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border border-border/80 bg-card/80">
        <CardHeader>
          <CardTitle>Bulk paste / CSV import</CardTitle>
          <CardDescription>
            Columns: productType, productSlug, region, storeName, affiliateUrl, couponCode,
            priceAmount, currency, priority, isActive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
            placeholder="iem,test-iem,IN,Headphone Zone,https://www.headphonezone.in/products/example,FRAG,1999,INR,10,true"
            aria-label="Affiliate offer CSV"
          />
          <Button type="button" onClick={() => void importCsv()}>
            Import offers
          </Button>
        </CardContent>
      </Card>

      <CmsConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? `Delete ${deleteTarget.storeName} offer?`
            : "Delete offer?"
        }
        description="This removes the affiliate offer and its public buy links."
        onConfirm={() => {
          if (deleteTarget) void removeOffer(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

function SummaryList({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ key: string; clicks: number }>;
}) {
  return (
    <div className="rounded-md border border-border/80 bg-card/50 p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {rows.slice(0, 8).map((row) => (
          <li key={row.key} className="flex justify-between gap-3">
            <span className="truncate text-muted-foreground">{row.key}</span>
            <span>{row.clicks}</span>
          </li>
        ))}
        {rows.length === 0 ? <li className="text-muted-foreground">No clicks yet.</li> : null}
      </ul>
    </div>
  );
}
