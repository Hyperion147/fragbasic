import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("finder preserves saved pads across a search and opens their comparison", async ({ page }) => {
  await page.goto("/mousepads/finder");
  const results = page.getByRole("list", { name: "Mousepads ranked by fit" });
  const save = results.getByRole("button", { name: /^Save /, pressed: false });
  await save.first().click();
  await save.first().click();
  await page.getByLabel("Maximum budget").fill("1");
  await page.getByRole("button", { name: "Find my matches" }).click();
  await expect(page.getByText("No pads meet these limits")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your matches" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Saved pads (2)" })).toBeVisible();
  const audit = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(audit.violations.map(({ id }) => id)).toEqual([]);
  await page.getByRole("link", { name: "Compare saved pads" }).click();
  await expect(page.getByText("2/3 selected", { exact: true })).toBeVisible();
});

test("finder selects submit, stay chosen, and reset", async ({ page }) => {
  await page.goto("/mousepads/finder");
  const surface = page.getByRole("combobox", { name: "Surface material" });
  const texture = page.getByRole("combobox", { name: "Preferred texture" });
  const choose = async (select: typeof surface, option: string) => {
    await select.click();
    await page.getByRole("option", { name: option, exact: true }).click();
  };
  await page.getByText("Surface, texture & sensitivity").click();
  const anySurface = (await surface.textContent())!;
  await choose(surface, "Glass");
  await page.getByRole("button", { name: "Find my matches" }).click();
  await expect(page).toHaveURL(/surface=glass&texture=any&sensitivity=any/);
  await expect(surface).toHaveText("Glass");
  const audit = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(audit.violations.map(({ id }) => id)).toEqual([]);

  await page.getByRole("link", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/finder(#preferences)?$/);
  await page.getByText("Surface, texture & sensitivity").click();
  await expect(surface).toHaveText(anySurface);

  // The address already matches here, so only the form itself can reset.
  const anyTexture = (await texture.textContent())!;
  await choose(texture, "Smooth");
  await expect(texture).toHaveText("Smooth");
  await page.getByRole("link", { name: "Reset" }).click();
  await expect(texture).toHaveText(anyTexture);
});

test("finder applies its budget without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/mousepads/finder");
    await page.getByLabel("Maximum budget").fill("1");
    await page.getByText("Surface, texture & sensitivity").click();
    await page.getByRole("combobox", { name: "Surface material" }).selectOption("glass");
    await page.getByRole("button", { name: "Find my matches" }).click();
    await expect(page.getByText("No pads meet these limits")).toBeVisible();
    await expect(page).toHaveURL(/budget=1&surface=glass/);
  } finally {
    await context.close();
  }
});
