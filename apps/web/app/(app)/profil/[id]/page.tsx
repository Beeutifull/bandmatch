import { ArrowLeft, Camera, MessageCircle, Package, User } from "lucide-react";
import {
  getCategoryIcon,
  getCategoryLabel,
  parseEquipment,
} from "@/lib/equipment";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/actions/profile";
import { hasReviewed } from "@/actions/reviews";
import { isProfileSaved } from "@/actions/saved";
import { InviteButton } from "@/components/band/invite-button";
import { AudioPlayer } from "@/components/profile/audio-player";
import { MediaShowcase } from "@/components/profile/media-showcase";
import { ReportButton } from "@/components/profile/report-button";
import { ReviewForm } from "@/components/profile/review-form";
import { SaveButton } from "@/components/profile/save-button";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, saved, alreadyReviewed, session] = await Promise.all([
    getPublicProfile(id),
    isProfileSaved(id),
    hasReviewed(id),
    auth(),
  ]);
  if (!user) notFound();

  const isOwnProfile = session?.user?.id === id;

  const profile = user.musicianProfile;
  if (!profile) notFound();

  return (
    <div className="space-y-6 pb-12">
      <Link
        href="/pretraga"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary mb-4"
      >
        <ArrowLeft className="h-4 w-4" /> Nazad na pretragu
      </Link>

      {/* Header with gradient banner */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {/* Gradient banner */}
        <div className="h-[120px] bg-gradient-to-br from-primary/80 via-primary to-primary/60 relative" />

        {/* Profile info overlapping banner */}
        <div className="px-6 pb-6">
          {/* Avatar overlapping bottom of banner */}
          <div className="-mt-10 mb-4">
            <div className="relative">
              <UserAvatar
                name={user.name}
                image={user.image}
                className="h-20 w-20 border-4 border-card rounded-full"
                fallbackClassName="text-2xl rounded-full"
              />
              {isOwnProfile && (
                <Link
                  href="/profil/izmeni#avatar"
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs hover:bg-primary/90"
                  title="Promeni sliku"
                >
                  <Camera className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              {/* Name + verification badge */}
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-xl">{user.name}</h1>
                {user.schoolVerification && (
                  <span
                    className="bg-[#e7c021] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0"
                    title={user.schoolVerification.school.name}
                  >
                    &#10003;
                  </span>
                )}
              </div>

              {/* City */}
              <p className="text-muted-foreground">{profile.city}</p>

              {/* Instrument badges */}
              <div className="flex flex-wrap gap-1.5 mt-1 items-center">
                {profile.instruments.map((mi) => (
                  <span
                    key={mi.id}
                    className="inline-flex items-center gap-1 bg-primary/10 text-primary rounded-lg px-2.5 py-1 text-sm font-medium"
                  >
                    {mi.isPrimary && <span className="text-xs">&#9733;</span>}
                    {mi.instrument.name}
                  </span>
                ))}
                {isOwnProfile && (
                  <Link
                    href="/profil/izmeni#instruments"
                    className="text-xs text-primary hover:underline"
                  >
                    Izmeni
                  </Link>
                )}
              </div>

              {/* Genre tags */}
              <div className="flex flex-wrap gap-1.5 mt-1 items-center">
                {profile.genres.map((g) => (
                  <span
                    key={g.genreId}
                    className="bg-secondary text-secondary-foreground rounded-md px-2.5 py-1 text-sm"
                  >
                    {g.genre.name}
                  </span>
                ))}
                {isOwnProfile && (
                  <Link
                    href="/profil/izmeni#genres"
                    className="text-xs text-primary hover:underline ml-2"
                  >
                    Izmeni
                  </Link>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 shrink-0">
              {isOwnProfile && (
                <Link href="/profil/izmeni" className="text-xs text-primary hover:underline">
                  Izmeni profil
                </Link>
              )}
              {!isOwnProfile && <InviteButton userId={user.id} />}
              {!isOwnProfile && <ReportButton reportedId={user.id} />}
              {!isOwnProfile && <SaveButton userId={user.id} initialSaved={saved} />}
              {!isOwnProfile && (
                <Button
                  asChild
                  className="bg-accent text-accent-foreground font-semibold"
                >
                  <Link href={`/poruke?to=${user.id}`}>
                    <MessageCircle className="h-4 w-4 mr-1.5 inline" />
                    Pošalji poruku
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bio */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <User className="h-4 w-4" />O meni
          {isOwnProfile && (
            <Link
              href="/profil/izmeni#basic"
              className="ml-auto text-xs text-primary hover:underline font-normal"
            >
              Izmeni
            </Link>
          )}
        </h2>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio}</p>
      </div>

      {/* Equipment */}
      {(() => {
        const items = parseEquipment(profile.equipment);
        if (items.length === 0) return null;
        return (
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Oprema
            </h2>
            <div className="flex flex-wrap gap-2">
              {items.map((item, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-sm"
                >
                  {getCategoryIcon(item.category)}{" "}
                  <span className="font-medium">{getCategoryLabel(item.category)}:</span>{" "}
                  {item.description}
                </span>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Media showcase (video + image) */}
      {user.media.length === 0 && isOwnProfile && (
        <div className="bg-card border border-border rounded-2xl p-6 text-center">
          <p className="text-muted-foreground text-sm mb-3">
            Nemas snimke. Dodaj audio ili video da pokazes sta znas.
          </p>
          <Link
            href="/profil/izmeni#media"
            className="text-sm text-primary hover:underline font-medium"
          >
            Dodaj snimak &rarr;
          </Link>
        </div>
      )}

      <MediaShowcase media={user.media} />

      {/* Audio snimci */}
      {user.media.some((m) => m.type === "AUDIO") && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="p-6 pb-0 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Snimci</h2>
            {isOwnProfile && (
              <Link href="/profil/izmeni#media" className="text-xs text-primary hover:underline">
                Dodaj snimak
              </Link>
            )}
          </div>
          <div className="p-6 pt-0 space-y-2">
            {user.media
              .filter((m) => m.type === "AUDIO")
              .map((m) => (
                <AudioPlayer key={m.id} src={m.url} title={m.title ?? undefined} />
              ))}
          </div>
        </div>
      )}

      {/* Reviews */}
      {user.reviewsReceived.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-4">Recenzije</h2>
          <div className="space-y-4">
            {user.reviewsReceived.map((review) => (
              <div key={review.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold">{review.reviewer.name}</span>
                  <span className="text-[#e7c021]">{"\u2605".repeat(review.rating)}</span>
                </div>
                {review.text && <p className="text-sm mt-1 text-muted-foreground">{review.text}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review Form */}
      {!isOwnProfile && !alreadyReviewed && <ReviewForm reviewedId={user.id} />}
    </div>
  );
}
