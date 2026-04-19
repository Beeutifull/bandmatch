import {
  ArrowLeft,
  AtSign,
  Bookmark,
  Briefcase,
  Calendar,
  Camera,
  ExternalLink,
  Globe,
  GraduationCap,
  MapPin,
  MessageCircle,
  Music,
  Package,
  Phone,
  PlayCircle,
  Star,
  User,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

const LOOKING_FOR_LABELS: Record<string, string> = {
  BAND: "Bend",
  JAM_SESSION: "Jam Session",
  STUDIO_RECORDING: "Studio",
  TEACHING: "Nastava",
  GIG: "Svirka",
  COLLABORATION: "Saradnja",
};

const DAY_LABELS = ["Ned", "Pon", "Uto", "Sre", "Čet", "Pet", "Sub"];

const EDUCATION_LABELS: Record<string, string> = {
  SELF_TAUGHT: "Samouk",
  MUSIC_SCHOOL: "Muzička škola",
  UNIVERSITY: "Fakultet",
  CONSERVATORY: "Konzervatorijum",
  PRIVATE_LESSONS: "Privatni časovi",
};

const COMMITMENT_LABELS: Record<string, string> = {
  HOBBY: "Hobi",
  PART_TIME: "Part-time",
  PROFESSIONAL: "Profesionalac",
};

const TRAVEL_LABELS: Record<string, string> = {
  CITY_ONLY: "Samo grad",
  REGIONAL: "±50 km",
  COUNTRY: "Cela zemlja",
  INTERNATIONAL: "Region / inostranstvo",
};

const GENDER_LABELS: Record<string, string> = {
  MALE: "Muški",
  FEMALE: "Ženski",
  OTHER: "Drugo",
  PREFER_NOT_TO_SAY: "Nije navedeno",
};

function calculateAge(birthYear: number | null): string | null {
  if (!birthYear) return null;
  const age = new Date().getFullYear() - birthYear;
  return `${age} god`;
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
  const equipmentItems = parseEquipment(profile.equipment);

  // Quick facts data
  const quickFacts = [
    profile.experienceLevel && {
      icon: Star,
      label: "Nivo",
      value: EXP_LABELS[profile.experienceLevel] ?? profile.experienceLevel,
    },
    profile.musicEducation && {
      icon: GraduationCap,
      label: "Obrazovanje",
      value: EDUCATION_LABELS[profile.musicEducation] ?? profile.musicEducation,
    },
    profile.commitment && {
      icon: Briefcase,
      label: "Status",
      value: COMMITMENT_LABELS[profile.commitment] ?? profile.commitment,
    },
    profile.travelRadius && {
      icon: Globe,
      label: "Putovanje",
      value: TRAVEL_LABELS[profile.travelRadius] ?? profile.travelRadius,
    },
  ].filter(Boolean) as { icon: typeof Star; label: string; value: string }[];

  const hasContactInfo =
    profile.phone || profile.instagramHandle || profile.youtubeUrl || profile.websiteUrl;

  return (
    <div className="space-y-6 pb-12">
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
          {/* Avatar */}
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
              {/* Name + meta line */}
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

              {/* Instruments */}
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

              {/* Genres */}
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

            {/* Action buttons */}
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

      {/* ═══════════════ QUICK FACTS ═══════════════ */}
      {(quickFacts.length > 0 || profile.lookingFor.length > 0 || profile.availableDays.length > 0) && (
        <div className="space-y-4">
          {/* Facts grid — each card with unique accent */}
          {quickFacts.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {quickFacts.map((fact, i) => {
                const colors = [
                  "from-purple-500/15 to-purple-500/5 border-purple-500/20",
                  "from-blue-500/15 to-blue-500/5 border-blue-500/20",
                  "from-emerald-500/15 to-emerald-500/5 border-emerald-500/20",
                  "from-amber-500/15 to-amber-500/5 border-amber-500/20",
                ];
                const iconColors = [
                  "bg-purple-500/20 text-purple-400",
                  "bg-blue-500/20 text-blue-400",
                  "bg-emerald-500/20 text-emerald-400",
                  "bg-amber-500/20 text-amber-400",
                ];
                return (
                  <div
                    key={fact.label}
                    className={`flex items-center gap-3 p-4 rounded-xl border bg-gradient-to-br ${colors[i % colors.length]}`}
                  >
                    <div className={`flex items-center justify-center h-11 w-11 rounded-lg shrink-0 ${iconColors[i % iconColors.length]}`}>
                      <fact.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider">{fact.label}</p>
                      <p className="text-sm font-bold">{fact.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tražim + Dostupan */}
          {(profile.lookingFor.length > 0 || profile.availableDays.length > 0) && (
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Looking for */}
                {profile.lookingFor.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-3">Tražim</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.lookingFor.map((lf) => (
                        <span
                          key={lf}
                          className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground"
                        >
                          {LOOKING_FOR_LABELS[lf] ?? lf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Weekly availability — all 7 days, active highlighted */}
                <div>
                  <p className="text-sm font-semibold mb-3">Dostupnost</p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                      const isActive = profile.availableDays.includes(d);
                      return (
                        <div
                          key={d}
                          className={`flex-1 flex flex-col items-center py-2.5 rounded-lg text-xs font-medium transition-colors ${
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary/30 text-muted-foreground/50"
                          }`}
                        >
                          {DAY_LABELS[d]}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ O MENI + UTICAJI ═══════════════ */}
      <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <User className="h-5 w-5" /> O meni
        </h2>
        <p className="whitespace-pre-wrap leading-relaxed">{profile.bio}</p>

        {profile.influences && (
          <div className="mt-6 pt-5 border-t border-border">
            <p className="text-sm font-medium mb-2 flex items-center gap-1.5">
              <Music className="h-4 w-4 text-primary" />
              Uticaji
            </p>
            <p className="text-muted-foreground leading-relaxed">{profile.influences}</p>
          </div>
        )}
      </div>

      {/* ═══════════════ MEDIJI ═══════════════ */}
      {user.media.length === 0 && isOwnProfile && (
        <div className="bg-card border border-border rounded-2xl p-6 text-center">
          <p className="text-muted-foreground text-sm mb-3">
            Nemaš snimke. Dodaj video ili sliku da pokažeš šta znaš.
          </p>
          <Button asChild variant="outline">
            <Link href="/profil/izmeni">Dodaj snimak</Link>
          </Button>
        </div>
      )}

      <MediaShowcase media={user.media} />

      {/* Audio snimci */}
      {user.media.some((m) => m.type === "AUDIO") && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="p-6 md:p-8 pb-0 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Audio snimci</h2>
          </div>
          <div className="p-6 md:p-8 pt-4 space-y-2">
            {user.media
              .filter((m) => m.type === "AUDIO")
              .map((m) => (
                <AudioPlayer key={m.id} src={m.url} title={m.title ?? undefined} />
              ))}
          </div>
        </div>
      )}

      {/* ═══════════════ OPREMA ═══════════════ */}
      {equipmentItems.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Package className="h-5 w-5" /> Oprema
          </h2>
          <div className="flex flex-wrap gap-3">
            {equipmentItems.map((item, i) => (
              <div
                key={i}
                className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary/30 px-4 py-2.5 text-sm"
              >
                <span className="text-lg">{getCategoryIcon(item.category)}</span>
                <div>
                  <span className="font-medium">{getCategoryLabel(item.category)}</span>
                  <span className="text-muted-foreground"> · {item.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════ KONTAKT I LINKOVI ═══════════════ */}
      {isLoggedIn && hasContactInfo && (
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
          <h2 className="text-lg font-semibold mb-4">Kontakt i linkovi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profile.phone && (
              <a
                href={`tel:${profile.phone}`}
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
              >
                <Phone className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm">{profile.phone}</span>
              </a>
            )}
            {profile.instagramHandle && (
              <a
                href={`https://instagram.com/${profile.instagramHandle.replace("@", "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
              >
                <AtSign className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm">{profile.instagramHandle}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
              </a>
            )}
            {profile.youtubeUrl && (
              <a
                href={profile.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
              >
                <PlayCircle className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm truncate">{profile.youtubeUrl}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
              </a>
            )}
            {profile.websiteUrl && (
              <a
                href={profile.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
              >
                <Globe className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm truncate">{profile.websiteUrl}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════ RECENZIJE ═══════════════ */}
      {user.reviewsReceived.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
          <h2 className="text-lg font-semibold mb-4">
            Recenzije ({user.reviewsReceived.length})
          </h2>
          <div className="space-y-4">
            {user.reviewsReceived.map((review) => (
              <div key={review.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-1">
                  <UserAvatar
                    name={review.reviewer.name}
                    image={review.reviewer.image}
                    className="h-8 w-8"
                  />
                  <span className="font-medium text-sm">{review.reviewer.name}</span>
                  <span className="text-[#e7c021] text-sm">
                    {"\u2605".repeat(review.rating)}
                    {"\u2606".repeat(5 - review.rating)}
                  </span>
                </div>
                {review.text && (
                  <p className="text-sm text-muted-foreground ml-10">{review.text}</p>
                )}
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
