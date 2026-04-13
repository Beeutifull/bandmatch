import "@/types/socket";
import type { Server as SocketIOServer } from "socket.io";

export function getIO(): SocketIOServer | null {
  return globalThis.__io ?? null;
}
