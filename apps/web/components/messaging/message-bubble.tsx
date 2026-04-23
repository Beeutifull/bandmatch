"use client";

interface MessageBubbleProps {
  content: string;
  senderName: string;
  senderImage: string | null;
  timestamp: Date;
  isOwn: boolean;
}

export function MessageBubble({ content, senderName, timestamp, isOwn }: MessageBubbleProps) {
  const time = new Date(timestamp).toLocaleTimeString("sr-Latn", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3`}>
      <div
        className={`max-w-[70%] px-4 py-2 ${
          isOwn
            ? "bg-primary text-primary-foreground rounded-2xl rounded-br-sm"
            : "bg-card border border-border rounded-2xl rounded-bl-sm"
        }`}
      >
        {!isOwn && <p className="text-xs font-medium text-primary mb-1">{senderName}</p>}
        <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
        <p className="text-[10px] opacity-60 mt-1">{time}</p>
      </div>
    </div>
  );
}
