import { db } from "../src/db";
import { affiliateOffers, bestPages, comparisons, glasspads, guides, iems, mousepads, mouseSkates } from "../src/db/schema";
import { createEmptyMousepad } from "../src/features/admin/empty-mousepad";
import { createEmptyAccessory } from "../src/features/admin/empty-accessory";
import { createEmptyGlasspad } from "../src/features/admin/empty-glasspad";
import { iemFixture } from "../e2e/fixtures/iem";
import { mouseSkateSchema } from "../src/schemas/accessory";
import { iemSchema } from "../src/schemas/iem";
import { mousepadSchema } from "../src/schemas/mousepad";

async function seed() {
  const url = new URL(process.env.DATABASE_URL ?? "https://invalid");
  if (process.env.E2E_DATABASE !== "1" || !["127.0.0.1", "localhost"].includes(url.hostname)) {
    throw new Error("E2E seed requires E2E_DATABASE=1 and a local disposable database. Remote databases are refused.");
  }
  const baseConsensus = {
    commonComparisons: [],
    strengths: ["Test fixture"],
    weaknesses: ["Synthetic data"],
  };
  for (const [slug, brand, name] of [
    ["test-pad", "Test", "Control Pad"],
    ["test-fast-pad", "Test", "Fast Pad"],
    ["artisan-zero-soft", "Artisan", "Zero Soft"],
  ]) {
    const communityConsensus = {
      ...baseConsensus,
      summary: `Synthetic ${brand} ${name} fixture for browser checks.`,
    };
    const data = mousepadSchema.parse({ ...createEmptyMousepad(), id: slug, slug, brand, name, communityConsensus });
    await db.insert(mousepads).values({ id: slug, slug, brand, name, data }).onConflictDoNothing();
  }
  const glass = mousepadSchema.parse({
    ...createEmptyGlasspad(),
    id: "test-glass",
    slug: "test-glass",
    brand: "Test",
    name: "Glass Pad",
    communityConsensus: {
      ...baseConsensus,
      summary: "Synthetic Test Glass Pad fixture for browser checks.",
    },
  });
  await db.insert(glasspads).values({ id: glass.id, slug: glass.slug, brand: glass.brand, name: glass.name, data: glass }).onConflictDoNothing();
  for (const [slug, brand, name] of [
    ["wallhack-sp-005", "Wallhack", "SP-005"],
    ["razer-atlas", "Razer", "Atlas"],
    ["tekkusai-singularity", "Tekkusai", "Singularity"],
    ["asus-rog-moonstone-ace-l", "ASUS ROG", "Moonstone Ace L"],
  ] as const) {
    const data = mousepadSchema.parse({
      ...createEmptyGlasspad(),
      id: slug,
      slug,
      brand,
      name,
      feel: {
        ...createEmptyGlasspad().feel,
        control: slug === "wallhack-sp-005" ? 4 : createEmptyGlasspad().feel.control,
      },
      communityConsensus: {
        ...baseConsensus,
        summary: `Synthetic ${brand} ${name} fixture for head-to-head checks.`,
      },
    });
    await db.insert(glasspads).values({ id: data.id, slug: data.slug, brand: data.brand, name: data.name, data }).onConflictDoNothing();
  }
  const iem = iemSchema.parse(iemFixture);
  await db.insert(iems).values({ id: iem.id, slug: iem.slug, brand: iem.brand, name: iem.name, data: iem }).onConflictDoNothing();
  for (const [slug, brand, name, shortName] of [
    ["truthear-hexa", "Truthear", "Hexa", "Hexa"],
    ["simgot-supermix-4", "Simgot", "SuperMix 4", "SuperMix 4"],
    ["simgot-em6l", "Simgot", "EM6L", "EM6L"],
    ["truthear-gate", "Truthear", "Gate", "Gate"],
    ["tanchjim-bunny", "Tanchjim", "Bunny", "Bunny"],
    ["kefine-klean", "Kefine", "Klean", "Klean"],
    ["simgot-ew200", "Simgot", "EW200", "EW200"],
  ] as const) {
    const data = iemSchema.parse({
      ...iemFixture,
      id: slug,
      slug,
      brand,
      name,
      shortName,
      communitySummary: `Synthetic ${brand} ${name} fixture for head-to-head checks.`,
    });
    await db.insert(iems).values({ id: data.id, slug: data.slug, brand: data.brand, name: data.name, data }).onConflictDoNothing();
  }
  const skate = mouseSkateSchema.parse({
    ...createEmptyAccessory(), id: "test-dots", slug: "test-dots", brand: "Test", name: "Dots", series: "Test",
    communitySummary: "Synthetic PTFE skate for browser checks.",
  });
  await db.insert(mouseSkates).values({ id: skate.id, slug: skate.slug, brand: skate.brand, name: skate.name, data: skate }).onConflictDoNothing();
  await db.insert(comparisons).values({ id: "test-matchup", slug: "test-matchup", title: "Test matchup", leftSlug: "test-pad", rightSlug: "test-fast-pad", status: "published", data: { slug: "test-matchup", title: "Test matchup", leftSlug: "test-pad", rightSlug: "test-fast-pad", excerpt: "Synthetic comparison fixture.", tags: [] } }).onConflictDoNothing();
  await db.insert(bestPages).values({ id: "test-best", slug: "test-best", title: "Test picks", status: "published", data: { slug: "test-best", title: "Test picks", eyebrow: "Test", description: "Synthetic buying guide fixture.", badge: "Test", hero: "Test", thesis: "Synthetic data.", story: ["Synthetic data."], rules: ["Synthetic data."], pickSlugs: [{ slug: "test-pad", label: "Test", reason: "Fixture", bestFor: "Testing" }], keywords: [], productType: "mousepad" } }).onConflictDoNothing();
  await db.insert(guides).values({ id: "test-guide", slug: "test-guide", title: "Test guide", status: "published", data: { slug: "test-guide", title: "Test guide", eyebrow: "Test", description: "Synthetic editorial fixture.", category: "Test", readingTime: 1, publishedAt: "2026-11-14", intro: "Synthetic data.", sections: [{ heading: "Test section", paragraphs: ["Synthetic data."], bullets: [] }], takeaways: ["Synthetic data."], relatedPadSlugs: ["test-pad"], keywords: [] } }).onConflictDoNothing();
  await db.insert(affiliateOffers).values({
    id: "11111111-1111-4111-8111-111111111111",
    productType: "mousepad",
    productSlug: "test-pad",
    region: "IN",
    storeName: "Headphone Zone",
    affiliateUrl: "https://www.headphonezone.in/products/test-pad",
    couponCode: "FRAGTEST",
    priceAmount: 1999,
    currency: "INR",
    priority: 10,
    isActive: true,
  }).onConflictDoNothing();
  await db.insert(affiliateOffers).values({
    id: "22222222-2222-4222-8222-222222222222",
    productType: "mousepad",
    productSlug: "test-pad",
    region: "GLOBAL",
    storeName: "Linsoul",
    affiliateUrl: "https://www.linsoul.com/products/test-pad",
    couponCode: null,
    priceAmount: 24.99,
    currency: "USD",
    priority: 20,
    isActive: true,
  }).onConflictDoNothing();
  await db.insert(affiliateOffers).values({
    id: "33333333-3333-4333-8333-333333333333",
    productType: "mousepad",
    productSlug: "test-pad",
    region: "US",
    storeName: "Amazon US",
    affiliateUrl: "https://www.amazon.com/s?k=Test+Control+Pad",
    couponCode: null,
    priceAmount: 29.99,
    currency: "USD",
    priority: 10,
    isActive: true,
  }).onConflictDoNothing();
  await db.insert(affiliateOffers).values({
    id: "44444444-4444-4444-8444-444444444444",
    productType: "mousepad",
    productSlug: "test-pad",
    region: "EU",
    storeName: "MaxGaming",
    affiliateUrl: "https://www.maxgaming.com/search?q=Test+Control+Pad",
    couponCode: null,
    priceAmount: 27.99,
    currency: "EUR",
    priority: 10,
    isActive: true,
  }).onConflictDoNothing();
}
seed().then(() => process.exit(0)).catch((error) => { console.error(error.message); process.exit(1); });
