import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

// Analitika za admin panel. Sve se računa iz postojećih tabela, bez novog
// beleženja događaja. Svaka funkcija je jedan agregatni SQL upit, da stranica
// ne pravi desetine sitnih upita. COUNT u Postgresu vraća bigint, pa sve
// kastujemo u ::int (Prisma bi inače vratio BigInt).
//
// Banovani korisnici i admin nalozi se ne računaju: analitika opisuje zajednicu.

export type AnalyticsKpis = {
  totalUsers: number;
  newUsers7d: number;
  activeUsers7d: number;
  activeUsers30d: number;
  messages7d: number;
  totalBands: number;
  conversationsWithMessages: number;
  conversationsWithReply: number;
};

export async function getAnalyticsKpis(): Promise<AnalyticsKpis> {
  const [row] = await db.$queryRaw<AnalyticsKpis[]>`
    WITH community AS (
      SELECT id, created_at, last_active_at
      FROM "user"
      WHERE banned_at IS NULL AND is_admin = false
    ),
    conv AS (
      SELECT conversation_id, count(DISTINCT sender_id) AS senders
      FROM message
      GROUP BY conversation_id
    )
    SELECT
      (SELECT count(*) FROM community)::int AS "totalUsers",
      (SELECT count(*) FROM community WHERE created_at >= now() - interval '7 days')::int AS "newUsers7d",
      (SELECT count(*) FROM community WHERE last_active_at >= now() - interval '7 days')::int AS "activeUsers7d",
      (SELECT count(*) FROM community WHERE last_active_at >= now() - interval '30 days')::int AS "activeUsers30d",
      (SELECT count(*) FROM message WHERE created_at >= now() - interval '7 days')::int AS "messages7d",
      (SELECT count(*) FROM band)::int AS "totalBands",
      (SELECT count(*) FROM conv)::int AS "conversationsWithMessages",
      (SELECT count(*) FROM conv WHERE senders >= 2)::int AS "conversationsWithReply"
  `;
  return row;
}

/** weekStart je ISO string: rezultat prolazi kroz keš, koji ne čuva Date objekte. */
export type WeeklySignup = { weekStart: string; count: number };

/** Registracije po nedelji (ponedeljak–nedelja, UTC), uključujući nedelje bez registracija. */
export async function getWeeklySignups(weeks = 12): Promise<WeeklySignup[]> {
  const rows = await db.$queryRaw<{ weekStart: Date; count: number }[]>`
    SELECT w.week_start AS "weekStart", count(u.id)::int AS "count"
    FROM generate_series(
      date_trunc('week', now() AT TIME ZONE 'UTC') - make_interval(weeks => ${weeks - 1}::int),
      date_trunc('week', now() AT TIME ZONE 'UTC'),
      interval '1 week'
    ) AS w(week_start)
    LEFT JOIN "user" u
      ON date_trunc('week', u.created_at) = w.week_start
      AND u.banned_at IS NULL
      AND u.is_admin = false
      -- donja granica koristi indeks na created_at umesto čitanja svih korisnika
      AND u.created_at >= date_trunc('week', now() AT TIME ZONE 'UTC') - make_interval(weeks => ${weeks - 1}::int)
    GROUP BY w.week_start
    ORDER BY w.week_start
  `;
  return rows.map((r) => ({ weekStart: r.weekStart.toISOString(), count: r.count }));
}

export type FunnelStep = { key: string; label: string; count: number };

/**
 * Aktivacioni levak: koliko je korisnika stiglo do svakog koraka.
 * Koraci nisu strogo ugnežđeni (neko može poslati poruku bez snimka), pa se
 * svaki korak prikazuje kao udeo svih registrovanih, a ne kao konverzija
 * iz prethodnog koraka.
 */
export async function getActivationFunnel(): Promise<FunnelStep[]> {
  const [row] = await db.$queryRaw<
    {
      registered: number;
      verified: number;
      onboarded: number;
      withMedia: number;
      messaged: number;
      inBand: number;
    }[]
  >`
    SELECT
      count(*)::int AS registered,
      count(*) FILTER (WHERE u.email_verified IS NOT NULL)::int AS verified,
      count(*) FILTER (WHERE mp.onboarding_completed_at IS NOT NULL)::int AS onboarded,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM media m
        WHERE m.user_id = u.id AND m.status = 'READY' AND m.hidden_at IS NULL
      ))::int AS "withMedia",
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM message msg WHERE msg.sender_id = u.id
      ))::int AS messaged,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM band_member bm WHERE bm.user_id = u.id
      ))::int AS "inBand"
    FROM "user" u
    LEFT JOIN musician_profile mp ON mp.user_id = u.id
    WHERE u.banned_at IS NULL AND u.is_admin = false
  `;
  return [
    { key: "registered", label: "Registrovan nalog", count: row.registered },
    { key: "verified", label: "Potvrđen email", count: row.verified },
    { key: "onboarded", label: "Završen onboarding", count: row.onboarded },
    { key: "withMedia", label: "Postavljen snimak ili slika", count: row.withMedia },
    { key: "messaged", label: "Poslata prva poruka", count: row.messaged },
    { key: "inBand", label: "Član benda", count: row.inBand },
  ];
}

export type SupplyDemandRow = {
  instrument: string;
  demand: number;
  urgentDemand: number;
  supply: number;
};

/**
 * Ponuda i potražnja po instrumentu.
 * Potražnja: otvorena mesta u bendovima (BandInstrumentNeed).
 * Ponuda: muzičari koji sviraju taj instrument.
 * Grad je slobodan tekst, pa se poredi bez razlike u velikim slovima i razmacima.
 * `city = null` znači cela Srbija.
 */
export async function getSupplyDemand(city: string | null): Promise<SupplyDemandRow[]> {
  return db.$queryRaw<SupplyDemandRow[]>`
    WITH demand AS (
      SELECT bin.instrument_id,
             count(*) AS demand,
             count(*) FILTER (WHERE bin.urgency = 'HIGH') AS urgent
      FROM band_instrument_need bin
      JOIN band b ON b.id = bin.band_id
      WHERE ${city}::text IS NULL OR lower(trim(b.city)) = lower(trim(${city}::text))
      GROUP BY bin.instrument_id
    ),
    supply AS (
      SELECT mi.instrument_id, count(DISTINCT mp.id) AS supply
      FROM musician_instrument mi
      JOIN musician_profile mp ON mp.id = mi.musician_id
      JOIN "user" u ON u.id = mp.user_id
      WHERE u.banned_at IS NULL
        AND (${city}::text IS NULL OR lower(trim(mp.city)) = lower(trim(${city}::text)))
      GROUP BY mi.instrument_id
    )
    SELECT i.name AS instrument,
           coalesce(d.demand, 0)::int AS demand,
           coalesce(d.urgent, 0)::int AS "urgentDemand",
           coalesce(s.supply, 0)::int AS supply
    FROM instrument i
    LEFT JOIN demand d ON d.instrument_id = i.id
    LEFT JOIN supply s ON s.instrument_id = i.id
    WHERE coalesce(d.demand, 0) + coalesce(s.supply, 0) > 0
    ORDER BY coalesce(d.demand, 0) DESC, coalesce(s.supply, 0) DESC, i.name
  `;
}

export type CityOption = { name: string; count: number };

/**
 * Gradovi za filter, po broju muzičara i bendova. Za prikaz se uzima
 * najčešći zapis istog grada (npr. "Novi Sad" pre "novi sad").
 */
export async function getAnalyticsCities(limit = 30): Promise<CityOption[]> {
  return db.$queryRaw<CityOption[]>`
    SELECT mode() WITHIN GROUP (ORDER BY trim(city)) AS name, count(*)::int AS count
    FROM (
      SELECT city FROM musician_profile
      UNION ALL
      SELECT city FROM band
    ) c
    WHERE trim(city) <> ''
    GROUP BY lower(trim(city))
    ORDER BY count(*) DESC, 1
    LIMIT ${limit}::int
  `;
}

const LOOKING_FOR_LABELS: Record<string, string> = {
  BAND: "Bend (stalan)",
  JAM_SESSION: "Jam / druženje",
  STUDIO_RECORDING: "Studijsko snimanje",
  TEACHING: "Podučavanje",
  GIG: "Pojedinačne svirke",
  COLLABORATION: "Saradnja na pesmi",
};

export type LookingForRow = { key: string; label: string; count: number };

/** Šta muzičari traže (jedan muzičar može tražiti više stvari). */
export async function getLookingForBreakdown(): Promise<LookingForRow[]> {
  const rows = await db.$queryRaw<{ key: string; count: number }[]>`
    SELECT lf::text AS key, count(*)::int AS count
    FROM musician_profile mp
    JOIN "user" u ON u.id = mp.user_id
    CROSS JOIN LATERAL unnest(mp.looking_for) AS lf
    WHERE u.banned_at IS NULL
    GROUP BY lf
    ORDER BY count(*) DESC
  `;
  return rows.map((r) => ({ ...r, label: LOOKING_FOR_LABELS[r.key] ?? r.key }));
}

export type SchoolStatsRow = {
  name: string;
  verified: number;
  active30d: number;
  inBand: number;
};

/** Verifikovani polaznici po školi i koliko su aktivni na platformi. */
export async function getSchoolStats(): Promise<SchoolStatsRow[]> {
  return db.$queryRaw<SchoolStatsRow[]>`
    SELECT sp.name,
           count(u.id)::int AS verified,
           count(u.id) FILTER (WHERE u.last_active_at >= now() - interval '30 days')::int AS "active30d",
           count(u.id) FILTER (WHERE EXISTS (
             SELECT 1 FROM band_member bm WHERE bm.user_id = u.id
           ))::int AS "inBand"
    FROM school_partner sp
    LEFT JOIN school_verification sv ON sv.school_id = sp.id
    LEFT JOIN "user" u ON u.id = sv.user_id AND u.banned_at IS NULL
    WHERE sp.is_active = true
    GROUP BY sp.id, sp.name
    ORDER BY verified DESC, sp.name
  `;
}

// ── Keširane verzije za stranicu ────────────────────────────────────────
// Sve su globalni agregati bez podataka vezanih za posmatrača, pa je deljeni
// keš bezbedan. 5 minuta je dovoljno sveže za admin pregled, a na velikoj
// bazi upiti se plaćaju najviše jednom u 5 minuta.
const ANALYTICS_CACHE = { revalidate: 300, tags: ["analytics"] };

export const cachedAnalytics = {
  kpis: unstable_cache(getAnalyticsKpis, ["analytics-kpis"], ANALYTICS_CACHE),
  weeklySignups: unstable_cache(getWeeklySignups, ["analytics-weekly"], ANALYTICS_CACHE),
  funnel: unstable_cache(getActivationFunnel, ["analytics-funnel"], ANALYTICS_CACHE),
  cities: unstable_cache(getAnalyticsCities, ["analytics-cities"], ANALYTICS_CACHE),
  // grad je argument, pa je deo ključa keša automatski
  supplyDemand: unstable_cache(getSupplyDemand, ["analytics-supply"], ANALYTICS_CACHE),
  lookingFor: unstable_cache(getLookingForBreakdown, ["analytics-looking"], ANALYTICS_CACHE),
  schools: unstable_cache(getSchoolStats, ["analytics-schools"], ANALYTICS_CACHE),
};
