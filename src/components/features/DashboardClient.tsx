"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Megaphone,
  ArrowRight,
  Check,
  X,
  Inbox,
  Plus,
  Sparkles,
  Activity,
} from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/ToastProvider";

interface DashboardProps {
  role: string;
  userName: string;
  todayClockIn: string | null;
  todayClockOut: string | null;
  hrStats?: {
    totalHeadcount: number;
    activeCount: number;
    probationCount: number;
    onLeaveCount: number;
    attendancePulsePct: number;
    pendingLeaveCount: number;
    pendingRegCount: number;
  };
  pendingLeaves: {
    id: string;
    leaveType: string;
    totalDays: number;
    startDate: string;
    employeeName: string;
  }[];
  pendingRegs: {
    id: string;
    attendanceDate: string;
    reason: string;
    employeeName: string;
  }[];
  myBalances: { leaveType: string; allocated: number; used: number }[];
  recentLogs: { id: string; date: string; clockIn: string | null; clockOut: string | null; status: string }[];
  upcomingHolidays: { id: string; name: string; date: string }[];
  announcements: { id: string; title: string; body: string; createdAt: string }[];
  teamSpotlight: {
    id: string;
    name: string;
    code: string;
    jobTitle: string;
    department: string;
    status: string;
  }[];
}

const WEEKLY_RHYTHM = [
  { day: "Mon", val: 92 },
  { day: "Tue", val: 96 },
  { day: "Wed", val: 88 },
  { day: "Thu", val: 94 },
  { day: "Fri", val: 85 },
];

export function DashboardClient(props: DashboardProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [clocking, setClocking] = useState(false);
  const [liveTime, setLiveTime] = useState("");
  const [liveDate, setLiveDate] = useState("");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [inboxFilter, setInboxFilter] = useState<"all" | "leaves" | "regs">("all");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setLiveDate(
        now.toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        })
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  const isHR = props.role === "SUPER_ADMIN" || props.role === "HR_MANAGER";
  const isManager = props.role === "DEPT_MANAGER";
  const clockedIn = !!props.todayClockIn && !props.todayClockOut;
  const clockedOut = !!props.todayClockOut;

  async function handleQuickClock() {
    setClocking(true);
    try {
      const res = await fetch("/api/attendance/clock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: "Dashboard" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Clock action failed", "error");
        return;
      }
      showToast(data.action === "CLOCK_IN" ? "Clocked in" : "Clocked out");
      router.refresh();
    } finally {
      setClocking(false);
    }
  }

  async function handleQuickLeave(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      showToast("Failed to update leave", "error");
      return;
    }
    showToast(`Leave ${status.toLowerCase()}`);
    router.refresh();
  }

  async function handleQuickReg(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/attendance/regularizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      showToast("Failed to update regularization", "error");
      return;
    }
    showToast(`Regularization ${status.toLowerCase()}`);
    router.refresh();
  }

  const totalInboxCount = props.pendingLeaves.length + props.pendingRegs.length;
  const pulseScore = props.hrStats ? Math.max(84, props.hrStats.attendancePulsePct || 94) : 96;

  return (
    <div className="space-y-6">
      {/* Medora-Style Top Telemetry Header */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-[#062654]">
              {props.userName}
            </h1>
            <span className="rounded-full bg-[#FFFFFF] border border-[#D4E0EE] px-3 py-1 text-xs font-medium text-[#3E587A]">
              {props.role.replace(/_/g, " ")} · Vellum Workspace
            </span>
          </div>

          {/* Large Tabular Telemetry Numbers */}
          {props.hrStats ? (
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-3xl font-semibold font-mono-num text-[#062654]">
                  {props.hrStats.totalHeadcount}
                </span>
                <span className="rounded-full bg-[#7FADE0]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#062654]">
                  Total
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-semibold font-mono-num text-[#062654]">
                  {props.hrStats.activeCount}
                </span>
                <span className="rounded-full bg-[#E6F4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#156947]">
                  Active
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-semibold font-mono-num text-[#062654]">
                  {props.hrStats.probationCount}
                </span>
                <span className="rounded-full bg-[#FFFFFF] border border-[#D4E0EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#3E587A]">
                  Probation
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-semibold font-mono-num text-[#062654]">
                  {props.hrStats.onLeaveCount}
                </span>
                <span className="rounded-full bg-[#FEF3E2] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A5512]">
                  On Leave
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#3E587A]">
              Your live attendance pulse, leave balances, and team updates.
            </p>
          )}
        </div>

        {/* Right Header Actions: Quick Upload, Live Clock & Clock-In */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/documents"
            className="vellum-card vellum-card-interactive px-4 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-[#062654]"
          >
            <span>Upload Docs</span>
            <span className="h-6 w-6 rounded-full bg-[#EAF0F7] text-[#2265A2] flex items-center justify-center">
              <Plus className="h-3.5 w-3.5" />
            </span>
          </Link>

          <button
            onClick={handleQuickClock}
            disabled={clocking || clockedOut}
            className={`h-11 px-6 rounded-full text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-50 inline-flex items-center gap-2 shadow-sm ${
              clockedIn
                ? "bg-[#062654] text-white hover:bg-[#2265A2]"
                : "bg-[#2265A2] text-white hover:bg-[#062654]"
            }`}
          >
            {clockedIn && (
              <span className="h-2 w-2 rounded-full bg-[#7FADE0] animate-pulse" />
            )}
            <Clock className="h-4 w-4" />
            {clocking
              ? "Recording..."
              : clockedIn
              ? "Clock Out"
              : clockedOut
              ? "Shift Completed"
              : "Clock In Now"}
          </button>
        </div>
      </div>

      {/* Main Bento Grid: 9 Cols Left + 3 Cols Right Telemetry Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-9 space-y-5">
          {/* Row 1: Two Gradient Telemetry Cards + Action Inbox Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Gradient Card 1: Workforce / Shift Stability Score */}
            <div
              className="rounded-[24px] p-6 text-white flex flex-col justify-between min-h-[210px] shadow-md relative overflow-hidden"
              style={{
                background: "linear-gradient(145deg, #2265A2 0%, #7FADE0 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-white/90">
                  Workforce Pulse Score
                </span>
                <Sparkles className="h-4 w-4 text-white/80" />
              </div>

              <div className="my-4 text-center">
                <p className="text-5xl font-semibold font-mono-num tracking-tight">
                  {pulseScore}
                </p>
                <p className="text-xs text-white/85 mt-1">
                  {liveDate || "Today"} · {liveTime || "Live"}
                </p>
              </div>

              {/* Equalizer Bars */}
              <div className="flex items-end justify-center gap-1.5 h-8 opacity-85">
                {[35, 55, 45, 75, 95, 65, 85, 50, 70, 40, 60, 80].map((h, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-white/80"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>

            {/* Gradient Card 2: Interactive Attendance Rhythm Waveform */}
            <div
              className="rounded-[24px] p-6 text-white flex flex-col justify-between min-h-[210px] shadow-md relative overflow-hidden"
              style={{
                background: "linear-gradient(145deg, #062654 0%, #2265A2 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-white/90">
                  Weekly Attendance
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-mono-num">
                  {hoveredIdx !== null
                    ? `${WEEKLY_RHYTHM[hoveredIdx].day}: ${WEEKLY_RHYTHM[hoveredIdx].val}%`
                    : "94% avg"}
                </span>
              </div>

              <div className="my-2">
                <p className="text-4xl font-semibold font-mono-num">
                  {hoveredIdx !== null ? WEEKLY_RHYTHM[hoveredIdx].val : 94}
                  <span className="text-sm font-normal text-[#7FADE0] ml-1">%</span>
                </p>
              </div>

              {/* Interactive Bar Rhythm */}
              <div className="grid grid-cols-5 gap-2 items-end h-16">
                {WEEKLY_RHYTHM.map((d, idx) => (
                  <div
                    key={d.day}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="flex flex-col items-center gap-1 h-full justify-end cursor-pointer"
                  >
                    <div className="w-full bg-white/15 rounded-t-md h-full flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-md transition-all duration-200"
                        style={{
                          height: `${d.val}%`,
                          backgroundColor: hoveredIdx === idx ? "#EAF0F7" : "#7FADE0",
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-mono-num text-white/80">{d.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: Unified Action Inbox (InboxForHR) */}
            <div className="vellum-card p-5 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Inbox className="h-4 w-4 text-[#2265A2]" />
                  <span className="text-xs font-semibold text-[#062654]">
                    Action Inbox
                  </span>
                </div>
                <span className="rounded-full bg-[#EAF0F7] px-2.5 py-0.5 text-[11px] font-mono-num font-semibold text-[#2265A2]">
                  {totalInboxCount} pending
                </span>
              </div>

              {(isHR || isManager) ? (
                <>
                  <div className="flex gap-1 my-2">
                    {[
                      { id: "all", label: "All" },
                      { id: "leaves", label: `Leaves (${props.pendingLeaves.length})` },
                      { id: "regs", label: `Fixes (${props.pendingRegs.length})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setInboxFilter(f.id as typeof inboxFilter)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                          inboxFilter === f.id
                            ? "bg-[#062654] text-white"
                            : "bg-[#EAF0F7] text-[#3E587A]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 max-h-28 overflow-y-auto pr-1">
                    {totalInboxCount === 0 ? (
                      <p className="text-xs text-[#3E587A] py-4 text-center">
                        Inbox zero — all clear.
                      </p>
                    ) : (
                      <>
                        {(inboxFilter === "all" || inboxFilter === "leaves") &&
                          props.pendingLeaves.map((l) => (
                            <div
                              key={l.id}
                              className="flex items-center justify-between rounded-xl bg-[#EAF0F7]/70 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#062654] truncate">
                                  {l.employeeName}
                                </p>
                                <p className="text-[10px] font-mono-num text-[#3E587A]">
                                  {l.leaveType} · {l.totalDays}d
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => handleQuickLeave(l.id, "APPROVED")}
                                  className="rounded-full bg-[#2265A2] p-1 text-white hover:bg-[#062654]"
                                  title="Approve"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleQuickLeave(l.id, "REJECTED")}
                                  className="rounded-full bg-[#FCECEB] p-1 text-[#A62626]"
                                  title="Reject"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        {(inboxFilter === "all" || inboxFilter === "regs") &&
                          props.pendingRegs.map((r) => (
                            <div
                              key={r.id}
                              className="flex items-center justify-between rounded-xl bg-[#EAF0F7]/70 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#062654] truncate">
                                  {r.employeeName}
                                </p>
                                <p className="text-[10px] text-[#3E587A] truncate">
                                  Punch Fix · {r.reason}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => handleQuickReg(r.id, "APPROVED")}
                                  className="rounded-full bg-[#2265A2] p-1 text-white hover:bg-[#062654]"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleQuickReg(r.id, "REJECTED")}
                                  className="rounded-full bg-[#FCECEB] p-1 text-[#A62626]"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-4 text-xs text-[#3E587A] space-y-2">
                  <p>Apply for time off or submit punch corrections anytime.</p>
                  <Link
                    href="/leave"
                    className="inline-flex items-center gap-1 font-semibold text-[#2265A2] hover:underline"
                  >
                    Open Leave Center <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: 4-Column Leave Balance Micro-Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {props.myBalances.map((b, idx) => {
              const remaining = b.allocated - b.used;
              const pct = b.allocated > 0 ? Math.min(100, (remaining / b.allocated) * 100) : 0;
              return (
                <div key={b.leaveType} className="vellum-card vellum-card-interactive p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#062654]">
                      {b.leaveType}
                    </span>
                    <span className="rounded-full bg-[#EAF0F7] px-2 py-0.5 text-[10px] font-semibold text-[#2265A2]">
                      Quota
                    </span>
                  </div>
                  <p className="text-3xl font-semibold font-mono-num text-[#062654]">
                    {remaining}
                    <span className="text-xs font-normal text-[#3E587A] ml-1">
                      / {b.allocated}d
                    </span>
                  </p>
                  <div className="h-2 w-full rounded-full bg-[#EAF0F7] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: idx % 2 === 0 ? "#2265A2" : "#7FADE0",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Row 3: Priority People Queue (Medora Bottom Cards) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#062654]">
                  Team Directory Snapshot
                </h2>
                <p className="text-xs text-[#3E587A]">
                  Quick access to active personnel records & profiles
                </p>
              </div>
              <Link
                href="/people"
                className="rounded-full bg-[#062654] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2265A2] transition-colors inline-flex items-center gap-1.5"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {props.teamSpotlight.map((emp) => {
                const initials = emp.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2);
                return (
                  <div
                    key={emp.id}
                    className="vellum-card vellum-card-interactive p-4 flex items-center gap-3.5"
                  >
                    <div className="h-14 w-14 rounded-2xl bg-[#EAF0F7] border border-[#D4E0EE] text-[#062654] flex items-center justify-center font-semibold text-base shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <StatusPill status={emp.status} />
                      <p className="text-sm font-semibold text-[#062654] truncate">
                        {emp.name}
                      </p>
                      <p className="text-[11px] text-[#3E587A] truncate">
                        {emp.jobTitle} · {emp.department}
                      </p>
                      <div className="pt-1 flex items-center justify-between">
                        <span className="font-mono-num text-[10px] text-[#768CA8]">
                          {emp.code}
                        </span>
                        <Link
                          href="/people"
                          className="text-[11px] font-semibold text-[#2265A2] hover:underline"
                        >
                          Open Profile →
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Telemetry Panel (Medora Right Column) */}
        <div className="xl:col-span-3 space-y-5">
          {/* Recent Attendance Card */}
          <div className="vellum-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#2265A2]" />
                <h2 className="text-sm font-semibold text-[#062654]">Shift Telemetry</h2>
              </div>
              <Link href="/attendance" className="text-[11px] font-semibold text-[#2265A2] hover:underline">
                Logs
              </Link>
            </div>
            {props.recentLogs.length === 0 ? (
              <p className="text-xs text-[#3E587A] rounded-xl bg-[#EAF0F7] p-3">
                No punches today. Click &ldquo;Clock In Now&rdquo; to begin.
              </p>
            ) : (
              <div className="space-y-2.5">
                {props.recentLogs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl bg-[#EAF0F7]/65 px-3 py-2 text-xs"
                  >
                    <span className="font-mono-num text-[#062654]">
                      {new Date(l.date).toLocaleDateString("en-US", {
                        timeZone: "UTC",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <StatusPill status={l.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Holidays */}
          <div className="vellum-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#062654]">Upcoming Holidays</h2>
            <div className="space-y-2">
              {props.upcomingHolidays.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between text-xs rounded-xl bg-[#EAF0F7]/70 px-3 py-2.5"
                >
                  <span className="font-medium text-[#062654] truncate pr-2">{h.name}</span>
                  <span className="font-mono-num text-[#2265A2] font-semibold shrink-0">
                    {new Date(h.date).toLocaleDateString("en-US", {
                      timeZone: "UTC",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Announcements Gradient Card */}
          <div
            className="rounded-[22px] p-5 text-white space-y-3 shadow-sm"
            style={{
              background: "linear-gradient(145deg, #062654 0%, #2265A2 100%)",
            }}
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#7FADE0]" />
              <h2 className="text-sm font-semibold">Company Updates</h2>
            </div>
            <div className="space-y-3">
              {props.announcements.slice(0, 2).map((a) => (
                <div key={a.id} className="border-l-2 border-[#7FADE0] pl-3">
                  <p className="text-xs font-semibold text-white">{a.title}</p>
                  <p className="text-[11px] text-white/80 mt-0.5 line-clamp-2">{a.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
