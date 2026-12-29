"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Palette,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { DeskflowLogo } from "@/components/brand/deskflow-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/types/database";

interface AdminShellProps {
  workspace: Pick<Workspace, "name" | "logo_url" | "brand_color" | "plan_tier" | "custom_subdomain">;
  userEmail?: string | null;
  demoMode?: boolean;
  children: React.ReactNode;
}

export function AdminShell({
  workspace,
  userEmail,
  demoMode = false,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const prefix = demoMode ? "/demo" : "/admin";
  const navItems = [
    { label: "Overview", href: prefix === "/demo" ? "/demo/admin" : "/admin", icon: LayoutDashboard },
    { label: "Invoices", href: demoMode ? "/demo/invoices" : "/admin/invoices", icon: FileText },
    { label: "Brand & Billing", href: demoMode ? "/demo/settings" : "/admin/settings", icon: Palette },
  ];

  const handleSignOut = async () => {
    if (demoMode) {
      router.push("/");
      return;
    }
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800">
        <Link href={demoMode ? "/demo/admin" : "/admin"} className="min-w-0">
          <DeskflowLogo
            name={workspace.name}
            logoUrl={workspace.logo_url}
            brandColor={workspace.brand_color}
          />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        <div className="px-2.5 pb-1.5 pt-2 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
          Workspace
        </div>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" &&
              item.href !== "/demo/admin" &&
              pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}

        <div className="px-2.5 pb-1.5 pt-6 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
          Client View
        </div>
        <Link
          href={demoMode ? "/demo/portal" : "/demo/portal"}
          target={demoMode ? undefined : "_blank"}
          className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100 transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <ExternalLink className="h-4 w-4 shrink-0" />
            {demoMode ? "Preview Portal" : "Sample Portal"}
          </span>
        </Link>
      </nav>

      <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5">
        <div className="flex items-center justify-between rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900 px-3 py-2">
          <div>
            <p className="text-[11px] font-medium text-zinc-900 dark:text-zinc-100 capitalize">
              {workspace.plan_tier} Plan
            </p>
            <p className="text-[10px] text-zinc-500 truncate max-w-[140px]">
              {workspace.custom_subdomain
                ? `${workspace.custom_subdomain}.deskflow.app`
                : "Default domain"}
            </p>
          </div>
          <Link
            href={demoMode ? "/demo/settings" : "/admin/settings"}
            className="text-[11px] font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Manage
          </Link>
        </div>

        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-zinc-500 truncate max-w-[155px]">
            {userEmail || (demoMode ? "demo@northstar.studio" : "Agency Owner")}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-500"
            onClick={handleSignOut}
            title={demoMode ? "Exit Demo" : "Sign out"}
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen bg-zinc-50/60 dark:bg-zinc-950 flex"
      style={{ ["--brand-color" as string]: workspace.brand_color || "#18181b" }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {demoMode && (
          <div className="flex items-center justify-center gap-2 border-b border-amber-200/80 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-1.5 text-xs text-amber-900 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>
              Interactive Demo Mode — changes stay in browser memory.{" "}
              <Link href="/signup" className="font-semibold underline underline-offset-2">
                Create a free workspace
              </Link>{" "}
              to connect Supabase, Paddle &amp; Resend.
            </span>
          </div>
        )}

        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Powered by{" "}
              <Link href="/" className="font-medium text-zinc-800 dark:text-zinc-200 hover:underline">
                Deskflow
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link href={demoMode ? "/demo/portal" : "/demo/portal"}>
                <ExternalLink className="h-3.5 w-3.5" />
                Client Portal View
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
