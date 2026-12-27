import type { Metadata } from "next";
import Link from "@/components/link";

import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Sitemap",
  description:
    "Browse every FragBasic section: mousepads, glasspads, IEMs, mouse skates, best lists, guides, and comparisons.",
  path: "/sitemap",
});

const groups = [
  {
    title: "Catalogs",
    links: [
      { label: "Mousepad database", href: "/mousepads" },
      { label: "Glasspad database", href: "/mousepads/glasspads" },
      { label: "Mousepad brands", href: "/mousepads/brand" },
      { label: "Gaming IEMs", href: "/iems" },
      { label: "Mouse skates", href: "/accessories/mouse-skates" },
    ],
  },
  {
    title: "Compare and choose",
    links: [
      { label: "Mousepad Finder", href: "/mousepads/finder" },
      { label: "Universal mousepad compare", href: "/mousepads/compare/universal" },
      { label: "Published mousepad matchups", href: "/mousepads/compare" },
      { label: "Compare IEMs", href: "/iems/compare" },
      { label: "Truthear Hexa vs Simgot SuperMix 4", href: "/iems/compare/truthear-hexa-vs-simgot-supermix-4" },
      { label: "Wallhack SP-005 vs Razer Atlas", href: "/mousepads/compare/wallhack-sp-005-vs-razer-atlas" },
      { label: "Compare mouse skates", href: "/accessories/mouse-skates/compare" },
      { label: "Best gear lists", href: "/best" },
    ],
  },
  {
    title: "Guides",
    links: [
      { label: "All FPS mousepad guides", href: "/mousepads/guides" },
      { label: "First mousepad guide", href: "/mousepads/guides/first-mousepad-guide" },
      { label: "Control vs speed mousepads", href: "/mousepads/guides/control-vs-speed-mousepads" },
      { label: "Humid climate mousepads", href: "/mousepads/guides/humid-climate-mousepads" },
    ],
  },
  {
    title: "Site",
    links: [
      { label: "Home", href: "/" },
      { label: "Editorial policy", href: "/editorial-policy" },
      { label: "Affiliate disclosure", href: "/disclosure" },
      { label: "XML sitemap", href: "/sitemap.xml" },
    ],
  },
] as const;

export default function SitemapPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="page-hero">
        <SiteBreadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Sitemap" },
          ]}
        />
        <h1 className="page-title mt-4">Sitemap</h1>
        <p className="body-copy mt-4 max-w-2xl">
          Jump back into the catalogs, compare tools, best lists, and guides.
        </p>
      </section>
      <section className="page-section grid gap-8 md:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title} className="soft-panel p-5">
            <h2 className="panel-title">{group.title}</h2>
            <ul className="mt-4 space-y-3">
              {group.links.map((link) => (
                <li key={link.href}>
                  {link.href === "/sitemap.xml" ? (
                    <a href={link.href} className="text-sm text-brand-hover hover:underline">
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className="text-sm text-brand-hover hover:underline">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </main>
  );
}
