"use client";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider
        open
        onOpenChange={() => undefined}
        className="bg-neutral"
      >
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-4 min-[1024px]:px-6 min-[1024px]:py-6">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
