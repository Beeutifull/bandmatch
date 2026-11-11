import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getConversations, getMessages } from "@/actions/messages";
import { ChatWindow } from "@/components/messaging/chat-window";
import { ConversationList } from "@/components/messaging/conversation-list";
import { OnlineStatus } from "@/components/messaging/online-status";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const { id } = await params;
  // Nepostojeći ili tuđi razgovor: „Stranica ne postoji", ne sirova greška servera.
  const [conversations, messages] = await Promise.all([
    getConversations(),
    getMessages(id).catch(() => null),
  ]);
  if (!messages) notFound();

  // Find the other user's name for the header
  const currentConv = conversations.find((c) => c.id === id);
  const otherUser = currentConv?.participants.find((p) => p.user.id !== session.user.id)?.user;

  return (
    <div className="relative isolate h-[calc(100dvh-9.5rem)] lg:h-[calc(100vh-5rem)]">
      <GlassBackdrop />
      <div className="grid h-full md:grid-cols-[300px_1fr] gap-4">
        <div className="hidden md:block bg-card/80 backdrop-blur-xl border border-border rounded-2xl p-2 overflow-y-auto">
          <ConversationList conversations={conversations} currentUserId={session.user.id} />
        </div>
        <div className="flex flex-col bg-card/80 backdrop-blur-xl border border-border rounded-2xl overflow-hidden">
          {/* Chat header */}
          <div className="border-b border-border p-4 flex items-center gap-2">
            <Link
              href="/poruke"
              className="md:hidden -ml-1 mr-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Nazad na poruke"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex flex-col leading-tight">
              <h2 className="font-semibold text-sm">{otherUser?.name ?? "Konverzacija"}</h2>
              {otherUser && (
                <OnlineStatus
                  userId={otherUser.id}
                  initialLastSeenAt={otherUser.lastActiveAt?.toISOString() ?? null}
                />
              )}
            </div>
          </div>
          <ChatWindow conversationId={id} initialMessages={messages} />
        </div>
      </div>
    </div>
  );
}
