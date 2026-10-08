"use client";

import {
  BadgeCheck,
  Bell,
  BellOff,
  Calendar,
  Check,
  Eye,
  type LucideIcon,
  MessageCircle,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { getNotifications, getUnreadCount, markNotificationsRead } from "@/actions/notifications";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getSocket } from "@/lib/socket-client";

type NotificationItem = Awaited<ReturnType<typeof getNotifications>>[number];

// Vizuelni stil po tipu obaveštenja (ikona + boja čipa).
const TYPE_META: Record<string, { icon: LucideIcon; className: string }> = {
  NEW_MESSAGE: { icon: MessageCircle, className: "text-green-400 bg-green-500/10" },
  NEW_MATCH: { icon: Sparkles, className: "text-primary bg-primary/10" },
  PROFILE_VIEW: { icon: Eye, className: "text-sky-400 bg-sky-500/10" },
  EVENT_REMINDER: { icon: Calendar, className: "text-amber-400 bg-amber-500/10" },
  REVIEW_RECEIVED: { icon: Star, className: "text-amber-400 bg-amber-500/10" },
  SCHOOL_VERIFIED: { icon: BadgeCheck, className: "text-emerald-400 bg-emerald-500/10" },
  BAND_INVITE: { icon: UserPlus, className: "text-primary bg-primary/10" },
  BAND_ACCEPTED: { icon: Check, className: "text-green-400 bg-green-500/10" },
};
const DEFAULT_META = { icon: Bell, className: "text-muted-foreground bg-muted" };

interface NotificationBellProps {
  initialCount?: number;
}

export function NotificationBell({ initialCount = 0 }: NotificationBellProps) {
  const [count, setCount] = useState(initialCount);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;
  const [, startTransition] = useTransition();

  useEffect(() => {
    getUnreadCount().then(setCount);
  }, []);

  // Real-time notification updates via Socket.io
  useEffect(() => {
    const socket = getSocket();

    const handleNewNotification = () => {
      setCount((prev) => prev + 1);
      // Ako je dropdown otvoren, osveži listu da nova stavka odmah uđe.
      if (openRef.current) {
        loadNotifications();
      }
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, []);

  async function loadNotifications() {
    try {
      const notifs = await getNotifications();
      setNotifications(notifs);
      const unreadIds = notifs.filter((n) => !n.read).map((n) => n.id);
      if (unreadIds.length > 0) {
        await markNotificationsRead(unreadIds);
        setCount(0);
      }
    } catch (err) {
      console.error("[notifications] load failed", err);
    }
  }

  useEffect(() => {
    if (open) {
      startTransition(() => {
        loadNotifications();
      });
    }
  }, [open]);

  function formatTime(date: Date) {
    const now = new Date();
    const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 60000);
    if (diff < 1) return "sada";
    if (diff < 60) return `pre ${diff}min`;
    if (diff < 1440) return `pre ${Math.floor(diff / 60)}h`;
    return `pre ${Math.floor(diff / 1440)}d`;
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center p-0 text-[10px] tabular-nums">
              {count > 9 ? "9+" : count}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="right"
        align="end"
        sideOffset={10}
        className="w-[22rem] p-0 overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <span className="text-sm font-semibold">Obaveštenja</span>
          {notifications.length > 0 && (
            <span className="text-xs text-muted-foreground">{notifications.length}</span>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 text-center text-muted-foreground">
            <BellOff className="h-7 w-7 opacity-40" />
            <p className="text-sm">Nema obaveštenja</p>
          </div>
        ) : (
          <div className="max-h-[70vh] overflow-y-auto p-1.5">
            {notifications.slice(0, 12).map((n) => {
              const meta = TYPE_META[n.type] ?? DEFAULT_META;
              const Icon = meta.icon;
              return (
                <DropdownMenuItem key={n.id} asChild className="p-0 focus:bg-transparent">
                  <Link
                    href={n.link ?? "#"}
                    className={`flex gap-3 p-2.5 rounded-lg cursor-pointer transition-colors hover:bg-muted/60 focus:bg-muted/60 ${
                      n.read ? "" : "bg-primary/[0.06]"
                    }`}
                  >
                    <span
                      className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${meta.className}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-tight truncate">{n.title}</p>
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap shrink-0 mt-0.5">
                          {formatTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.body}</p>
                    </div>
                    {!n.read && (
                      <span className="shrink-0 self-center w-2 h-2 rounded-full bg-primary" />
                    )}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
