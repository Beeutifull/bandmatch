import { expect, test } from "@playwright/test";

test.describe("Search", () => {
  test("loads results and filters by genre", async ({ page }) => {
    await page.goto("/pretraga");
    await expect(page.getByText(/rezultata/i)).toBeVisible();

    await page.getByRole("button", { name: "Rock", exact: true }).click();
    await expect(page).toHaveURL(/genres=/);
    await expect(page.getByText(/rezultata/i)).toBeVisible();
  });

  test("excludes the viewer's own profile from results (B-4)", async ({ page }) => {
    await page.goto("/pretraga");
    await expect(page.getByText(/rezultata/i)).toBeVisible();
    // Result cards link to /profil/* and show the musician name; self must not appear.
    const ownCard = page
      .locator('a[href^="/profil/"]')
      .filter({ hasText: "Milica Petrović" });
    await expect(ownCard).toHaveCount(0);
  });

  test("bands tab shows bands", async ({ page }) => {
    await page.goto("/pretraga?tab=bands");
    await expect(page.getByText(/rezultata/i)).toBeVisible();
    await expect(page.getByText("Zvučni Talasi")).toBeVisible();
  });
});
