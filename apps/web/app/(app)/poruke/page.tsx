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
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Poruke</h1>
      <div className="grid md:grid-cols-[300px_1fr] gap-6">
        <div className="border rounded-lg p-2">
          <ConversationList
            conversations={conversations}
            currentUserId={session.user.id}
          />
        </div>
        <div className="hidden md:flex items-center justify-center border rounded-lg text-muted-foreground">
          Izaberi konverzaciju
        </div>
      </div>
    </div>
  );
}
