import type { Browser, BrowserContextOptions, Page } from "@playwright/test";
import { expect, test } from "./test";

// Generalna proba demoa: ekrani koje publika vidi otvaraju se bez grešaka i bez
// horizontalnog skrola, na telefonu i na laptopu, a poruka stiže uživo.

const PHONE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const LAPTOP: BrowserContextOptions = { viewport: { width: 1440, height: 900 } };
const DEVICES = [
  ["telefon", PHONE],
  ["laptop", LAPTOP],
] as const;

const LOGGED_OUT = { cookies: [], origins: [] };

async function expectNoHorizontalScroll(page: Page, path: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `horizontalni skrol na ${path}`).toBeLessThanOrEqual(1);
}

async function visitAll(
  browser: Browser,
  device: BrowserContextOptions,
  paths: string[],
  auth?: string,
) {
  const ctx = await browser.newContext({ ...device, storageState: auth ?? LOGGED_OUT });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  for (const path of paths) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    await expect(page.locator("main").first()).toBeVisible();
    await expectNoHorizontalScroll(page, path);
  }
  expect(errors).toEqual([]);
  await ctx.close();
}

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ ...LAPTOP, storageState: LOGGED_OUT });
  const page = await ctx.newPage();
  await page.goto("/prijava");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Lozinka" }).fill("Demo123!");
  await page.getByRole("button", { name: "Prijavi se" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/prijava"), { timeout: 30_000 });
  return page;
}

test.describe("Demo tok", () => {
  // Testovi ekrana obilaze desetak ruta; u CI-ju dev server svaku kompajlira
  // pri prvoj poseti, pa podrazumevanih 60 s nije dovoljno.
  test.describe.configure({ timeout: 240_000 });

  for (const [name, device] of DEVICES) {
    test(`javne stranice (${name})`, async ({ browser }) => {
      await visitAll(browser, device, ["/", "/prijava", "/registracija", "/skola/supervoice"]);
    });

    test(`ekrani muzičara i admina (${name})`, async ({ browser, seed }) => {
      await visitAll(
        browser,
        device,
        [
          "/dashboard",
          "/pretraga",
          `/profil/${seed.milicaId}`,
          `/profil/${seed.nikolaId}`,
          "/poruke",
          `/poruke/${seed.milicaNikolaConversationId}`,
          "/dogadjaji",
          "/bend",
          "/sacuvano",
          "/skola/supervoice",
          "/admin",
          "/admin/analitika",
          "/admin/skole",
        ],
        "e2e/.auth/admin.json",
      );
    });
  }

  test("nova poruka se odmah vidi na bedžu i nestaje posle čitanja", async ({
    page,
    browser,
    seed,
  }) => {
    const chat = `/poruke/${seed.milicaNikolaConversationId}`;
    const badge = page.locator('aside a[href="/poruke"]');

    // Milica pročita razgovor, pa ode na dashboard: bedž je prazan.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(chat);
    await page.goto("/dashboard");
    await expect(badge).not.toContainText(/\d/);

    // Nikola šalje poruku; Milici se bedž pojavljuje bez osvežavanja (Socket.io).
    const nikola = await loginAs(browser, "demo2@bandmatch.test");
    await nikola.goto(chat);
    const text = `Demo proba ${Date.now()}`;
    await nikola.getByPlaceholder("Napiši poruku...").fill(text);
    await nikola.keyboard.press("Enter");
    await expect(nikola.getByText(text).first()).toBeVisible();
    await expect(badge).toContainText("1", { timeout: 15_000 });

    // Milica otvara razgovor i vidi poruku; po povratku bedž je opet prazan.
    await badge.click();
    await page.goto(chat);
    await expect(page.getByText(text).first()).toBeVisible();
    await page.goto("/dashboard");
    await expect(badge).not.toContainText(/\d/);
    await nikola.context().close();
  });
});
