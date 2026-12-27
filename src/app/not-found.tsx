import Link from "@/components/link";

import { Button } from "@/components/ui/button";

const destinations = [
  { label: "Mousepad database", href: "/mousepads" },
  { label: "Gaming IEMs", href: "/iems" },
  { label: "Mousepad Finder", href: "/mousepads/finder" },
  { label: "Best gear lists", href: "/best" },
  { label: "Guides", href: "/mousepads/guides" },
  { label: "Glasspads", href: "/mousepads/glasspads" },
] as const;

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="page-hero">
        <p className="compact-label">404</p>
        <h1 className="page-title mt-4">This page is not in the catalog.</h1>
        <p className="body-copy mt-4 max-w-2xl">
          The URL may be mistyped, or the page may have moved. Use search in the
          header, or jump back to a core FragBasic section.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/sitemap">Open the sitemap</Link>
          </Button>
        </div>
      </section>
      <section className="page-section">
        <h2 className="section-title">Keep browsing</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <li key={destination.href}>
              <Link
                href={destination.href}
                className="block rounded-lg border border-border bg-card/70 px-4 py-4 text-sm font-medium hover:border-brand-hover/50"
              >
                {destination.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
