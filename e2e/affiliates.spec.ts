import { expect, test } from "@playwright/test";
import postgres from "postgres";

const OFFER_ID = "11111111-1111-4111-8111-111111111111";

test("admin alias redirects to the CMS login", async ({ request }) => {
  const response = await request.get("/admin", { maxRedirects: 0 });
  expect([307, 308]).toContain(response.status());
  expect(response.headers().location).toMatch(/\/cms67\/?$/);
});

test("disclosure page explains affiliate programs and is linked from the footer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Affiliate disclosure" })).toBeVisible();
  await page.goto("/disclosure");
  await expect(page.getByRole("heading", { level: 1, name: "Affiliate disclosure" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Amazon Associates" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Impact and other partner networks" })).toBeVisible();
  await expect(page.getByRole("link", { name: "editorial policy", exact: true })).toBeVisible();
});

test("seeded product pages render Where to Buy with a sponsored tracked link", async ({ page }) => {
  await page.goto("/mousepads/test-pad");
  await expect(page.getByRole("heading", { name: "Where to Buy" })).toBeVisible();
  await expect(page.locator("section[aria-labelledby='where-to-buy-heading'] li").first()).toContainText("Headphone Zone");
  const buy = page.getByRole("link", { name: /Buy at Headphone Zone/ });
  await expect(buy).toHaveAttribute("href", `/go/${OFFER_ID}?src=%2Fmousepads%2Ftest-pad`);
  await expect(buy).toHaveAttribute("rel", "sponsored noopener noreferrer");
  await expect(page.getByRole("button", { name: /Copy coupon FRAGTEST/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Affiliate disclosure" }).first()).toBeVisible();
});

test("Where to Buy keeps India stores for unknown or IN visitors", async ({ page }) => {
  await page.goto("/mousepads/test-pad");
  const stores = page.locator("section[aria-labelledby='where-to-buy-heading'] li");
  await expect(stores.first()).toContainText("Headphone Zone");
  await expect(page.getByRole("link", { name: /Buy at Amazon US/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Buy at MaxGaming/ })).toHaveCount(0);
});

test("Where to Buy prioritizes US stores for US visitors", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("fragbasic_country", "US");
  });
  await page.goto("/mousepads/test-pad");
  const stores = page.locator("section[aria-labelledby='where-to-buy-heading'] li");
  await expect(stores.first()).toContainText("Amazon US");
  await expect(page.getByRole("link", { name: /Buy at Amazon US/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Buy at Headphone Zone/ })).toHaveCount(0);
});

test("Where to Buy prioritizes EU stores for EU visitors", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("fragbasic_country", "DE");
  });
  await page.goto("/mousepads/test-pad");
  const stores = page.locator("section[aria-labelledby='where-to-buy-heading'] li");
  await expect(stores.first()).toContainText("MaxGaming");
  await expect(page.getByRole("link", { name: /Buy at MaxGaming/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Buy at Headphone Zone/ })).toHaveCount(0);
});

test("best and compare pages show Check Price only when an offer exists", async ({ page }) => {
  await page.goto("/best/test-best");
  const checkPrice = page.getByRole("link", { name: "Check Price" });
  await expect(checkPrice).toBeVisible();
  await expect(checkPrice).toHaveAttribute("href", `/go/${OFFER_ID}?src=%2Fbest%2Ftest-best`);
  await expect(checkPrice).toHaveAttribute("rel", "sponsored noopener noreferrer");
  await page.goto("/mousepads/compare/test-matchup");
  await expect(page.getByRole("link", { name: "Check Price" }).first()).toBeVisible();
});

test("tracked redirect logs a click and refuses inactive or unknown offers @http-only", async ({ request }) => {
  const redirect = await request.get(`/go/${OFFER_ID}?src=/mousepads/test-pad`, {
    headers: { "x-vercel-ip-country": "IN" },
    maxRedirects: 0,
  });
  expect(redirect.status()).toBe(302);
  expect(redirect.headers().location).toBe("https://www.headphonezone.in/products/test-pad");
  expect(redirect.headers()["cache-control"]).toContain("no-store");
  expect(redirect.headers()["x-robots-tag"]).toBe("noindex, nofollow");

  expect((await request.get("/go/00000000-0000-4000-8000-000000000000", { maxRedirects: 0 })).status()).toBe(404);
  expect((await request.get("/go/not-a-uuid", { maxRedirects: 0 })).status()).toBe(404);

  const databaseUrl = process.env.DATABASE_URL;
  test.skip(!databaseUrl, "DATABASE_URL is required to assert click logging");
  const sql = postgres(databaseUrl!, { max: 1, prepare: false });
  try {
    const rows = await sql<{ country: string | null; source_path: string | null }[]>`
      select country, source_path
      from outbound_clicks
      where offer_id = ${OFFER_ID}
      order by created_at desc
      limit 1
    `;
    expect(rows[0]).toMatchObject({ country: "IN", source_path: "/mousepads/test-pad" });
  } finally {
    await sql.end();
  }
});
