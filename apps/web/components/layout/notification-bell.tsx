"use client";

import { Bell } from "lucide-react";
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
              {count}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">Nema obaveštenja</div>
        ) : (
          notifications.slice(0, 10).map((n) => (
            <DropdownMenuItem key={n.id} asChild>
              <Link href={n.link ?? "#"} className="flex flex-col items-start gap-1 p-3">
                <span className="font-medium text-sm">{n.title}</span>
                <span className="text-xs text-muted-foreground">{n.body}</span>
                <span className="text-xs text-muted-foreground">{formatTime(n.createdAt)}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
