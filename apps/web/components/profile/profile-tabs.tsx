"use client";

import {
  AtSign,
  Briefcase,
  Calendar,
  ExternalLink,
  Globe,
  GraduationCap,
  Music,
  Package,
  Phone,
  PlayCircle,
  Star,
  User,
} from "lucide-react";
import { AudioPlayer } from "@/components/profile/audio-player";
import { MediaShowcase } from "@/components/profile/media-showcase";
import { ReviewForm } from "@/components/profile/review-form";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getCategoryIcon,
  getCategoryLabel,
  parseEquipment,
  type EquipmentItem,
} from "@/lib/equipment";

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

interface QuickFact {
  icon: typeof Star;
  label: string;
  value: string;
  color: string;
  iconColor: string;
}

interface ProfileTabsProps {
  profile: {
    bio: string;
    experienceLevel: string;
    lookingFor: string[];
    availableDays: number[];
    influences: string | null;
    equipment: string | null;
    phone: string | null;
    instagramHandle: string | null;
    youtubeUrl: string | null;
    websiteUrl: string | null;
    musicEducation: string | null;
    commitment: string | null;
    travelRadius: string | null;
  };
  media: {
    id: string;
    type: "VIDEO" | "IMAGE" | "AUDIO";
    status: string;
    url: string;
    thumbnailUrl: string | null;
    duration: number | null;
    featured: boolean;
    title: string | null;
  }[];
  reviews: {
    id: string;
    rating: number;
    text: string | null;
    reviewer: { id: string; name: string; image: string | null };
  }[];
  userId: string;
  isOwnProfile: boolean;
  isLoggedIn: boolean;
  alreadyReviewed: boolean;
}

const FACT_STYLES = [
  {
    color: "from-purple-500/15 to-purple-500/5 border-purple-500/20",
    iconColor: "bg-purple-500/20 text-purple-400",
  },
  {
    color: "from-blue-500/15 to-blue-500/5 border-blue-500/20",
    iconColor: "bg-blue-500/20 text-blue-400",
  },
  {
    color: "from-emerald-500/15 to-emerald-500/5 border-emerald-500/20",
    iconColor: "bg-emerald-500/20 text-emerald-400",
  },
  {
    color: "from-amber-500/15 to-amber-500/5 border-amber-500/20",
    iconColor: "bg-amber-500/20 text-amber-400",
  },
];

export function ProfileTabs({
  profile,
  media,
  reviews,
  userId,
  isOwnProfile,
  isLoggedIn,
  alreadyReviewed,
}: ProfileTabsProps) {
  const equipmentItems = parseEquipment(profile.equipment);
  const hasContactInfo =
    profile.phone || profile.instagramHandle || profile.youtubeUrl || profile.websiteUrl;

  const quickFacts: QuickFact[] = [
    profile.experienceLevel && {
      icon: Star,
      label: "Nivo",
      value: EXP_LABELS[profile.experienceLevel] ?? profile.experienceLevel,
      ...FACT_STYLES[0],
    },
    profile.musicEducation && {
      icon: GraduationCap,
      label: "Obrazovanje",
      value: EDUCATION_LABELS[profile.musicEducation] ?? profile.musicEducation,
      ...FACT_STYLES[1],
    },
    profile.commitment && {
      icon: Briefcase,
      label: "Status",
      value: COMMITMENT_LABELS[profile.commitment] ?? profile.commitment,
      ...FACT_STYLES[2],
    },
    profile.travelRadius && {
      icon: Globe,
      label: "Putovanje",
      value: TRAVEL_LABELS[profile.travelRadius] ?? profile.travelRadius,
      ...FACT_STYLES[3],
    },
  ].filter(Boolean) as QuickFact[];

  const hasMedia = media.length > 0;
  const hasEquipmentOrContact = equipmentItems.length > 0 || (isLoggedIn && hasContactInfo);
  const hasReviews = reviews.length > 0 || (!isOwnProfile && !alreadyReviewed);

  return (
    <Tabs defaultValue="pregled" className="space-y-0">
      <TabsList className="w-full h-12 bg-card border border-border rounded-2xl p-1.5 gap-1">
        <TabsTrigger value="pregled" className="flex-1 h-full rounded-xl text-sm">
          Pregled
        </TabsTrigger>
        <TabsTrigger value="mediji" className="flex-1 h-full rounded-xl text-sm">
          Mediji{hasMedia ? ` (${media.length})` : ""}
        </TabsTrigger>
        {hasEquipmentOrContact && (
          <TabsTrigger value="oprema" className="flex-1 h-full rounded-xl text-sm">
            Oprema & Kontakt
          </TabsTrigger>
        )}
        {hasReviews && (
          <TabsTrigger value="recenzije" className="flex-1 h-full rounded-xl text-sm">
            Recenzije{reviews.length > 0 ? ` (${reviews.length})` : ""}
          </TabsTrigger>
        )}
      </TabsList>

      {/* ═══ TAB 1: PREGLED ═══ */}
      <TabsContent value="pregled" className="space-y-4 pt-4">
        {/* Quick Facts */}
        {quickFacts.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {quickFacts.map((fact) => (
              <div
                key={fact.label}
                className={`flex items-center gap-3 p-4 rounded-xl border bg-gradient-to-br ${fact.color}`}
              >
                <div className={`flex items-center justify-center h-11 w-11 rounded-lg shrink-0 ${fact.iconColor}`}>
                  <fact.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider">{fact.label}</p>
                  <p className="text-sm font-bold">{fact.value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tražim + Dostupnost */}
        {(profile.lookingFor.length > 0 || profile.availableDays.length > 0) && (
          <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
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
              {profile.availableDays.length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-3">Dostupnost</p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                      const isActive = profile.availableDays.includes(d);
                      return (
                        <div
                          key={d}
                          className={`flex-1 flex flex-col items-center py-2.5 rounded-lg text-xs font-medium ${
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
              )}
            </div>
          </div>
        )}

        {/* O meni + Uticaji */}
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
      </TabsContent>

      {/* ═══ TAB 2: MEDIJI ═══ */}
      <TabsContent value="mediji" className="space-y-6 pt-4">
        {media.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-12 text-center">
            <p className="text-muted-foreground">Nema snimaka za prikaz.</p>
          </div>
        ) : (
          <>
            <MediaShowcase media={media} />
            {media.some((m) => m.type === "AUDIO") && (
              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-lg font-semibold mb-4">Audio snimci</h2>
                <div className="space-y-2">
                  {media
                    .filter((m) => m.type === "AUDIO")
                    .map((m) => (
                      <AudioPlayer key={m.id} src={m.url} title={m.title ?? undefined} />
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </TabsContent>

      {/* ═══ TAB 3: OPREMA & KONTAKT ═══ */}
      {hasEquipmentOrContact && (
        <TabsContent value="oprema" className="space-y-6 pt-4">
          {/* Oprema */}
          {equipmentItems.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Package className="h-5 w-5" /> Oprema
              </h2>
              <div className="flex flex-wrap gap-3">
                {equipmentItems.map((item: EquipmentItem, i: number) => (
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

          {/* Kontakt */}
          {isLoggedIn && hasContactInfo && (
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
              <h2 className="text-lg font-semibold mb-4">Kontakt i linkovi</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="flex items-center gap-3 p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-border"
                  >
                    <Phone className="h-5 w-5 text-primary shrink-0" />
                    <span className="text-sm font-medium">{profile.phone}</span>
                  </a>
                )}
                {profile.instagramHandle && (
                  <a
                    href={`https://instagram.com/${profile.instagramHandle.replace("@", "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-border"
                  >
                    <AtSign className="h-5 w-5 text-primary shrink-0" />
                    <span className="text-sm font-medium">{profile.instagramHandle}</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
                  </a>
                )}
                {profile.youtubeUrl && (
                  <a
                    href={profile.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-border"
                  >
                    <PlayCircle className="h-5 w-5 text-primary shrink-0" />
                    <span className="text-sm font-medium truncate">{profile.youtubeUrl}</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
                  </a>
                )}
                {profile.websiteUrl && (
                  <a
                    href={profile.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-border"
                  >
                    <Globe className="h-5 w-5 text-primary shrink-0" />
                    <span className="text-sm font-medium truncate">{profile.websiteUrl}</span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
                  </a>
                )}
              </div>
            </div>
          )}
        </TabsContent>
      )}

      {/* ═══ TAB 4: RECENZIJE ═══ */}
      {hasReviews && (
        <TabsContent value="recenzije" className="space-y-6 pt-4">
          {reviews.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
              <h2 className="text-lg font-semibold mb-6">
                Recenzije ({reviews.length})
              </h2>
              <div className="space-y-5">
                {reviews.map((review) => (
                  <div key={review.id} className="border-b border-border pb-5 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 mb-2">
                      <UserAvatar
                        name={review.reviewer.name}
                        image={review.reviewer.image}
                        className="h-9 w-9"
                      />
                      <div>
                        <span className="font-medium text-sm">{review.reviewer.name}</span>
                        <div className="text-sm">
                          <span className="text-[#e7c021]">
                            {"\u2605".repeat(review.rating)}
                          </span>
                          <span className="text-muted-foreground/30">
                            {"\u2605".repeat(5 - review.rating)}
                          </span>
                        </div>
                      </div>
                    </div>
                    {review.text && (
                      <p className="text-sm text-muted-foreground ml-12">{review.text}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isOwnProfile && !alreadyReviewed && <ReviewForm reviewedId={userId} />}
        </TabsContent>
      )}
    </Tabs>
  );
}
