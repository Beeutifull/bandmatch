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
  return `${new Date().getFullYear() - birthYear}`;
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
    <div className="space-y-4 pb-12 max-w-5xl mx-auto">
      <Link
        href="/pretraga"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Nazad
      </Link>

      {/* ═══════════════ HERO ═══════════════ */}
      <div className="relative rounded-2xl overflow-hidden">
        {/* Banner with mesh gradient */}
        <div className="h-[180px] relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-purple-600 to-violet-800" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(255,255,255,0.15),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(168,85,247,0.4),transparent_60%)]" />
        </div>

        {/* Content below banner */}
        <div className="bg-card/80 backdrop-blur-xl border border-white/[0.06] border-t-0 rounded-b-2xl px-6 md:px-8 pb-8">
          {/* Avatar — overlapping banner */}
          <div className="-mt-16 mb-5 flex items-end justify-between">
            <div className="relative">
              <div className="rounded-full p-1 bg-card shadow-xl shadow-black/30">
                <UserAvatar
                  name={user.name}
                  image={user.image}
                  className="h-28 w-28 rounded-full"
                  fallbackClassName="text-3xl rounded-full"
                />
              </div>
              {isOwnProfile && (
                <Link
                  href="/profil/izmeni#avatar"
                  className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary/90 shadow-lg shadow-primary/30 transition-transform hover:scale-110"
                  title="Promeni sliku"
                >
                  <Camera className="h-4 w-4" />
                </Link>
              )}
            </div>

            {/* Actions — desktop */}
            <div className="hidden sm:flex items-center gap-2">
              {isOwnProfile && (
                <Button asChild variant="outline" className="border-white/10 hover:bg-white/5">
                  <Link href="/profil/izmeni">Izmeni profil</Link>
                </Button>
              )}
              {!isOwnProfile && (
                <>
                  <Button asChild className="shadow-lg shadow-primary/20">
                    <Link href={`/poruke?to=${user.id}`}>
                      <MessageCircle className="h-4 w-4 mr-1.5" />
                      Poruka
                    </Link>
                  </Button>
                  <SaveButton userId={user.id} initialSaved={saved} />
                  <InviteButton userId={user.id} />
                  <ReportButton reportedId={user.id} />
                </>
              )}
            </div>
          </div>

          {/* Identity */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-bold text-2xl tracking-tight">{user.name}</h1>
                {user.schoolVerification && (
                  <span
                    className="bg-[#e7c021] text-black rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold"
                    title={user.schoolVerification.school.name}
                  >
                    &#10003;
                  </span>
                )}
                {profile.experienceLevel && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/20">
                    {EXP_LABELS[profile.experienceLevel]}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span>{profile.city}</span>
                {age && (
                  <>
                    <span className="text-white/20">·</span>
                    <span>{age} god</span>
                  </>
                )}
              </div>
            </div>

            {/* Instruments */}
            <div className="flex flex-wrap gap-1.5">
              {profile.instruments.map((mi) => (
                <span
                  key={mi.id}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[13px] font-medium ${
                    mi.isPrimary
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "bg-white/[0.06] text-foreground/80"
                  }`}
                >
                  {mi.isPrimary && <Star className="h-3 w-3 fill-current" />}
                  {mi.instrument.name}
                </span>
              ))}
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-1.5">
              {profile.genres.map((g) => (
                <span
                  key={g.genreId}
                  className="text-xs text-foreground/50 bg-white/[0.04] rounded-md px-2 py-0.5"
                >
                  {g.genre.name}
                </span>
              ))}
            </div>
          </div>

          {/* Mobile actions */}
          <div className="flex sm:hidden items-center gap-2 mt-5">
            {isOwnProfile && (
              <Button asChild variant="outline" className="flex-1 border-white/10">
                <Link href="/profil/izmeni">Izmeni profil</Link>
              </Button>
            )}
            {!isOwnProfile && (
              <>
                <Button asChild className="flex-1">
                  <Link href={`/poruke?to=${user.id}`}>
                    <MessageCircle className="h-4 w-4 mr-1.5" />
                    Poruka
                  </Link>
                </Button>
                <SaveButton userId={user.id} initialSaved={saved} />
                <InviteButton userId={user.id} />
              </>
            )}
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
