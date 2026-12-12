"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { getPageTitle } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";

export function AppHeader() {
  const pathname = usePathname();
  const { openMobile, setOpenMobile } = useSidebar();

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-outline bg-surface px-4 min-[1024px]:px-6">
      <Button
        variant="ghost"
        size="icon-lg"
        className="text-secondary min-[1024px]:hidden"
        aria-label="Menu"
        aria-expanded={openMobile}
        onClick={() => setOpenMobile(true)}
      >
        <Menu aria-hidden strokeWidth={1.75} />
      </Button>
      <h1 className="min-w-0 flex-1 truncate text-2xl leading-8 font-semibold text-on-surface">
        {getPageTitle(pathname)}
      </h1>
      <div className="flex shrink-0 items-center gap-3">
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-full bg-primary-container text-xs leading-4 font-medium text-primary"
        >
          KS
        </span>
        <span className="hidden text-sm leading-5 text-on-surface min-[640px]:inline">
          Kira Sokolova
        </span>
        <Link
          href="/login"
          className="inline-flex h-9 items-center rounded-sm px-2 text-sm leading-5 text-secondary transition-colors hover:bg-neutral"
        >
          Log out
        </Link>
      </div>
    </header>
  );
}
