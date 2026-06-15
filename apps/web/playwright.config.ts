import { defineConfig, devices } from "@playwright/test";

// Load DATABASE_URL etc. into the test process so the `setup` project can use
// Prisma to resolve seed fixtures. In CI the .env file is written before the run.
try {
  process.loadEnvFile(".env");
} catch {
  // No .env present — env may be provided directly; Prisma reads process.env.
}

/**
 * E2E test config. Runs against the dev server (reused locally if already running).
 * Seeded DB expected (pnpm seed) — demo accounts: demoN@bandmatch.test / Demo123!.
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
    // Resolves seed fixtures + saves an authenticated storageState.
    { name: "setup", testMatch: /\.setup\.ts$/ },
    {
      name: "authed",
      testIgnore: /\.setup\.ts$/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/admin.json" },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/prijava",
    reuseExistingServer: !process.env.CI,
    // CI cold-starts the dev server and compiles routes on first hit — allow more time.
    timeout: process.env.CI ? 180_000 : 120_000,
  },
});
