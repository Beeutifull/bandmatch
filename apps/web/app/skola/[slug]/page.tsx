import { ExternalLink, GraduationCap, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSchoolBySlug } from "@/actions/school";
import { VerificationForm } from "@/components/profile/verification-form";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);
  if (!school) notFound();

  const session = await auth();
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

  const verifiedStudents = school.verifications.map((v) => v.user);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* School info */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GraduationCap className="h-7 w-7" />
          {school.name}
        </h1>
        <p className="text-muted-foreground">{school.city}</p>
        {school.description && (
          <div className="bg-card border border-border rounded-2xl p-6 mt-4">
            <p>{school.description}</p>
          </div>
        )}
        {school.websiteUrl && (
          <a
            href={school.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline text-sm"
          >
            {school.websiteUrl} <ExternalLink className="h-3.5 w-3.5 inline ml-1" />
          </a>
        )}
      </div>

      {/* Verified students */}
      {verifiedStudents.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Nasi studenti na BandMatch</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {verifiedStudents.map((user) => (
              <Link key={user.id} href={`/profil/${user.id}`}>
                <div className="bg-card border border-border rounded-2xl p-3 flex items-center gap-3 transition-colors hover:border-primary/40">
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="h-10 w-10 rounded-xl"
                    fallbackClassName="rounded-xl text-sm"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{user.name}</p>
                    <div className="flex gap-1 mt-1">
                      {user.musicianProfile?.genres.slice(0, 2).map((g) => (
                        <Badge
                          key={g.genreId}
                          variant="secondary"
                          className="text-xs bg-secondary text-secondary-foreground"
                        >
                          {g.genre.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Verification CTA */}
      {session?.user && !isVerified && !verifiedElsewhere && (
        <div className="bg-card border-2 border-dashed border-[#e7c021]/30 rounded-2xl p-6 text-center space-y-4">
          <h3 className="font-semibold">Imas verifikacioni kod?</h3>
          <p className="text-sm text-muted-foreground">
            Unesi kod koji si dobio od skole da verifikujes svoj profil.
          </p>
          <VerificationForm schoolSlug={slug} />
        </div>
      )}

      {isVerified && (
        <div className="bg-card border border-border rounded-2xl p-6 text-center">
          <Badge className="text-sm bg-[#e7c021]/10 text-[#e7c021] border border-[#e7c021]/20 hover:bg-[#e7c021]/20">
            <ShieldCheck className="h-4 w-4 mr-1.5" />
            Verifikovan student
          </Badge>
        </div>
      )}
    </div>
  );
}
