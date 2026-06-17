"use client";

import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket-client";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "upravo sad";
  if (min < 60) return `pre ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `pre ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `pre ${d} d`;
  return new Date(iso).toLocaleDateString("sr-Latn", { day: "numeric", month: "short" });
}

type PresenceUpdate = { userId: string; online: boolean; lastSeenAt?: string };

export function OnlineStatus({
  userId,
  initialLastSeenAt,
}: {
  userId: string;
  initialLastSeenAt: string | null;
}) {
  const [online, setOnline] = useState(false);
  const [lastSeen, setLastSeen] = useState<string | null>(initialLastSeenAt);

  useEffect(() => {
    const socket = getSocket();

    const onInit = (ids: string[]) => setOnline(ids.includes(userId));
    const onUpdate = (p: PresenceUpdate) => {
      if (p.userId !== userId) return;
      setOnline(p.online);
      if (!p.online && p.lastSeenAt) setLastSeen(p.lastSeenAt);
    };

    socket.on("presence:init", onInit);
    socket.on("presence:update", onUpdate);
    // Socket je možda već konektovan (singleton) pa presence:init ne stigne — pitaj direktno.
    socket.emit("presence:get", userId);

    return () => {
      socket.off("presence:init", onInit);
      socket.off("presence:update", onUpdate);
    };
  }, [userId]);

  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={`h-2 w-2 rounded-full ${online ? "bg-green-500" : "bg-muted-foreground/40"}`}
      />
      {online ? "Online" : lastSeen ? `viđen ${timeAgo(lastSeen)}` : "Offline"}
    </span>
  );
}
