import { Skeleton } from "@/components/ui/skeleton";

export function CmsPageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-6" aria-live="polite" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-3 w-20 rounded-md" />
        <Skeleton className="h-8 w-48 rounded-md" />
        <Skeleton className="h-4 w-72 max-w-full rounded-md" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 rounded-md" />
        ))}
      </div>
      <div className="space-y-2 rounded-md border border-border/80 p-3">
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} className="h-12 rounded-md" />
        ))}
      </div>
      <span className="sr-only">Loading CMS content</span>
    </div>
  );
}

export function CmsInlineStatus({ children }: { children: string }) {
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      {children}
    </p>
  );
}
