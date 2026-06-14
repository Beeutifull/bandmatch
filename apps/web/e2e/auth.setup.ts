import { expect, test as setup } from "@playwright/test";

const ADMIN_FILE = "e2e/.auth/admin.json";

/**
 * Logs in as the seeded demo admin (Milica) once and saves the session so
 * authenticated specs reuse it. Requires seed (Demo123! password).
 */
setup("authenticate as demo admin", async ({ page }) => {
  await page.goto("/prijava");
  await page.getByRole("textbox", { name: "Email" }).fill("demo1@bandmatch.test");
  await page.getByRole("textbox", { name: "Lozinka" }).fill("Demo123!");
  await page.getByRole("button", { name: "Prijavi se" }).click();

  // Redirects to /dashboard on success.
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Milica");

  await page.context().storageState({ path: ADMIN_FILE });
});
