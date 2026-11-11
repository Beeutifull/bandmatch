import { expect, test } from "@playwright/test";
import { demoLoginPrefill } from "../lib/demo-login-link";

// QR kod sa prezentacije vodi na /prijava?email=...&lozinka=..., pa gost samo
// klikne "Prijavi se". Popunjavanje važi isključivo za demo naloge (@bandmatch.test),
// da link nikad ne bi mogao da nosi lozinku pravog korisnika.

const params = (q: string) => new URLSearchParams(q);

test("demo nalog: email i lozinka se popunjavaju", () => {
  expect(demoLoginPrefill(params("email=suzana%40bandmatch.test&lozinka=Pesma2026"))).toEqual({
    email: "suzana@bandmatch.test",
    password: "Pesma2026",
  });
});

test("email se svodi na mala slova i bez razmaka", () => {
  expect(demoLoginPrefill(params("email=%20Suzana%40BandMatch.test%20&lozinka=x")).email).toBe(
    "suzana@bandmatch.test",
  );
});

test("pravi nalog: ništa se ne popunjava", () => {
  expect(demoLoginPrefill(params("email=neko%40gmail.com&lozinka=tajna123"))).toEqual({
    email: "",
    password: "",
  });
});

test("domen koji samo liči na demo ne prolazi", () => {
  expect(demoLoginPrefill(params("email=a%40bandmatch.test.evil.com&lozinka=x")).password).toBe("");
});

test("bez parametara prazna polja", () => {
  expect(demoLoginPrefill(params(""))).toEqual({ email: "", password: "" });
});

test("demo email bez lozinke popunjava samo email", () => {
  expect(demoLoginPrefill(params("email=luka%40bandmatch.test"))).toEqual({
    email: "luka@bandmatch.test",
    password: "",
  });
});
