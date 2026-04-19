import {
  ArrowLeft,
  Camera,
  MapPin,
  MessageCircle,
  Star,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/actions/profile";
import { hasReviewed } from "@/actions/reviews";
import { isProfileSaved } from "@/actions/saved";
import { InviteButton } from "@/components/band/invite-button";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { ReportButton } from "@/components/profile/report-button";
import { SaveButton } from "@/components/profile/save-button";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

function calculateAge(birthYear: number | null): string | null {
  if (!birthYear) return null;
  return `${new Date().getFullYear() - birthYear} god`;
}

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
  const isLoggedIn = !!session?.user;
  const profile = user.musicianProfile;
  if (!profile) notFound();

  const age = calculateAge(user.birthYear);

  return (
    <div className="space-y-4 pb-12">
      <Link
        href="/pretraga"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Nazad na pretragu
      </Link>

      {/* ═══════════════ HERO HEADER ═══════════════ */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="h-[140px] bg-gradient-to-br from-primary/80 via-primary to-primary/60 relative" />

        <div className="px-6 md:px-8 pb-6 md:pb-8">
          <div className="-mt-16 mb-5">
            <div className="relative inline-block">
              <UserAvatar
                name={user.name}
                image={user.image}
                className="h-32 w-32 border-4 border-card rounded-full shadow-lg"
                fallbackClassName="text-4xl rounded-full"
              />
              {isOwnProfile && (
                <Link
                  href="/profil/izmeni#avatar"
                  className="absolute bottom-1 right-1 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 shadow-md"
                  title="Promeni sliku"
                >
                  <Camera className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="font-bold text-2xl">{user.name}</h1>
                  {user.schoolVerification && (
                    <span
                      className="bg-[#e7c021] text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shrink-0"
                      title={user.schoolVerification.school.name}
                    >
                      &#10003;
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {profile.city}
                  </span>
                  {age && <span>· {age}</span>}
                  {profile.experienceLevel && (
                    <span>
                      ·{" "}
                      <span className="text-primary font-medium">
                        {EXP_LABELS[profile.experienceLevel]}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {profile.instruments.map((mi) => (
                  <Badge
                    key={mi.id}
                    variant={mi.isPrimary ? "default" : "secondary"}
                    className="px-3 py-1.5 text-sm"
                  >
                    {mi.isPrimary && <Star className="h-3 w-3 mr-1 fill-current" />}
                    {mi.instrument.name}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {profile.genres.map((g) => (
                  <span
                    key={g.genreId}
                    className="text-sm text-muted-foreground bg-secondary/50 rounded-md px-2.5 py-1"
                  >
                    {g.genre.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isOwnProfile && (
                <Button asChild variant="outline">
                  <Link href="/profil/izmeni">Izmeni profil</Link>
                </Button>
              )}
              {!isOwnProfile && (
                <>
                  <Button asChild>
                    <Link href={`/poruke?to=${user.id}`}>
                      <MessageCircle className="h-4 w-4 mr-1.5" />
                      Pošalji poruku
                    </Link>
                  </Button>
                  <SaveButton userId={user.id} initialSaved={saved} />
                  <InviteButton userId={user.id} />
                  <ReportButton reportedId={user.id} />
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════ TABS ═══════════════ */}
      <ProfileTabs
        profile={{
          bio: profile.bio,
          experienceLevel: profile.experienceLevel,
          lookingFor: profile.lookingFor,
          availableDays: profile.availableDays,
          influences: profile.influences,
          equipment: profile.equipment,
          phone: profile.phone,
          instagramHandle: profile.instagramHandle,
          youtubeUrl: profile.youtubeUrl,
          websiteUrl: profile.websiteUrl,
          musicEducation: profile.musicEducation,
          commitment: profile.commitment,
          travelRadius: profile.travelRadius,
        }}
        media={user.media.map((m) => ({
          id: m.id,
          type: m.type as "VIDEO" | "IMAGE" | "AUDIO",
          status: m.status,
          url: m.url,
          thumbnailUrl: m.thumbnailUrl,
          duration: m.duration,
          featured: m.featured,
          title: m.title,
        }))}
        reviews={user.reviewsReceived.map((r) => ({
          id: r.id,
          rating: r.rating,
          text: r.text,
          reviewer: { id: r.reviewer.id, name: r.reviewer.name, image: r.reviewer.image },
        }))}
        userId={user.id}
        isOwnProfile={isOwnProfile}
        isLoggedIn={isLoggedIn}
        alreadyReviewed={alreadyReviewed}
      />
    </div>
  );
}
