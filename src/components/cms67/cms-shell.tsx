"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ExternalLink, LogOut, Menu, PanelLeft } from "lucide-react";

import { CmsCommandPalette } from "@/components/cms67/cms-command-palette";
import {
  CMS_NAV,
  CMS_NAV_GROUPS,
  isCmsNavActive,
} from "@/components/cms67/cms-nav";
import { CmsToastProvider } from "@/components/cms67/cms-toast";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AdminApiError } from "@/features/admin/api";
import { useAdminMe } from "@/features/admin/hooks";
import { cn } from "@/lib/utils";

function CmsNavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {CMS_NAV_GROUPS.map((group) => (
        <div key={group} className="space-y-1">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {group}
          </p>
          {CMS_NAV.filter((item) => item.group === group).map((item) => {
            const active = isCmsNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors",
                  active
                    ? "bg-brand/15 text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand-hover)_28%,transparent)]"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function CmsSidebarFooter({
  email,
  onLogout,
}: {
  email?: string | null;
  onLogout: () => void;
}) {
  return (
    <div className="space-y-2 border-t border-border/80 p-3">
      <p className="truncate px-2 text-xs text-muted-foreground">
        {email ?? "Admin session"}
      </p>
      <Button variant="ghost" size="sm" className="w-full justify-start" asChild>
        <Link href="/">
          <ExternalLink className="size-3.5" aria-hidden="true" />
          View live site
        </Link>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-full justify-start"
        onClick={onLogout}
      >
        <LogOut className="size-3.5" aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );
}

export function CmsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/cms67" || pathname === "/cms67/";
  const me = useAdminMe();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isLogin) return;
    if (me.error instanceof AdminApiError && me.error.status === 401) {
      router.replace("/cms67");
    }
  }, [isLogin, me.error, router]);

  async function logout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
    });
    router.replace("/cms67");
  }

  if (isLogin) {
    return (
      <CmsToastProvider>
        <div className="flex min-h-screen flex-col bg-background text-foreground">
          <header className="flex items-center justify-between border-b border-border/80 px-4 py-3 sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-hover">
                FragBasic
              </p>
              <p className="text-sm font-semibold tracking-tight">Content CMS</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/">View live site</Link>
            </Button>
          </header>
          <main className="flex flex-1 items-center justify-center px-4 py-12">
            {children}
          </main>
        </div>
      </CmsToastProvider>
    );
  }

  return (
    <CmsToastProvider>
      <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[16.5rem_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col border-r border-border/80 bg-sidebar lg:flex">
          <div className="flex items-center gap-2 px-4 py-4">
            <div className="flex size-8 items-center justify-center rounded-md bg-brand/20 text-brand-hover">
              <PanelLeft className="size-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-hover">
                FragBasic
              </p>
              <p className="text-sm font-semibold tracking-tight">CMS</p>
            </div>
          </div>
          <Separator />
          <CmsNavLinks pathname={pathname} />
          <CmsSidebarFooter email={me.data?.email} onLogout={() => void logout()} />
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 py-3 backdrop-blur sm:px-6">
            <div className="flex items-center gap-2">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="lg:hidden"
                    aria-label="Open CMS navigation"
                  >
                    <Menu className="size-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-0">
                  <SheetHeader className="border-b border-border/80">
                    <SheetTitle>FragBasic CMS</SheetTitle>
                  </SheetHeader>
                  <CmsNavLinks
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                  <CmsSidebarFooter
                    email={me.data?.email}
                    onLogout={() => void logout()}
                  />
                </SheetContent>
              </Sheet>
              <div className="lg:hidden">
                <p className="text-sm font-semibold tracking-tight">CMS</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CmsCommandPalette />
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
                <Link href="/">View live site</Link>
              </Button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            {children}
          </main>
        </div>
      </div>
    </CmsToastProvider>
  );
}
