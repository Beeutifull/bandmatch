import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { UserTabs } from "@/components/admin/user-tabs";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UserDetailPage({ params }: PageProps) {
  const { id } = await params;
  const user = await db.user.findUnique({
    where: { id },
    include: { musicianProfile: true },
  });
  if (!user) notFound();

  return (
    <div>
      <div className="flex items-start gap-4 mb-6">
        {user.image ? (
          <Image src={user.image} alt="" width={64} height={64} className="rounded-full" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-secondary" />
        )}
        <div>
          <h1 className="text-2xl font-semibold">
            {user.name}
            {user.isAdmin && <span className="text-sm text-blue-500 ml-2">(admin)</span>}
          </h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          {user.musicianProfile ? (
            <p className="text-xs mt-1">
              {user.musicianProfile.city}
              {user.musicianProfile.bio && (
                <> · {user.musicianProfile.bio.slice(0, 100)}…</>
              )}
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
