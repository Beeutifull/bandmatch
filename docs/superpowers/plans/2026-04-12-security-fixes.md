# Security & Code Quality Fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all 11 critical and important issues identified by code review — security, correctness, and performance.

**Architecture:** Targeted fixes to existing files. No new models or UI changes. Each task is independent and can be implemented in any order.

**Tech Stack:** Next.js 15, Prisma 7, Socket.io, Auth.js v5

---

## Task 1: Auth Check in getMessages

**File:** `apps/web/actions/messages.ts`
**Issue:** Users can read any conversation by guessing conversation ID. Authorization relies on a side-effect (update throwing).

- [ ] **Step 1: Add explicit participant check before fetching messages**

In `getMessages()`, BEFORE the `db.message.findMany` call, add:

```typescript
// Verify user is participant
const participant = await db.conversationParticipant.findUnique({
  where: {
    conversationId_userId: { conversationId, userId: session.user.id },
  },
});
if (!participant) throw new Error("Not a participant");
```

- [ ] **Step 2: Commit**
```bash
git commit -m "security: add authorization check in getMessages"
```

---

## Task 2: Restrict Socket.io CORS

**File:** `apps/web/custom-server.ts`
**Issue:** `origin: "*"` allows cross-site WebSocket hijacking.

- [ ] **Step 1: Replace wildcard CORS with app URL**

Change:
```typescript
cors: { origin: "*", methods: ["GET", "POST"] },
```
To:
```typescript
cors: {
  origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  methods: ["GET", "POST"],
  credentials: true,
},
```

- [ ] **Step 2: Fix JWT salt for HTTPS (Issue #9 combined)**

In the auth middleware, change hardcoded salt to dynamic:
```typescript
const isSecure = !!parseCookie(cookies, "__Secure-authjs.session-token");
const sessionToken = isSecure
  ? parseCookie(cookies, "__Secure-authjs.session-token")
  : parseCookie(cookies, "authjs.session-token");

if (!sessionToken) return next(new Error("No session"));

const decoded = await decode({
  token: sessionToken,
  secret: process.env.AUTH_SECRET!,
  salt: isSecure ? "__Secure-authjs.session-token" : "authjs.session-token",
});
```

- [ ] **Step 3: Commit**
```bash
git commit -m "security: restrict Socket.io CORS and fix JWT salt for HTTPS"
```

---

## Task 3: Rate Limiting

**Files:**
- Create: `apps/web/lib/rate-limit.ts`
- Modify: `apps/web/actions/auth.ts` (login via client signIn, but register action)
- Modify: `apps/web/app/api/upload/route.ts`
- Modify: `apps/web/actions/messages.ts`

**Issue:** No rate limiting anywhere — brute force, spam, disk fill attacks possible.

- [ ] **Step 1: Create simple in-memory rate limiter**

Create `apps/web/lib/rate-limit.ts`:

```typescript
const requests = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): { success: boolean; remaining: number } {
  const now = Date.now();
  const entry = requests.get(key);

  if (!entry || now > entry.resetAt) {
    requests.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0 };
  }

  entry.count++;
  return { success: true, remaining: limit - entry.count };
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of requests) {
    if (now > entry.resetAt) requests.delete(key);
  }
}, 5 * 60 * 1000);
```

- [ ] **Step 2: Add rate limiting to register action**

In `actions/auth.ts`, at the top of `register()`:
```typescript
import { rateLimit } from "@/lib/rate-limit";

// Rate limit: 5 registrations per IP per 15 minutes
// Since we don't have IP in server actions, use email as key
const { success } = rateLimit(`register:${raw.email}`, 5, 15 * 60 * 1000);
if (!success) return { error: "Previše pokušaja. Sačekajte 15 minuta." };
```

- [ ] **Step 3: Add rate limiting to upload route**

In `app/api/upload/route.ts`, after auth check:
```typescript
import { rateLimit } from "@/lib/rate-limit";

const { success } = rateLimit(`upload:${session.user.id}`, 20, 60 * 1000);
if (!success) {
  return NextResponse.json({ error: "Previše upload-a. Sačekajte minut." }, { status: 429 });
}
```

- [ ] **Step 4: Add rate limiting to sendMessage**

In `actions/messages.ts`, at the top of `sendMessage()`:
```typescript
import { rateLimit } from "@/lib/rate-limit";

const { success } = rateLimit(`msg:${session.user.id}`, 30, 60 * 1000);
if (!success) throw new Error("Previše poruka. Sačekajte minut.");
```

- [ ] **Step 5: Commit**
```bash
git commit -m "security: add rate limiting to auth, upload, and messaging"
```

---

## Task 4: Escape HTML in Email Notifications

**File:** `apps/web/actions/notifications.ts`
**Issue:** User-controlled content (name, message body) interpolated directly into HTML.

- [ ] **Step 1: Add HTML escape function and use it**

Add escape function at the top of the file:
```typescript
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
```

Then update the email sending:
```typescript
await sendNotificationEmail(
  user.email,
  escapeHtml(title),
  `<p>Zdravo ${escapeHtml(user.name)},</p><p>${escapeHtml(body)}</p>${
    link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${encodeURI(link)}">Pogledaj</a></p>` : ""
  }`
);
```

- [ ] **Step 2: Commit**
```bash
git commit -m "security: escape HTML in notification emails to prevent XSS"
```

---

## Task 5: Fix lastActiveAt Update Target

**File:** `apps/web/actions/profile.ts`
**Issue:** `getPublicProfile` updates viewed user's lastActiveAt instead of viewer's.

- [ ] **Step 1: Remove the incorrect update**

In `getPublicProfile()`, delete these lines:
```typescript
await db.user.update({
  where: { id: userId },
  data: { lastActiveAt: new Date() },
});
```

The `lastActiveAt` should only be updated on actual user actions (sending message, creating event, editing profile, etc.), not on being viewed.

- [ ] **Step 2: Commit**
```bash
git commit -m "fix: remove incorrect lastActiveAt update from getPublicProfile"
```

---

## Task 6: Fix Band Search Geo-Filtering

**File:** `apps/web/actions/search.ts`
**Issue:** Geo-filter applied after pagination gives wrong counts.

- [ ] **Step 1: Mirror musician search pattern for bands**

In `searchBands()`, when geo-filtering is active, fetch all results first then paginate in JS:

```typescript
// If geo search, fetch all and filter in JS
if (latitude && longitude && maxDistance) {
  const allResults = await db.band.findMany({
    where,
    include: { /* same includes */ },
    orderBy: { createdAt: "desc" },
  });

  const filtered = allResults.filter((r) => {
    if (!r.latitude || !r.longitude) return false;
    return haversine(latitude, longitude, r.latitude, r.longitude) <= maxDistance;
  });

  const total = filtered.length;
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  return { results: paged, total, page, totalPages: Math.ceil(total / perPage) };
}

// Otherwise, use DB pagination
const [results, total] = await Promise.all([
  db.band.findMany({ where, include: { /* ... */ }, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage }),
  db.band.count({ where }),
]);

return { results, total, page, totalPages: Math.ceil(total / perPage) };
```

- [ ] **Step 2: Commit**
```bash
git commit -m "fix: correct band search geo-filtering with proper pagination"
```

---

## Task 7: Add Limits to Matching Queries

**File:** `apps/web/lib/matching.ts`
**Issue:** Loads ALL bands/musicians into memory with no limit.

- [ ] **Step 1: Add where clause to limit matching scope**

In `getMatchesForMusician()`, filter bands by same city or nearby cities:
```typescript
const bands = await db.band.findMany({
  where: musician.city ? {
    OR: [
      { city: { equals: musician.city, mode: "insensitive" } },
      { city: { not: musician.city } }, // still include others but limit total
    ],
  } : undefined,
  include: { genres: true, instrumentNeeds: true, members: true },
  take: 200, // reasonable cap
});
```

Actually simpler — just add a `take: 200` to both queries:
```typescript
const bands = await db.band.findMany({
  include: { genres: true, instrumentNeeds: true, members: true },
  take: 200,
});
```

Same for `getMatchesForBand`:
```typescript
const musicians = await db.musicianProfile.findMany({
  include: { user: { select: { id: true } }, instruments: true, genres: true },
  take: 200,
});
```

- [ ] **Step 2: Commit**
```bash
git commit -m "perf: add limit to matching queries to prevent memory issues"
```

---

## Task 8: Fix Dashboard Unread Count

**File:** `apps/web/app/(app)/dashboard/page.tsx`
**Issue:** Uses single lastReadAt across all conversations.

- [ ] **Step 1: Replace with per-conversation unread count**

Replace the current unread count logic with:
```typescript
// Get conversations where user is participant
const conversations = await db.conversationParticipant.findMany({
  where: { userId: session.user.id },
  select: { conversationId: true, lastReadAt: true },
});

// Count unread messages across all conversations
let unreadCount = 0;
for (const conv of conversations) {
  const count = await db.message.count({
    where: {
      conversationId: conv.conversationId,
      senderId: { not: session.user.id },
      createdAt: { gt: conv.lastReadAt ?? new Date(0) },
    },
  });
  unreadCount += count;
}
```

Or more efficiently as a single query:
```typescript
const unreadCount = conversations.length > 0
  ? (await Promise.all(
      conversations.map((conv) =>
        db.message.count({
          where: {
            conversationId: conv.conversationId,
            senderId: { not: session.user.id },
            createdAt: { gt: conv.lastReadAt ?? new Date(0) },
          },
        })
      )
    )).reduce((sum, count) => sum + count, 0)
  : 0;
```

- [ ] **Step 2: Commit**
```bash
git commit -m "fix: correct unread message count to use per-conversation lastReadAt"
```

---

## Task 9: Remove Per-Request DB Query in JWT Callback

**File:** `apps/web/lib/auth.ts`
**Issue:** JWT callback queries database on every authenticated request.

- [ ] **Step 1: Only set id from initial sign-in, remove DB query**

Replace the jwt callback:
```typescript
async jwt({ token, user }) {
  if (user) {
    token.id = user.id!;
  }
  return token;
},
```

Remove the `if (token.email) { const dbUser = ... }` block entirely. The `id` is already set on initial sign-in and persists in the JWT.

- [ ] **Step 2: Commit**
```bash
git commit -m "perf: remove per-request DB query from JWT callback"
```

---

## Task 10: Validate Avatar URL

**File:** `apps/web/actions/profile.ts`
**Issue:** `updateAvatar` accepts any string as image URL.

- [ ] **Step 1: Validate that URL is from our upload endpoint**

```typescript
export async function updateAvatar(imageUrl: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // Only allow URLs from our upload endpoint
  if (!imageUrl.startsWith("/api/uploads/")) {
    throw new Error("Nevažeća URL adresa slike");
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { image: imageUrl },
  });
  revalidatePath("/profil");
}
```

- [ ] **Step 2: Commit**
```bash
git commit -m "security: validate avatar URL to only allow internal uploads"
```

---

## Task 11: Wrap saveMedia in Transaction

**File:** `apps/web/actions/profile.ts`
**Issue:** `deleteMany` + `createMany` not atomic — media can be lost on failure.

- [ ] **Step 1: Wrap in Prisma transaction**

```typescript
export async function saveMedia(files: Array<{url: string; title: string; type: "AUDIO" | "VIDEO" | "IMAGE"}>) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await db.$transaction(async (tx) => {
    await tx.media.deleteMany({ where: { userId: session.user.id } });
    if (files.length > 0) {
      await tx.media.createMany({
        data: files.map((f, i) => ({
          userId: session.user.id,
          type: f.type,
          url: f.url,
          title: f.title,
          sortOrder: i,
        })),
      });
    }
  });

  revalidatePath("/profil");
}
```

- [ ] **Step 2: Commit**
```bash
git commit -m "fix: wrap saveMedia in transaction to prevent data loss"
```

---

## Post-Fix Checklist

- [ ] Run `npx tsc --noEmit` — zero type errors
- [ ] Test login/register still works
- [ ] Test messaging works
- [ ] Test file upload works
- [ ] Test search works
- [ ] Push to GitHub
