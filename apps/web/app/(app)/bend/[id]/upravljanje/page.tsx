import { Mail, Settings, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getBand } from "@/actions/band";
import { getGenres, getInstruments } from "@/actions/profile";
import { BandForm } from "@/components/band/band-form";
import { MemberList } from "@/components/band/member-list";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DeleteBandButton } from "./delete-band-button";

export default async function BandManagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/prijava");

  const member = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId: id, userId: session.user.id } },
  });

  if (!member || member.role !== "ADMIN") {
    redirect(`/bend/${id}`);
  }

  const [band, genres, instruments, pendingInvites] = await Promise.all([
    getBand(id),
    getGenres(),
    getInstruments(),
    db.bandInvite.findMany({
      where: { bandId: id, status: "PENDING" },
      include: {
        invitedUser: { select: { id: true, name: true, image: true } },
        invitedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!band) redirect("/bend");

  const existing = {
    name: band.name,
    bio: band.bio,
    city: band.city,
    foundedYear: band.foundedYear,
    rehearsalFreq: band.rehearsalFreq,
    hasGigs: band.hasGigs,
    repertoireDesc: band.repertoireDesc,
    phone: band.phone,
    websiteUrl: band.websiteUrl,
    instagramHandle: band.instagramHandle,
    youtubeUrl: band.youtubeUrl,
    genres: band.genres,
    instrumentNeeds: band.instrumentNeeds,
  };

  return (
    <div className="relative isolate">
      <GlassBackdrop />
      <div className="max-w-3xl mx-auto space-y-8 pb-12">
        <div className="flex items-center gap-2">
          <Link href={`/bend/${id}`} className="text-sm text-muted-foreground hover:text-primary">
            {band.name}
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Upravljanje</span>
        </div>

        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6" />
          Upravljaj bendom
        </h1>

        {/* Band edit form */}
        <section>
          <BandForm genres={genres} instruments={instruments} existing={existing} bandId={id} />
        </section>

        {/* Members */}
        <section className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="h-4 w-4" />
            Članovi ({band.members.length})
          </h2>
          <MemberList
            members={band.members}
            isAdmin={true}
            bandId={id}
            currentUserId={session.user.id}
          />
        </section>

        {/* Pending invites */}
        <section className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Poslate pozivnice ({pendingInvites.length})
          </h2>
          {pendingInvites.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nema aktivnih pozivnica.</p>
          ) : (
            <div className="space-y-2">
              {pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between rounded-xl border border-border p-3"
                >
                  <div>
                    <p className="font-medium text-sm">{invite.invitedUser.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Poslao: {invite.invitedBy.name} &middot;{" "}
                      {new Date(invite.createdAt).toLocaleDateString("sr-Latn")}
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-primary/20 text-primary px-2.5 py-0.5 text-xs font-medium">
                    Na čekanju
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Delete band */}
        <section className="bg-gradient-to-br from-destructive/[0.06] to-foreground/[0.02] backdrop-blur-xl border border-destructive/30 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-destructive">Opasna zona</h2>
          <p className="text-sm text-muted-foreground">
            Brisanje benda je trajno i ne može se poništiti. Svi članovi će biti uklonjeni.
          </p>
          <DeleteBandButton bandId={id} bandName={band.name} />
        </section>
      </div>
    </div>
  );
}
