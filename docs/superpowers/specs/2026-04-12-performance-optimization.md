# BandMatch Performance Optimization — Analysis & Plan

## Current State (Dev Mode + Neon Serverless)

- **LCP:** 524ms (good, text-based)
- **CLS:** 0.00 (perfect)
- **TTFB:** 457ms (87% of LCP — main bottleneck)
- **Network chain:** 1,128ms (Socket.io polling + auth + fonts)

## Problem Areas

### 1. Database (BIGGEST impact)

| Problem | Why it's slow | Impact |
|---|---|---|
| Neon serverless over HTTP | Every query = HTTP request to Frankfurt | 100-200ms PER QUERY |
| Dashboard runs 6+ queries serially | user, matching, matchProfiles, unreadCount, conversations, newInCity | 600-1200ms DB alone |
| No DB index on city | Search by city does full table scan | Slow search |
| No connection pooling | Each request opens new connection | Extra latency |

### 2. Server-side Rendering

| Problem | Why it's slow | Impact |
|---|---|---|
| Dev mode (tsx custom-server.ts) | Compiles pages on-demand, no cache | 300-500ms extra |
| Every navigation = full server render | App Router doesn't prefetch with custom server | Every click waits |
| No caching | cache: "no-store" on everything | Every request hits DB |

### 3. Frontend

| Problem | Why it's slow | Impact |
|---|---|---|
| Socket.io polling fallback | 3-4 HTTP requests before switching to WebSocket | ~1s on page load |
| Fonts without preload | Browser discovers them only when parsing CSS | 800ms delay |
| No prefetch on links | Nav link click waits for full page load | Noticeable pause |

### 4. Architecture

| Problem | Why it's slow | Impact |
|---|---|---|
| Serial DB queries | await one after another instead of Promise.all | Doubles DB time |
| Matching computed on every request | No cache — reads all bands every time | 200-400ms |
| All server actions are stateless | No in-memory cache between requests | Each request "forgets" |

---

## Quick Fixes (can do now)

### QF1: Socket.io transport — websocket only
**File:** `lib/socket-client.ts`
**Change:** Add `transports: ["websocket"]` to socket options
**Effect:** Eliminates 1s polling chain on page load

### QF2: Font preload
**File:** `app/layout.tsx`
**Change:** Add `<link rel="preload" as="font" ...>` for Inter font
**Effect:** Fonts load 800ms earlier

### QF3: Parallelize dashboard queries
**File:** `app/(app)/dashboard/page.tsx`
**Change:** Use `Promise.all` for independent queries instead of serial awaits
**Effect:** Dashboard 2-3x faster

### QF4: DB index on MusicianProfile.city
**File:** `prisma/schema.prisma`
**Change:** Add `@@index([city])` to MusicianProfile and Band models
**Effect:** Faster city-based search

### QF5: In-memory cache for genres/instruments
**File:** `actions/profile.ts` (getGenres, getInstruments)
**Change:** Cache results in memory for 5 minutes (they rarely change)
**Effect:** Removes 2 DB queries from every search page load

### QF6: Next.js build mode
**Command:** `next build && node custom-server.js`
**Effect:** All pages 2-3x faster (no on-demand compilation)

---

## Production Optimizations (for deployment)

### P1: Local PostgreSQL instead of Neon
**Effect:** 10-50x faster DB (0.5ms vs 100ms per query)
**How:** Install PostgreSQL on server, migrate data

### P2: Production build
**Command:** `next build` + `node custom-server.js`
**Effect:** 3-5x faster pages

### P3: Redis cache for matching results
**Effect:** Matching instant instead of 200-400ms
**How:** Cache match scores per user, invalidate on profile change

### P4: CDN for static files (Cloudflare)
**Effect:** Fonts, JS, CSS load from edge
**How:** Put Cloudflare in front of server

### P5: Next.js ISR (Incremental Static Regeneration)
**Effect:** Landing page, school page served as static HTML
**How:** Add `revalidate` to static pages

### P6: Database connection pooling
**Effect:** Reuse connections instead of opening new ones
**How:** PgBouncer or built-in Prisma pooling

---

## Metrics Targets

| Metric | Current (dev) | Target (prod) |
|---|---|---|
| LCP | 524ms | <200ms |
| TTFB | 457ms | <100ms |
| Page navigation | 1-2s | <300ms |
| Search with filters | 1-3s | <500ms |
| Dashboard load | 2-4s | <500ms |

---

*Created: 2026-04-12*
*Status: Analysis complete, quick fixes pending*
