import { readFileSync } from "node:fs";
import { test as base, expect } from "@playwright/test";
import type { Fixtures } from "./fixtures";

/**
 * Extends the base test with a `seed` fixture holding seeded entity IDs resolved
 * at runtime by fixtures.setup.ts. Read lazily (at test execution, not collection)
 * because the setup project writes e2e/.fixtures.json only after collection.
 */
export const test = base.extend<{ seed: Fixtures }>({
  seed: async ({}, use) => {
    let data: Fixtures;
    try {
      data = JSON.parse(readFileSync("e2e/.fixtures.json", "utf8")) as Fixtures;
    } catch {
      throw new Error(
        "e2e/.fixtures.json not found — the `setup` project must run first (pnpm test:e2e runs it automatically).",
      );
    }
    await use(data);
  },
});

export { expect };
