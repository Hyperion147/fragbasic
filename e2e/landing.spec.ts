import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const hero = (page: Page) => page.locator("section").filter({ has: page.locator("h1") });
const story = (page: Page) => page.getByRole("region", { name: "Then hear them coming." });

test("the hero shows the finder's own top match and hands over the choice", async ({ page }) => {
  await page.goto("/");
  const match = hero(page).getByRole("heading", { level: 2 });
  await hero(page).getByLabel("Budget").selectOption("");
  await hero(page).getByLabel("Main game").selectOption("");
  await hero(page).getByRole("radio", { name: "Control" }).check();
  const slowest = await match.textContent();
  await hero(page).getByRole("radio", { name: "Speed" }).check();
  await expect(hero(page).getByRole("radio", { name: "Speed" })).toBeChecked();
  await expect(match).not.toHaveText(slowest!);
  await expect(hero(page).getByRole("status")).toContainText((await match.textContent())!);
  const profile = (await hero(page).getByRole("link", { name: /^View pad/ }).getAttribute("href"))!;

  await hero(page).getByRole("button", { name: /match/ }).click();
  await expect(page).toHaveURL(/\/mousepads\/finder\?.*feel=speed/);
  await expect(page.getByRole("list", { name: "Mousepads ranked by fit" }).getByRole("listitem").first().locator(`a[href="${profile}"]`).first()).toBeVisible();
});

test("the hero can be used with the keyboard", async ({ page }) => {
  await page.goto("/");
  const control = hero(page).getByRole("radio", { name: "Control" });
  await control.focus();
  await page.keyboard.press("ArrowRight");
  await expect(hero(page).getByRole("radio", { name: "Balanced" })).toBeChecked();
});

test("the landing page works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(story(page).getByRole("img", { name: /taken apart/ })).toBeVisible();
    await expect(story(page).getByRole("listitem")).toHaveCount(6);
    await hero(page).getByLabel("Budget").selectOption("3000");
    await hero(page).getByRole("button").click();
    await expect(page).toHaveURL(/\/mousepads\/finder\?feel=control&game=valorant&budget=3000/);
  } finally {
    await context.close();
  }
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`every IEM part is named at the end of the story (motion: ${reducedMotion})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await story(page).scrollIntoViewIfNeeded();
    // "live" where the browser can draw in 3D, "plain" where it cannot.
    await expect(story(page)).toHaveAttribute("data-state", /live|plain/, { timeout: 30_000 });
    await story(page).evaluate((element) => {
      window.scrollTo({ top: element.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: "instant" });
    });
    for (const name of ["Faceplate", "Driver", "Shell", "Cable", "Nozzle", "Ear tip"]) {
      const part = story(page).getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
      await expect(part).toBeInViewport();
      await expect(part).toHaveCSS("opacity", "1");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    const scan = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the top IEM list links to each IEM", async ({ page }) => {
  await page.goto("/");
  const top = page.getByRole("region", { name: "Top IEMs for FPS" });
  const first = top.getByRole("listitem").first().getByRole("link");
  const name = (await first.textContent())!;
  await first.click();
  await expect(page).toHaveURL(/\/iems\/[^/?]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
});
