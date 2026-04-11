import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  return <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</div>;
}
