import { expect, test } from "@playwright/test";

test("tied matchup verdicts agree with visible and structured FAQs", async ({
  page,
}) => {
  await page.goto("/mousepads/compare/test-matchup");
  await expect(page.getByText("Tied", { exact: true }).first()).toBeVisible();
  const faq = page.getByRole("region", { name: "Frequently asked questions" });
  await expect(faq).toContainText("The pads are tied on speed.");
  const structured = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) =>
      nodes
        .map((node) => JSON.parse(node.textContent!))
        .find((data) => data["@type"] === "FAQPage"),
    );
  const answers = await faq.locator("p").allTextContents();
  expect(
    structured.mainEntity.map(
      (item: { acceptedAnswer: { text: string } }) => item.acceptedAnswer.text,
    ),
  ).toEqual(answers);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});

test("curated glasspad and IEM matchups render published catalog products", async ({
  page,
}) => {
  await page.goto("/mousepads/compare/wallhack-sp-005-vs-razer-atlas");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wallhack");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Razer");
  await expect(page.getByRole("region", { name: "Frequently asked questions" })).toBeVisible();

  await page.goto("/iems/compare/truthear-hexa-vs-simgot-supermix-4");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Truthear Hexa");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Simgot SuperMix 4");
  await expect(page.getByRole("region", { name: "IEM rating comparison" })).toBeVisible();
  const structured = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) =>
      nodes.map((node) => JSON.parse(node.textContent!)).map((data) => data["@type"]),
    );
  expect(structured).toEqual(expect.arrayContaining(["BreadcrumbList", "FAQPage"]));

  await page.goto("/iems/compare");
  await expect(
    page.getByRole("link", { name: /Truthear Hexa vs Simgot SuperMix 4/i }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});

test("mixed trio uses calibrated feel and preserves joint leaders", async ({
  page,
}) => {
  await page.goto(
    "/mousepads/compare/universal?pads=test-pad,test-fast-pad,test-glass",
  );
  const table = page.getByRole("region", { name: "Comparison summary" });
  const speed = table.getByRole("row").filter({ hasText: "Speed" });
  await expect(speed).toContainText("Test Glass Pad");
  await expect(speed).toContainText("8.7/10");
  await expect(speed).toContainText("Substantial advantage");
  const stop = table.getByRole("row").filter({ hasText: "Stopping power" });
  await expect(stop).toContainText("Test Control Pad");
  await expect(stop).toContainText("Test Fast Pad");
  await expect(stop).not.toContainText("Test Glass Pad");
  await expect(stop).toContainText("Tied");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});
