import { db } from "@/lib/db";
import { PUBLIC_USER_SELECT } from "@/lib/db-selects";

// Namerno van "use server" fajla: kao server akcija bila bi javni endpoint, a
// vraćala je cele User redove (passwordHash, email, privatni telefon).
export function getSavedProfiles(userId: string) {
  return db.savedProfile.findMany({
    where: { saverId: userId, saved: { bannedAt: null } },
    select: {
      saved: {
        select: {
          ...PUBLIC_USER_SELECT,
          musicianProfile: {
            select: {
              city: true,
              genres: { select: { genreId: true, genre: { select: { name: true } } } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}
