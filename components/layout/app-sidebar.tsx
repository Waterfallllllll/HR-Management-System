"use client";

import Link from "next/link";

import { AppNav } from "@/components/layout/app-nav";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="p-0">
        <Link
          href="/"
          onClick={() => setOpenMobile(false)}
          className="flex items-center gap-2 px-4 py-4"
        >
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-sm leading-5 font-semibold text-on-primary"
          >
            N
          </span>
          <span className="text-sm leading-5 font-semibold text-on-surface">
            Northwind HR
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <AppNav />
      </SidebarContent>
    </Sidebar>
  );
}
