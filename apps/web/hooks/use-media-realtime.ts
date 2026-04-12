"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket-client";

interface MediaReadyPayload {
  mediaId: string;
  url: string;
  thumbnailUrl: string;
}

interface MediaFailedPayload {
  mediaId: string;
}

/**
 * Listens for media processing events and triggers router.refresh()
 * so the edit page re-fetches with updated Media rows.
 */
export function useMediaRealtime(
  onEvent?: (mediaId: string, status: "ready" | "failed") => void,
) {
  const router = useRouter();
  const onEventRef = useRef(onEvent);

  // Keep ref up to date across renders without re-registering listeners
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const socket = getSocket();

    const handleReady = (payload: MediaReadyPayload) => {
      onEventRef.current?.(payload.mediaId, "ready");
      router.refresh();
    };

    const handleFailed = (payload: MediaFailedPayload) => {
      onEventRef.current?.(payload.mediaId, "failed");
      router.refresh();
    };

    socket.on("media:ready", handleReady);
    socket.on("media:failed", handleFailed);

    return () => {
      socket.off("media:ready", handleReady);
      socket.off("media:failed", handleFailed);
    };
  }, [router]);
}
