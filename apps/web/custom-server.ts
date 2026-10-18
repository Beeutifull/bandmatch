import "./types/socket";
import { createServer } from "node:http";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { startMediaWorker } from "./lib/media/worker";
import { seedDemoAll, unseedDemo } from "./lib/seed-demo-data";
import { ensureReferenceData } from "./lib/seed-reference";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

// Shared Prisma client for Socket.io auth checks
const adapter = new PrismaPg({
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

      // Ista provera kao jwt callback u lib/auth.ts: odbij opozvane sesije
      // (promena lozinke, reset, ban → tokenVersion++) i banovane naloge.
      // Bez ovoga ukraden cookie i dalje otvara socket i čita poruke uživo.
      const dbUser = await socketDb.user.findUnique({
        where: { id: decoded.sub },
        select: { tokenVersion: true, bannedAt: true, name: true },
      });
      if (!dbUser || dbUser.bannedAt || dbUser.tokenVersion !== decoded.tokenVersion) {
        return next(new Error("Invalid session"));
      }

      socket.data.userId = decoded.sub;
      // Ime za "kuca..." dolazi sa servera, ne od klijenta (inače se može lažirati).
      socket.data.userName = dbUser.name;
      next();
    } catch {
      next(new Error("Auth failed"));
    }
  });

  // Presence: broj aktivnih konekcija po korisniku (više tabova = > 1).
  const onlineUsers = new Map<string, number>();

  // Presence se deli samo sa sagovornicima (korisnici sa zajedničkim razgovorom).
  // Ranije je svaki socket dobijao listu svih online korisnika i mogao da pita
  // za bilo koga, pa je svako mogao da prati kad je neko na mreži.
  async function loadContacts(userId: string): Promise<Set<string>> {
    const rows = await socketDb.conversationParticipant.findMany({
      where: { userId: { not: userId }, conversation: { participants: { some: { userId } } } },
      select: { userId: true },
      distinct: ["userId"],
      take: 1000,
    });
    return new Set(rows.map((r) => r.userId));
  }

  function emitPresence(contacts: Set<string>, payload: Record<string, unknown>) {
    if (contacts.size === 0) return;
    io.to(Array.from(contacts, (id) => `user:${id}`)).emit("presence:update", payload);
  }

  io.on("connection", (socket) => {
    const userId: string = socket.data.userId;
    // Join user-specific room for notifications
    socket.join(`user:${userId}`);

    // Presence: označi korisnika online (prva konekcija → broadcast).
    const prevCount = onlineUsers.get(userId) ?? 0;
    onlineUsers.set(userId, prevCount + 1);

    // Direktan upit za status određenog korisnika (socket je možda već bio konektovan).
    // Handler se registruje odmah, pre await-a, da upit klijenta ne bude izgubljen.
    let contacts = new Set<string>();
    const contactsReady = loadContacts(userId)
      .then((c) => {
        contacts = c;
      })
      .catch((err) => console.error("[socket] presence contacts", err));

    socket.on("presence:get", async (targetId: unknown) => {
      if (typeof targetId !== "string" || targetId.length > 64) return;
      await contactsReady;
      if (!contacts.has(targetId)) {
        // Razgovor je možda nastao posle konekcije: proveri u bazi.
        const shared = await socketDb.conversationParticipant
          .findFirst({
            where: {
              userId: targetId,
              conversation: { participants: { some: { userId } } },
            },
            select: { userId: true },
          })
          .catch(() => null);
        if (!shared) return;
        contacts.add(targetId);
      }
      socket.emit("presence:update", {
        userId: targetId,
        online: (onlineUsers.get(targetId) ?? 0) > 0,
      });
    });

    // Bez await-a ovde: ostali handleri (join-conversation, disconnect) moraju
    // biti registrovani sinhrono, inače se rani događaji klijenta gube.
    void contactsReady.then(() => {
      if (prevCount === 0) emitPresence(contacts, { userId, online: true });
      // Trenutno online sagovornici za ovaj socket (init).
      socket.emit(
        "presence:init",
        Array.from(contacts).filter((id) => (onlineUsers.get(id) ?? 0) > 0),
      );
    });

    socket.on("join-conversation", async (conversationId: unknown) => {
      // Payload dolazi od klijenta: proveri tip pre upita u bazu.
      if (typeof conversationId !== "string" || conversationId.length > 64) return;
      try {
        // Verify user is participant before allowing room join
        const participant = await socketDb.conversationParticipant.findUnique({
          where: {
            conversationId_userId: { conversationId, userId: socket.data.userId },
          },
          select: { userId: true },
        });
        if (participant) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch (err) {
        console.error("[socket] join-conversation", err);
      }
    });

    socket.on("leave-conversation", (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on("typing", (data: { conversationId?: unknown } | undefined) => {
      // Emituj samo u sobu u koju je socket ušao (join-conversation proverava učešće).
      if (typeof data?.conversationId !== "string") return;
      const room = `conversation:${data.conversationId}`;
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit("typing", {
        userId: socket.data.userId,
        userName: socket.data.userName,
      });
    });

    socket.on("disconnect", async () => {
      const count = (onlineUsers.get(userId) ?? 1) - 1;
      if (count > 0) {
        onlineUsers.set(userId, count);
        return;
      }
      // Poslednja konekcija — korisnik je sad offline.
      onlineUsers.delete(userId);
      const lastSeenAt = new Date();
      await socketDb.user
        .update({ where: { id: userId }, data: { lastActiveAt: lastSeenAt } })
        .catch(() => {});
      // Korisnik se možda ponovo povezao dok je upis trajao (npr. refresh):
      // tada bi zakasneli "offline" pregazio tačan "online" kod sagovornika.
      if ((onlineUsers.get(userId) ?? 0) > 0) return;
      emitPresence(contacts, {
        userId,
        online: false,
        lastSeenAt: lastSeenAt.toISOString(),
      });
    });
  });

  httpServer.listen(port, () => {
    startMediaWorker();
    // Obezbedi referentni katalog (žanrovi/instrumenti/škole) — bitno na svežoj
    // produkcionoj bazi gde je pokrenut samo `migrate deploy`, bez seed-a.
    ensureReferenceData(socketDb).catch((err) =>
      console.error("[seed-reference] greška pri obezbeđivanju kataloga:", err),
    );
    // Jednokratni demo seed na produkciji — upali SEED_DEMO=true u env-u, restartuj,
    // pa ugasi. Idempotentno (preskače postojeće), pa je bezbedno i ako ostane uključeno.
    if (process.env.SEED_DEMO === "true") {
      seedDemoAll(socketDb)
        .then((r) => console.log("[seed-demo] gotovo", r))
        .catch((err) => console.error("[seed-demo] greška:", err));
    }
    // Brisanje demo profila: upali UNSEED_DEMO=true, restartuj, pa ugasi.
    if (process.env.UNSEED_DEMO === "true") {
      // Isto brisanje kao `pnpm unseed:demo`: prvo zavisni redovi, pa nalozi
      // (samo deleteMany nad korisnicima puca na stranim ključevima).
      unseedDemo(socketDb)
        .then((n) => console.log(`[unseed-demo] obrisano ${n} demo naloga`))
        .catch((err) => console.error("[unseed-demo] greška:", err));
    }
  });
});
