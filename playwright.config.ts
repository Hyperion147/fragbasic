import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", grepInvert: /@http-only/, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", grepInvert: /@http-only/, use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
    { name: "http", grep: /@http-only/ },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: "npm run start -- --port 3100", url: "http://127.0.0.1:3100", reuseExistingServer: !process.env.CI,
  },
});
