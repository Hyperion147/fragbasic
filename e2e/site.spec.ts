import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const routes = ["/", "/mousepads", "/mousepads/compare/universal", "/iems", "/iems/compare", "/accessories/mouse-skates", "/accessories/mouse-skates/browse", "/best", "/best/mouse-skates", "/best/gaming-iems", "/best/budget-iems-india", "/best/cs2-mousepads", "/mousepads/guides", "/editorial-policy", "/disclosure", "/cms67"];
for (const route of routes) {
  test(`accessible responsive route ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  });
}

test("skip navigation is keyboard accessible", async ({ page }) => {
  await page.goto("/"); await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("mobile navigation closes with Escape and returns focus", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile navigation only");
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open navigation" });
  await trigger.click(); await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByText("1 link", { exact: true })).toHaveCount(2);
  await expect(page.getByRole("dialog").getByText("1 links")).toHaveCount(0);
  await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(trigger).toBeFocused();
});

test("product details preserve evidence, links and structured data", async ({ page, request }) => {
  const index = await (await request.get("/api/search-index")).json();
  const product = index.items.find((item: { href: string }) => /^\/mousepads\/[^/]+$/.test(item.href) && !/compare|guides|glasspads|brand/.test(item.href));
  test.skip(!product, "Catalog is empty");
  await page.goto(product.href);
  await expect(page.getByText(/Record updated/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Methodology, sources and disclosures" })).toBeVisible();
  expect(await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.every((node) => Boolean(JSON.parse(node.textContent ?? "{}"))))).toBe(true);
  const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
});

test("product pages emit truthful Product structured data", async ({ page }) => {
  await page.goto("/mousepads/wallhack-sp-005");
  const wallhack = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
    nodes.map((node) => JSON.parse(node.textContent ?? "{}")).find((data) => data["@type"] === "Product"),
  );
  expect(wallhack).toMatchObject({
    "@type": "Product",
    name: "Wallhack SP-005",
    offers: { price: 129.99, priceCurrency: "USD" },
  });
  expect(wallhack.review).toBeUndefined();

  await page.goto("/accessories/mouse-skates/test-dots");
  const skate = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
    nodes.map((node) => JSON.parse(node.textContent ?? "{}")).find((data) => data["@type"] === "Product"),
  );
  expect(skate).toMatchObject({ "@type": "Product", name: "Test Dots" });
  expect(skate.offers).toBeUndefined();
  expect(skate.review).toBeUndefined();
});

test("admin reads and writes reject anonymous requests @http-only", async ({ request }) => {
  for (const catalogModule of ["mousepads", "glasspads", "iems", "accessories", "comparisons", "best-pages", "guides", "affiliates"]) {
    const base = `/api/admin/${catalogModule}`;
    expect((await request.get(base)).status()).toBe(401);
    expect((await request.post(base, { data: {} })).status()).toBe(401);
    expect((await request.patch(`${base}/nonexistent`, { data: {} })).status()).toBe(401);
    expect((await request.delete(`${base}/nonexistent`)).status()).toBe(401);
  }
});


test("canonical host redirect, private indexing and missing pages @http-only", async ({ request }) => {
  const redirect = await request.get("/mousepads", { headers: { host: "www.fragbasic.com" }, maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("https://fragbasic.com/mousepads");
  const cms = await (await request.get("/cms67")).text();
  expect(cms).toContain('content="noindex, nofollow"');
  expect(cms).not.toContain('rel="canonical"');
  const accountResponse = await request.get("/account");
  expect(accountResponse.status()).toBe(200);
  expect(accountResponse.headers()["cache-control"]).toContain("private");
  expect(accountResponse.headers()["cache-control"]).toContain("no-store");
  const accountHtml = await accountResponse.text();
  expect(accountHtml).toContain('content="noindex, nofollow"');
  expect(accountHtml).not.toContain('rel="canonical"');
  for (const path of ["/mousepads/nonexistent-audit-product", "/iems/nonexistent-audit-product", "/best/nonexistent-audit-guide"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const guidesRedirect = await request.get("/guides", { maxRedirects: 0 });
  expect(guidesRedirect.status()).toBe(308);
  expect(guidesRedirect.headers().location).toBe("/mousepads/guides");
  const glasspadsRedirect = await request.get("/glasspads", { maxRedirects: 0 });
  expect(glasspadsRedirect.status()).toBe(308);
  expect(glasspadsRedirect.headers().location).toBe("/mousepads/glasspads");
});

test("website responses include baseline HTTP security headers and private route directives @http-only", async ({ request }) => {
  const home = await request.get("/");
  expect(home.status()).toBe(200);
  const homeHeaders = home.headers();
  expect(homeHeaders["x-content-type-options"]).toBe("nosniff");
  expect(homeHeaders["x-frame-options"]).toBe("DENY");
  expect(homeHeaders["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(homeHeaders["permissions-policy"]).toContain("camera=()");
  expect(homeHeaders["cross-origin-opener-policy"]).toBe("same-origin");
  expect(homeHeaders["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(homeHeaders["x-powered-by"]).toBeUndefined();

  for (const privatePath of ["/cms67", "/account", "/api/admin/me"]) {
    const res = await request.get(privatePath);
    const headers = res.headers();
    expect(headers["cache-control"], privatePath).toContain("private");
    expect(headers["cache-control"], privatePath).toContain("no-store");
    expect(headers["x-robots-tag"], privatePath).toBe("noindex, nofollow");
  }
});


test("reduced-motion preferences are respected", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const motion = await page.locator("a").first().evaluate((element) => ({ animation: getComputedStyle(element).animationDuration, transition: getComputedStyle(element).transitionDuration }));
  expect(parseFloat(motion.animation)).toBeLessThan(0.001);
  expect(parseFloat(motion.transition)).toBeLessThan(0.001);
});

test("breadcrumb ancestors include item URLs in rendered structured data", async ({ page }) => {
  for (const path of ["/accessories/mouse-skates", "/mousepads/brand", "/mousepads/guides"]) {
    expect((await page.goto(path))?.status()).toBe(200);
    const trails = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
      scripts.flatMap((script) => {
        const data = JSON.parse(script.textContent ?? "{}") as {
          "@type"?: string;
          itemListElement?: Array<{ name: string; position: number; item?: string }>;
        };
        return data["@type"] === "BreadcrumbList" ? [data.itemListElement ?? []] : [];
      }),
    );
    expect(trails).toHaveLength(1);
    expect(trails[0].length).toBeGreaterThanOrEqual(2);
    for (const [index, entry] of trails[0].entries()) {
      expect(entry.position).toBe(index + 1);
      if (index < trails[0].length - 1) expect(entry.item).toMatch(/^https:\/\/fragbasic\.fun\//);
    }
    if (path === "/accessories/mouse-skates") {
      await expect(page.getByRole("navigation", { name: "Breadcrumb", exact: true }).getByText("Accessories", { exact: true })).toHaveCount(0);
    }
  }
});

test("matchups link to both profiles and profiles link to alternatives", async ({ page }) => {
  await page.goto("/mousepads/compare/test-matchup");
  const titles = page.locator("main h2 a");
  await expect(titles.filter({ hasText: "Fast Pad" })).toHaveAttribute("href", "/mousepads/test-fast-pad");
  const control = titles.filter({ hasText: "Control Pad" });
  await expect(control).toHaveAttribute("href", "/mousepads/test-pad");
  await control.click();
  await expect(page.getByText("Related alternatives", { exact: true })).toBeVisible();
  await expect(page.locator('article a[href="/mousepads/test-fast-pad"]').first()).toBeVisible();
  await expect(
    page.locator('article a[href="/mousepads/test-pad"], article a[href="/mousepads/test-glass"]'),
  ).toHaveCount(0);
});
