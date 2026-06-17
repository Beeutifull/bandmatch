"use client";

import {
  AtSign,
  Briefcase,
  ExternalLink,
  Globe,
  GraduationCap,
  Headphones,
  Lock,
  Music,
  Music2,
  Package,
  Phone,
  PlayCircle,
  Star,
} from "lucide-react";
import { AudioPlayer } from "@/components/profile/audio-player";
import { MediaShowcase } from "@/components/profile/media-showcase";
import { ReportButton } from "@/components/profile/report-button";
import { ReviewForm } from "@/components/profile/review-form";
import { UserAvatar } from "@/components/shared/user-avatar";
import {
  getCategoryLabel,
  type EquipmentItem,
  parseEquipment,
} from "@/lib/equipment";

const LOOKING_FOR_LABELS: Record<string, string> = {
  BAND: "Bend",
  JAM_SESSION: "Jam Session",
  STUDIO_RECORDING: "Studio",
  TEACHING: "Nastava",
  GIG: "Svirka",
  COLLABORATION: "Saradnja",
};

const DAY_LABELS = ["Ned", "Pon", "Uto", "Sre", "Čet", "Pet", "Sub"];
const FULL_WEEK = [1, 2, 3, 4, 5, 6, 0]; // Pon-Ned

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
  INTERNATIONAL: "Internacionalno",
};

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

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
    tiktokHandle: string | null;
    phonePublic: boolean;
    instagramPublic: boolean;
    youtubePublic: boolean;
    websitePublic: boolean;
    tiktokPublic: boolean;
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
    hiddenAt: Date | null;
    hiddenReason: string | null;
  }[];
  reviews: {
    id: string;
    rating: number;
    text: string | null;
    reviewer: { id: string; name: string; image: string | null };
    hiddenAt: Date | null;
    hiddenReason: string | null;
  }[];
  userId: string;
  viewerId?: string;
  isOwnProfile: boolean;
  isLoggedIn: boolean;
  alreadyReviewed: boolean;
}

type TabId = "pregled" | "mediji" | "oprema" | "recenzije";

import { useState } from "react";

export function ProfileTabs({
  profile,
  media,
  reviews,
  userId,
  viewerId,
  isOwnProfile,
  isLoggedIn,
  alreadyReviewed,
}: ProfileTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("pregled");
  const equipmentItems = parseEquipment(profile.equipment);
  // Vlasnik vidi sve svoje kontakte; ostali samo one označene kao javne.
  const canSee = (value: string | null, isPublic: boolean) =>
    !!value && (isOwnProfile || isPublic);
  const contact = {
    phone: canSee(profile.phone, profile.phonePublic),
    instagram: canSee(profile.instagramHandle, profile.instagramPublic),
    youtube: canSee(profile.youtubeUrl, profile.youtubePublic),
    website: canSee(profile.websiteUrl, profile.websitePublic),
    tiktok: canSee(profile.tiktokHandle, profile.tiktokPublic),
  };
  const hasContactInfo =
    contact.phone || contact.instagram || contact.youtube || contact.website || contact.tiktok;
  const hasEquipmentOrContact = equipmentItems.length > 0 || (isLoggedIn && hasContactInfo);
  const hasReviewContent = reviews.length > 0 || (!isOwnProfile && !alreadyReviewed);

  const tabs: { id: TabId; label: string; count?: number; show: boolean }[] = [
    { id: "pregled", label: "Pregled", show: true },
    { id: "mediji", label: "Mediji", count: media.length || undefined, show: true },
    { id: "oprema", label: "Oprema & Kontakt", show: !!hasEquipmentOrContact },
    { id: "recenzije", label: "Recenzije", count: reviews.length || undefined, show: !!hasReviewContent },
  ];

  const facts = [
    profile.experienceLevel && {
      icon: Star,
      label: "Nivo",
      value: EXP_LABELS[profile.experienceLevel],
      accent: "text-purple-400",
      bg: "bg-purple-400/10",
      bar: "bg-purple-400",
    },
    profile.musicEducation && {
      icon: GraduationCap,
      label: "Obrazovanje",
      value: EDUCATION_LABELS[profile.musicEducation],
      accent: "text-blue-400",
      bg: "bg-blue-400/10",
      bar: "bg-blue-400",
    },
    profile.commitment && {
      icon: Briefcase,
      label: "Status",
      value: COMMITMENT_LABELS[profile.commitment],
      accent: "text-emerald-400",
      bg: "bg-emerald-400/10",
      bar: "bg-emerald-400",
    },
    profile.travelRadius && {
      icon: Globe,
      label: "Putovanje",
      value: TRAVEL_LABELS[profile.travelRadius],
      accent: "text-amber-400",
      bg: "bg-amber-400/10",
      bar: "bg-amber-400",
    },
  ].filter(Boolean) as {
    icon: typeof Star;
    label: string;
    value: string;
    accent: string;
    bg: string;
    bar: string;
  }[];

  return (
    <div>
      {/* ═══ TAB BAR — underline style ═══ */}
      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto scrollbar-none">
        {tabs
          .filter((t) => t.show)
          .map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground/70"
              }`}
            >
              {tab.label}
              {tab.count != null && (
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {tab.count}
                </span>
              )}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          ))}
      </div>

      {/* ═══ TAB CONTENT ═══ */}

      {activeTab === "pregled" && (
        <div className="space-y-5">
          {/* Quick Facts — accent bar cards */}
          {facts.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {facts.map((f) => (
                <div
                  key={f.label}
                  className="relative overflow-hidden rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-4"
                >
                  {/* Left accent bar */}
                  <div className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-full ${f.bar}`} />
                  <div className="pl-3 flex items-center gap-3">
                    <div className={`flex items-center justify-center h-10 w-10 rounded-lg ${f.bg}`}>
                      <f.icon className={`h-[18px] w-[18px] ${f.accent}`} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/70">
                        {f.label}
                      </p>
                      <p className="text-[13px] font-semibold mt-0.5">{f.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tražim + Dostupnost */}
          {(profile.lookingFor.length > 0 || profile.availableDays.length > 0) && (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {profile.lookingFor.length > 0 && (
                  <div>
                    <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground/70 mb-3">
                      Tražim
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {profile.lookingFor.map((lf) => (
                        <span
                          key={lf}
                          className="px-3.5 py-1.5 rounded-full text-[13px] font-medium bg-primary/15 text-primary border border-primary/20"
                        >
                          {LOOKING_FOR_LABELS[lf] ?? lf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground/70 mb-3">
                    Dostupnost
                  </p>
                  <div className="grid grid-cols-7 gap-1.5">
                    {FULL_WEEK.map((d) => {
                      const active = profile.availableDays.includes(d);
                      return (
                        <div
                          key={d}
                          className={`relative flex items-center justify-center py-2.5 rounded-lg text-xs font-semibold transition-all ${
                            active
                              ? "bg-primary text-primary-foreground shadow-[0_0_12px_rgba(157,68,204,0.3)]"
                              : "bg-secondary/30 text-muted-foreground/40"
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

          {/* Uticaji */}
          {profile.influences && (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
              <div className="flex items-center gap-2 mb-3">
                <Headphones className="h-4 w-4 text-primary" />
                <p className="text-sm uppercase tracking-[0.15em] text-muted-foreground/70">
                  Uticaji
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.influences.split(",").map((inf, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-full text-[13px] bg-secondary/50 text-foreground/70 border border-border"
                  >
                    {inf.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "mediji" && (
        <div className="space-y-6">
          {media.length === 0 ? (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-16 text-center">
              <Music className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Nema snimaka za prikaz.</p>
            </div>
          ) : (
            <>
              <MediaShowcase media={media} ownerId={userId} viewerId={viewerId} />
              {media.some((m) => m.type === "AUDIO") && (
                <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
                  <h2 className="text-sm uppercase tracking-[0.15em] text-muted-foreground/70 mb-4">
                    Audio snimci
                  </h2>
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
        </div>
      )}

      {activeTab === "oprema" && hasEquipmentOrContact && (
        <div className="space-y-5">
          {equipmentItems.length > 0 && (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
              <div className="flex items-center gap-2 mb-5">
                <Package className="h-4 w-4 text-primary" />
                <h2 className="text-sm uppercase tracking-[0.15em] text-muted-foreground/70">
                  Oprema
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {equipmentItems.map((item: EquipmentItem, i: number) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-3.5 rounded-lg bg-card border border-border"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground/60">
                        {getCategoryLabel(item.category)}
                      </p>
                      <p className="text-sm font-medium truncate">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isLoggedIn && hasContactInfo && (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
              <h2 className="text-sm uppercase tracking-[0.15em] text-muted-foreground/70 mb-5">
                Kontakt i linkovi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {contact.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="flex items-center gap-3 p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-emerald-400/10">
                      <Phone className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <ContactLabel text="Telefon" private={isOwnProfile && !profile.phonePublic} />
                      <p className="text-sm font-medium">{profile.phone}</p>
                    </div>
                  </a>
                )}
                {contact.instagram && (
                  <a
                    href={`https://instagram.com/${profile.instagramHandle?.replace("@", "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-pink-400/10">
                      <AtSign className="h-4 w-4 text-pink-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <ContactLabel text="Instagram" private={isOwnProfile && !profile.instagramPublic} />
                      <p className="text-sm font-medium truncate">{profile.instagramHandle}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground/60 transition-colors shrink-0" />
                  </a>
                )}
                {contact.tiktok && (
                  <a
                    href={`https://tiktok.com/@${profile.tiktokHandle?.replace("@", "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-foreground/10">
                      <Music2 className="h-4 w-4 text-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <ContactLabel text="TikTok" private={isOwnProfile && !profile.tiktokPublic} />
                      <p className="text-sm font-medium truncate">{profile.tiktokHandle}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground/60 transition-colors shrink-0" />
                  </a>
                )}
                {contact.youtube && (
                  <a
                    href={profile.youtubeUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-red-400/10">
                      <PlayCircle className="h-4 w-4 text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <ContactLabel text="YouTube" private={isOwnProfile && !profile.youtubePublic} />
                      <p className="text-sm font-medium truncate">{profile.youtubeUrl}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground/60 transition-colors shrink-0" />
                  </a>
                )}
                {contact.website && (
                  <a
                    href={profile.websiteUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-blue-400/10">
                      <Globe className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <ContactLabel text="Website" private={isOwnProfile && !profile.websitePublic} />
                      <p className="text-sm font-medium truncate">{profile.websiteUrl}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground/60 transition-colors shrink-0" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "recenzije" && hasReviewContent && (
        <div className="space-y-5">
          {reviews.length > 0 && (
            <div className="rounded-xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-6">
              <h2 className="text-sm uppercase tracking-[0.15em] text-muted-foreground/70 mb-6">
                Recenzije ({reviews.length})
              </h2>
              <div className="space-y-5">
                {reviews.map((review) => (
                  <div key={review.id} className="flex gap-4 pb-5 border-b border-border last:border-0 last:pb-0">
                    <UserAvatar
                      name={review.reviewer.name}
                      image={review.reviewer.image}
                      className="h-10 w-10 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">{review.reviewer.name}</span>
                        <span className="text-sm">
                          <span className="text-[#e7c021]">{"\u2605".repeat(review.rating)}</span>
                          <span className="text-muted-foreground/30">{"\u2605".repeat(5 - review.rating)}</span>
                        </span>
                      </div>
                      {review.hiddenAt ? (
                        <div className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-700 inline-block mb-1">
                          Sakriveno: {review.hiddenReason ?? "\u2014"}
                        </div>
                      ) : null}
                      {review.text && (
                        <p className="text-sm text-foreground/60 leading-relaxed">{review.text}</p>
                      )}
                    </div>
                    {viewerId && viewerId !== review.reviewer.id && (
                      <ReportButton
                        target={{ type: "REVIEW", reviewId: review.id, ownerId: review.reviewer.id }}
                        triggerVariant="menu-item"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {!isOwnProfile && !alreadyReviewed && <ReviewForm reviewedId={userId} />}
        </div>
      )}
    </div>
  );
}

function ContactLabel({ text, private: isPrivate }: { text: string; private: boolean }) {
  return (
    <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground/60">
      {text}
      {isPrivate && (
        <span className="inline-flex items-center gap-0.5 text-muted-foreground/50" title="Vidljivo samo tebi">
          <Lock className="h-2.5 w-2.5" />
          skriveno
        </span>
      )}
    </p>
  );
}
