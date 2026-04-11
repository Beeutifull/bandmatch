import { getSchoolBySlug } from "@/actions/school";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { VerificationForm } from "@/components/profile/verification-form";
import Link from "next/link";

export default async function SchoolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);
  if (!school) notFound();

  const session = await auth();
  const isVerified = session?.user
    ? school.verifications.some((v) => v.user.id === session.user!.id)
    : false;

  const verifiedStudents = school.verifications.map((v) => v.user);

  return (
    <div className="container max-w-4xl py-8 space-y-8">
      {/* School info */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">{school.name}</h1>
        <p className="text-muted-foreground">{school.city}</p>
        {school.description && <p className="mt-4">{school.description}</p>}
        {school.websiteUrl && (
          <a
            href={school.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline text-sm"
          >
            {school.websiteUrl}
          </a>
        )}
      </div>

      {/* Verified students */}
      {verifiedStudents.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">
              Nasi studenti na BandMatch
            </h2>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {verifiedStudents.map((user) => (
                <Link key={user.id} href={`/profil/${user.id}`}>
                  <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 transition">
                    <Avatar>
                      <AvatarImage src={user.image ?? ""} />
                      <AvatarFallback>
                        {user.name?.charAt(0) ?? "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{user.name}</p>
                      <div className="flex gap-1 mt-1">
                        {user.musicianProfile?.genres
                          .slice(0, 2)
                          .map((g) => (
                            <Badge
                              key={g.genreId}
                              variant="secondary"
                              className="text-xs"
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
          </CardContent>
        </Card>
      )}

      {/* Verification CTA */}
      {session?.user && !isVerified && (
        <Card>
          <CardContent className="pt-6 text-center space-y-4">
            <h3 className="font-semibold">Imas verifikacioni kod?</h3>
            <p className="text-sm text-muted-foreground">
              Unesi kod koji si dobio od skole da verifikujes svoj profil.
            </p>
            <VerificationForm schoolSlug={slug} />
          </CardContent>
        </Card>
      )}

      {isVerified && (
        <Card>
          <CardContent className="pt-6 text-center">
            <Badge className="text-sm">Verifikovan student</Badge>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
