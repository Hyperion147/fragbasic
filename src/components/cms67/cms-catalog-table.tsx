"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";

import { CmsConfirmDialog } from "@/components/cms67/cms-confirm-dialog";
import { CmsStatusBadge } from "@/components/cms67/cms-status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  catalogImageUrl,
  catalogPriceLabel,
  catalogSearchText,
  catalogSpecLabel,
  type CmsCatalogRow,
  type CmsStatus,
} from "@/features/admin/catalog-display";

type SortKey = "name" | "brand" | "status" | "updated";

type Props = {
  rows: CmsCatalogRow[];
  emptyLabel: string;
  editHref: (row: CmsCatalogRow) => string;
  liveHref?: (row: CmsCatalogRow) => string | null;
  brandFilter?: boolean;
  onDelete?: (row: CmsCatalogRow) => void;
  onDuplicate?: (row: CmsCatalogRow) => void;
  onTogglePublish?: (row: CmsCatalogRow) => void;
  pendingId?: string | null;
};

function rowName(row: CmsCatalogRow) {
  return row.name ?? row.title ?? row.slug;
}

export function CmsCatalogTable({
  rows,
  emptyLabel,
  editHref,
  liveHref,
  brandFilter = true,
  onDelete,
  onDuplicate,
  onTogglePublish,
  pendingId,
}: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | CmsStatus>("all");
  const [brand, setBrand] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [deleteTarget, setDeleteTarget] = useState<CmsCatalogRow | null>(null);

  const brands = useMemo(
    () =>
      [...new Set(rows.map((row) => row.brand).filter(Boolean) as string[])].sort(
        (a, b) => a.localeCompare(b),
      ),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const next = rows.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (brand !== "all" && row.brand !== brand) return false;
      if (needle && !catalogSearchText(row).includes(needle)) return false;
      return true;
    });

    next.sort((a, b) => {
      const direction = sortDir === "asc" ? 1 : -1;
      if (sortKey === "status") {
        return a.status.localeCompare(b.status) * direction;
      }
      if (sortKey === "brand") {
        return (a.brand ?? "").localeCompare(b.brand ?? "") * direction;
      }
      if (sortKey === "updated") {
        const left = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const right = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return (left - right) * direction;
      }
      return rowName(a).localeCompare(rowName(b)) * direction;
    });

    return next;
  }, [brand, query, rows, sortDir, sortKey, status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, brand, slug, or specs"
            className="pl-9"
            aria-label="Search catalog rows"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as "all" | CmsStatus)}
          >
            <SelectTrigger className="w-full sm:w-36" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
          {brandFilter ? (
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by brand">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All brands</SelectItem>
                {brands.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Select
            value={sortKey}
            onValueChange={(value) => setSortKey(value as SortKey)}
          >
            <SelectTrigger className="w-full sm:w-36" aria-label="Sort catalog rows">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="brand">Brand</SelectItem>
              <SelectItem value="status">Status</SelectItem>
              <SelectItem value="updated">Updated</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={sortDir === "asc" ? "Sort descending" : "Sort ascending"}
            onClick={() => setSortDir((current) => (current === "asc" ? "desc" : "asc"))}
          >
            {sortDir === "asc" ? (
              <ArrowDownAZ className="size-4" />
            ) : (
              <ArrowUpAZ className="size-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border/80 bg-card/50">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="hidden w-14 sm:table-cell">Image</TableHead>
              <TableHead>Record</TableHead>
              <TableHead className="hidden md:table-cell">Details</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center whitespace-normal text-muted-foreground">
                  {rows.length === 0
                    ? emptyLabel
                    : "No rows match the current search or filters."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => {
                const image = catalogImageUrl(row.data);
                const live = liveHref?.(row) ?? null;
                const busy = pendingId === row.id;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="hidden sm:table-cell">
                      <div className="flex size-10 items-center justify-center overflow-hidden rounded-md border border-border/70 bg-background/70">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image}
                            alt=""
                            className="size-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="min-w-40 whitespace-normal">
                      <div className="min-w-0">
                        <p className="font-medium break-words">{rowName(row)}</p>
                        <p className="text-xs break-all text-muted-foreground">
                          {[row.brand, row.slug].filter(Boolean).join(" · ")}
                        </p>
                        {row.leftSlug && row.rightSlug ? (
                          <p className="font-mono text-xs text-muted-foreground">
                            {row.leftSlug} vs {row.rightSlug}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-normal text-xs text-muted-foreground md:table-cell">
                      <div className="space-y-1">
                        {catalogSpecLabel(row.data) ? (
                          <p>{catalogSpecLabel(row.data)}</p>
                        ) : null}
                        {catalogPriceLabel(row.data) ? (
                          <p>{catalogPriceLabel(row.data)}</p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <CmsStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={editHref(row)} aria-label={`Edit ${rowName(row)}`}>
                            <Pencil className="size-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Edit</span>
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`More actions for ${rowName(row)}`}
                              disabled={busy}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {live ? (
                              <DropdownMenuItem asChild>
                                <Link href={live} target="_blank">
                                  <ExternalLink className="size-3.5" />
                                  View live page
                                </Link>
                              </DropdownMenuItem>
                            ) : null}
                            {onTogglePublish ? (
                              <DropdownMenuItem onClick={() => onTogglePublish(row)}>
                                {row.status === "published"
                                  ? "Unpublish"
                                  : "Publish"}
                              </DropdownMenuItem>
                            ) : null}
                            {onDuplicate ? (
                              <DropdownMenuItem onClick={() => onDuplicate(row)}>
                                <Copy className="size-3.5" />
                                Duplicate
                              </DropdownMenuItem>
                            ) : null}
                            {onDelete ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => setDeleteTarget(row)}
                                >
                                  <Trash2 className="size-3.5" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {rows.length} rows
      </p>
      {onDelete ? (
        <CmsConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          title={deleteTarget ? `Delete ${rowName(deleteTarget)}?` : "Delete record?"}
          description="This removes the catalog record. Referring pages may block the delete until they are updated."
          pending={Boolean(deleteTarget && pendingId === deleteTarget.id)}
          onConfirm={() => {
            if (deleteTarget) onDelete(deleteTarget);
            setDeleteTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
