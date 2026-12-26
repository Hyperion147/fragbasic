import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { encode } from "next-auth/jwt";

const disposable =
  process.env.E2E_DATABASE === "1" &&
  ["127.0.0.1", "localhost"].includes(
    new URL(process.env.DATABASE_URL ?? "https://invalid").hostname,
  );

async function applyTheme(page: Page, mode: "dark" | "light") {
  await page.evaluate((theme) => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, mode);
  // Theme tokens update immediately, but cards and links keep 150ms color
  // transitions. Axe can otherwise sample mid-transition contrast.
  await page.evaluate(async () => {
    const animations = document.getAnimations().filter((animation) => {
      const iterations = animation.effect?.getComputedTiming().iterations;
      return animation.playState === "running" && iterations !== Infinity;
    });
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

test.describe("mouse skates public routes", () => {
  test("listing, browse, compare, and unrated detail pages render cleanly without missing-data errors", async ({
    page,
  }) => {
    for (const route of [
      "/accessories/mouse-skates",
      "/accessories/mouse-skates/browse",
      "/accessories/mouse-skates/compare",
    ]) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      ).toBe(true);
    }

    // Seeded `test-dots` fixture has null ratings, no performanceProfile, and no approved image ->
    // verifies honest unverified evidence display and shape-aware fallback diagram on detail page.
    const detail = await page.goto("/accessories/mouse-skates/test-dots");
    expect(detail?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("Test Dots");
    await expect(page.getByText(/Evidence pending|Limited evidence|Source-backed notes/i).first()).toBeVisible();
    await expect(page.getByRole("img", { name: /Dots skate color/i })).toBeVisible();

    for (const theme of ["dark", "light"] as const) {
      await applyTheme(page, theme);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        scan.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target),
        })),
        `Detail Axe violations in ${theme} theme`,
      ).toEqual([]);
    }
  });

  test("compare page handles empty, invalid, and single-product states cleanly with zero horizontal overflow", async ({
    page,
  }) => {
    // Invalid / unpublished slug notice + valid fallback
    const invalidRes = await page.goto(
      "/accessories/mouse-skates/compare?skates=test-dots,nonexistent-draft-skate",
    );
    expect(invalidRes?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByText(/Skipped unavailable selection/i)).toBeVisible();
    await expect(page.getByText("nonexistent-draft-skate")).toBeVisible();
    await expect(page.getByText("1 / 3 selected")).toBeVisible();

    // Clear selection -> graceful empty state
    await page.getByRole("button", { name: /Clear all/i }).click();
    await expect(page.getByText("Pick 2 or 3 mouse skates to compare")).toBeVisible();

    // Open searchable picker and add test-dots
    await page.getByRole("button", { name: /Add skate 1/i }).click();
    const pickerSearch = page.getByLabel("Search mouse skates to compare");
    await expect(pickerSearch).toBeVisible();
    await pickerSearch.fill("Test Dots");
    await page.getByRole("button", { name: /Test Dots/i }).first().click();
    await expect(page.getByText("1 / 3 selected")).toBeVisible();

    // Check WCAG AA on compare page in dark and light themes
    for (const theme of ["dark", "light"] as const) {
      await applyTheme(page, theme);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      ).toBe(true);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        scan.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target),
        })),
        `Compare Axe violations in ${theme} theme`,
      ).toEqual([]);
    }
  });

  test("browse route redirects with query parameters, filters work, and catalog comparison dock links to compare", async ({
    page,
  }) => {
    const redirected = await page.goto("/accessories/mouse-skates/browse?material=ptfe");
    expect(redirected?.status()).toBe(200);
    await expect(page).toHaveURL(/\/accessories\/mouse-skates\?material=ptfe$/);

    // Search for non-existent skate -> empty state + clear all restores catalog
    const search = page.getByLabel("Search mouse skates");
    await search.fill("nonexistent-skate-xyz");
    await expect(page.getByText("No mouse skates match these filters")).toBeVisible();
    await page.getByRole("button", { name: "Clear all filters" }).click();
    await expect(page.getByText("No mouse skates match these filters")).toHaveCount(0);

    // Select a skate for comparison from catalog card
    const compareToggle = page.getByRole("button", { name: /^Compare / }).first();
    await compareToggle.click();
    const dock = page.getByRole("complementary", { name: "Selected skates for comparison" });
    await expect(dock).toBeVisible();
    await expect(dock.getByText("1 / 3 selected")).toBeVisible();
    await expect(dock.getByRole("link", { name: /Open compare/i })).toHaveAttribute(
      "href",
      /\/accessories\/mouse-skates\/compare\?left=/,
    );

    // Check WCAG AA on the catalog page in both dark (default) and light themes
    for (const theme of ["dark", "light"] as const) {
      await applyTheme(page, theme);
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        scan.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target),
        })),
        `Axe violations in ${theme} theme`,
      ).toEqual([]);
    }
  });
});

test("legacy titanium and unrated draft skates work across public catalog and CMS editing", async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  test.skip(
    !disposable || !process.env.AUTH_SECRET,
    "CMS browser checks require disposable local DB and AUTH_SECRET",
  );
  test.skip(testInfo.project.name !== "desktop", "Run mutating CMS browser check once on desktop");

  const token = await encode({
    secret: process.env.AUTH_SECRET!,
    salt: "authjs.session-token",
    token: { sub: "admin", email: "ci@fragbasic.test", role: "admin" },
  });
  const api = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: { Cookie: `authjs.session-token=${token}` },
  });

  const legacySlug = "e2e-legacy-titanium-u9";
  const draftSlug = "e2e-draft-unrated-skate";

  try {
    // Create a legacy-shaped published skate with material: "titanium"
    const createdLegacy = await api.post("/api/admin/accessories", {
      data: {
        status: "published",
        data: {
          id: legacySlug,
          slug: legacySlug,
          brand: "Xraypad",
          name: "Legacy Titanium U9 Test",
          series: "Titanium U9",
          material: "titanium",
          shape: "dots",
          ratings: {
            speed: 6.4,
            control: 8.0,
            stoppingPower: 7.8,
            smoothness: 7.0,
            noiseControl: 8.5,
            durability: 9.5,
            glassCompatibility: 8.0,
            ratingConfidence: "estimated",
          },
          surfaceFit: {
            cloth: "usable",
            hybrid: "usable",
            glass: "good",
            plastic: "avoid",
            coated: "avoid",
          },
          bestFor: ["Hard surfaces"],
          avoidIf: ["Coated pads"],
          notes: "Legacy persisted record before import.",
          communitySummary: "Legacy persisted summary.",
          sources: [],
        },
      },
    });
    expect(createdLegacy.status(), await createdLegacy.text()).toBe(201);

    // Create a draft skate with missing material, shape, ratings, and unverified candidate image
    const createdDraft = await api.post("/api/admin/accessories", {
      data: {
        status: "draft",
        data: {
          id: draftSlug,
          slug: draftSlug,
          brand: "Ultraglide",
          name: "Draft Unrated Test",
          material: null,
          shape: null,
          ratings: null,
          surfaceFit: null,
          images: {
            main: null,
            candidate: {
              sourcePage: "https://example.com/product",
              assetUrl: "https://example.com/unverified.png",
              rights: "unverified",
            },
          },
          bestFor: [],
          avoidIf: [],
          sources: [],
        },
      },
    });
    expect(createdDraft.status(), await createdDraft.text()).toBe(201);

    // 1. Legacy titanium record is publicly readable and draft record stays 404
    const legacyPage = await page.goto(`/accessories/mouse-skates/${legacySlug}`);
    expect(legacyPage?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("Xraypad Legacy Titanium U9 Test");
    await expect(page.getByText("Titanium", { exact: true }).first()).toBeVisible();

    const draftPage = await page.goto(`/accessories/mouse-skates/${draftSlug}`);
    expect(draftPage?.status()).toBe(404);

    // 2. Authenticate browser session and verify CMS listing + editing
    await page.context().addCookies([
      {
        name: "authjs.session-token",
        value: token,
        url: baseURL!,
      },
    ]);

    await page.goto("/cms67/mouse-skates");
    await expect(page.getByText("Legacy Titanium U9 Test")).toBeVisible();
    await expect(page.getByText("Draft Unrated Test")).toBeVisible();

    // Open legacy titanium skate in CMS, verify upload input & save without error
    await page.goto(`/cms67/mouse-skates/${legacySlug}`);
    await expect(
      page.getByRole("heading", { name: "Edit Legacy Titanium U9 Test" }),
    ).toBeVisible();
    await expect(page.getByText("Upload image")).toBeVisible();
    const [legacyPatch] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes(`/api/admin/accessories/${legacySlug}`) &&
          response.request().method() === "PATCH",
      ),
      page.getByRole("button", { name: "Save changes" }).click(),
    ]);
    expect(legacyPatch.status()).toBe(200);
    await expect(page.locator("form [role='alert']")).toHaveCount(0);

    // Open draft unrated skate in CMS and save without fabricating ratings
    await page.goto(`/cms67/mouse-skates/${draftSlug}`);
    await expect(
      page.getByRole("heading", { name: "Edit Draft Unrated Test" }),
    ).toBeVisible();
    const [draftPatch] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes(`/api/admin/accessories/${draftSlug}`) &&
          response.request().method() === "PATCH",
      ),
      page.getByRole("button", { name: "Save changes" }).click(),
    ]);
    expect(draftPatch.status()).toBe(200);
    await expect(page.locator("form [role='alert']")).toHaveCount(0);
    const savedDraft = (await draftPatch.json()) as {
      accessory: { data: { material: unknown; ratings: unknown } };
    };
    expect(savedDraft.accessory.data.material).toBeNull();
    expect(savedDraft.accessory.data.ratings).toBeNull();

    // Verify mouse-skates upload endpoint rejects fake bytes and unsafe IDs
    expect(
      (
        await api.post("/api/admin/uploads/mouse-skates", {
          multipart: {
            accessoryId: legacySlug,
            file: {
              name: "fake.png",
              mimeType: "image/png",
              buffer: Buffer.from("<svg onload='alert(1)'/>"),
            },
          },
        })
      ).status(),
    ).toBe(415);
    expect(
      (
        await api.post("/api/admin/uploads/mouse-skates", {
          multipart: {
            accessoryId: "../unsafe",
            file: {
              name: "fake.png",
              mimeType: "image/png",
              buffer: Buffer.from("fake"),
            },
          },
        })
      ).status(),
    ).toBe(400);
  } finally {
    await api.delete(`/api/admin/accessories/${legacySlug}`);
    await api.delete(`/api/admin/accessories/${draftSlug}`);
    await api.dispose();
  }
});

test("multi-variant detail switching, 3-product comparison, differences-only view, and catalog round-trip", async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  test.skip(
    !disposable || !process.env.AUTH_SECRET,
    "Multi-product skate E2E check requires disposable local DB and AUTH_SECRET",
  );
  test.skip(
    testInfo.project.name === "http",
    "Browser UI test runs on desktop and mobile projects",
  );

  const token = await encode({
    secret: process.env.AUTH_SECRET!,
    salt: "authjs.session-token",
    token: { sub: "admin", email: "ci@fragbasic.test", role: "admin" },
  });
  const api = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: { Cookie: `authjs.session-token=${token}` },
  });

  const suffix = testInfo.project.name;
  const slugA = `e2e-skate-alpha-${suffix}`;
  const slugB = `e2e-skate-beta-${suffix}`;
  const slugC = `e2e-skate-gamma-${suffix}`;
  const slugDraft = `e2e-skate-draft-${suffix}`;

  try {
    const fixtures = [
      {
        status: "published" as const,
        data: {
          id: slugA,
          slug: slugA,
          brand: "AlphaBrand",
          name: "Velocity Dots",
          series: "Velocity",
          material: "ptfe" as const,
          shape: "dots" as const,
          variants: [
            { diameterMm: 6, thicknessMm: 0.75, quantity: 40, color: "white", label: "6.0mm White (40 pcs)" },
            { diameterMm: 8, thicknessMm: 0.85, quantity: 24, color: "yellow", label: "8.0mm Yellow (24 pcs)" },
          ],
          construction: { edgeProfile: "curved" as const },
          surfaceFit: { cloth: "excellent" as const, hybrid: "good" as const, glass: "avoid" as const },
          performanceProfile: {
            glide: "Fast virgin PTFE glide on cloth",
            initialFriction: "Low",
            durability: "Standard cloth lifespan",
            evidenceBasis: "mixed" as const,
          },
          bestFor: ["Low-friction cloth tracking"],
          avoidIf: ["Abrasive glass pads"],
          sources: [{ label: "Official spec", type: "official" as const, url: "https://example.com/a" }],
        },
      },
      {
        status: "published" as const,
        data: {
          id: slugB,
          slug: slugB,
          brand: "AlphaBrand",
          name: "Velocity Donuts",
          series: "Velocity",
          material: "hardened-ptfe" as const,
          shape: "donuts" as const,
          variants: [{ diameterMm: 9.5, thicknessMm: 0.85, quantity: 32, color: "purple", label: "9.5mm Purple (32 pcs)" }],
          construction: { edgeProfile: "rounded" as const, dampingLayer: "PU foam" },
          surfaceFit: { cloth: "good" as const, hybrid: "good" as const, glass: "excellent" as const },
          performanceProfile: {
            glide: "Controlled damped ring glide",
            initialFriction: "Moderate",
            durability: "Longer wear life on glass",
            evidenceBasis: "manufacturer-claimed" as const,
          },
          bestFor: ["Quiet glasspad control"],
          avoidIf: ["Narrow skate recesses"],
          sources: [{ label: "Official spec", type: "official" as const, url: "https://example.com/b" }],
        },
      },
      {
        status: "published" as const,
        data: {
          id: slugC,
          slug: slugC,
          brand: "GammaBrand",
          name: "Enduro Pills",
          series: "Enduro",
          material: "uhmwpe" as const,
          shape: "pills" as const,
          variants: [{ lengthMm: 14, widthMm: 7, thicknessMm: 0.8, quantity: 24, label: "7x14mm Pills" }],
          construction: { edgeProfile: "rounded" as const },
          surfaceFit: { cloth: "usable" as const, glass: "excellent" as const },
          performanceProfile: {
            glide: "Stable UHMWPE pill glide",
            evidenceBasis: "manufacturer-claimed" as const,
          },
          bestFor: ["Glasspad durability"],
          avoidIf: ["Ultra-fast cloth glide"],
          sources: [{ label: "Official spec", type: "official" as const, url: "https://example.com/c" }],
        },
      },
      {
        status: "draft" as const,
        data: {
          id: slugDraft,
          slug: slugDraft,
          brand: "DraftBrand",
          name: "Unpublished Secret Skate",
          material: null,
          shape: null,
          bestFor: [],
          avoidIf: [],
          sources: [],
        },
      },
    ];

    for (const fixture of fixtures) {
      const res = await api.post("/api/admin/accessories", { data: fixture });
      expect(res.status(), await res.text()).toBe(201);
    }

    // 1. Detail page: variant isolation & live switching + related family skate + add to compare
    const detailRes = await page.goto(`/accessories/mouse-skates/${slugA}`);
    expect(detailRes?.status()).toBe(200);
    await expect(page.getByText("Ø 6 mm").first()).toBeVisible();
    await expect(page.getByText("40 pcs").first()).toBeVisible();

    await page.getByRole("radio", { name: /8\.0mm Yellow/i }).click();
    await expect(page.getByText("Ø 8 mm").first()).toBeVisible();
    await expect(page.getByText("24 pcs").first()).toBeVisible();
    await expect(page.getByText("0.85 mm").first()).toBeVisible();

    // Explainable related skate from same family
    await expect(page.getByText(/Same Velocity family/i)).toBeVisible();

    // Add to compare from detail page
    await page.getByRole("button", { name: /Add to compare/i }).click();
    await expect(page.getByRole("button", { name: /In compare \(1\/3\)/i })).toBeVisible();

    // 2. Open 3-product comparison URL including an unpublished draft slug -> draft omitted, 3 valid compared
    const compareRes = await page.goto(
      `/accessories/mouse-skates/compare?skates=${slugA},${slugB},${slugC},${slugDraft}`,
    );
    expect(compareRes?.status()).toBe(200);
    await expect(page.getByText("3 / 3 selected")).toBeVisible();
    await expect(page.getByText(slugDraft)).toBeVisible();
    await expect(page.getByText("PTFE vs Hardened PTFE vs UHMWPE")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);

    // Toggle Differences only view
    const diffButton = page.getByRole("button", { name: /Differences only/i });
    await diffButton.click();
    await expect(diffButton).toHaveAttribute("aria-pressed", "true");

    // Remove third skate -> transitions smoothly to 2-product compare
    await page.getByRole("button", { name: /Remove GammaBrand Enduro Pills from comparison/i }).click();
    await expect(page.getByText("2 / 3 selected")).toBeVisible();

    // Return to catalog -> selection preserved in SKATE-04 comparison dock
    await page.getByRole("link", { name: /Back to catalog/i }).click();
    await expect(page).toHaveURL(/\/accessories\/mouse-skates\?compare=/);
    const dock = page.getByRole("complementary", { name: "Selected skates for comparison" });
    await expect(dock).toBeVisible();
    await expect(dock.getByText("2 / 3 selected")).toBeVisible();
  } finally {
    await api.delete(`/api/admin/accessories/${slugA}`);
    await api.delete(`/api/admin/accessories/${slugB}`);
    await api.delete(`/api/admin/accessories/${slugC}`);
    await api.delete(`/api/admin/accessories/${slugDraft}`);
    await api.dispose();
  }
});
