"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreSheet } from "@/components/layout/more-sheet";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { bottomTabItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

export function BottomTabBar() {
  const pathname = usePathname();
  const unread = useUnreadMessages();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <nav className="flex items-center justify-around h-14">
        {bottomTabItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const showBadge = Boolean(item.badge) && unread > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-1",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span className="relative">
                <item.icon className="h-5 w-5" />
                {showBadge && (
                  <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ring-card animate-in zoom-in duration-200">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </span>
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
