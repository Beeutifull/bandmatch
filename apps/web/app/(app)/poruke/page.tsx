import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getConversations, getOrCreateConversation } from "@/actions/messages";
import { ConversationList } from "@/components/messaging/conversation-list";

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
    const conversation = await getOrCreateConversation(params.to);
    redirect(`/poruke/${conversation.id}`);
  }

  const conversations = await getConversations();

  return (
    <div className="mx-auto h-[calc(100vh-5rem)] max-w-5xl px-4">
      <div className="grid h-full md:grid-cols-[300px_1fr] gap-4">
        <div className="bg-card border border-border rounded-2xl p-2 overflow-y-auto">
          <ConversationList
            conversations={conversations}
            currentUserId={session.user.id}
          />
        </div>
        <div className="hidden md:flex items-center justify-center bg-card border border-border rounded-2xl text-muted-foreground text-sm">
          Izaberi konverzaciju
        </div>
      </div>
    </div>
  );
}
