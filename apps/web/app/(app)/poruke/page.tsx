import { MessageCircle, MessageSquare } from "lucide-react";
import { redirect } from "next/navigation";
import { getConversations, getOrCreateConversation } from "@/actions/messages";
import { ConversationList } from "@/components/messaging/conversation-list";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const params = await searchParams;

  // Handle ?to=userId — auto-create conversation and redirect
  if (params.to) {
    if (params.to === session.user.id) {
      redirect("/poruke");
    }
    const conversation = await getOrCreateConversation(params.to);
    redirect(`/poruke/${conversation.id}`);
  }

  const conversations = await getConversations();

  return (
    <div className="relative isolate space-y-4">
      <GlassBackdrop />
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <MessageCircle className="h-6 w-6" /> Poruke
      </h1>
      <div className="h-[calc(100dvh-13rem)] lg:h-[calc(100vh-8rem)]">
        <div className="grid h-full md:grid-cols-[300px_1fr] gap-4">
          <div className="bg-card/80 backdrop-blur-xl border border-border rounded-2xl p-2 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-2 py-8">
                <MessageSquare className="h-8 w-8 opacity-40" />
                <p>Nema konverzacija</p>
              </div>
            ) : (
              <ConversationList conversations={conversations} currentUserId={session.user.id} />
            )}
          </div>
          <div className="hidden md:flex flex-col items-center justify-center bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl text-muted-foreground text-sm gap-2">
            <MessageSquare className="h-10 w-10 opacity-40" />
            <p>Izaberi konverzaciju ili pošalji prvu poruku</p>
          </div>
        </div>
      </div>
    </div>
  );
}
