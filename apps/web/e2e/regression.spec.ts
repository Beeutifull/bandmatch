import { expect, test } from "./test";

test.describe("Regression locks", () => {
  test("uploaded files are served, not 404 (B-2)", async ({ request, seed }) => {
    const res = await request.get(seed.milicaAvatarUrl);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/");
  });

  test("dashboard greeting respects gender (B-3)", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Dobrodošla"); // Milica = FEMALE
  });

  test("profile page renders match card and tabs", async ({ page, seed }) => {
    await page.goto(`/profil/${seed.vukId}`); // Vuk
    await expect(page.getByRole("heading", { name: "Vuk Popović" })).toBeVisible();
    await expect(page.getByText(/Podudaranje sa tvojim profilom/i)).toBeVisible();
  });
});
