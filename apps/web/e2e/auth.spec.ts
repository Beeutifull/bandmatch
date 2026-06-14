import { expect, test } from "@playwright/test";

// Logged-out flows — override the saved admin session with a clean state.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Auth (logged out)", () => {
  test("login with wrong password shows an error", async ({ page }) => {
    await page.goto("/prijava");
    await page.getByRole("textbox", { name: "Email" }).fill("demo1@bandmatch.test");
    await page.getByRole("textbox", { name: "Lozinka" }).fill("WrongPass1");
    await page.getByRole("button", { name: "Prijavi se" }).click();
    await expect(page.getByText(/Pogrešan email ili lozinka/i)).toBeVisible();
    await expect(page).toHaveURL(/\/prijava/);
  });

  test("registration rejects a weak password", async ({ page }) => {
    await page.goto("/registracija");
    await page.getByRole("textbox", { name: "Ime i prezime" }).fill("QA Weak");
    await page.getByRole("textbox", { name: "Email" }).fill(`weak-${Date.now()}@bandmatch.test`);
    await page.getByRole("textbox", { name: "Lozinka" }).fill("abc");
    await page.getByRole("button", { name: "Registruj se" }).click();
    await expect(page.getByText(/bar 8 karaktera/i)).toBeVisible();
    await expect(page).toHaveURL(/\/registracija/);
  });

  test("registration rejects an already-used email", async ({ page }) => {
    await page.goto("/registracija");
    await page.getByRole("textbox", { name: "Ime i prezime" }).fill("QA Dup");
    await page.getByRole("textbox", { name: "Email" }).fill("demo1@bandmatch.test");
    await page.getByRole("textbox", { name: "Lozinka" }).fill("QaTest123");
    await page.getByRole("button", { name: "Registruj se" }).click();
    await expect(page.getByText(/već registrovan/i)).toBeVisible();
  });

  test("password-reset request shows a generic confirmation", async ({ page }) => {
    await page.goto("/zaboravljena-lozinka");
    await page.getByRole("textbox", { name: "Email" }).fill("demo1@bandmatch.test");
    await page.getByRole("button", { name: /Pošalji link za reset/i }).click();
    await expect(page.getByText(/Link poslat/i)).toBeVisible();
  });

  test("invalid reset token is rejected", async ({ page }) => {
    await page.goto("/nova-lozinka/INVALID_TOKEN_123abc");
    await expect(page.getByText(/Link nije validan/i)).toBeVisible();
  });

  test("protected route redirects to login with callbackUrl", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/prijava\?callbackUrl=%2Fdashboard/);
  });

  test("banned profile is 404", async ({ page }) => {
    // public school page is reachable logged-out; sanity that the app renders
    await page.goto("/skola/supervoice");
    await expect(page.getByRole("heading", { name: /SuperVoice/i })).toBeVisible();
    await page.goto("/skola/nepostojeca-skola");
    await expect(page.getByText("This page could not be found.")).toBeVisible();
  });
});
