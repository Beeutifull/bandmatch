import { expect, test } from "@playwright/test";

const NIKOLA_ID = "cmnxq5kr6001b5z5l3rj2ovqm";
const OWN_ID = "cmnxq5kj100175z5li0jtjmx7"; // Milica (self)

// Non-destructive UI validation checks (no records created).
test.describe("Form validation", () => {
  test("report dialog: submit disabled until a reason is chosen (T-RPT-05)", async ({ page }) => {
    await page.goto(`/profil/${NIKOLA_ID}`);
    await page.getByRole("button", { name: "Prijavi" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pošalji prijavu" })).toBeDisabled();
  });

  test("own profile cannot be reviewed or reported (T-REV-02)", async ({ page }) => {
    await page.goto(`/profil/${OWN_ID}`);
    await expect(page.getByRole("heading", { name: "Milica Petrović" })).toBeVisible();
    // No "Poruka"/"Prijavi"/review affordances on your own profile.
    await expect(page.getByRole("button", { name: "Prijavi" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ostavi recenziju" })).toHaveCount(0);
  });
});
