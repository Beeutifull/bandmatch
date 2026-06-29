"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { getSocket } from "@/lib/socket-client";

interface Conversation {
  id: string;
  participants: {
    user: { id: string; name: string; image: string | null };
    lastReadAt: Date | string | null;
  }[];
  messages: { content: string; sender: { id: string; name: string }; createdAt: Date }[];
  _count?: { messages: number };
}

interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
}

export function ConversationList({ conversations, currentUserId }: ConversationListProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Realtime: kad stigne nova poruka (notification:new → NEW_MESSAGE), osveži
  // listu da se redosled, poslednja poruka i indikator nepročitanog ažuriraju
  // bez ručnog refresh-a.
  useEffect(() => {
    const socket = getSocket();
    const onNotification = (n: { type?: string } | null) => {
      if (n?.type === "NEW_MESSAGE") router.refresh();
    };
    socket.on("notification:new", onNotification);
    return () => {
      socket.off("notification:new", onNotification);
    };
  }, [router]);

  return (
    <div className="space-y-1">
      {conversations.length === 0 ? (
        <p className="text-sm text-muted-foreground p-4">Nema konverzacija</p>
      ) : (
        conversations.map((conv) => {
          const otherUser = conv.participants.find((p) => p.user.id !== currentUserId)?.user;
          if (!otherUser) return null;
          const myParticipant = conv.participants.find((p) => p.user.id === currentUserId);
          const lastMsg = conv.messages[0];
          const isActive = pathname === `/poruke/${conv.id}`;
          const hasUnread =
            !!lastMsg &&
            lastMsg.sender.id !== currentUserId &&
            !isActive &&
            (!myParticipant?.lastReadAt ||
              new Date(lastMsg.createdAt) > new Date(myParticipant.lastReadAt));
          const time = lastMsg
            ? new Date(lastMsg.createdAt).toLocaleTimeString("sr-Latn", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : null;

          return (
            <Link
              key={conv.id}
              href={`/poruke/${conv.id}`}
              className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                isActive ? "bg-primary/10 border-l-2 border-primary" : "hover:bg-muted/50"
              }`}
            >
              <div className="relative flex-shrink-0">
                <UserAvatar name={otherUser.name} image={otherUser.image} className="h-10 w-10" />
                {/* Unread indicator */}
                {hasUnread && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-background" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p
                    className={`text-sm truncate ${hasUnread ? "font-bold text-foreground" : "font-medium"}`}
                  >
                    {otherUser.name}
                  </p>
                  {time && (
                    <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">{time}</span>
                  )}
                </div>
                {lastMsg && (
                  <p
                    className={`text-xs truncate ${hasUnread ? "text-foreground/80 font-medium" : "text-muted-foreground"}`}
                  >
                    {lastMsg.sender.name}: {lastMsg.content}
                  </p>
                )}
              </div>
            </Link>
          );
        })
      )}
    </div>
  );
}
