import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export type UserListFilter = "all" | "active" | "warned" | "banned";

export interface UserListFilters {
  filter?: UserListFilter;
  search?: string;
  page?: number;
}

const USERS_PAGE_SIZE = 25;

export async function listAdminUsers(filters: UserListFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const where: Prisma.UserWhereInput = {};
  switch (filters.filter) {
    case "banned":
      where.bannedAt = { not: null };
      break;
    case "warned":
      where.warningCount = { gt: 0 };
      where.bannedAt = null;
      break;
    case "active":
      where.bannedAt = null;
      break;
    default:
      break;
  }
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { email: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        isAdmin: true,
        staffSchool: { select: { name: true } },
        bannedAt: true,
        warningCount: true,
        createdAt: true,
        lastActiveAt: true,
        musicianProfile: { select: { city: true } },
      },
      orderBy: { lastActiveAt: "desc" },
      skip: (page - 1) * USERS_PAGE_SIZE,
      take: USERS_PAGE_SIZE,
    }),
    db.user.count({ where }),
  ]);

  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)) };
}
