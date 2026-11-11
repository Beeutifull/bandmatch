"use client";

import { LogOut, PanelLeftClose, PanelLeftOpen, Settings, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import { NotificationBell } from "@/components/layout/notification-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useSidebar } from "@/hooks/use-sidebar";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { getPrimaryNavItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

const secondaryItems = [
  { href: "__profile__", label: "Moj profil", icon: User },
  { href: "/podesavanja", label: "Podešavanja", icon: Settings },
];

export function Sidebar() {
  const { collapsed, toggle } = useSidebar();
  const pathname = usePathname();
  const { data: session } = useSession();
  const navItems = getPrimaryNavItems(Boolean(session?.user?.isAdmin));
  const unread = useUnreadMessages();
  const asideRef = useRef<HTMLElement>(null);

  // Kad je sidebar proširen, klik van njega ga skuplja (desktop overlay ponašanje).
  useEffect(() => {
    if (collapsed) return;
    const onPointerDown = (e: PointerEvent) => {
      // samo na desktopu (sidebar je sakriven ispod lg)
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      if (asideRef.current && !asideRef.current.contains(e.target as Node)) {
        toggle();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [collapsed, toggle]);

  function resolveHref(href: string) {
    // Dok sesija ne stigne nemamo id korisnika. Privremeno vodimo na dashboard:
    // sirovi "__profile__" je relativna adresa koju Next unapred učitava i
    // dobija 404 na svakoj stranici.
    if (href === "__profile__") {
      return session?.user?.id ? `/profil/${session.user.id}` : "/dashboard";
    }
    return href;
  }

  function isActive(href: string) {
    const resolved = resolveHref(href);
    return pathname === resolved || pathname.startsWith(resolved + "/");
  }

  return (
    <aside
      ref={asideRef}
      className={cn(
        "hidden lg:flex flex-col fixed top-0 left-0 h-screen border-r border-border bg-card/50 backdrop-blur-sm z-50 transition-[width] duration-300 ease-in-out",
        collapsed ? "w-16" : "w-60",
      )}
    >
      {/* Logo + collapse toggle */}
      <div className="flex items-center h-14 border-b border-border shrink-0">
        {collapsed ? (
          <button
            onClick={toggle}
            className="flex items-center justify-center w-full h-full text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
            title="Proširi sidebar"
          >
            <PanelLeftOpen className="h-5 w-5" />
          </button>
        ) : (
          <div className="flex items-center justify-between w-full px-4">
            <Link href="/dashboard" className="flex items-center gap-2">
              <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" fill="none">
                <rect width="28" height="28" rx="7" fill="url(#sidebar-logo)" />
                <path
                  d="M9 20V13l5-3.5 5 3.5v7"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
                <defs>
                  <linearGradient id="sidebar-logo" x1="0" y1="0" x2="28" y2="28">
                    <stop stopColor="#9d44cc" />
                    <stop offset="1" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="text-lg font-bold whitespace-nowrap">BandMatch</span>
            </Link>
            <button
              onClick={toggle}
              className="flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
              title="Skupi sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Primary nav */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
        {navItems.map((item) => {
          const showBadge = Boolean(item.badge) && unread > 0;
          const badgeText = unread > 9 ? "9+" : String(unread);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
              title={collapsed ? item.label : undefined}
            >
              <span className="relative shrink-0">
                <item.icon className="h-5 w-5" />
                {showBadge && collapsed && (
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-card animate-in zoom-in duration-200">
                    {badgeText}
                  </span>
                )}
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {showBadge && !collapsed && (
                <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center tabular-nums animate-in zoom-in duration-200">
                  {badgeText}
                </span>
              )}
            </Link>
          );
        })}

        <div className="my-3 border-t border-border" />

        {secondaryItems.map((item) => {
          const href = resolveHref(item.href);
          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-border px-2 py-3 space-y-1">
        <div className={cn("flex items-center gap-2 px-3 py-1", collapsed ? "justify-center" : "")}>
          <NotificationBell />
          {!collapsed && <ThemeToggle />}
        </div>
        {collapsed && (
          <div className="flex items-center justify-center px-3 py-1">
            <ThemeToggle />
          </div>
        )}

        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors w-full cursor-pointer"
          title={collapsed ? "Odjavi se" : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Odjavi se</span>}
        </button>
      </div>
    </aside>
  );
}
