import { expect, test } from "@playwright/test";
import { parseDemoGuests } from "../lib/demo-guests";

// Nalozi za goste demoa dolaze iz env-a (DEMO_GUESTS), pa neispravan unos
// ne sme da obori server — samo se preskače uz grešku.

const valid = [
  {
    email: "pevacica@bandmatch.test",
    name: "Test Pevačica",
    password: "Lozinka123",
    role: "VOCAL",
    gender: "FEMALE",
    city: "Beograd",
    bio: "Pevam pop i soul.",
    youtubeUrl: "https://www.youtube.com/watch?v=abc",
  },
  {
    email: "gitarista@bandmatch.test",
    name: "Test Gitarista",
    password: "Lozinka123",
    role: "GUITAR",
    gender: "MALE",
    city: "Beograd",
    bio: "Sviram gitaru.",
  },
  {
    email: "bubnjar@bandmatch.test",
    name: "Test Bubnjar",
    password: "Lozinka123",
    role: "BEGINNER_DRUMS",
    gender: "MALE",
    city: "Beograd",
    bio: "Tek počinjem.",
    image: "https://example.com/slika.jpg",
  },
];

test("bez DEMO_GUESTS nema gostiju ni grešaka", () => {
  expect(parseDemoGuests(undefined)).toEqual({ guests: [], errors: [] });
  expect(parseDemoGuests("")).toEqual({ guests: [], errors: [] });
});

test("neispravan JSON daje jednu grešku i nijednog gosta", () => {
  const r = parseDemoGuests("nije json");
  expect(r.guests).toHaveLength(0);
  expect(r.errors).toHaveLength(1);
});

test("JSON koji nije niz daje grešku", () => {
  const r = parseDemoGuests(JSON.stringify(valid[0]));
  expect(r.guests).toHaveLength(0);
  expect(r.errors).toHaveLength(1);
});

test("ispravna tri gosta prolaze", () => {
  const r = parseDemoGuests(JSON.stringify(valid));
  expect(r.errors).toEqual([]);
  expect(r.guests.map((g) => g.role)).toEqual(["VOCAL", "GUITAR", "BEGINNER_DRUMS"]);
});

test("email van @bandmatch.test se odbija, ostali ostaju", () => {
  const r = parseDemoGuests(JSON.stringify([{ ...valid[0], email: "x@gmail.com" }, valid[1]]));
  expect(r.guests).toHaveLength(1);
  expect(r.errors).toHaveLength(1);
  expect(r.errors[0]).toContain("@bandmatch.test");
});

test("lozinka kraća od 8 znakova ili bez lozinke se odbija", () => {
  const { password: _, ...noPassword } = valid[0];
  const r = parseDemoGuests(JSON.stringify([{ ...valid[0], password: "kratka" }, noPassword]));
  expect(r.guests).toHaveLength(0);
  expect(r.errors).toHaveLength(2);
});

test("nepoznata uloga se odbija", () => {
  const r = parseDemoGuests(JSON.stringify([{ ...valid[0], role: "BASS" }]));
  expect(r.guests).toHaveLength(0);
  expect(r.errors).toHaveLength(1);
});

test("neispravan youtubeUrl se odbija", () => {
  const r = parseDemoGuests(JSON.stringify([{ ...valid[0], youtubeUrl: "youtube.com/abc" }]));
  expect(r.guests).toHaveLength(0);
  expect(r.errors).toHaveLength(1);
});

test("email se svodi na mala slova i bez razmaka, jer prijava traži malim slovima", () => {
  const r = parseDemoGuests(JSON.stringify([{ ...valid[0], email: " Ana@BandMatch.test " }]));
  expect(r.errors).toEqual([]);
  expect(r.guests[0].email).toBe("ana@bandmatch.test");
});
