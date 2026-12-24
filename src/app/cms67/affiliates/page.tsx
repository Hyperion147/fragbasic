"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminApiError } from "@/features/admin/api";
import { useAdminMe } from "@/features/admin/hooks";
import { AFFILIATE_STORE_PRESETS, getAffiliateStorePreset } from "@/lib/affiliates/stores";
import { AFFILIATE_PRODUCT_TYPES, AFFILIATE_REGIONS, type AffiliateProductType, type AffiliateRegion } from "@/lib/affiliates/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
  const router = useRouter();
  const me = useAdminMe();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("");
  const [filterSlug, setFilterSlug] = useState("");
  const [filterRegion, setFilterRegion] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [csv, setCsv] = useState("");
  const [storeDraft, setStoreDraft] = useState<StoreRow | null>(null);
  const [slugHint, setSlugHint] = useState<string | null>(null);
  const [summaryWindow, setSummaryWindow] = useState<"7d" | "30d" | "all">("30d");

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
  const loading = me.isLoading || (me.isSuccess && (offersQuery.isLoading || storesQuery.isLoading || summaryQuery.isLoading));

  useEffect(() => {
    const authError = me.error ?? offersQuery.error ?? storesQuery.error ?? summaryQuery.error;
    if (authError instanceof AdminApiError && authError.status === 401) router.replace("/cms67");
  }, [me.error, offersQuery.error, storesQuery.error, summaryQuery.error, router]);

  async function reload() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "affiliates"] }),
    ]);
  }

  const filtered = useMemo(() => {
    return offers.filter((offer) => {
      if (filterType && offer.productType !== filterType) return false;
      if (filterRegion && offer.region !== filterRegion) return false;
      if (filterSlug && !offer.productSlug.includes(filterSlug.trim().toLowerCase())) return false;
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
        await adminJson(`/api/admin/affiliates/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await adminJson("/api/admin/affiliates", { method: "POST", body: JSON.stringify(payload) });
      }
      setForm(emptyForm);
      setEditingId(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save offer.");
    }
  }

  async function toggleOffer(offer: OfferRow) {
    await adminJson(`/api/admin/affiliates/${offer.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !offer.isActive }),
    });
    await reload();
  }

  async function removeOffer(id: string) {
    await adminJson(`/api/admin/affiliates/${id}`, { method: "DELETE" });
    await reload();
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
    await adminJson("/api/admin/affiliates/stores", { method: "PUT", body: JSON.stringify(storeDraft) });
    await reload();
  }

  async function applyStoreTag(storeName: string) {
    try {
      const result = await adminJson<{ updated: number }>("/api/admin/affiliates/apply-tag", {
        method: "POST",
        body: JSON.stringify({ storeName }),
      });
      setError(null);
      await reload();
      setSlugHint(`Updated ${result.updated} offer URL${result.updated === 1 ? "" : "s"} for ${storeName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not apply store tag.");
    }
  }

  async function importCsv() {
    try {
      await adminJson("/api/admin/affiliates/import", { method: "POST", body: JSON.stringify({ csv }) });
      setCsv("");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed.");
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading affiliate links…</p>;
  if (me.isError || offersQuery.isError || storesQuery.isError || summaryQuery.isError) {
    return <p className="text-sm text-destructive">Could not load affiliate links.</p>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-hover">Partnerships</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Affiliate Links</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Add partner URLs, coupon codes, and store tags without changing code.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/cms67/dashboard">Dashboard</Link>
        </Button>
      </div>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

      {summary ? (
        <section className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold">Partner-pitch click summary</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Use these outbound click totals when emailing stores about a partnership.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {(["7d", "30d", "all"] as const).map((window) => (
              <button
                key={window}
                type="button"
                onClick={() => setSummaryWindow(window)}
                className={`rounded-md border p-4 text-left ${summaryWindow === window ? "border-brand-hover bg-card" : "border-border/80 bg-card/50"}`}
              >
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {window === "all" ? "All-time clicks" : `Last ${window}`}
                </p>
                <p className="mt-2 text-2xl font-semibold">{summary.totals[window]}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  IN {summary.countries[window].find((row) => row.key === "IN")?.clicks ?? 0} · other{" "}
                  {summary.countries[window].find((row) => row.key === "other")?.clicks ?? 0}
                </p>
              </button>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <SummaryList title={`Stores (${summaryWindow === "all" ? "all-time" : summaryWindow})`} rows={summary.stores[summaryWindow]} />
            <SummaryList title={`Products (${summaryWindow === "all" ? "all-time" : summaryWindow})`} rows={summary.products[summaryWindow]} />
            <SummaryList title={`Country (${summaryWindow === "all" ? "all-time" : summaryWindow})`} rows={summary.countries[summaryWindow]} />
          </div>
        </section>
      ) : null}

      <section className="space-y-4 rounded-md border border-border/80 bg-card/50 p-4">
        <h3 className="text-lg font-semibold">{editingId ? "Edit offer" : "Add offer"}</h3>
        <div className="flex flex-wrap gap-2">
          {AFFILIATE_STORE_PRESETS.map((preset) => (
            <Button key={preset.storeName} type="button" size="xs" variant="outline" onClick={() => applyPreset(preset.storeName)}>
              {preset.storeName}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Product type
            <select
              className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              value={form.productType}
              onChange={(event) => setForm({ ...form, productType: event.target.value as AffiliateProductType })}
            >
              {AFFILIATE_PRODUCT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Product slug
            <Input className="mt-1" value={form.productSlug} onChange={(event) => setForm({ ...form, productSlug: event.target.value })} onBlur={() => void lookupSlug()} />
            {slugHint ? <span className="mt-1 block text-xs text-muted-foreground">{slugHint}</span> : null}
          </label>
          <label className="text-sm">
            Store
            <Input className="mt-1" value={form.storeName} onChange={(event) => setForm({ ...form, storeName: event.target.value })} />
          </label>
          <label className="text-sm">
            Region
            <select
              className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              value={form.region}
              onChange={(event) => setForm({ ...form, region: event.target.value as AffiliateRegion })}
            >
              {AFFILIATE_REGIONS.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </label>
          <label className="text-sm md:col-span-2">
            Affiliate URL (https only)
            <Input className="mt-1" value={form.affiliateUrl} onChange={(event) => setForm({ ...form, affiliateUrl: event.target.value })} />
          </label>
          <label className="text-sm">
            Coupon code
            <Input className="mt-1" value={form.couponCode} onChange={(event) => setForm({ ...form, couponCode: event.target.value })} />
          </label>
          <label className="text-sm">
            Price / currency
            <div className="mt-1 flex gap-2">
              <Input value={form.priceAmount} onChange={(event) => setForm({ ...form, priceAmount: event.target.value })} />
              <Input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
            </div>
          </label>
          <label className="text-sm">
            Priority
            <Input className="mt-1" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
            Active
          </label>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={() => void saveOffer()}>{editingId ? "Save changes" : "Create offer"}</Button>
          {editingId ? (
            <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</Button>
          ) : null}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Input placeholder="Filter slug" value={filterSlug} onChange={(event) => setFilterSlug(event.target.value)} className="max-w-xs" />
          <select className="h-10 rounded-md border border-border bg-background px-3 text-sm" value={filterType} onChange={(event) => setFilterType(event.target.value)}>
            <option value="">All types</option>
            {AFFILIATE_PRODUCT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
          <select className="h-10 rounded-md border border-border bg-background px-3 text-sm" value={filterRegion} onChange={(event) => setFilterRegion(event.target.value)}>
            <option value="">All regions</option>
            {AFFILIATE_REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
          </select>
        </div>
        <div className="rounded-md border border-border/80 bg-card/50">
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
                <TableRow><TableCell colSpan={6} className="text-muted-foreground">No offers match these filters.</TableCell></TableRow>
              ) : filtered.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell className="font-mono text-xs">{offer.productType}/{offer.productSlug}</TableCell>
                  <TableCell>{offer.storeName}</TableCell>
                  <TableCell>{offer.region}</TableCell>
                  <TableCell>{offer.clickCount}</TableCell>
                  <TableCell><Badge variant={offer.isActive ? "default" : "secondary"}>{offer.isActive ? "active" : "inactive"}</Badge></TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button size="xs" variant="ghost" onClick={() => editOffer(offer)}>Edit</Button>
                    <Button size="xs" variant="ghost" onClick={() => void toggleOffer(offer)}>{offer.isActive ? "Disable" : "Enable"}</Button>
                    <Button size="xs" variant="ghost" onClick={() => void removeOffer(offer.id)}>Delete</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="space-y-4 rounded-md border border-border/80 bg-card/50 p-4">
        <h3 className="text-lg font-semibold">Store tags and coupons</h3>
        <p className="text-sm text-muted-foreground">
          When a store approves a partner tag, save it here and apply it to every offer for that store.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {stores.map((store) => (
            <div key={store.storeName} className="rounded-md border border-border/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{store.storeName}</p>
                <Badge variant="outline">{store.region} · {store.currency}</Badge>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {store.affiliateParamName || "ref"}={store.affiliateParamValue || "not set"}
                {store.defaultCouponCode ? ` · coupon ${store.defaultCouponCode}` : ""}
              </p>
              <div className="mt-3 flex gap-2">
                <Button size="xs" variant="outline" onClick={() => setStoreDraft(store)}>Edit tag</Button>
                <Button size="xs" onClick={() => void applyStoreTag(store.storeName)}>Apply to offers</Button>
              </div>
            </div>
          ))}
        </div>
        {storeDraft ? (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm">Param name<Input className="mt-1" value={storeDraft.affiliateParamName ?? ""} onChange={(event) => setStoreDraft({ ...storeDraft, affiliateParamName: event.target.value })} /></label>
            <label className="text-sm">Param value / tag<Input className="mt-1" value={storeDraft.affiliateParamValue ?? ""} onChange={(event) => setStoreDraft({ ...storeDraft, affiliateParamValue: event.target.value })} /></label>
            <label className="text-sm">Default coupon<Input className="mt-1" value={storeDraft.defaultCouponCode ?? ""} onChange={(event) => setStoreDraft({ ...storeDraft, defaultCouponCode: event.target.value })} /></label>
            <div className="flex items-end gap-2">
              <Button type="button" onClick={() => void saveStore()}>Save store</Button>
              <Button type="button" variant="outline" onClick={() => setStoreDraft(null)}>Close</Button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="space-y-3 rounded-md border border-border/80 bg-card/50 p-4">
        <h3 className="text-lg font-semibold">Bulk paste / CSV import</h3>
        <p className="text-sm text-muted-foreground">
          Columns: productType, productSlug, region, storeName, affiliateUrl, couponCode, priceAmount, currency, priority, isActive
        </p>
        <Textarea value={csv} onChange={(event) => setCsv(event.target.value)} placeholder="iem,test-iem,IN,Headphone Zone,https://www.headphonezone.in/products/example,FRAG,1999,INR,10,true" />
        <Button type="button" onClick={() => void importCsv()}>Import offers</Button>
      </section>
    </div>
  );
}

function SummaryList({ title, rows }: { title: string; rows: Array<{ key: string; clicks: number }> }) {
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
