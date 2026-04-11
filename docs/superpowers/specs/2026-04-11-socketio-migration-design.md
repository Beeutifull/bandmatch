# Socket.io Migration — Design Spec

## Problem

Real-time messaging uses Pusher (external service requiring API keys, 100 connection limit on free tier). Since we're deploying to our own server (not Vercel serverless), we can use Socket.io directly — zero external dependencies, no limits, full control.

## Solution

Replace Pusher with Socket.io via a custom Node.js server that runs both Next.js and Socket.io on the same port.

## Architecture

```
custom-server.ts
  ├── HTTP Server
  │     └── Next.js request handler (all pages, API routes, etc.)
  └── Socket.io Server (attached to same HTTP server)
        ├── Auth middleware (verify JWT from cookie)
        ├── "join-conversation" → join Socket.io room
        ├── "leave-conversation" → leave room
        ├── "new-message" → broadcast to room
        └── "typing" → broadcast typing indicator to room
```

## Files

### Delete
- `lib/pusher.ts` — server Pusher instance
- `lib/pusher-client.ts` — client Pusher instance  
- `app/api/pusher/auth/route.ts` — Pusher auth endpoint

### Create
- `custom-server.ts` — Node.js HTTP server with Next.js + Socket.io
- `lib/socket.ts` — server-side Socket.io singleton (getIO)
- `lib/socket-client.ts` — client-side Socket.io connection

### Modify
- `actions/messages.ts` — replace pusherServer.trigger with getIO().emit
- `components/messaging/chat-window.tsx` — replace pusherClient with socket-client
- `package.json` — replace pusher/pusher-js deps with socket.io/socket.io-client, update dev script

## Custom Server (custom-server.ts)

```typescript
import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { decode } from "next-auth/jwt";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new SocketIOServer(httpServer, { path: "/api/socketio" });

  // Store globally so server actions can access it
  (global as any).__io = io;

  // Auth middleware — verify session from cookie
  io.use(async (socket, next) => {
    try {
      const cookies = socket.handshake.headers.cookie || "";
      const sessionToken = parseCookie(cookies, "authjs.session-token") 
        || parseCookie(cookies, "__Secure-authjs.session-token");
      
      if (!sessionToken) return next(new Error("No session"));
      
      const decoded = await decode({ 
        token: sessionToken, 
        secret: process.env.AUTH_SECRET! 
      });
      
      if (!decoded?.sub) return next(new Error("Invalid session"));
      
      socket.data.userId = decoded.sub;
      next();
    } catch (err) {
      next(new Error("Auth failed"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join-conversation", (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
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
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});

function parseCookie(cookieStr: string, name: string): string | null {
  const match = cookieStr.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}
```

## Server-side emit (lib/socket.ts)

```typescript
import { Server as SocketIOServer } from "socket.io";

export function getIO(): SocketIOServer {
  const io = (global as any).__io;
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}
```

## Client-side connection (lib/socket-client.ts)

```typescript
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({ path: "/api/socketio", autoConnect: true });
  }
  return socket;
}
```

## Message flow

### Sending (server action)
```
sendMessage() in actions/messages.ts:
  1. Save message to DB (unchanged)
  2. getIO().to(`conversation:${id}`).emit("new-message", message)
```

### Receiving (client component)
```
ChatWindow:
  1. const socket = getSocket()
  2. socket.emit("join-conversation", conversationId)
  3. socket.on("new-message", (msg) => setMessages(prev => [...prev, msg]))
  4. Cleanup: socket.off + emit("leave-conversation")
```

## Package changes

### Remove
- `pusher` 
- `pusher-js`

### Add
- `socket.io`
- `socket.io-client`

### Dev script change
```json
"dev": "tsx custom-server.ts"
```
Instead of `next dev --turbopack`. Turbopack HMR still works — Next.js handles it internally when `dev: true`.

## Environment changes

Remove from .env.example:
- PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER
- NEXT_PUBLIC_PUSHER_KEY, NEXT_PUBLIC_PUSHER_CLUSTER

No new env vars needed — Socket.io uses the same AUTH_SECRET that Auth.js already has.
