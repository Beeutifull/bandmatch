import { redirect } from "next/navigation";
import { BottomTabBar } from "@/components/layout/bottom-tab-bar";
import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  return (
    <>
      <Sidebar />
      <div className="lg:pl-16 min-h-screen transition-[padding] duration-300">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20 lg:pb-6">
          {children}
        </div>
      </div>
      <BottomTabBar />
    </>
  );
}
