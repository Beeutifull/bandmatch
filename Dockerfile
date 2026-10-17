FROM node:22.12-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates curl python3 make g++ libvips-dev \
    && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /repo

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile --prod=false

COPY . .

RUN cd apps/web && pnpm prisma generate && pnpm prisma migrate deploy && pnpm build

EXPOSE 3000
ENV NODE_ENV=production
ENV PORT=3000
# Server komponente formatiraju vreme događaja, a createEvent parsira
# datetime-local unos ("2026-10-10T20:00") u vremenskoj zoni servera.
# Bez ovoga kontejner radi u UTC i događaj od 20:00 pomera se za 1-2 sata.
ENV TZ=Europe/Belgrade
WORKDIR /repo/apps/web

CMD ["pnpm", "exec", "tsx", "custom-server.ts"]
