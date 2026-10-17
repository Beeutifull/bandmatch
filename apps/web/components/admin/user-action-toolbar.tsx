import { warnUser, banUser, unbanUser } from "@/actions/admin/users";
import { AdminActionButton } from "./admin-action-button";

export function UserActionToolbar({ userId, isBanned }: { userId: string; isBanned: boolean }) {
  async function handleWarn(reason: string) {
    "use server";
    await warnUser({ userId, reason });
  }
  async function handleBan(reason: string) {
    "use server";
    await banUser({ userId, reason });
  }
  async function handleUnban(_reason: string) {
    "use server";
    await unbanUser({ userId });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <AdminActionButton
        label="Upozori"
        variant="outline"
        confirmTitle="Upozori korisnika"
        confirmDescription="Korisnik dobija upozorenje u aplikaciji."
        onConfirm={handleWarn}
      />
      {isBanned ? (
        <AdminActionButton
          label="Skini ban"
          variant="default"
          requireReason={false}
          confirmTitle="Skini ban"
          confirmDescription="Korisnik može ponovo da se prijavi."
          onConfirm={handleUnban}
        />
      ) : (
        <AdminActionButton
          label="Banuj"
          variant="destructive"
          confirmTitle="Banuj korisnika"
          confirmDescription="Korisnik gubi pristup i uklanja se iz svih bendova (gde je jedini admin, admin postaje drugi član, a bend bez drugih članova se briše). Njegovi događaji se otkazuju. Ban se kasnije može skinuti."
          onConfirm={handleBan}
        />
      )}
    </div>
  );
}
