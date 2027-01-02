import { describe, expect, it } from "vitest";
import { buildBreadcrumbJsonLd, buildArticleJsonLd, buildCollectionJsonLd, buildMetadata, buildProductJsonLd, clampDescription } from "./seo";

const product = {
  name: "Test pad", description: "Editorial summary", path: "/mousepads/test-pad",
  brand: "Test", category: "Mousepad",
  review: { name: "Test review", body: "Editorial summary", author: "FragBasic Review Team" },
};

describe("SEO output", () => {
  it("uses the public canonical and absolute social images", () => {
    const metadata = buildMetadata({ title: "Test pad", description: "Test description", path: product.path, image: "/test.png" });
    expect(metadata.alternates).toEqual({ canonical: "https://fragbasic.com/mousepads/test-pad" });
    expect(metadata.openGraph).toMatchObject({ images: [{ url: "https://fragbasic.com/test.png" }] });
  });
  it("generates crawler-compatible Cloudinary social images", () => {
    const metadata = buildMetadata({ title: "Test", description: "Test", path: "/", image: "https://res.cloudinary.com/demo/image/upload/test.webp" });
    expect(metadata.twitter).toMatchObject({ images: ["https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,c_pad,w_1200,h_630,b_auto/test.webp"] });
  });
  it("normalizes whitespace and bounds descriptions", () => {
    expect(clampDescription(" a  test\n description ")).toBe("a test description");
    expect(clampDescription("word ".repeat(100)).length).toBeLessThanOrEqual(160);
  });
  it("emits product identity without inventing an offer or rating", () => {
    expect(buildProductJsonLd(product)).toMatchObject({
      "@type": "Product",
      name: product.name,
      description: product.description,
      brand: { "@type": "Brand", name: product.brand },
    });
    expect(buildProductJsonLd(product)?.offers).toBeUndefined();
    expect(buildProductJsonLd(product)?.review).toBeUndefined();
  });
  it.each([0, -1, NaN, Infinity])("does not emit an invalid offer price: %s", (price) => {
    const data = buildProductJsonLd({ ...product, price });
    expect(data?.offers).toBeUndefined();
    expect(data?.review).toBeUndefined();
  });
  it("uses the supplied offer currency for a regional reference price", () => {
    expect(buildProductJsonLd({ ...product, price: 129.99, priceCurrency: "USD" })?.offers).toMatchObject({
      price: 129.99,
      priceCurrency: "USD",
    });
  });
  it("emits the visible zero-to-ten rating with a team author", () => {
    const data = buildProductJsonLd({ ...product, price: 2000, review: { ...product.review, rating: 0 } });
    expect(data?.review).toMatchObject({ author: { "@type": "Organization" }, reviewRating: { ratingValue: 0, bestRating: 10, worstRating: 0 } });
    expect(data?.offers).toMatchObject({ price: 2000, priceCurrency: "INR" });
  });
  it("always supplies availability for a valid product offer", () => {
    expect(buildProductJsonLd({ ...product, price: 2000 })?.offers).toMatchObject({
      availability: "https://schema.org/InStock",
    });
  });
  it.each([-1, 11, NaN, Infinity])("does not emit an invalid review rating: %s", (rating) => {
    expect(buildProductJsonLd({ ...product, price: 2000, review: { ...product.review, rating } })?.review).toBeUndefined();
  });
  it("keeps products with either a qualifying offer or a rated review", () => {
    expect(buildProductJsonLd({ ...product, price: 2000 })).toMatchObject({ offers: { price: 2000 } });
    expect(buildProductJsonLd({ ...product, review: { ...product.review, rating: 8 } })).toMatchObject({ review: { reviewRating: { ratingValue: 8 } } });
  });
  it("places collection counts on an ItemList", () => {
    const data = buildCollectionJsonLd({ name: "Pads", description: "All pads", path: "/mousepads", itemCount: 5 });
    expect(data.mainEntity).toEqual({ "@type": "ItemList", numberOfItems: 5 });
    expect(data).not.toHaveProperty("numberOfItems");
  });
  it("supplies an article image without inventing dates", () => {
    const data = buildArticleJsonLd({ title: "Guide", description: "A guide", path: "/mousepads/guides/test" });
    expect(data.image).toBe("https://fragbasic.com/og-image.png");
    expect(data.datePublished).toBeUndefined();
    expect(data.dateModified).toBeUndefined();
  });
});


describe("breadcrumb structured data", () => {
  it("gives every linked ancestor an absolute item URL", () => {
    const data = buildBreadcrumbJsonLd([
      { label: "Home", href: "/" },
      { label: "Mousepads", href: "/mousepads" },
      { label: "Artisan Zero" },
    ]);
    expect(data?.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://fragbasic.com/" },
      { "@type": "ListItem", position: 2, name: "Mousepads", item: "https://fragbasic.com/mousepads" },
      { "@type": "ListItem", position: 3, name: "Artisan Zero" },
    ]);
  });
  it("omits an unlinked middle label instead of emitting the Search Console error", () => {
    const data = buildBreadcrumbJsonLd([
      { label: "Home", href: "/" },
      { label: "Accessories" },
      { label: "Mouse Skates" },
    ]);
    expect(data?.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://fragbasic.com/" },
      { "@type": "ListItem", position: 2, name: "Mouse Skates" },
    ]);
  });
  it("retains a supplied current-page URL", () => {
    expect(buildBreadcrumbJsonLd([
      { label: "Home", href: "/" }, { label: "Skates", href: "/accessories/mouse-skates" },
    ])?.itemListElement[1].item).toBe("https://fragbasic.com/accessories/mouse-skates");
  });
  it("ignores whitespace-only parent URLs and renumbers the remaining trail", () => {
    const data = buildBreadcrumbJsonLd([
      { label: "Home", href: "/" }, { label: "Profiles", href: "   " }, { label: "@player" },
    ]);
    expect(data?.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(data?.itemListElement[0].item).toBe("https://fragbasic.com/");
  });
  it.each([[], [{ label: "Home" }], [{ label: "Unlinked parent" }, { label: "Current page" }]].map((items) => ({ items })))("does not emit a trail with fewer than two eligible items: $items", ({ items }) => {
    expect(buildBreadcrumbJsonLd(items)).toBeNull();
  });
});
