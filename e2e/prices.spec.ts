import { expect, test } from "@playwright/test";

test("regional prices change without changing the product or retailer links", async ({
  page,
}) => {
  const path = "/mousepads/artisan-zero-soft";
  let links: string[] | undefined;
  for (const [country, price] of [
    ["IN", "INR 5,699"],
    ["US", "USD 56.99"],
    ["AU", "AUD 99.95"],
    ["GB", "USD 56.99 · US reference"],
  ]) {
    await page.setExtraHTTPHeaders({ "x-vercel-ip-country": country });
    await page.goto(path);
    await expect(
      page.locator("main").getByText(price, { exact: true }).first(),
    ).toBeVisible();
    const stores = page.locator("details").filter({ hasText: "JP Gaming" });
    const current = await stores
      .locator("a")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? ""));
    expect(current).toHaveLength(3);
    expect(current).toEqual(links ?? current);
    links = current;
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
  }
});
