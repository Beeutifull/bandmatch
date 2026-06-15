import { expect, test } from "./test";

test.describe("Messages", () => {
  test("conversation list loads", async ({ page }) => {
    await page.goto("/poruke");
    await expect(page.getByRole("heading", { name: "Poruke" })).toBeVisible();
  });

  test("chat shows the other user's header and an input (chat regression)", async ({ page, seed }) => {
    await page.goto(`/poruke/${seed.milicaNikolaConversationId}`); // Milica ↔ Nikola
    await expect(page.getByRole("heading", { name: "Nikola Jovanović" })).toBeVisible();
    await expect(page.getByPlaceholder("Napiši poruku...")).toBeVisible();
  });
});
