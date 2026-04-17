"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreSheet } from "@/components/layout/more-sheet";
import { bottomTabItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <nav className="flex items-center justify-around h-14">
        {bottomTabItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-1",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        <div className="flex-1 flex justify-center">
          <MoreSheet />
        </div>
      </nav>
    </div>
  );
}
