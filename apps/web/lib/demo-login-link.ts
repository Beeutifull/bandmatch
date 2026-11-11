/**
 * Link za brzu prijavu gosta demoa: /prijava?email=...&lozinka=...
 * (QR kod na slajdu). Polja se popunjavaju samo za demo naloge (@bandmatch.test),
 * koji se brišu pre puštanja aplikacije uživo. Za svaki drugi email link se ignoriše,
 * pa ne može da posluži za nošenje lozinke pravog korisnika.
 */
const DEMO_DOMAIN = "@bandmatch.test";

export function demoLoginPrefill(params: Pick<URLSearchParams, "get">): {
  email: string;
  password: string;
} {
  const email = (params.get("email") ?? "").trim().toLowerCase();
  if (!email.endsWith(DEMO_DOMAIN)) return { email: "", password: "" };
  return { email, password: params.get("lozinka") ?? "" };
}
