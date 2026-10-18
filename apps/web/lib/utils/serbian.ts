/**
 * Srpska množina: 1 poruka, 2–4 poruke, 5+ poruka (11–14 uvek "many").
 * plural(3, ["nova poruka", "nove poruke", "novih poruka"]) → "nove poruke"
 */
export function plural(n: number, [one, few, many]: [string, string, string]): string {
  const lastTwo = Math.abs(n) % 100;
  const last = Math.abs(n) % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

// Lokativ za gradove iz kataloga i najveće gradove. Ostali dobijaju "u gradu X",
// što je uvek gramatički ispravno.
const LOCATIVE: Record<string, string> = {
  Beograd: "Beogradu",
  "Novi Sad": "Novom Sadu",
  Niš: "Nišu",
  Kragujevac: "Kragujevcu",
  Subotica: "Subotici",
  Zrenjanin: "Zrenjaninu",
  Pančevo: "Pančevu",
  Čačak: "Čačku",
  Kraljevo: "Kraljevu",
  Kruševac: "Kruševcu",
  "Novi Pazar": "Novom Pazaru",
  Leskovac: "Leskovcu",
  Smederevo: "Smederevu",
  Valjevo: "Valjevu",
  Šabac: "Šapcu",
  Užice: "Užicu",
  Sombor: "Somboru",
  Vranje: "Vranju",
  Zaječar: "Zaječaru",
  Loznica: "Loznici",
};

/** "u Beogradu", "u Novom Sadu", a za nepoznat grad "u gradu Ivanjica". */
export function inCity(city: string): string {
  const name = city.trim();
  const loc = LOCATIVE[name];
  return loc ? `u ${loc}` : `u gradu ${name}`;
}
