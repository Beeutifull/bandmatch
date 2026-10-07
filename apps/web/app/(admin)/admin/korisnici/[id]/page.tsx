import { notFound } from "next/navigation";
import { UserTabs } from "@/components/admin/user-tabs";
import { UserAvatar } from "@/components/shared/user-avatar";
import { requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UserDetailPage({ params }: PageProps) {
  await requireSuperAdmin();
  const { id } = await params;
  const user = await db.user.findUnique({
    where: { id },
    include: { musicianProfile: true },
  });
  if (!user) notFound();

  return (
    <div>
      <div className="flex items-start gap-4 mb-6">
        <UserAvatar name={user.name} image={user.image} className="h-16 w-16 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">
            {user.name}
            {user.isAdmin && <span className="text-sm text-blue-500 ml-2">(admin)</span>}
          </h1>
          <p className="text-sm text-muted-foreground break-all">{user.email}</p>
          {user.musicianProfile ? (
            <p className="text-xs mt-1 line-clamp-2">
              {user.musicianProfile.city}
              {user.musicianProfile.bio && <> · {user.musicianProfile.bio.slice(0, 100)}…</>}
            </p>
          ) : null}
          {user.bannedAt ? (
            <p className="text-red-500 text-sm mt-1">Banovan: {user.bannedReason}</p>
          ) : null}
          {user.warningCount > 0 ? (
            <p className="text-yellow-500 text-sm mt-1">Upozorenja: {user.warningCount}</p>
          ) : null}
        </div>
      </div>
      <UserTabs userId={user.id} />
    </div>
  );
}
