"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Users,
  Clock,
  CalendarDays,
  Receipt,
  FolderLock,
  ShieldCheck,
  Inbox,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

const MODULES = [
  {
    id: "inbox",
    title: "InboxForHR",
    badge: "Unified Action Center",
    headline: "Every approval, one calm inbox.",
    description:
      "Consolidate leave requests and attendance regularizations into a single, zero-clutter queue. Approve or reject with one click.",
    highlights: [
      "Unified Leave + Regularization queue",
      "Automated manager routing & email alerts",
      "Immutable audit trail on every decision",
    ],
    previewTitle: "Action Inbox · 3 Pending",
    previewRows: [
      { name: "Alex Rivera", tag: "CASUAL LEAVE · 2d", status: "PENDING" },
      { name: "Maya Lin", tag: "REGULARIZATION · 09:00–18:00", status: "PENDING" },
      { name: "Noah Kowalski", tag: "EARNED LEAVE · 4d", status: "APPROVED" },
    ],
  },
  {
    id: "time",
    title: "Time & Roster",
    badge: "Attendance Engine",
    headline: "Live clock-ins & 7-day shift grids.",
    description:
      "Web-based check-in/out with IP capture, live shift timers, and an interactive weekly roster matrix for department managers.",
    highlights: [
      "Real-time shift elapsed timer",
      "Interactive 7-day team roster grid",
      "Self-service missed-punch regularization",
    ],
    previewTitle: "Shift Roster · Engineering",
    previewRows: [
      { name: "Julian Mercer", tag: "GENERAL · 09:00–18:00", status: "ACTIVE" },
      { name: "Alex Rivera", tag: "REMOTE CORE · 10:00–19:00", status: "ACTIVE" },
      { name: "Maya Lin", tag: "MORNING · 08:30–17:30", status: "PROBATION" },
    ],
  },
  {
    id: "payroll",
    title: "Payroll & PDF",
    badge: "Automated Ledger",
    headline: "Prorated payroll & instant PDF payslips.",
    description:
      "Define base pay, HRA, transport, tax, and PF structures. Run monthly payroll with automatic unpaid-leave proration and PDF export.",
    highlights: [
      "Automatic unpaid leave deduction math",
      "One-click monthly payroll batch run",
      "Downloadable itemized PDF payslips",
    ],
    previewTitle: "Payslip Run · Current Cycle",
    previewRows: [
      { name: "Elena Vance", tag: "NET PAY · $9,500.00", status: "FINALIZED" },
      { name: "Julian Mercer", tag: "NET PAY · $10,350.00", status: "FINALIZED" },
      { name: "Alex Rivera", tag: "NET PAY · $8,150.00", status: "FINALIZED" },
    ],
  },
  {
    id: "people",
    title: "Core People",
    badge: "Encrypted Directory",
    headline: "Centralized records with AES-256 PII security.",
    description:
      "Searchable employee directory, reporting hierarchies, onboarding/offboarding workflows, and a role-gated Document Vault.",
    highlights: [
      "AES-256-GCM encrypted phone & emergency contacts",
      "Instant search by name, ID, or department",
      "Secure ID proof & offer letter vault",
    ],
    previewTitle: "People Directory · 5 Active",
    previewRows: [
      { name: "Elena Vance", tag: "VLM-001 · People & Culture", status: "ACTIVE" },
      { name: "Julian Mercer", tag: "VLM-002 · Engineering", status: "ACTIVE" },
      { name: "Maya Lin", tag: "VLM-004 · Product Design", status: "PROBATION" },
    ],
  },
];

export default function WelcomePage() {
  const [activeTab, setActiveTab] = useState("inbox");
  const current = MODULES.find((m) => m.id === activeTab) || MODULES[0];

  return (
    <div className="min-h-screen bg-[#EAF0F7] text-[#062654]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#D4E0EE] bg-[#EAF0F7]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#2265A2] text-white flex items-center justify-center font-bold">
              V
            </div>
            <span className="font-semibold text-lg tracking-tight">Vellum HR</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3E587A]">
            <a href="#modules" className="hover:text-[#062654] transition-colors">
              Interactive Suite
            </a>
            <a href="#roles" className="hover:text-[#062654] transition-colors">
              Role Experiences
            </a>
            <a href="#security" className="hover:text-[#062654] transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-[#D4E0EE] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#062654] hover:border-[#7FADE0] transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-[#2265A2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#062654] transition-colors inline-flex items-center gap-1.5"
            >
              Launch Demo <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6">
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(203,185,170,0.65) 0%, rgba(147,155,123,0.25) 60%, transparent 100%)",
          }}
        />
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D4E0EE] bg-[#FFFFFF]/80 px-4 py-1.5 text-xs font-semibold text-[#2265A2]">
            <Sparkles className="h-3.5 w-3.5 text-[#7FADE0]" />
            Inspired by modern unified HR platforms · Built for calm precision
          </div>
          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.1] text-[#062654]">
            One unified HR workspace from{" "}
            <span className="text-[#2265A2]">clock-in</span> to{" "}
            <span className="text-[#2265A2]">payslip</span>.
          </h1>
          <p className="text-base sm:text-lg text-[#3E587A] max-w-2xl mx-auto leading-relaxed">
            Streamline employee records, shift rosters, leave approvals, encrypted document
            vaults, and automated PDF payroll in a tactile, high-clarity interface.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="h-12 px-7 rounded-xl bg-[#2265A2] text-white text-sm font-semibold hover:bg-[#062654] transition-all inline-flex items-center gap-2 shadow-sm"
            >
              Explore Live Demo Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#modules"
              className="h-12 px-6 rounded-xl border border-[#7FADE0] bg-[#FFFFFF] text-[#062654] text-sm font-semibold hover:bg-[#DCE6F2] transition-colors inline-flex items-center"
            >
              Interactive Product Tour
            </a>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto pt-8 border-t border-[#D4E0EE]">
            <div>
              <p className="text-2xl sm:text-3xl font-semibold font-mono-num text-[#2265A2]">
                50%
              </p>
              <p className="text-xs text-[#3E587A] mt-0.5">Faster monthly reconciliation</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-semibold font-mono-num text-[#2265A2]">
                3-Tier
              </p>
              <p className="text-xs text-[#3E587A] mt-0.5">Role-based access control</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-semibold font-mono-num text-[#062654]">
                AES-256
              </p>
              <p className="text-xs text-[#3E587A] mt-0.5">Encrypted PII & Vault</p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Module Switcher (HROne-style Product Tour) */}
      <section id="modules" className="py-16 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2265A2]">
            Interactive Platform Tour
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-[#062654] mt-1">
            Click a module to preview the workflow
          </h2>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveTab(m.id)}
              className={`rounded-full px-5 py-2.5 text-xs font-semibold transition-all ${
                activeTab === m.id
                  ? "bg-[#2265A2] text-white shadow-sm"
                  : "bg-[#FFFFFF] border border-[#D4E0EE] text-[#3E587A] hover:border-[#7FADE0] hover:text-[#062654]"
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-center rounded-3xl border border-[#D4E0EE] bg-[#FFFFFF] p-6 sm:p-10 shadow-sm">
          <div className="space-y-5">
            <span className="inline-block rounded-full bg-[#EAF0F7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#2265A2]">
              {current.badge}
            </span>
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#062654]">
              {current.headline}
            </h3>
            <p className="text-sm text-[#3E587A] leading-relaxed">{current.description}</p>
            <ul className="space-y-2.5 pt-1">
              {current.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2.5 text-sm text-[#062654]">
                  <CheckCircle2 className="h-4 w-4 text-[#7FADE0] shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#2265A2] hover:underline"
              >
                Try {current.title} in live workspace <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Interactive Preview Card */}
          <div className="rounded-2xl border border-[#D4E0EE] bg-[#EAF0F7] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#D4E0EE] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3E587A]">
                {current.previewTitle}
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#7FADE0]" />
            </div>
            <div className="space-y-2.5">
              {current.previewRows.map((r) => (
                <div
                  key={r.name}
                  className="rounded-xl border border-[#D4E0EE] bg-[#FFFFFF] px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#062654]">{r.name}</p>
                    <p className="text-[11px] font-mono-num text-[#3E587A]">{r.tag}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      r.status === "PENDING" || r.status === "PROBATION"
                        ? "bg-[#FEF3E2] text-[#9A5512]"
                        : "bg-[#EAF0F7] text-[#2265A2]"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Role-Specific Bento */}
      <section id="roles" className="py-12 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Inbox,
              role: "HR & Super Admin",
              desc: "Org-wide headcount pulse, salary structures, monthly PDF payroll runs, and immutable audit logs.",
            },
            {
              icon: CalendarDays,
              role: "Department Manager",
              desc: "One-click team leave & regularization approvals plus interactive 7-day shift roster assignment.",
            },
            {
              icon: Users,
              role: "Employee Self-Service",
              desc: "Daily clock-in/out, live leave balances, holiday calendar, document vault, and PDF payslips.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.role} className="vellum-card vellum-card-interactive p-6 space-y-3">
                <div className="h-10 w-10 rounded-xl bg-[#DCE6F2] text-[#2265A2] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-[#062654]">{card.role}</h3>
                <p className="text-sm text-[#3E587A] leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Footer Strip */}
      <footer id="security" className="border-t border-[#D4E0EE] bg-[#DCE6F2]/60 py-10 px-4 sm:px-6 mt-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#3E587A]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#062654]">
              <ShieldCheck className="h-4 w-4 text-[#2265A2]" /> Vellum HR
            </span>
            <span className="inline-flex items-center gap-1">
              <FolderLock className="h-3.5 w-3.5" /> Role-Gated Vault
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Real-Time Attendance
            </span>
            <span className="inline-flex items-center gap-1">
              <Receipt className="h-3.5 w-3.5" /> PDF Payroll
            </span>
          </div>
          <Link href="/login" className="font-semibold text-[#2265A2] hover:underline">
            Sign in with demo accounts →
          </Link>
        </div>
      </footer>
    </div>
  );
}
