import { expect, test } from "@playwright/test";

test("IEM search keeps every letter, filters the list, and keeps the other filters in the URL", async ({ page }) => {
  await page.goto("/iems?sort=fps");
  const search = page.getByLabel("Search IEMs");
  const rows = page.getByRole("region", { name: "IEM specifications" }).locator("tbody tr");
  await expect(search).toBeEnabled();
  const all = await rows.count();
  expect(all).toBeGreaterThan(1);
  const name = (await rows.last().locator("a").nth(1).innerText()).trim();

  await search.pressSequentially(name, { delay: 30 });
  await expect(search).toHaveValue(name);
  await expect(rows.filter({ hasText: name })).toHaveCount(1);
  await expect.poll(() => rows.count()).toBeLessThan(all);
  await expect.poll(() => Object.fromEntries(new URL(page.url()).searchParams)).toEqual({ sort: "fps", q: name });

  await search.fill("no such iem");
  await expect(rows).toHaveCount(0);
  await expect(page.getByText("0 IEMs", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Reset all filters" }).click();
  await expect(search).toHaveValue("");
  await expect(page).toHaveURL(/\/iems$/);
  await expect.poll(() => rows.count()).toBeGreaterThan(0);
});
