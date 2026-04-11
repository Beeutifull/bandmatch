"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { pusherClient } from "@/lib/pusher-client";
import { sendMessage } from "@/actions/messages";
import { MessageBubble } from "./message-bubble";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";

interface Message {
  id: string;
  content: string;
  createdAt: Date;
  sender: { id: string; name: string; image: string | null };
}

interface ChatWindowProps {
  conversationId: string;
  initialMessages: Message[];
}

export function ChatWindow({ conversationId, initialMessages }: ChatWindowProps) {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Subscribe to Pusher channel
  useEffect(() => {
    const channel = pusherClient.subscribe(`private-conversation-${conversationId}`);

    channel.bind("new-message", (message: Message) => {
      // Don't duplicate own messages
      if (message.sender.id !== session?.user?.id) {
        setMessages((prev) => [...prev, message]);
      }
    });

    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(`private-conversation-${conversationId}`);
    };
  }, [conversationId, session?.user?.id]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const content = input.trim();
    setInput("");
    setSending(true);

    try {
      const message = await sendMessage({ conversationId, content });
      setMessages((prev) => [...prev, message]);
    } catch (error) {
      setInput(content); // restore on error
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      {/* Messages area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Započni konverzaciju!
          </p>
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
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <form onSubmit={handleSend} className="border-t p-4 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Napiši poruku..."
          disabled={sending}
          className="flex-1"
        />
        <Button type="submit" size="icon" disabled={sending || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
