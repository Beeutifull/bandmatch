import { defineConfig } from "@playwright/test";

/**
 * Čisti Node testovi (bez browsera, baze i dev servera), npr. parsiranje env podešavanja.
 * Pokretanje: pnpm exec playwright test -c playwright.unit.config.ts
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: /\.unit\.spec\.ts$/,
  reporter: "list",
});
