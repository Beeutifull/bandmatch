import { type Browser, expect, type Page, test } from "@playwright/test";

// Ceo tok školskih kodova i uloga. Test je idempotentan: na kraju ukida
// verifikaciju i uklanja osoblje, pa može da se pokrene više puta na istoj bazi.

const STUDENT = "demo11@bandmatch.test";
const STAFF = "demo12@bandmatch.test";

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto("/prijava");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Lozinka" }).fill("Demo123!");
  await page.getByRole("button", { name: "Prijavi se" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/prijava"), { timeout: 30_000 });
  return page;
}

async function openSuperVoice(page: Page): Promise<string> {
  await page.goto("/admin/skole");
  await expect(page.getByRole("heading", { name: "Škole", exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: /SuperVoice/ })
    .first()
    .click();
  await page.waitForURL(/\/admin\/skole\/[^/]+$/);
  return new URL(page.url()).pathname;
}

test.describe("Škole: kodovi i uloge", () => {
  // Svaki test se prijavljuje bar još jednim nalogom. Posle prijave stranica se
  // učitava iznova (vidi login-form.tsx), a u CI-ju dev server svaku rutu
  // kompajlira pri prvoj poseti, pa podrazumevanih 60 s nije dovoljno.
  test.describe.configure({ timeout: 180_000 });

  test("super admin pravi kod, polaznik ga koristi, kod ne radi drugi put", async ({
    page,
    browser,
  }) => {
    const schoolPath = await openSuperVoice(page);

    await page.getByLabel("Broj kodova").fill("1");
    await page.getByLabel("Program (opciono)").fill("E2E test");
    await page.getByRole("button", { name: "Napravi kodove" }).click();
    const codeItem = page.locator("ul.font-mono li").first();
    await expect(codeItem).toHaveText(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const code = (await codeItem.textContent())?.trim() ?? "";

    // Polaznik unosi kod (malim slovima i bez crtice: normalizacija mora da radi).
    const student = await loginAs(browser, STUDENT);
    await student.goto("/skola/supervoice");
    await student.getByRole("button", { name: "Unesi kod" }).click();
    await student.getByLabel("Verifikacioni kod").fill(code.replace("-", "").toLowerCase());
    await student.getByRole("button", { name: "Verifikuj" }).click();
    await expect(student.getByText("Verifikovan si kao polaznik")).toBeVisible();

    // Isti kod drugi put: korisnik je već verifikovan, a kod je potrošen.
    await page.goto(schoolPath);
    const row = page.getByRole("row", { name: new RegExp(code) });
    await expect(row).toContainText("Iskorišćen");

    // Čišćenje: ukini verifikaciju (najnovija je prva u listi polaznika).
    const students = page.locator("section", { hasText: "Muzičari koji su potvrdili" });
    await students.getByRole("button", { name: "Ukini" }).first().click();
    await page.getByRole("button", { name: "Potvrdi" }).click();
    await expect(page.getByText("Verifikacija je ukinuta")).toBeVisible();
    await student.context().close();
  });

  test("izmišljen kod se odbija", async ({ browser }) => {
    const student = await loginAs(browser, STUDENT);
    await student.goto("/skola/supervoice");
    await student.getByRole("button", { name: "Unesi kod" }).click();
    await student.getByLabel("Verifikacioni kod").fill("SV-AAAA");
    await student.getByRole("button", { name: "Verifikuj" }).click();
    await expect(student.getByText(/oblik XXXX-XXXX|nije važeći/)).toBeVisible();
    await student.context().close();
  });

  test("osoblje škole vidi samo svoju školu", async ({ page, browser }) => {
    const schoolPath = await openSuperVoice(page);
    await page.getByPlaceholder("email@primer.rs").fill(STAFF);
    await page.getByRole("button", { name: "Dodaj osoblje" }).click();
    await expect(page.getByText("Osoba je dodata kao osoblje")).toBeVisible();

    const staff = await loginAs(browser, STAFF);
    await staff.goto("/admin");
    await staff.waitForURL(`**${schoolPath}`);
    await expect(staff.getByRole("heading", { name: /SuperVoice/ })).toBeVisible();
    // Osoblje ne vidi upravljanje osobljem ni moderaciju.
    await expect(staff.getByRole("heading", { name: "Osoblje škole" })).toHaveCount(0);
    const res = await staff.goto("/admin/prijave");
    expect(res?.status()).toBe(404);
    const res2 = await staff.goto("/admin/skole");
    expect(res2?.status()).toBe(404);
    await staff.context().close();

    // Čišćenje: ukloni osoblje.
    await page.goto(schoolPath);
    const staffSection = page.locator("section", { hasText: "Osoblje pravi kodove" });
    await staffSection.getByRole("button", { name: "Ukloni" }).first().click();
    await page.getByRole("button", { name: "Potvrdi" }).click();
    await expect(page.getByText("Uklonjeno iz osoblja")).toBeVisible();
  });
});
