"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { getUnreadCounts } from "@/actions/notifications";
import { getSocket } from "@/lib/socket-client";

/**
 * Zajedničko stanje brojača za sidebar, donju traku, dashboard baner i zvono.
 * Svaka komponenta je ranije sama pozivala server akciju, a Next ih izvršava
 * jednu po jednu: 4–5 zahteva zaredom na svakom učitavanju. Sada postoji jedan
 * zahtev i jedan socket listener, bez obzira na to koliko je komponenti montirano.
 */
type Counts = { messages: number; notifications: number };

let counts: Counts = { messages: 0, notifications: 0 };
let loaded = false;
let inflight: Promise<void> | null = null;
let socketBound = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function set(next: Partial<Counts>) {
  counts = { ...counts, ...next };
  emit();
}

/** Ponovo učitaj oba broja sa servera. Istovremeni pozivi dele isti zahtev. */
export function refreshUnreadCounts(): Promise<void> {
  if (!inflight) {
    inflight = getUnreadCounts()
      .then((c) => {
        loaded = true;
        set(c);
      })
      .catch(() => {})
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function setUnreadNotifications(n: number) {
  set({ notifications: n });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) void refreshUnreadCounts();
  if (!socketBound) {
    socketBound = true;
    getSocket().on("notification:new", (n: { type?: string } | null) => {
      set({
        notifications: counts.notifications + 1,
        messages: counts.messages + (n?.type === "NEW_MESSAGE" ? 1 : 0),
      });
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => counts;
const serverSnapshot: Counts = { messages: 0, notifications: 0 };
const getServerSnapshot = () => serverSnapshot;

function useCounts(): Counts {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Broj nepročitanih poruka za bedževe. Na /poruke je 0 (čitanje briše
 * nepročitane na serveru), a pri izlasku sa /poruke broj se ponovo učitava.
 */
export function useUnreadMessages(): number {
  const pathname = usePathname();
  const onMessages = pathname.startsWith("/poruke");
  const wasOnMessages = useRef(onMessages);
  const { messages } = useCounts();

  useEffect(() => {
    if (wasOnMessages.current && !onMessages) void refreshUnreadCounts();
    wasOnMessages.current = onMessages;
  }, [onMessages]);

  return onMessages ? 0 : messages;
}

/** Broj nepročitanih notifikacija za zvono. */
export function useUnreadNotifications(): number {
  return useCounts().notifications;
}
