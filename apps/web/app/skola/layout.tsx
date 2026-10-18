import { BottomTabBar } from "@/components/layout/bottom-tab-bar";
import { PublicHeader } from "@/components/layout/public-header";
import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";

/**
 * Stranica škole je javna (link iz Instagram biografije škole), ali prijavljen
 * korisnik i dalje vidi navigaciju aplikacije, kao na ostalim stranicama.
 */
export default async function SchoolLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (session?.user) {
    return (
      <>
        <Sidebar />
        <div className="lg:pl-16 min-h-screen transition-[padding] duration-300">
          <div className="px-4 sm:px-6 lg:px-10 pt-4 pb-20 lg:pb-6">{children}</div>
        </div>
        <BottomTabBar />
      </>
    );
  }

  return (
    <>
      <PublicHeader />
      <div className="px-4 sm:px-6 lg:px-10 pt-6 pb-12">{children}</div>
    </>
  );
}
