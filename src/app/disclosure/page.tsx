import type { Metadata } from "next";
import Link from "@/components/link";
import { SiteBreadcrumbs } from "@/components/site-breadcrumbs";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Affiliate Disclosure",
  description:
    "How FragBasic earns affiliate commissions from Amazon Associates, Impact, and specialty audio and gaming retailers without changing rankings or scores.",
  path: "/disclosure",
});

export default function DisclosurePage() {
  return (
    <main className="page-section mx-auto w-full max-w-4xl">
      <SiteBreadcrumbs items={[{ label: "Home", href: "/" }, { label: "Affiliate disclosure" }]} />
      <h1 className="page-title mt-6">Affiliate disclosure</h1>
      <p className="body-copy mt-5">
        FragBasic is an independent FPS gear database. Some outbound store buttons are affiliate links.
        If you buy through those links, FragBasic may earn a commission at no extra cost to you.
      </p>
      <div className="mt-10 space-y-10 text-base leading-8 text-muted-foreground [&_h2]:mb-3 [&_h2]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
        <section>
          <h2>Amazon Associates</h2>
          <p>
            FragBasic is a participant in the Amazon Services LLC Associates Program and Amazon India
            Associates, affiliate advertising programs designed to provide a means for sites to earn
            advertising fees by linking to Amazon.com, Amazon.in, and related Amazon stores. As an
            Amazon Associate, FragBasic earns from qualifying purchases.
          </p>
        </section>
        <section>
          <h2>Impact and other partner networks</h2>
          <p>
            Some global gaming and peripheral brands, including programs administered through Impact
            and similar networks, may pay FragBasic a commission when a visitor follows a tracked
            partner link and completes a qualifying purchase. Network membership does not change how
            products are scored.
          </p>
        </section>
        <section>
          <h2>Indian and global specialty retailers</h2>
          <p>
            FragBasic also works with Indian audio and gaming retailers such as Headphone Zone, Concept
            Kart, The Audio Store, GenesisPC, Neomacro, Meckeys, and Amazon India, plus international
            specialty stores such as Linsoul, HiFiGo, ShenZhenAudio, Lethal Gaming Gear, MaxGaming,
            Wallhack, Pulsar, Artisan, X-raypad, and Amazon US, UK, DE, and CA. Partner links, coupon
            codes, and store tags are managed by the site owner and can change after a retailer
            approves a partnership.
          </p>
        </section>
        <section>
          <h2>Rankings stay independent</h2>
          <p>
            Affiliate commissions never determine a FragBasic score, best-list ranking, comparison
            verdict, or catalog inclusion. Paid placement is not sold. Store availability and price
            notes remain research references; confirm the current listing with the seller before
            buying.
          </p>
        </section>
        <section>
          <h2>How tracked links work</h2>
          <p>
            Buy buttons on FragBasic go through a first-party redirect so the site can count outbound
            clicks by store, product, and country. Those redirects are marked <code>sponsored</code> and
            are not indexed. Read the{" "}
            <Link href="/editorial-policy">editorial policy</Link> for methodology and corrections.
          </p>
        </section>
      </div>
    </main>
  );
}
