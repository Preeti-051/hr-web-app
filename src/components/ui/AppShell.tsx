"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarDays,
  Receipt,
  FolderLock,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth";
import { CommandPalette } from "@/components/ui/CommandPalette";

interface NavItem {
  href: string;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", badge: "Live", icon: LayoutDashboard },
  { href: "/people", label: "People", badge: "Dir", icon: Users },
  { href: "/attendance", label: "Attendance", badge: "Shift", icon: Clock },
  { href: "/leave", label: "Leave & Holidays", icon: CalendarDays },
  { href: "/payroll", label: "Payroll & PDF", icon: Receipt },
  { href: "/documents", label: "Document Vault", icon: FolderLock },
  {
    href: "/settings",
    label: "Settings & Audit",
    badge: "Admin",
    icon: Settings,
    roles: ["SUPER_ADMIN", "HR_MANAGER"],
  },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role)
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const roleBadge = user.role.replace(/_/g, " ");

  return (
    <div className="min-h-screen flex bg-[#EAF0F7] text-[#062654]">
      {/* Desktop Pill-Style Left Rail (Medora Reference) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 px-4 py-5 justify-between">
        <div>
          <div className="flex items-center gap-2.5 px-2 mb-6">
            <div className="h-8 w-8 rounded-xl bg-[#062654] flex items-center justify-center text-white font-bold text-sm shadow-xs">
              V
            </div>
            <div>
              <span className="font-semibold text-base tracking-tight text-[#062654] block leading-none">
                vellum.
              </span>
              <span className="text-[10px] font-medium text-[#3E587A]">
                People Telemetry
              </span>
            </div>
          </div>

          <nav className="space-y-2">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-full px-4 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#2265A2] text-white shadow-sm"
                      : "bg-[#FFFFFF]/85 text-[#3E587A] border border-[#D4E0EE] hover:bg-[#FFFFFF] hover:text-[#062654] hover:border-[#7FADE0]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#EAF0F7] text-[#2265A2]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom-Left Live Shift / User Card (Medora Reference) */}
        <div className="rounded-[20px] border border-[#D4E0EE] bg-[#FFFFFF] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EE] px-2.5 py-0.5 text-[10px] font-semibold text-[#156947]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#156947] animate-pulse" />
              Active · Live
            </span>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="text-[#768CA8] hover:text-[#062654] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#062654] truncate">{user.name}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2265A2] mt-0.5">
              {roleBadge}
            </p>
          </div>
          <Link
            href="/attendance"
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#D4E0EE] bg-[#EAF0F7]/70 px-3 py-1.5 text-[11px] font-semibold text-[#062654] hover:bg-[#EAF0F7] transition-colors"
          >
            Open Shift Log <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between bg-[#EAF0F7]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-full p-2 bg-white border border-[#D4E0EE] text-[#062654]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <CommandPalette role={user.role} />
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#D4E0EE] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#3E587A]">
              <span className="h-2 w-2 rounded-full bg-[#7FADE0]" />
              {user.email}
            </span>
            <button
              onClick={handleLogout}
              className="lg:hidden rounded-full p-2 bg-white border border-[#D4E0EE] text-[#3E587A]"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pb-8 pt-2 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Over Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#062654]/30 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 bg-[#EAF0F7] h-full border-r border-[#D4E0EE] flex flex-col p-4">
            <div className="flex items-center justify-between mb-6">
              <span className="font-semibold text-base text-[#062654]">vellum.</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-[#3E587A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-2 flex-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-xs font-semibold ${
                      active
                        ? "bg-[#2265A2] text-white"
                        : "bg-white text-[#3E587A]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-20 flex lg:hidden border-t border-[#D4E0EE] bg-[#FFFFFF]/95 backdrop-blur-sm px-2 py-1.5 justify-around">
        {visibleItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${
                active ? "text-[#2265A2]" : "text-[#3E587A]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
