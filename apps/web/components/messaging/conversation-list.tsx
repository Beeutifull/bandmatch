"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Conversation {
  id: string;
  participants: { user: { id: string; name: string; image: string | null } }[];
  messages: { content: string; sender: { name: string }; createdAt: Date }[];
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

          return (
            <Link
              key={conv.id}
              href={`/poruke/${conv.id}`}
              className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                isActive ? "bg-accent" : "hover:bg-accent/50"
              }`}
            >
              <Avatar className="h-10 w-10">
                <AvatarImage src={otherUser.image ?? ""} />
                <AvatarFallback>{otherUser.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{otherUser.name}</p>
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
