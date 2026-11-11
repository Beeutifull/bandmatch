"use client";

import { Send } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { markConversationRead, sendMessage } from "@/actions/messages";
import { getSocket } from "@/lib/socket-client";
import { MessageBubble } from "./message-bubble";

interface Message {
  id: string;
  content: string;
  createdAt: Date;
  sender: { id: string; name: string; image: string | null };
}

const MAX_MESSAGE_LENGTH = 5000;

interface ChatWindowProps {
  conversationId: string;
  initialMessages: Message[];
}

export function ChatWindow({ conversationId, initialMessages }: ChatWindowProps) {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const selfIdRef = useRef(session?.user?.id);
  selfIdRef.current = session?.user?.id;

  // Auto-scroll to bottom — scroll the messages CONTAINER, not the document.
  // (scrollIntoView na sentinelu je skrolovao celu stranicu i gurao mobilni heder
  // ispod sticky navbara.)
  useEffect(() => {
    const c = scrollContainerRef.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [messages]);

  // Connect to Socket.io
  useEffect(() => {
    const socket = getSocket();

    // Ulazak u sobu razgovora, i ponovo posle svakog prekida veze: server ne
    // pamti sobe preko prekida, pa bi bez ovoga poruke prestale da stižu uživo.
    const join = () => socket.emit("join-conversation", conversationId);
    join();
    socket.on("connect", join);

    const handleNewMessage = (message: Message) => {
      // Poruka je stigla u otvoren razgovor, dakle viđena je.
      if (message.sender.id !== selfIdRef.current) {
        markConversationRead(conversationId).catch(() => {});
      }
      // Add message only if not already in the list (prevents duplicates)
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };

    socket.on("new-message", handleNewMessage);

    return () => {
      socket.off("connect", join);
      socket.off("new-message", handleNewMessage);
      socket.emit("leave-conversation", conversationId);
    };
    // Zavisi samo od conversationId — session id se ne koristi u efektu, a njegovo
    // asinhrono popunjavanje bi izazvalo nepotreban leave/join ciklus (rizik propuštene poruke).
  }, [conversationId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const content = input.trim();
    setInput("");
    setSending(true);

    try {
      const message = await sendMessage({ conversationId, content });
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    } catch {
      setInput(content); // restore on error
      toast.error("Poruka nije poslata. Proveri vezu i pokušaj ponovo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-1">
        {messages.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">Započni konverzaciju!</p>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              content={msg.content}
              senderName={msg.sender.name}
              senderImage={msg.sender.image}
              timestamp={msg.createdAt}
              isOwn={msg.sender.id === session?.user?.id}
            />
          ))
        )}
      </div>

      {/* Input area */}
      <form onSubmit={handleSend} className="border-t border-border p-4 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Napiši poruku..."
          maxLength={MAX_MESSAGE_LENGTH}
          className="flex-1 bg-input border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-shadow placeholder:text-muted-foreground disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="bg-primary text-primary-foreground rounded-xl w-10 h-10 flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
