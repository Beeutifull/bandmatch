import {
  ArrowLeft,
  Camera,
  GraduationCap,
  MapPin,
  MessageCircle,
  Pencil,
  Star,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/actions/profile";
import { hasReviewed } from "@/actions/reviews";
import { isProfileSaved } from "@/actions/saved";
import { InviteButton } from "@/components/band/invite-button";
import { MatchCard } from "@/components/profile/match-card";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { ReportButton } from "@/components/profile/report-button";
import { SaveButton } from "@/components/profile/save-button";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { getMusicianMatchesBatch, type MusicianMatchScore } from "@/lib/matching";

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

const GENDER_LABELS: Record<string, string> = {
  MALE: "Muški",
  FEMALE: "Ženski",
  OTHER: "Drugo",
};

function calculateAge(birthYear: number | null): string | null {
  if (!birthYear) return null;
  return `${new Date().getFullYear() - birthYear}`;
}

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const [user, saved, alreadyReviewed, matchMap] = await Promise.all([
    getPublicProfile(id),
    isProfileSaved(id),
    hasReviewed(id),
    session?.user?.id && session.user.id !== id
      ? getMusicianMatchesBatch(session.user.id, [id])
      : Promise.resolve(new Map<string, MusicianMatchScore>()),
  ]);
  if (!user) notFound();

  const matchScore: MusicianMatchScore | null = matchMap.get(id) ?? null;

  const isOwnProfile = session?.user?.id === id;
  // Privatni kontakti se filtriraju na serveru: ProfileTabs je client komponenta,
  // pa bi sve prosleđeno završilo u RSC payload-u čak i kad se ne prikaže.
  const visibleContact = (value: string | null, isPublic: boolean) =>
    isOwnProfile || isPublic ? value : null;
  const isLoggedIn = !!session?.user;
  const profile = user.musicianProfile;
  if (!profile) notFound();

  const age = calculateAge(user.birthYear);

  return (
    <div className="relative isolate space-y-4 pb-12">
      <GlassBackdrop />
      <Link
        href="/pretraga"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Nazad
      </Link>

      {/* ═══════════════ HERO ═══════════════ */}
      <div className="rounded-2xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6 md:p-8">
        <div className="flex flex-row items-start gap-4 sm:gap-6">
          {/* Avatar */}
          <div className="relative shrink-0">
            <UserAvatar
              name={user.name}
              image={user.image}
              className="h-20 w-20 sm:h-28 sm:w-28 rounded-2xl shadow-lg"
              fallbackClassName="text-2xl sm:text-3xl rounded-2xl"
            />
            {isOwnProfile && (
              <Link
                href="/profil/izmeni#avatar"
                className="absolute bottom-1 right-1 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary/90 shadow-lg shadow-primary/30 transition-transform hover:scale-110"
                title="Promeni sliku"
              >
                <Camera className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* Identity + actions */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-bold text-xl sm:text-2xl tracking-tight break-words">
                    {user.name}
                  </h1>
                  {profile.experienceLevel && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/20">
                      {EXP_LABELS[profile.experienceLevel]}
                    </span>
                  )}
                </div>

                {/* Bedž škole: vidljiv i na telefonu (tooltip nije), vodi na stranicu škole. */}
                {user.schoolVerification && (
                  <Link
                    href={`/skola/${user.schoolVerification.school.slug}`}
                    className="inline-flex max-w-full items-start gap-1.5 rounded-2xl border border-[#e7c021]/40 bg-[#e7c021]/10 px-3 py-1 text-xs font-medium text-[#8a6f00] transition-colors hover:bg-[#e7c021]/20 dark:text-[#e7c021]"
                  >
                    <GraduationCap className="mt-px h-3.5 w-3.5 shrink-0" />
                    <span>
                      Polaznik · {user.schoolVerification.school.name}
                      {user.schoolVerification.program
                        ? ` · ${user.schoolVerification.program}`
                        : ""}
                    </span>
                  </Link>
                )}

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{profile.city}</span>
                  {age && (
                    <>
                      <span className="text-muted-foreground/20">·</span>
                      <span>{age} god</span>
                    </>
                  )}
                  {user.gender && user.gender !== "PREFER_NOT_TO_SAY" && (
                    <>
                      <span className="text-muted-foreground/20">·</span>
                      <span>{GENDER_LABELS[user.gender]}</span>
                    </>
                  )}
                </div>

                {/* Instruments */}
                <div className="flex flex-wrap gap-1.5">
                  {profile.instruments.map((mi) => (
                    <span
                      key={mi.id}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[13px] font-medium ${
                        mi.isPrimary
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                          : "bg-foreground/[0.06] text-foreground/80 border border-border"
                      }`}
                    >
                      {mi.isPrimary && <Star className="h-3 w-3 fill-current" />}
                      {mi.instrument.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions — desktop */}
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                {isOwnProfile && (
                  <Button asChild variant="outline" className="border-border hover:bg-foreground/5">
                    <Link href="/profil/izmeni">
                      <Pencil className="h-4 w-4 mr-1.5" />
                      Izmeni profil
                    </Link>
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
                    <ReportButton target={{ type: "USER", userId: user.id }} />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Genres + actions — full width (fills the space under the avatar) */}
        <div className="mt-4 space-y-4">
          {profile.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {profile.genres.map((g) => (
                <span
                  key={g.genreId}
                  className="text-xs text-foreground/50 bg-secondary/30 rounded-md px-2 py-0.5"
                >
                  {g.genre.name}
                </span>
              ))}
            </div>
          )}

          {/* Mobile actions */}
          <div className="flex sm:hidden items-center gap-2">
            {isOwnProfile && (
              <Button asChild variant="outline" className="flex-1 border-border">
                <Link href="/profil/izmeni">
                  <Pencil className="h-4 w-4 mr-1.5" />
                  Izmeni profil
                </Link>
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
                <ReportButton target={{ type: "USER", userId: user.id }} />
              </>
            )}
          </div>
        </div>

        {/* Bio — full width below avatar row */}
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-sm leading-[1.7] text-foreground/70 [overflow-wrap:anywhere]">
            {profile.bio}
          </p>
        </div>
      </div>

      {matchScore && !isOwnProfile && (
        <MatchCard score={matchScore.score} breakdown={matchScore.breakdown} />
      )}

      {/* ═══════════════ TABS ═══════════════ */}
      <ProfileTabs
        profile={{
          bio: profile.bio,
          experienceLevel: profile.experienceLevel,
          lookingFor: profile.lookingFor,
          availableDays: profile.availableDays,
          influences: profile.influences,
          equipment: profile.equipment,
          phone: visibleContact(profile.phone, profile.phonePublic),
          instagramHandle: visibleContact(profile.instagramHandle, profile.instagramPublic),
          youtubeUrl: visibleContact(profile.youtubeUrl, profile.youtubePublic),
          websiteUrl: visibleContact(profile.websiteUrl, profile.websitePublic),
          tiktokHandle: visibleContact(profile.tiktokHandle, profile.tiktokPublic),
          phonePublic: profile.phonePublic,
          instagramPublic: profile.instagramPublic,
          youtubePublic: profile.youtubePublic,
          websitePublic: profile.websitePublic,
          tiktokPublic: profile.tiktokPublic,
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
          hiddenAt: m.hiddenAt,
          hiddenReason: m.hiddenReason,
        }))}
        reviews={user.reviewsReceived.map((r) => ({
          id: r.id,
          rating: r.rating,
          text: r.text,
          reviewer: { id: r.reviewer.id, name: r.reviewer.name, image: r.reviewer.image },
          hiddenAt: r.hiddenAt,
          hiddenReason: r.hiddenReason,
        }))}
        userId={user.id}
        viewerId={session?.user?.id}
        isOwnProfile={isOwnProfile}
        isLoggedIn={isLoggedIn}
        alreadyReviewed={alreadyReviewed}
      />
    </div>
  );
}
