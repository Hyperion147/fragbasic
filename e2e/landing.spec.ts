import { expect as baseExpect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// CI has no graphics card, so the page draws its 3D view slowly there.
const expect = baseExpect.configure({ timeout: 20_000 });

const hero = (page: Page) => page.locator("section").filter({ has: page.locator("h1") });
const story = (page: Page) => page.getByRole("region", { name: "Then hear them coming." });

async function pick(page: Page, label: string, option: string) {
  await hero(page).getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(hero(page).getByRole("combobox", { name: label })).toHaveText(option);
}

/** Goes to a share of the story: 0 as it arrives, 1 when the next section has covered it. */
const scrollStory = (page: Page, share: number) =>
  story(page).evaluate((element, share) => {
    const { top, height } = element.getBoundingClientRect();
    const start = top + window.scrollY - 0.7 * window.innerHeight;
    window.scrollTo({ top: start + share * (height - 0.3 * window.innerHeight), behavior: "instant" });
  }, share);

test("the hero shows the finder's own top match and hands over the choice", async ({ page }) => {
  await page.goto("/");
  const match = hero(page).getByRole("heading", { level: 2 });
  await pick(page, "Budget", "Any budget");
  await pick(page, "Main game", "Any game");
  await hero(page).getByRole("radio", { name: "Control" }).check();
  const slowest = await match.textContent();
  await hero(page).getByRole("radio", { name: "Speed" }).check();
  await expect(hero(page).getByRole("radio", { name: "Speed" })).toBeChecked();
  await expect(match).not.toHaveText(slowest!);
  await expect(hero(page).getByRole("status")).toContainText((await match.textContent())!);
  const profile = (await hero(page).getByRole("link", { name: /^View pad/ }).getAttribute("href"))!;

  await hero(page).getByRole("button", { name: /match/ }).click();
  await expect(page).toHaveURL(/\/mousepads\/finder\?feel=speed&game=&budget=(#|$)/);
  await expect(page.getByRole("list", { name: "Mousepads ranked by fit" }).getByRole("listitem").first().locator(`a[href="${profile}"]`).first()).toBeVisible();
});

test("the hero can be used with the keyboard", async ({ page }) => {
  await page.goto("/");
  const control = hero(page).getByRole("radio", { name: "Control" });
  await control.focus();
  await page.keyboard.press("ArrowRight");
  await expect(hero(page).getByRole("radio", { name: "Balanced" })).toBeChecked();
  const budget = hero(page).getByRole("combobox", { name: "Budget" });
  await budget.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Up to ₹6,000" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Up to ₹10,000" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(budget).toHaveText("Up to ₹10,000");
  await expect(budget).toBeFocused();
});

test("the landing page works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(story(page).getByRole("img", { name: /taken apart/ })).toBeVisible();
    await expect(story(page).getByRole("listitem")).toHaveCount(9);
    await hero(page).getByRole("combobox", { name: "Budget" }).selectOption("3000");
    await hero(page).getByRole("button").click();
    await expect(page).toHaveURL(/\/mousepads\/finder\?feel=control&game=valorant&budget=3000/);
  } finally {
    await context.close();
  }
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the story names every IEM part (motion: ${reducedMotion})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await story(page).scrollIntoViewIfNeeded();
    // "live" where the browser can draw in 3D, "plain" where it cannot.
    await expect(story(page)).toHaveAttribute("data-state", /live|plain/, { timeout: 30_000 });
    // Without motion, and in the plain version, the section is one still view.
    if (reducedMotion === "reduce" || (await story(page).getAttribute("data-state")) === "plain") {
      await story(page).getByRole("listitem").last().scrollIntoViewIfNeeded();
    } else {
      await scrollStory(page, 0.62);
    }
    for (const name of ["Faceplate", "Circuit board", "Dynamic driver", "Balanced armatures", "Piezo tweeters", "Shell", "Cable", "Nozzle and filter", "Ear tip"]) {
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

test("the IEM closes and fades out as the top IEMs arrive", async ({ page }) => {
  await page.goto("/");
  await story(page).scrollIntoViewIfNeeded();
  await expect(story(page)).toHaveAttribute("data-state", /live|plain/, { timeout: 30_000 });
  test.skip((await story(page).getAttribute("data-state")) === "plain", "This browser cannot draw in 3D");
  const stage = story(page).locator("canvas").locator("..");
  const parts = story(page).getByRole("listitem");

  await scrollStory(page, 0.83);
  for (const part of await parts.all()) await expect(part).toHaveCSS("opacity", "0");
  await expect(stage).toHaveCSS("opacity", "1");

  await scrollStory(page, 1);
  await expect(stage).toHaveCSS("opacity", "0");
  await expect(page.getByRole("heading", { name: "Top IEMs for FPS" })).toBeInViewport();

  await scrollStory(page, 0.62);
  await expect(stage).toHaveCSS("opacity", "1");
  for (const part of await parts.all()) await expect(part).toHaveCSS("opacity", "1");
});

test("the top IEM list links to each IEM", async ({ page }) => {
  await page.goto("/");
  const top = page.getByRole("region", { name: "Top IEMs for FPS" });
  const first = top.getByRole("listitem").first().getByRole("link");
  const name = (await first.textContent())!;
  await first.click();
  await expect(page).toHaveURL(/\/iems\/[^/?]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
});
