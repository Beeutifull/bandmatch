import {
  Bookmark,
  Calendar,
  Guitar,
  LayoutDashboard,
  MessageCircle,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
}

export const primaryNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
  { href: "/sacuvano", label: "Sačuvano", icon: Bookmark },
  { href: "/bend", label: "Moji bendovi", icon: Guitar },
];

export const bottomTabItems: NavItem[] = [
  { href: "/dashboard", label: "Dash", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
];
