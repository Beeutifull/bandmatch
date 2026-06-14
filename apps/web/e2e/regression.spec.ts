import { expect, test } from "@playwright/test";

// Milica's seeded avatar file.
const AVATAR_URL = "/api/uploads/avatars/a105749b-2a2c-4a05-a0e6-f60f403e8f4c.jpg";

test.describe("Regression locks", () => {
  test("uploaded files are served, not 404 (B-2)", async ({ request }) => {
    const res = await request.get(AVATAR_URL);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/");
  });

  test("dashboard greeting respects gender (B-3)", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Dobrodošla"); // Milica = FEMALE
  });

  test("profile page renders match card and tabs", async ({ page }) => {
    await page.goto("/profil/cmnxq5n2o002n5z5ljo72wmmf"); // Vuk
    await expect(page.getByRole("heading", { name: "Vuk Popović" })).toBeVisible();
    await expect(page.getByText(/Podudaranje sa tvojim profilom/i)).toBeVisible();
  });
});
