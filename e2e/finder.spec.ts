import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const results = (page: Page) => page.getByRole("list", { name: "Mousepads ranked by fit" });
const loader = (page: Page) => page.getByTestId("finder-loading");
const scan = async (page: Page) =>
  (await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map(({ id }) => id);

async function choose(page: Page, select: Locator, option: string) {
  await select.click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(select).toHaveText(option);
}

test("finder preserves saved pads across a search and opens their comparison", async ({ page }) => {
  await page.goto("/mousepads/finder");
  const save = results(page).getByRole("button", { name: /^Save /, pressed: false });
  await save.first().click();
  await save.first().click();
  const budget = page.getByLabel("Maximum budget");
  await budget.pressSequentially("1");
  await expect(page.getByText("No pads meet these limits")).toBeVisible();
  await expect(budget).toBeFocused();
  await expect(budget).toHaveValue("1");
  await expect(page.getByRole("heading", { name: "Saved pads (2)" })).toBeVisible();
  expect(await scan(page)).toEqual([]);
  await page.getByRole("link", { name: "Compare saved pads" }).click();
  await expect(page.getByText("2/3 selected", { exact: true })).toBeVisible();
});

test("finder results change as soon as an option does", async ({ page }) => {
  await page.goto("/mousepads/finder");
  await expect(page.getByRole("button", { name: "Find my matches" })).toBeHidden();
  const speed = page.getByRole("radio", { name: /^Speed/ });
  await speed.focus();
  await page.keyboard.press("Space");
  await expect(loader(page)).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Speed glide" })).toBeVisible();
  await expect(loader(page)).toBeHidden();
  await expect(results(page)).toBeVisible();
  await expect(speed).toBeFocused();
  await expect(page).toHaveURL(/\?feel=speed$/);

  await page.getByText("VALORANT", { exact: true }).click();
  await page.getByText("CS2", { exact: true }).click();
  await expect(page).toHaveURL(/\?feel=speed&game=valorant&game=cs2$/);
  await page.reload();
  await expect(speed).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "CS2" })).toBeChecked();
});

test("finder selects update the matches, stay chosen, and reset", async ({ page }) => {
  await page.goto("/mousepads/finder");
  const surface = page.getByRole("combobox", { name: "Surface material" });
  const more = page.getByText("Surface, texture & sensitivity");
  await more.click();
  await choose(page, surface, "Glass");
  await expect(page).toHaveURL(/\?feel=balanced&surface=glass$/);
  await expect(results(page).getByText(/· Glass$/).first()).toBeVisible();
  await expect(results(page).getByText(/· Cloth$/)).toHaveCount(0);
  await expect(surface).toBeFocused();
  expect(await scan(page)).toEqual([]);

  // Going back to "any" must not close the section being used.
  await choose(page, surface, "Any material");
  await expect(page).toHaveURL(/\?feel=balanced$/);
  await expect(loader(page)).toBeHidden();
  await expect(surface).toBeVisible();

  await choose(page, surface, "Glass");
  await expect(page).toHaveURL(/surface=glass/);
  await page.getByRole("link", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/finder(#preferences)?$/);
  await more.click();
  await expect(surface).toHaveText("Any material");
  await expect(results(page).getByText(/· Cloth$/).first()).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/surface=glass/);
  await expect(surface).toHaveText("Glass");
  await expect(results(page).getByText(/· Cloth$/)).toHaveCount(0);
});

test("finder ranks in the browser, without asking the server again", async ({ page }) => {
  await page.goto("/mousepads/finder");
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/mousepads/finder") requests.push(request.url());
  });
  await page.getByRole("radio", { name: /^Speed/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("status").filter({ hasText: "Speed glide" })).toBeVisible();
  await expect(page).toHaveURL(/feel=speed/);
  expect(requests).toEqual([]);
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
