"use client";

interface MessageBubbleProps {
  content: string;
  senderName: string;
  senderImage: string | null;
  timestamp: Date;
  isOwn: boolean;
}

export function MessageBubble({ content, senderName, timestamp, isOwn }: MessageBubbleProps) {
  const time = new Date(timestamp).toLocaleTimeString("sr", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3`}>
      <div className={`max-w-[70%] rounded-2xl px-4 py-2 ${
        isOwn
          ? "bg-primary text-primary-foreground rounded-br-sm"
          : "bg-muted rounded-bl-sm"
      }`}>
        {!isOwn && <p className="text-xs font-medium mb-1">{senderName}</p>}
        <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
        <p className={`text-xs mt-1 ${isOwn ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {time}
        </p>
      </div>
    </div>
  );
}
