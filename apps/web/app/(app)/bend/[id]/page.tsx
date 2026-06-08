import {
  ArrowLeft,
  Calendar,
  MapPin,
  MessageCircle,
  Music,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBand } from "@/actions/band";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const URGENCY_STYLES: Record<string, { label: string; color: string }> = {
  LOW: { label: "Nije hitno", color: "bg-secondary text-secondary-foreground" },
  NORMAL: { label: "Normalno", color: "bg-primary/20 text-primary" },
  HIGH: { label: "Hitno", color: "bg-destructive/20 text-destructive" },
};

export default async function BandProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [band, session] = await Promise.all([getBand(id), auth()]);

  if (!band) notFound();

  const currentMember = band.members.find((m) => m.userId === session?.user?.id);
  const isAdmin = currentMember?.role === "ADMIN";
  const adminMember = band.members.find((m) => m.role === "ADMIN");

  return (
    <div className="relative isolate space-y-6 pb-12">
      <GlassBackdrop />
      <Link
        href="/bend"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary mb-4"
      >
        <ArrowLeft className="h-4 w-4" /> Nazad
      </Link>

      {/* Header with gradient banner */}
      <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl overflow-hidden">
        {/* Gradient banner */}
        <div className="h-[120px] bg-gradient-to-br from-primary/80 via-primary to-primary/60 relative flex items-end p-6">
          <div className="flex items-center gap-3">
            <div className="h-16 w-16 rounded-full bg-card/90 border-4 border-card flex items-center justify-center">
              <Music className="h-7 w-7 text-primary" />
            </div>
          </div>
        </div>

        {/* Band info */}
        <div className="px-6 pb-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              <h1 className="font-bold text-2xl">{band.name}</h1>

              {band.city && (
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {band.city}
                </p>
              )}

              {band.foundedYear && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Osnovano {band.foundedYear}.
                </p>
              )}

              {/* Genre tags */}
              {band.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {band.genres.map((g) => (
                    <span
                      key={g.genreId}
                      className="bg-secondary text-secondary-foreground rounded-md px-2.5 py-1 text-sm"
                    >
                      {g.genre.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <Button asChild variant="outline">
                  <Link href={`/bend/${band.id}/upravljanje`}>
                    <Settings className="h-4 w-4 mr-1.5 inline" />
                    Upravljaj bendom
                  </Link>
                </Button>
              )}
              {adminMember && !currentMember && (
                <Button
                  asChild
                  className="bg-accent text-accent-foreground font-semibold"
                >
                  <Link href={`/poruke?to=${adminMember.userId}`}>
                    <MessageCircle className="h-4 w-4 mr-1.5 inline" />
                    Posalji poruku
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bio */}
      {band.bio && (
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Music className="h-4 w-4" /> O bendu
          </h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{band.bio}</p>
        </div>
      )}

      {/* Rehearsal / Gigs / Repertoire */}
      {(band.rehearsalFreq || band.hasGigs || band.repertoireDesc) && (
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-semibold mb-3">Detalji</h2>
          {band.rehearsalFreq && (
            <p className="text-sm">
              <span className="font-medium">Probe:</span> {band.rehearsalFreq}
            </p>
          )}
          {band.hasGigs && (
            <p className="text-sm">
              <span className="inline-flex items-center gap-1 bg-accent/20 text-accent rounded-full px-2.5 py-0.5 text-xs font-medium">
                Imamo svirke
              </span>
            </p>
          )}
          {band.repertoireDesc && (
            <div>
              <p className="text-sm font-medium mb-1">Repertoar:</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {band.repertoireDesc}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Members */}
      <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Users className="h-4 w-4" /> Clanovi ({band.members.length})
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {band.members.map((member) => (
            <Link
              key={member.userId}
              href={`/profil/${member.userId}`}
              className="flex items-center gap-3 rounded-xl border border-border p-3 hover:bg-muted/50 transition-colors"
            >
              <UserAvatar name={member.user.name} image={member.user.image} className="h-10 w-10" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{member.user.name}</p>
                {member.instrument && (
                  <p className="text-xs text-muted-foreground">{member.instrument.name}</p>
                )}
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  member.role === "ADMIN"
                    ? "bg-primary/20 text-primary"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {member.role === "ADMIN" ? (
                  <>
                    <Shield className="h-3 w-3" /> Admin
                  </>
                ) : (
                  "Clan"
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Instrument needs */}
      {band.instrumentNeeds.length > 0 && (
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-4">Sta trazimo</h2>
          <div className="space-y-3">
            {band.instrumentNeeds.map((need) => {
              const urgency = URGENCY_STYLES[need.urgency] ?? URGENCY_STYLES.NORMAL;
              return (
                <div
                  key={need.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <div className="space-y-1">
                    <p className="font-medium text-sm">{need.instrument.name}</p>
                    {need.description && (
                      <p className="text-xs text-muted-foreground">{need.description}</p>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${urgency.color}`}
                  >
                    {urgency.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
