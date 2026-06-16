import { expect, test } from "@playwright/test";

test.describe("Bands", () => {
  test("my bands list loads", async ({ page }) => {
    await page.goto("/bend");
    await expect(page.getByRole("heading", { name: "Moji bendovi" })).toBeVisible();
    // Milica is a seeded member of "Zvučni Talasi".
    await expect(page.getByText("Zvučni Talasi")).toBeVisible();
  });

  test("create wizard has 5 steps, not 6 (H-1 regression — media step removed)", async ({
    page,
  }) => {
    await page.goto("/bend/novi");
    await expect(page.getByText(/Korak 1 od 5/)).toBeVisible();
  });

  test("create wizard blocks step 1 with empty fields", async ({ page }) => {
    await page.goto("/bend/novi");
    await page.getByRole("button", { name: "Dalje" }).click();
    await expect(page.getByText(/Korak 1 od 5/)).toBeVisible(); // stays on step 1
  });
});
