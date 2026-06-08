import { redirect } from "next/navigation";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { Separator } from "@/components/ui/separator";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DeleteSection } from "./delete-section";
import { EmailSection } from "./email-section";
import { NotificationsSection } from "./notifications-section";
import { PasswordSection } from "./password-section";

export default async function PodesavanjaPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true,
      pendingEmail: true,
      emailNotifications: true,
      passwordHash: true,
    },
  });

  if (!user) redirect("/prijava");

  const isCredentials = !!user.passwordHash;

  return (
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <div>
        <h1 className="text-3xl font-bold">Podešavanja</h1>
        <p className="text-muted-foreground mt-1">Upravljaj svojim nalogom i preferencijama.</p>
      </div>

      {isCredentials && <PasswordSection />}
      {isCredentials && <Separator />}

      <EmailSection currentEmail={user.email} pendingEmail={user.pendingEmail} />
      <Separator />

      <NotificationsSection initialValue={user.emailNotifications} />
      <Separator />

      {isCredentials && <DeleteSection />}
    </div>
  );
}
