import { unstable_cache } from "next/cache";
import { cache } from "react";

import type { CatalogModule } from "./modules";

/** `revalidateCatalog` clears this tag after a CMS save. */
export function catalogTag(module: CatalogModule) {
  return `catalog:${module}`;
}

/**
 * Shares one catalog download between all pages, instead of one per page
 * render. React's `cache` on top keeps it to one lookup per render.
 *
 * The result is stored as JSON, so return plain data: a `Date` comes back as a
 * string. Return published content only, never draft content.
 *
 * Entries outlive a deployment. The build version in the key makes each new
 * deployment read the database again, which is how changes from import scripts
 * and direct SQL reach the site.
 */
export function sharedCatalogRead<T>(module: CatalogModule, read: () => Promise<T>) {
  return cache(
    unstable_cache(read, [module, process.env.CATALOG_CACHE_VERSION ?? "unversioned"], {
      tags: [catalogTag(module)],
      revalidate: 86400,
    }),
  );
}
