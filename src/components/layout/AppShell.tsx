"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useGlobalPerson } from "@/hooks/useGlobalPerson";
import { usePendingCount } from "@/hooks/usePendingCount";
import { CommandPalette } from "./CommandPalette";
import { MobileTabBar, MobileTopBar, MoreSheet } from "./MobileNav";
import { Sidebar } from "./Sidebar";
import { useSidebarCollapsed } from "./useSidebarCollapsed";

/**
 * App frame: sidebar on desktop (lg+), top bar + bottom tabs on phones and tablets.
 * Whose data is shown ("Casa" or one person) is chosen here and applies to every page.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const pendingCount = usePendingCount(pathname);
  const { people, personId, setPersonId } = useGlobalPerson();
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const sidebar = useSidebarCollapsed();

  // biome-ignore lint/correctness/useExhaustiveDependencies: close the sheet on every navigation
  useEffect(() => setMoreOpen(false), [pathname]);

  const closeMore = useCallback(() => setMoreOpen(false), []);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        pathname={pathname}
        pendingCount={pendingCount}
        people={people}
        personId={personId}
        onPersonChange={setPersonId}
        onOpenSearch={() => setSearchOpen(true)}
        collapsed={sidebar.collapsed}
        onToggleCollapsed={sidebar.toggle}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar people={people} personId={personId} onPersonChange={setPersonId} />
        {/* Keeps content out of the notch in landscape (insets are 0 elsewhere). */}
        <div className="pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
          <main className="mx-auto w-full max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 md:px-8 md:pt-7 lg:px-10 lg:pb-12">
            {children}
          </main>
        </div>
      </div>
      <MoreSheet open={moreOpen} pathname={pathname} onClose={closeMore} />
      <MobileTabBar
        pathname={pathname}
        pendingCount={pendingCount}
        moreOpen={moreOpen}
        onToggleMore={() => setMoreOpen((o) => !o)}
      />
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
