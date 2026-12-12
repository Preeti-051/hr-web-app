"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Users,
  Clock,
  CalendarDays,
  Receipt,
  FolderLock,
  Settings,
  ArrowRight,
} from "lucide-react";

interface CommandItem {
  label: string;
  hint: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  hrOnly?: boolean;
}

const COMMANDS: CommandItem[] = [
  { label: "Dashboard", hint: "Bento telemetry & action inbox", href: "/", icon: LayoutDashboard },
  { label: "People Directory", hint: "Search staff & profiles", href: "/people", icon: Users },
  { label: "Attendance & Shifts", hint: "Clock-in, roster & corrections", href: "/attendance", icon: Clock },
  { label: "Leave & Holidays", hint: "Balances, apply & approvals", href: "/leave", icon: CalendarDays },
  { label: "Payroll & Payslips", hint: "Salary & PDF downloads", href: "/payroll", icon: Receipt },
  { label: "Document Vault", hint: "ID proofs & offer letters", href: "/documents", icon: FolderLock },
  { label: "Settings & Audit", hint: "Departments, quotas & logs", href: "/settings", icon: Settings, hrOnly: true },
];

export function CommandPalette({ role }: { role: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isHR = role === "SUPER_ADMIN" || role === "HR_MANAGER";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = COMMANDS.filter((c) => {
    if (c.hrOnly && !isHR) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q);
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden sm:inline-flex items-center gap-2.5 rounded-full border border-[#D4E0EE] bg-[#FFFFFF] px-4 py-1.5 text-xs text-[#3E587A] hover:border-[#7FADE0] hover:text-[#062654] transition-all shadow-xs"
      >
        <Search className="h-3.5 w-3.5 text-[#2265A2]" />
        <span>Quick jump...</span>
        <kbd className="rounded-full bg-[#EAF0F7] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#2265A2]">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-[#062654]/30 backdrop-blur-[3px]"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#7FADE0] bg-[#FFFFFF] shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 border-b border-[#D4E0EE] px-4 py-3">
              <Search className="h-4 w-4 text-[#2265A2]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a workspace, roster, or payslip..."
                className="flex-1 bg-transparent text-sm text-[#062654] placeholder:text-[#768CA8] focus:outline-none"
              />
              <button
                onClick={() => setOpen(false)}
                className="text-[11px] font-mono-num text-[#3E587A] rounded-full bg-[#EAF0F7] px-2 py-0.5"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#3E587A]">
                  No matching destinations.
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        setOpen(false);
                        setQuery("");
                        router.push(item.href);
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-[#EAF0F7] transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-[#EAF0F7] text-[#2265A2] flex items-center justify-center group-hover:bg-[#2265A2] group-hover:text-white transition-colors">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#062654]">{item.label}</p>
                          <p className="text-xs text-[#3E587A]">{item.hint}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#7FADE0] opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
