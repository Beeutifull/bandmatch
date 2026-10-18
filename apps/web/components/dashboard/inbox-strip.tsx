"use client";

import { MessageCircle, Star, UserPlus } from "lucide-react";
import Link from "next/link";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { plural } from "@/lib/utils/serbian";

interface InboxStripProps {
  pendingInvitesCount: number;
  unreadMessagesCount: number;
  newReviewsCount: number;
  currentUserId: string;
}

interface InboxItem {
  key: string;
  count: number;
  /** Oblici za 1, 2–4 i 5+ (srpska množina). */
  forms: [string, string, string];
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  border: string;
}

export function InboxStrip({
  pendingInvitesCount,
  unreadMessagesCount,
  newReviewsCount,
  currentUserId,
}: InboxStripProps) {
  // Server vrednost važi dok zajednički brojač ne stigne; posle toga se broj
  // ažurira uživo (Socket.io), pa se baner pojavi bez osvežavanja.
  const sharedUnread = useUnreadMessages();
  const liveUnread = Math.max(sharedUnread, unreadMessagesCount);

  const allItems: InboxItem[] = [
    {
      key: "invites",
      count: pendingInvitesCount,
      forms: ["pozivnica u bend", "pozivnice u bend", "pozivnica u bend"],
      href: "/bend/pozivnice",
      icon: UserPlus,
      accent: "text-primary",
      border: "border-primary/30 hover:border-primary/60",
    },
    {
      key: "messages",
      count: liveUnread,
      forms: ["nova poruka", "nove poruke", "novih poruka"],
      href: "/poruke",
      icon: MessageCircle,
      accent: "text-green-400",
      border: "border-green-500/30 hover:border-green-500/60",
    },
    {
      key: "reviews",
      count: newReviewsCount,
      forms: ["nova recenzija", "nove recenzije", "novih recenzija"],
      href: `/profil/${currentUserId}`,
      icon: Star,
      accent: "text-amber-400",
      border: "border-amber-500/30 hover:border-amber-500/60",
    },
  ];
  const items = allItems.filter((i) => i.count > 0);

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map(({ key, count, forms, href, icon: Icon, accent, border }) => (
        <div key={key} className="bm-pop-in">
          <Link
            href={href}
            className={`rounded-2xl bg-card border ${border} p-4 flex items-center gap-3 transition-colors`}
          >
            <div
              className={`shrink-0 w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center ${accent}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">
                <span className={accent}>{count}</span> {plural(count, forms)}
              </p>
              <p className="text-xs text-muted-foreground">Klikni da vidiš</p>
            </div>
          </Link>
        </div>
      ))}
    </div>
  );
}
