import { expect, test } from "@playwright/test";

const CONVERSATION_ID = "cmnxqdgcr0001c15lm5m7ing0"; // Milica ↔ Nikola

test.describe("Messages", () => {
  test("conversation list loads", async ({ page }) => {
    await page.goto("/poruke");
    await expect(page.getByRole("heading", { name: "Poruke" })).toBeVisible();
  });

  test("chat shows the other user's header and an input (chat regression)", async ({ page }) => {
    await page.goto(`/poruke/${CONVERSATION_ID}`);
    await expect(page.getByRole("heading", { name: "Nikola Jovanović" })).toBeVisible();
    await expect(page.getByPlaceholder("Napiši poruku...")).toBeVisible();
  });
});
