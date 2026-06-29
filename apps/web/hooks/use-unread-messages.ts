"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getUnreadMessageCount } from "@/actions/messages";
import { getSocket } from "@/lib/socket-client";

/**
 * Reactive unread-message count for the sidebar/bottom-nav badge and the
 * dashboard banner. Seeds from the server, then increments live on the
 * Socket.io `notification:new` event (NEW_MESSAGE) — no refresh needed.
 * Resets to 0 while the user is on /poruke (reading clears unread server-side).
 */
export function useUnreadMessages(initial = 0): number {
  const pathname = usePathname();
  const onMessages = pathname.startsWith("/poruke");
  const onMessagesRef = useRef(onMessages);
  onMessagesRef.current = onMessages;

  const [count, setCount] = useState(initial);

  // Seed on mount and re-sync when leaving /poruke (reads cleared the unread).
  useEffect(() => {
    if (onMessages) {
      setCount(0);
      return;
    }
    let active = true;
    getUnreadMessageCount()
      .then((n) => {
        if (active) setCount(n);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [onMessages]);

  // Live increment on new message notifications.
  useEffect(() => {
    const socket = getSocket();
    const handler = (n: { type?: string } | null) => {
      if (n?.type === "NEW_MESSAGE" && !onMessagesRef.current) {
        setCount((c) => c + 1);
      }
    };
    socket.on("notification:new", handler);
    return () => {
      socket.off("notification:new", handler);
    };
  }, []);

  return onMessages ? 0 : count;
}
