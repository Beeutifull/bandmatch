import { MessageCircle, Star, UserPlus } from "lucide-react";
import Link from "next/link";

interface InboxStripProps {
  pendingInvitesCount: number;
  unreadMessagesCount: number;
  newReviewsCount: number;
  currentUserId: string;
}

interface InboxItem {
  count: number;
  label: string;
  labelPlural: string;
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
  const items: InboxItem[] = [
    {
      count: pendingInvitesCount,
      label: "pozivnica u bend",
      labelPlural: "pozivnica u bendove",
      href: "/bend/pozivnice",
      icon: UserPlus,
      accent: "text-primary",
      border: "border-primary/30 hover:border-primary/60",
    },
    {
      count: unreadMessagesCount,
      label: "nova poruka",
      labelPlural: "novih poruka",
      href: "/poruke",
      icon: MessageCircle,
      accent: "text-green-400",
      border: "border-green-500/30 hover:border-green-500/60",
    },
    {
      count: newReviewsCount,
      label: "nova recenzija",
      labelPlural: "novih recenzija",
      href: `/profil/${currentUserId}`,
      icon: Star,
      accent: "text-amber-400",
      border: "border-amber-500/30 hover:border-amber-500/60",
    },
  ].filter((i) => i.count > 0);

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map(({ count, label, labelPlural, href, icon: Icon, accent, border }) => (
        <Link
          key={href}
          href={href}
          className={`rounded-2xl bg-card border ${border} p-4 flex items-center gap-3 transition-colors`}
        >
          <div className={`shrink-0 w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center ${accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">
              <span className={accent}>{count}</span>{" "}
              {count === 1 ? label : labelPlural}
            </p>
            <p className="text-xs text-muted-foreground">Klikni da vidiš</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
