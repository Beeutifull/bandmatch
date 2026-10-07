import "@/types/socket";
import type { Server as SocketIOServer } from "socket.io";

export function getIO(): SocketIOServer | null {
  return globalThis.__io ?? null;
}

/**
 * Prekini sve socket konekcije korisnika. Zove se posle svakog tokenVersion++
 * (ban, promena lozinke/emaila, reset), jer socket auth radi samo pri
 * povezivanju. Klijent će pokušati reconnect i biti odbijen ako je sesija opozvana.
 */
export function disconnectUserSockets(userId: string): void {
  getIO()?.in(`user:${userId}`).disconnectSockets(true);
}
