import { expect, test } from "@playwright/test";

test.describe("Admin", () => {
  test("dashboard shows moderation stats", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Pregled" })).toBeVisible();
    await expect(page.getByText("Pending prijave")).toBeVisible();
    await expect(page.getByText("Aktivni korisnici")).toBeVisible();
  });

  test("report queue loads with status tabs", async ({ page }) => {
    await page.goto("/admin/prijave");
    await expect(page.getByRole("heading", { name: "Prijave" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pending" })).toBeVisible();
  });

  test("users list and audit log load", async ({ page }) => {
    await page.goto("/admin/korisnici");
    await expect(page.getByRole("heading", { name: "Korisnici" })).toBeVisible();
    await page.goto("/admin/audit");
    await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  });
});
