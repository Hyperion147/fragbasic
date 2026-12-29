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

test("universal compare does not duplicate the control label", async ({ page }) => {
  await page.goto("/mousepads/compare/universal?pads=wallhack-sp-005,razer-atlas");
  await expect(page.getByText("Wallhack SP-005", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Light control control")).toHaveCount(0);
  await expect(page.getByText("Light control", { exact: true }).first()).toBeAttached();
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

for (const [label, path, padNames] of [
  [
    "two-pad",
    "/mousepads/compare/universal?pads=test-pad,test-fast-pad",
    ["Control Pad", "Fast Pad"],
  ],
  [
    "three-pad",
    "/mousepads/compare/universal?pads=test-pad,test-fast-pad,test-glass",
    ["Control Pad", "Fast Pad", "Glass Pad"],
  ],
  ["matchup", "/mousepads/compare/test-matchup", ["Control Pad", "Fast Pad"]],
] as const) {
  test(`${label} charts give each pad its own color and match the legend`, async ({
    page,
  }) => {
    await page.goto(path);
    if (path.includes("/universal")) {
      // A click before the page is interactive does nothing, so try again.
      await expect(async () => {
        await page.getByText("Desk conditions", { exact: true }).click();
        await expect(page.getByText("Desk-condition handling", { exact: true })).toBeVisible({ timeout: 1_000 });
      }).toPass();
    }
    const charts = page.locator('[data-slot="chart"]');
    await expect(charts.first().locator(".recharts-radar-polygon")).toHaveCount(padNames.length);

    for (const chart of await charts.all()) {
      // Shapes are drawn in pad order; the legend sorts its own entries, so match those by name.
      const shapes = await chart
        .locator(".recharts-radar-polygon path")
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).stroke));
      expect(shapes).toHaveLength(padNames.length);
      expect(new Set(shapes).size).toBe(padNames.length);

      const legend = chart.locator(".recharts-legend-wrapper");
      for (const [index, name] of padNames.entries()) {
        await expect(legend.getByText(name, { exact: true }).locator("div")).toHaveCSS(
          "background-color",
          shapes[index],
        );
      }
    }
  });
}
