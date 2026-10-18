import { expect, test } from "@playwright/test";

test.describe("Admin", () => {
  test("dashboard shows moderation stats", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Pregled" })).toBeVisible();
    await expect(page.getByText("Prijave na čekanju")).toBeVisible();
    await expect(page.getByText("Korisnici bez bana")).toBeVisible();
  });

  test("analytics page shows KPIs, charts and filters supply/demand by city", async ({ page }) => {
    await page.goto("/admin/analitika");
    await expect(page.getByRole("heading", { name: "Analitika" })).toBeVisible();
    await expect(page.getByText("Aktivni u 7 dana")).toBeVisible();
    await expect(page.getByRole("list", { name: "Registracije po nedelji" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Aktivacioni levak" })).toBeVisible();
    const supply = page.getByRole("list", { name: "Ponuda i potražnja po instrumentu" });
    await expect(supply).toBeVisible();

    await page.getByLabel("Grad").selectOption("Beograd");
    await expect(page).toHaveURL(/grad=Beograd/);
    await expect(supply).toBeVisible();
  });

  test("report queue loads with status tabs", async ({ page }) => {
    await page.goto("/admin/prijave");
    await expect(page.getByRole("heading", { name: "Prijave" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Na čekanju" })).toBeVisible();
  });

  test("users list and audit log load", async ({ page }) => {
    await page.goto("/admin/korisnici");
    await expect(page.getByRole("heading", { name: "Korisnici" })).toBeVisible();
    await page.goto("/admin/audit");
    await expect(page.getByRole("heading", { name: "Dnevnik akcija" })).toBeVisible();
  });
});
