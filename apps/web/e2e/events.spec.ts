import { expect, test } from "./test";

async function selectType(page: import("@playwright/test").Page, label: string) {
  await page.getByRole("combobox").first().click();
  await page.getByRole("option", { name: label }).click();
}

test.describe("Events", () => {
  test("create a valid future event then delete it (happy path)", async ({ page }) => {
    const title = `E2E event ${Date.now()}`;
    await page.goto("/dogadjaji/novi");
    await page.getByRole("textbox", { name: "Naziv" }).fill(title);
    await page.getByRole("textbox", { name: "Opis" }).fill("E2E test event opis, dovoljno dugačak.");
    await selectType(page, "Jam Session");
    await page.getByRole("textbox", { name: "Grad" }).fill("Beograd");
    await page.locator('input[name="startsAt"]').fill("2030-12-01T20:00");
    await page.getByRole("button", { name: "Kreiraj događaj" }).click();

    // Redirects to list; the new event is visible.
    await page.waitForURL("**/dogadjaji");
    await expect(page.getByText(title)).toBeVisible();

    // Open + delete (confirm dialog).
    await page.getByText(title).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Obriši" }).click();
    await page.waitForURL("**/dogadjaji");
    await expect(page.getByText(title)).toHaveCount(0);
  });

  test("rejects an event with a start date in the past (R-8 regression)", async ({ page }) => {
    await page.goto("/dogadjaji/novi");
    await page.getByRole("textbox", { name: "Naziv" }).fill("R-8 past");
    await page.getByRole("textbox", { name: "Opis" }).fill("Test validacije datuma u proslosti.");
    await selectType(page, "Jam Session");
    await page.getByRole("textbox", { name: "Grad" }).fill("Beograd");
    await page.locator('input[name="startsAt"]').fill("2020-01-01T10:00");
    await page.getByRole("button", { name: "Kreiraj događaj" }).click();
    await expect(page.getByText(/u budućnosti/i)).toBeVisible();
    await expect(page).toHaveURL(/\/dogadjaji\/novi/);
  });

  test("RSVP is blocked on a cancelled event (R-1 regression)", async ({ page, seed }) => {
    await page.goto(`/dogadjaji/${seed.cancelledEventId}`);
    await expect(page.getByText(/otkazan/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Dolazim", exact: true })).toBeDisabled();
    await expect(page.getByText(/prijave nisu moguće/i)).toBeVisible();
  });
});
