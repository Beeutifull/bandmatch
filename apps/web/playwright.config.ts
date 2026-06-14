import { defineConfig, devices } from "@playwright/test";

/**
 * E2E test config. Runs against the dev server (reused if already running).
 * Seeded DB expected (pnpm prisma db seed) — demo accounts: demoN@bandmatch.test / Demo123!.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false, // shared DB — avoid cross-test interference
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3000",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "authed",
      testIgnore: /auth\.setup\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/admin.json" },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/prijava",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
