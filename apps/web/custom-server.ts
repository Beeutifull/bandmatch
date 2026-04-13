import "./types/socket";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { startMediaWorker } from "./lib/media/worker";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

// Shared Prisma client for Socket.io auth checks
const adapter = new PrismaNeon({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL!,
});
const socketDb = new PrismaClient({ adapter });

function parseCookie(cookieStr: string, name: string): string | null {
  const match = cookieStr.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

app.prepare().then(async () => {
  const httpServer = createServer(handler);
  const io = new SocketIOServer(httpServer, {
    path: "/api/socketio",
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Store globally so server actions can access it
  globalThis.__io = io;

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const { decode } = await import("next-auth/jwt");
      const cookies = socket.handshake.headers.cookie || "";
      const secureCookie = parseCookie(cookies, "__Secure-authjs.session-token");
      const normalCookie = parseCookie(cookies, "authjs.session-token");
      const sessionToken = secureCookie || normalCookie;

      if (!sessionToken) return next(new Error("No session"));

      const decoded = await decode({
        token: sessionToken,
        secret: process.env.AUTH_SECRET!,
        salt: secureCookie ? "__Secure-authjs.session-token" : "authjs.session-token",
      });

      if (!decoded?.sub) return next(new Error("Invalid session"));

      socket.data.userId = decoded.sub;
      next();
    } catch {
      next(new Error("Auth failed"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.data.userId}`);

    // Join user-specific room for notifications
    socket.join(`user:${socket.data.userId}`);

    socket.on("join-conversation", async (conversationId: string) => {
      // Verify user is participant before allowing room join
      const participant = await socketDb.conversationParticipant.findUnique({
        where: {
          conversationId_userId: { conversationId, userId: socket.data.userId },
        },
      });
      if (participant) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on("leave-conversation", (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on("typing", (data: { conversationId: string; userName: string }) => {
      socket.to(`conversation:${data.conversationId}`).emit("typing", {
        userId: socket.data.userId,
        userName: data.userName,
      });
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.data.userId}`);
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    startMediaWorker();
  });
});
