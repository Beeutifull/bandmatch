import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getConversations, getMessages } from "@/actions/messages";
import { ConversationList } from "@/components/messaging/conversation-list";
import { ChatWindow } from "@/components/messaging/chat-window";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const { id } = await params;
  const [conversations, messages] = await Promise.all([
    getConversations(),
    getMessages(id),
  ]);

  // Find the other user's name for the header
  const currentConv = conversations.find(c => c.id === id);
  const otherUser = currentConv?.participants.find(p => p.user.id !== session.user.id)?.user;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid md:grid-cols-[300px_1fr] gap-6">
        <div className="hidden md:block border rounded-lg p-2">
          <ConversationList
            conversations={conversations}
            currentUserId={session.user.id}
          />
        </div>
        <div className="border rounded-lg">
          {/* Chat header */}
          <div className="border-b p-4">
            <h2 className="font-semibold">{otherUser?.name ?? "Konverzacija"}</h2>
          </div>
          <ChatWindow
            conversationId={id}
            initialMessages={messages}
          />
        </div>
      </div>
    </div>
  );
}
