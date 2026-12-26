import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { encode } from "next-auth/jwt";

const disposable =
  process.env.E2E_DATABASE === "1" &&
  ["127.0.0.1", "localhost"].includes(
    new URL(process.env.DATABASE_URL ?? "https://invalid").hostname,
  );

test("CMS login screen is accessible and reports invalid credentials", async ({
  page,
}) => {
  const response = await page.goto("/cms67");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    scan.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});

test("authenticated CMS dashboard, catalog table, and editor render", async ({
  page,
  baseURL,
}) => {
  test.skip(
    !disposable || !process.env.AUTH_SECRET,
    "CMS browser checks require disposable local DB and AUTH_SECRET",
  );

  const token = await encode({
    secret: process.env.AUTH_SECRET!,
    salt: "authjs.session-token",
    token: { sub: "admin", email: "ci@fragbasic.test", role: "admin" },
  });
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: token,
      url: baseURL!,
    },
  ]);

  await page.goto("/cms67/dashboard");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("Total records")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Mousepads" })).toBeVisible();
  await expect(page.getByText("3 published · 0 draft")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open affiliate links" })).toBeVisible();

  await page.getByRole("button", { name: "Search CMS" }).click();
  await expect(page.getByPlaceholder("Jump to a section or create a record")).toBeVisible();
  await page.getByPlaceholder("Jump to a section or create a record").fill("Affiliate");
  await expect(page.getByRole("option", { name: "Affiliate Links" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/cms67/affiliates");
  await expect(page.getByRole("heading", { name: "Affiliate Links" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create offer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Import offers" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Amazon US" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Amazon UK" })).toBeVisible();
  await expect(page.getByRole("button", { name: "MaxGaming" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lethal Gaming Gear" })).toBeVisible();
  await expect(page.getByText("Amazon US", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("US · USD").first()).toBeVisible();

  await page.goto("/cms67/mousepads");
  await expect(page.getByRole("heading", { name: "Mousepads" })).toBeVisible();
  await expect(page.getByLabel("Search catalog rows")).toBeVisible();
  await page.getByLabel("Search catalog rows").fill("Control Pad");
  await expect(page.getByText("Control Pad")).toBeVisible();
  await page.getByLabel("Filter by status").click();
  await page.getByRole("option", { name: "Published" }).click();
  await page.getByRole("button", { name: "More actions for Control Pad" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await page.goto("/cms67/mousepads/new");
  await expect(page.getByRole("heading", { name: "Add mousepad" })).toBeVisible();
  await expect(page.getByText("Upload image")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Specs & Ratings" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create mousepad" })).toBeVisible();

  await page.getByRole("tab", { name: "SEO & Publishing" }).click();
  await expect(page.getByRole("button", { name: "Show JSON" })).toBeVisible();

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
});

test("CMS mobile navigation opens as a drawer", async ({ page, isMobile, baseURL }) => {
  test.skip(!isMobile, "Mobile navigation only");
  test.skip(
    !disposable || !process.env.AUTH_SECRET,
    "CMS browser checks require disposable local DB and AUTH_SECRET",
  );

  const token = await encode({
    secret: process.env.AUTH_SECRET!,
    salt: "authjs.session-token",
    token: { sub: "admin", email: "ci@fragbasic.test", role: "admin" },
  });
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: token,
      url: baseURL!,
    },
  ]);

  await page.goto("/cms67/dashboard");
  await page.getByRole("button", { name: "Open CMS navigation" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("link", { name: "Mousepads", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Affiliate Links", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
