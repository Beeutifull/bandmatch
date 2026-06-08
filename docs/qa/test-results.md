# BandMatch — Dnevnik rezultata testiranja

> Živi zapis šta je testirano po planu `test-plan-v2.md`. Ažurira se tokom testiranja.
> Status: ☑️ prošlo · ❌ palo (bag) · ⚠️ delimično/sumnjivo · ⛔ blokirano (treba ručno: drugi browser, email, itd.) · ⬜ nije još.

**Sesija:** 2026-06-08 · **Tester:** Claude (Chrome MCP) · **Nalog:** demo admin (Milica Petrović) · **Tema:** testirano u dark/light gde je relevantno.

---

## Sažetak

| Grupa | Prošlo | Palo | Sumnjivo | Blokirano | Nije |
|-------|:-:|:-:|:-:|:-:|:-:|
| Rizična područja (R-1…R-9) | 0 | 5 | 3 | 0 | 1 |
| Usput potvrđeno (bonus) | 2 | 0 | 0 | 0 | — |

**Ukupno bagova nađeno: 6** (R-1, R-2, R-3, R-4, R-7, R-8). Svi su funkcionalni/validacioni, nisu vizuelni.

---

## Rizična područja

| ID | Status | Nalaz |
|----|:-:|-------|
| R-1 RSVP na otkazan događaj | ❌ | **BAG.** RSVP radi na otkazanom događaju (dodat u „Možda"), iako baner kaže da je otkazan. |
| R-2 RSVP/pristup prošlom događaju | ❌ | **BAG.** Prošli događaj (1.1.2020) potpuno dostupan preko URL-a, RSVP radi, nema oznake „prošao". |
| R-3 /sacuvano ne filtrira banovane | ❌ | **BAG.** Banovan korisnik ostaje na `/sacuvano`; „Pogledaj profil" vodi na 404. |
| R-4 prihvat pozivnice bez instrumenta | ❌ | **BAG.** Dijalog ne zahteva instrument; prihvat bez izbora → član kreiran sa `instrumentId: null`. |
| R-5 admin redovi bez paginacije | ⚠️ | Potvrđeno iz koda: prijave/korisnici `take:100`, audit `take:200`, nema paginacije. Rizik tihog odsecanja pri >100 zapisa (nije demonstrirano uživo). |
| R-6 ostaci konverzacija po brisanju naloga | ⚠️ | Iz koda: `deleteAccount` briše poruke + participant zapis korisnika, ali ostavlja `Conversation`. Druga strana: `otherUser` postaje undefined → red se renderuje kao `null` (tiho nestaje, bez crash-a). Verovatno OK; nije uživo provereno (treba test nalog). |
| R-7 unread indikator poruka | ❌ | **BAG/nedovršeno.** U `conversation-list.tsx` indikator je hardkodovan `className="… hidden"` — nikad se ne prikazuje, nema logike za nepročitano. |
| R-8 validacija datuma događaja | ❌ | **BAG.** Kreiran događaj sa početkom u prošlosti (2020) i krajem pre početka (2019) — server prihvatio, nema validacije. |
| R-9 admin unban sebe | ⚠️ | Iz koda: `unbanUser` nema self-check kao `banUser`. Ali praktično nedostižno — banovan admin gubi sesiju (tokenVersion++/bannedAt) i ne može do `/admin`. Nizak rizik. |

### Bonus (usput potvrđeno da RADI)
| ID | Status | Nalaz |
|----|:-:|-------|
| T-PROF-08 banovan profil → 404 | ☑️ | Banovan profil vraća 404 (potvrđeno tokom R-3). |
| T-EVT-08 baner otkazanog događaja | ☑️ | „Događaj je otkazan… Razlog: …" se ispravno prikazuje. |

---

## Detaljni nalazi

### ❌ R-8 — Nema validacije datuma događaja (P1)
- **Repro:** `/dogadjaji/novi` → naslov/opis/grad/tip popunjeni, Početak = `2020-01-01T10:00`, Kraj = `2019-01-01T10:00` → „Kreiraj događaj".
- **Rezultat:** toast „Događaj je uspešno kreiran!" — događaj napravljen u bazi (`cmq58kqeo0000q45lr69mmkp1`).
- **Očekivano:** odbiti početak u prošlosti i kraj pre početka.
- **Uzrok (iz koda):** `createEvent` ne validira da je `startsAt` u budućnosti ni da je `endsAt > startsAt`.
- **Bonus nalaz:** detalj prikazuje „10:00 — 10:00" (formatTime prikazuje samo vreme), pa je invertovan datum nevidljiv korisniku.

### ❌ R-2 — Prošli događaj dostupan + RSVP radi (P1)
- **Repro:** otvori `/dogadjaji/{pastEventId}` direktnim URL-om → klik „Ne dolazim".
- **Rezultat:** RSVP promenjen (Dolazi→Ne dolazi). Strana ne označava da je događaj prošao.
- **Očekivano:** blokirati RSVP / jasno označiti prošao događaj.

### ❌ R-1 — RSVP radi na otkazanom događaju (P1)
- **Repro:** otvori otkazan događaj `cmom1ne0g0013c95lizd9o5m0` → klik „Možda".
- **Rezultat:** dodat u „Možda (1)" iako baner kaže „Događaj je otkazan". RSVP dugmad nisu disabled.
- **Očekivano:** sakriti/disable-ovati RSVP na otkazanom događaju.
- **Napomena:** baner otkazivanja + razlog se ispravno prikazuju (to radi).

### ❌ R-3 — `/sacuvano` ne filtrira banovane (P1)
- **Repro:** sačuvan korisnik (Vuk) → privremeno mu postavljen `bannedAt` u bazi → `/sacuvano`.
- **Rezultat:** kartica i dalje prikazana; „Pogledaj profil" → **404** (jer banovan profil baca notFound).
- **Očekivano:** `getSavedProfiles` da filtrira `saved.bannedAt: null`.
- **Cleanup:** `bannedAt` vraćen na null (Vuk netaknut).

### ❌ R-4 — Prihvat pozivnice bez instrumenta (P2)
- **Repro:** kreirana PENDING pozivnica Milici za „Stakleni Zid" → `/bend/pozivnice` → „Prihvati" → u dijalogu **ne** biraj instrument → „Prihvati pozivnicu".
- **Rezultat:** član kreiran sa `role: MEMBER, instrumentId: null`. Dijalog ne validira instrument kao obavezan.
- **Očekivano:** ili učiniti instrument obaveznim, ili svesno dozvoliti (UX odluka).
- **Cleanup:** članstvo + pozivnica obrisani.

### ❌ R-7 — Unread indikator poruka nikad ne radi (P2)
- **Nalaz iz koda:** `components/messaging/conversation-list.tsx` — indikator nepročitanog je `<span className="… bg-accent hidden" />`. Klasa `hidden` je statična, nema uslova koji je uklanja. Korisnik nikad ne vidi vizuelni znak da ima nepročitanu poruku.

---

## 🧹 Cleanup zabeležen
Svi test-artefakti vraćeni: R-3 ban poništen, R-4 članstvo+pozivnica obrisani, R-8 test događaj obrisan, RSVP na otkazanom događaju uklonjen. Seed je u originalnom stanju.

## 📌 Preostalo za ručno (nije automatizovano u ovoj sesiji)
- Email tokovi (verifikacija/reset/promena email-a) — treba pristup inbox-u.
- Realtime poruke/notifikacije sa 2 naloga istovremeno.
- Brisanje naloga (T-SET-11) — treba namenski test nalog (destruktivno).
- Glass vizuelna regresija na svim stranama u dark/light (delom već rađeno u prethodnoj sesiji).
- OAuth (Google/Facebook) login — zavisi od konfigurisanih provajdera.
