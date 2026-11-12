import {
  CalendarDays,
  ExternalLink,
  GraduationCap,
  KeyRound,
  MapPin,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VerificationForm } from "@/components/profile/verification-form";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPublicSchool } from "@/lib/schools";

const EVENT_TYPE_LABELS: Record<string, string> = {
  JAM_SESSION: "Jam session",
  REHEARSAL: "Proba",
  GIG: "Svirka",
  AUDITION: "Audicija",
  WORKSHOP: "Radionica",
};

const eventDate = new Intl.DateTimeFormat("sr-Latn-RS", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const CARD =
  "rounded-2xl border border-border bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl";

function initials(name: string): string {
  return name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, session] = await Promise.all([getPublicSchool(slug), auth()]);
  if (!data) notFound();
  const { school, students, studentCount, programs, events } = data;

  // Posebna provera: lista polaznika je ograničena, pa ne sme da odlučuje o tome.
  const myVerification = session?.user?.id
    ? await db.schoolVerification.findUnique({
        where: { userId: session.user.id },
        select: { schoolId: true },
      })
    : null;
  const isVerified = myVerification?.schoolId === school.id;
  // Polaznik druge škole ne vidi formu za kod (jedan polaznik = jedna škola).
  const verifiedElsewhere = Boolean(myVerification) && !isVerified;
  // Osoblju ove škole se ne nudi unos koda (kodove ono izdaje).
  const isStaffHere = session?.user?.staffSchoolId === school.id;

  return (
    <div className="relative isolate mx-auto max-w-5xl space-y-8">
      <GlassBackdrop />

      {/* Zaglavlje škole */}
      <section className={`${CARD} p-6 sm:p-8`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {school.logoUrl ? (
            // biome-ignore lint/performance/noImgElement: logo je spoljašnji URL bez poznatih dimenzija
            <img
              src={school.logoUrl}
              alt={`Logo: ${school.name}`}
              className="h-16 w-16 shrink-0 rounded-2xl object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#9d44cc] to-[#7c3aed] text-xl font-bold text-white"
            >
              {initials(school.name)}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-3">
            <Badge className="border border-[#e7c021]/30 bg-[#e7c021]/10 text-[#b8960f] hover:bg-[#e7c021]/20 dark:text-[#e7c021]">
              <GraduationCap className="mr-1.5 h-3.5 w-3.5" />
              Partner škola
            </Badge>
            <h1 className="text-2xl font-bold sm:text-3xl">{school.name}</h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {school.city}
            </p>
            {school.description && (
              <p className="max-w-2xl text-foreground/90">{school.description}</p>
            )}
            {school.websiteUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={school.websiteUrl} target="_blank" rel="noopener noreferrer">
                  Sajt škole
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </Button>
            )}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-card/60 p-3 sm:p-4">
            <dt className="text-xs text-muted-foreground">Polaznici</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{studentCount}</dd>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-3 sm:p-4">
            <dt className="text-xs text-muted-foreground">Programi</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">
              {programs.length}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-3 sm:p-4">
            <dt className="text-xs text-muted-foreground">Događaji</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{events.length}</dd>
          </div>
        </dl>

        {programs.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {programs.map((p) => (
              <Badge key={p} variant="secondary" className="bg-secondary text-secondary-foreground">
                {p}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* Poziv na akciju, zavisno od toga ko gleda */}
      {!session?.user && (
        <section className={`${CARD} flex flex-col gap-4 p-6 sm:flex-row sm:items-center`}>
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold">Polaznik si ove škole?</h2>
            <p className="text-sm text-muted-foreground">
              Napravi profil, unesi kod koji si dobio u školi i dobij bedž polaznika. Bendovi i
              muzičari te tako lakše pronađu.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/registracija">Napravi profil</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/prijava?callbackUrl=/skola/${school.slug}`}>Prijava</Link>
            </Button>
          </div>
        </section>
      )}

      {session?.user && !isVerified && !verifiedElsewhere && !isStaffHere && (
        <section
          className={`${CARD} flex flex-col gap-4 border-dashed border-[#e7c021]/40 p-6 sm:flex-row sm:items-center`}
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e7c021]/10 text-[#b8960f] dark:text-[#e7c021]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold">Imaš kod iz škole?</h2>
            <p className="text-sm text-muted-foreground">
              Unesi kod koji si dobio od škole i na profilu dobijaš bedž polaznika.
            </p>
          </div>
          <VerificationForm schoolSlug={school.slug} />
        </section>
      )}

      {isVerified && session?.user && (
        <section
          className={`${CARD} flex flex-col gap-4 border-[#e7c021]/40 p-6 sm:flex-row sm:items-center`}
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e7c021]/10 text-[#b8960f] dark:text-[#e7c021]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold">Verifikovan si kao polaznik</h2>
            <p className="text-sm text-muted-foreground">
              Bedž škole se vidi na tvom profilu, u pretrazi i u preporukama.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href={`/profil/${session.user.id}`}>Moj profil</Link>
          </Button>
        </section>
      )}

      {/* Polaznici */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Naši polaznici na BandMatch-u</h2>
        {students.length === 0 ? (
          <p className={`${CARD} p-6 text-sm text-muted-foreground`}>
            Još nema verifikovanih polaznika. Prvi bedž čeka tebe.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {students.map(({ user, program }) => {
              const instrument = user.musicianProfile?.instruments[0]?.instrument.name;
              const details = [instrument, user.musicianProfile?.city].filter(Boolean).join(" · ");
              return (
                <Link
                  key={user.id}
                  href={`/profil/${user.id}`}
                  className={`${CARD} flex items-center gap-3 p-3 transition-colors hover:border-[#88cb10]/50`}
                >
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="h-11 w-11 rounded-xl"
                    fallbackClassName="rounded-xl text-sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    {details && <p className="truncate text-xs text-muted-foreground">{details}</p>}
                    {program && (
                      <p className="mt-0.5 truncate text-xs text-[#b8960f] dark:text-[#e7c021]">
                        {program}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Događaji polaznika */}
      {events.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Uskoro sviraju i pevaju</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {events.map((e) => (
              <Link
                key={e.id}
                href={`/dogadjaji/${e.id}`}
                className={`${CARD} space-y-2 p-4 transition-colors hover:border-[#88cb10]/50`}
              >
                <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                  {EVENT_TYPE_LABELS[e.type] ?? e.type}
                </Badge>
                <p className="font-medium leading-snug">{e.title}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {eventDate.format(e.startsAt)}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {[e.venue, e.city].filter(Boolean).join(", ")}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
