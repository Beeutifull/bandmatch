import { Server as SocketIOServer } from "socket.io";

export function getIO(): SocketIOServer | null {
  const io = (global as any).__io as SocketIOServer | undefined;
  return io ?? null;
}
