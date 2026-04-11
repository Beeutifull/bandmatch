import { auth } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-muted-foreground">
        Dobrodošao, {session?.user?.name}! Dashboard je u izradi.
      </p>
    </div>
  );
}
