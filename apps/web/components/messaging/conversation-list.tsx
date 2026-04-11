"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Conversation {
  id: string;
  participants: { user: { id: string; name: string; image: string | null } }[];
  messages: { content: string; sender: { name: string }; createdAt: Date }[];
  _count?: { messages: number };
}

interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
}

export function ConversationList({ conversations, currentUserId }: ConversationListProps) {
  const pathname = usePathname();

  return (
    <div className="space-y-1">
      {conversations.length === 0 ? (
        <p className="text-sm text-muted-foreground p-4">Nema konverzacija</p>
      ) : (
        conversations.map((conv) => {
          const otherUser = conv.participants.find(p => p.user.id !== currentUserId)?.user;
          if (!otherUser) return null;
          const lastMsg = conv.messages[0];
          const isActive = pathname === `/poruke/${conv.id}`;
          const initial = otherUser.name.charAt(0).toUpperCase();
          const time = lastMsg
            ? new Date(lastMsg.createdAt).toLocaleTimeString("sr", { hour: "2-digit", minute: "2-digit" })
            : null;

          return (
            <Link
              key={conv.id}
              href={`/poruke/${conv.id}`}
              className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                isActive
                  ? "bg-primary/10 border-l-2 border-primary"
                  : "hover:bg-muted/50"
              }`}
            >
              <div className="relative flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                <span className="text-sm font-semibold text-primary-foreground">{initial}</span>
                {/* Unread indicator */}
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent hidden" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm truncate">{otherUser.name}</p>
                  {time && <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">{time}</span>}
                </div>
                {lastMsg && (
                  <p className="text-xs text-muted-foreground truncate">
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
