"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  ScrollText,
  UserMinus,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";

import { useSidebar } from "@/components/ui/sidebar";
import { isNavItemActive } from "@/components/layout/navigation";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/onboarding", label: "Onboarding", icon: UserPlus },
  { href: "/leaves", label: "Leave", icon: CalendarDays },
  { href: "/leaves/calendar", label: "Calendar", icon: CalendarRange },
  { href: "/offboarding", label: "Offboarding", icon: UserMinus },
  { href: "/audit", label: "Audit log", icon: ScrollText },
];

export function AppNav() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Sections" className="px-2">
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpenMobile(false)}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-sm px-2 text-sm leading-5 text-secondary transition-colors hover:bg-neutral",
                  active &&
                    "bg-primary-container text-primary hover:bg-primary-container",
                )}
              >
                <Icon aria-hidden size={16} strokeWidth={1.75} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
