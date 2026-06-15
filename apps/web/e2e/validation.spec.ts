import { expect, test } from "./test";

// Non-destructive UI validation checks (no records created).
test.describe("Form validation", () => {
  test("report dialog: submit disabled until a reason is chosen (T-RPT-05)", async ({ page, seed }) => {
    await page.goto(`/profil/${seed.nikolaId}`);
    await page.getByRole("button", { name: "Prijavi" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pošalji prijavu" })).toBeDisabled();
  });

  test("own profile cannot be reviewed or reported (T-REV-02)", async ({ page, seed }) => {
    await page.goto(`/profil/${seed.milicaId}`);
    await expect(page.getByRole("heading", { name: "Milica Petrović" })).toBeVisible();
    // No "Poruka"/"Prijavi"/review affordances on your own profile.
    await expect(page.getByRole("button", { name: "Prijavi" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ostavi recenziju" })).toHaveCount(0);
  });
});
