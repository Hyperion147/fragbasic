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
